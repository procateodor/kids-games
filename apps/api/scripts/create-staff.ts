// Creates a staff account from the command line (doc 17 §4). Staff accounts are never created through the app.
//   npm run create-staff -w @poiana/api -- --email ops@example.org --name "Nume Prenume" [--locale ro]
//   node dist/create-staff.js --email … --name …          (in the image, with the production environment)
// The account gets a random password that nobody sees and a password-reset e-mail, sent by the running server's
// queue; staff routes stay closed until the person has set a password and turned on a second factor (requireStaff).
// Prints nothing secret: no password, no link, no token.
import { randomBytes } from 'node:crypto';
import { parseArgs } from 'node:util';
import { eq } from 'drizzle-orm';
import { createAuth } from '../src/auth/auth';
import { loadConfig } from '../src/config';
import { createDb } from '../src/db/client';
import { user } from '../src/db/schema';
import { createMailer } from '../src/email/send';
import { startQueue } from '../src/jobs/queue';
import { createLogger } from '../src/lib/logger';

const { values } = parseArgs({ options: { email: { type: 'string' }, name: { type: 'string' }, locale: { type: 'string', default: 'ro' } } });
if (!values.email || !values.name || !['ro', 'en'].includes(values.locale ?? '')) {
  console.error('create-staff: --email and --name are required; --locale is ro or en');
  process.exit(2);
}
const { env } = loadConfig();
const log = createLogger('warn', env.RELEASE, env.APP_ENV);
const { pool, db } = createDb(env.DATABASE_URL, 2);
const queue = await startQueue(env.DATABASE_URL, log, null);
const queued = createMailer({ db, jobs: queue, secret: env.AUTH_SECRET, hourlyCap: env.EMAIL_HOURLY_CAP, log });
// The address is trusted, so the library's verification e-mail is not sent; the reset e-mail is.
const mailer: typeof queued = { send: (m) => (m.message.template === 'verify' ? Promise.resolve() : queued.send(m)) };
const auth = createAuth({ env: { ...env, AUTH_BREACHED_PASSWORD_CHECK: false }, db, mailer });
const email = values.email.trim().toLowerCase();
try {
  const existing = await db.query.user.findFirst({ where: eq(user.email, email) });
  if (existing) {
    await db.update(user).set({ staff: true, updatedAt: new Date() }).where(eq(user.id, existing.id));
    console.log(`create-staff: ${existing.id} is now staff`);
  } else {
    // The library's own sign-up keeps the password hash format; the address is trusted, so it is marked verified.
    await auth.api.signUpEmail({ body: { name: values.name, email, password: randomBytes(32).toString('base64url'), locale: values.locale } as never });
    await db.update(user).set({ staff: true, emailVerified: true, updatedAt: new Date() }).where(eq(user.email, email));
    const created = await db.query.user.findFirst({ where: eq(user.email, email), columns: { id: true } });
    await auth.api.requestPasswordReset({ body: { email, redirectTo: '/cont/parola-noua' } });
    console.log(`create-staff: created ${created?.id}; a password-reset e-mail is queued. A second factor is required before staff routes open.`);
  }
} finally {
  await queue.stop();
  await pool.end();
}
