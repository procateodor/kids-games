import type pg from 'pg';
import type { Readiness } from './logger';

/**
 * The checks behind `GET /api/readyz` (doc 16 §1.5, §1.6). Migrations: ready when the newest applied migration's
 * `created_at` (drizzle records the journal's `when`) is at least `newestWhen`, the newest migration in this image, so the
 * previous image stays ready during a rolling deploy after the next release's migration has run (doc 21 §9.4).
 */
export function createReadiness(pool: pg.Pool, newestWhen: number, state: { started: () => boolean; draining: () => boolean; queue: () => boolean }): Readiness {
  return {
    database: async () => (await pool.query('select 1')).rowCount === 1,
    migrations: async () => {
      const exists = await pool.query("select to_regclass('drizzle.__drizzle_migrations') as t");
      if (!exists.rows[0]?.t) return false;
      return Number((await pool.query('select max(created_at) as at from drizzle.__drizzle_migrations')).rows[0]?.at ?? 0) >= newestWhen;
    },
    queue: () => state.started() && state.queue(),
    accepting: () => !state.draining(),
  };
}
