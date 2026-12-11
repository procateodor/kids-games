import { resolve } from 'node:path';
import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { PgBoss } from 'pg-boss';

/**
 * The release step (doc 16 §10.2): applies the committed migrations, then installs the job queue's schema. It runs
 * before a new image takes traffic and is safe to repeat. The rights of the three database roles (`grants.sql`, doc 21
 * §3.5) are not applied: their definition was in the part of the blueprint this work did not receive (DECISIONS.md D-066).
 */
export async function runMigrations(url: string, dir: string): Promise<void> {
  const pool = new pg.Pool({ connectionString: url, max: 1, application_name: 'poiana-migrate' });
  try {
    await migrate(drizzle(pool), { migrationsFolder: resolve(dir) });
  } finally {
    await pool.end();
  }
  const boss = new PgBoss({ connectionString: url, max: 1 });
  await boss.start();
  await boss.stop({ graceful: false });
}

// Run directly: `npm run migrate -w @poiana/api`, or `node dist/migrate.js` in the image.
const direct = process.argv[1] && /migrate\.(ts|js)$/.test(process.argv[1]);
if (direct) {
  const url = process.env.DATABASE_URL;
  if (!url) { console.error('migrate: DATABASE_URL: missing'); process.exit(1); }
  runMigrations(url, process.env.MIGRATIONS_DIR ?? 'src/db/migrations')
    .then(() => { console.log('migrate: done'); process.exit(0); })
    .catch((e: unknown) => { console.error(`migrate: ${e instanceof Error ? e.message : String(e)}`); process.exit(1); });
}
