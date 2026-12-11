import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import * as schema from './schema';

/** Any Drizzle Postgres database over our schema: the node-postgres pool in production, PGlite in tests (doc 16 §11.1). */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

/** The pool of doc 16 §1.5: `max` connections, 5 s to obtain one, 10 s per statement. */
export function createDb(url: string, max: number) {
  const pool = new pg.Pool({ connectionString: url, max, connectionTimeoutMillis: 5_000, statement_timeout: 10_000, application_name: 'poiana-api' });
  const db: Db = drizzle(pool, { schema });
  return { pool, db };
}
