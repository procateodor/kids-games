import { sql } from 'drizzle-orm';
import { bigint, boolean, integer, pgTable, text, timestamp, varchar } from 'drizzle-orm/pg-core';

/**
 * Our tables (doc 16 §2.10). Phase 13 creates only `feature_switch` (task 15): every other table of doc 16 §2 belongs to a
 * later phase's feature, and doc 16 §2 itself was in the part of the blueprint this work did not receive
 * (DECISIONS.md D-066). Identifiers are UUID version 7 as text, from PostgreSQL 18's `uuidv7()` (doc 16 §2.1).
 */
export const featureSwitch = pgTable('feature_switch', {
  /** A key of `FeatureFlags` in `@poiana/shared`. */
  key: text('key').primaryKey(),
  enabled: boolean('enabled').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`now()`),
});

/**
 * Counters of the shared limit classes (doc 21 §2.4), in the layout `rate-limiter-flexible` reads and writes. Created by
 * the migration, so the application role needs no CREATE right; expired rows are cleared by the library every hour.
 */
export const rateLimit = pgTable('rate_limit', {
  key: varchar('key', { length: 255 }).primaryKey(),
  points: integer('points').notNull().default(0),
  expire: bigint('expire', { mode: 'number' }),
});
