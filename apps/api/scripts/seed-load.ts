// Synthetic accounts for the load check (doc 14 §8.4, doc 13 Phase 20 §5.8). Never in production.
//   LOAD_PASSWORD=… npm run seed:load -w @poiana/api -- --count 8000 --out ../../tests/load/accounts.json
// Creates verified adults `load-<n>@<domain>` (domain from --domain, default load.invalid) through the library's own
// sign-up, so password hashes are real, each with one class. Writes the e-mail addresses and class ids, never the
// password, which the load run reads from the same LOAD_PASSWORD variable. Existing accounts are reused.
import { parseArgs } from 'node:util';
import { writeFileSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { createAuth } from '../src/auth/auth';
import { loadConfig } from '../src/config';
import { createDb } from '../src/db/client';
import { schoolClass, user } from '../src/db/schema';
import { newId } from '@poiana/shared';

const { values } = parseArgs({ options: { count: { type: 'string', default: '100' }, out: { type: 'string' }, domain: { type: 'string', default: 'load.invalid' } } });
const { env } = loadConfig();
if (env.APP_ENV === 'production') { console.error('seed-load: refused in production'); process.exit(2); }
const password = process.env.LOAD_PASSWORD;
if (!password || password.length < 12) { console.error('seed-load: LOAD_PASSWORD (12 characters or more) is required'); process.exit(2); }
const count = Number(values.count);
if (!Number.isInteger(count) || count < 1 || count > 20_000) { console.error('seed-load: --count is 1 to 20000'); process.exit(2); }
if (!values.out) { console.error('seed-load: --out is required'); process.exit(2); }

const { pool, db } = createDb(env.DATABASE_URL, 4);
const auth = createAuth({ env: { ...env, AUTH_BREACHED_PASSWORD_CHECK: false }, db, mailer: { send: async () => {} } });
const accounts: { email: string; classId: string }[] = [];
try {
  for (let i = 0; i < count; i++) {
    const email = `load-${i}@${values.domain}`;
    let row = await db.query.user.findFirst({ where: eq(user.email, email), columns: { id: true } });
    if (!row) {
      await auth.api.signUpEmail({ body: { name: `Load ${i}`, email, password, locale: 'ro' } as never });
      await db.update(user).set({ emailVerified: true, updatedAt: new Date() }).where(eq(user.email, email));
      row = await db.query.user.findFirst({ where: eq(user.email, email), columns: { id: true } });
    }
    let cls = await db.query.schoolClass.findFirst({ where: eq(schoolClass.ownerId, row!.id), columns: { id: true } });
    if (!cls) {
      const id = newId();
      await db.insert(schoolClass).values({ id, ownerId: row!.id, name: `Clasa ${i}` });
      cls = { id };
    }
    accounts.push({ email, classId: cls.id });
    if ((i + 1) % 500 === 0) console.log(`seed-load: ${i + 1} of ${count}`);
  }
  writeFileSync(values.out, JSON.stringify(accounts));
  console.log(`seed-load: ${accounts.length} accounts written to ${values.out}`);
} finally {
  await pool.end();
}
