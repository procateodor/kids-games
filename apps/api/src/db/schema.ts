import { sql } from 'drizzle-orm';
import { bigint, bigserial, boolean, index, integer, pgTable, primaryKey, text, timestamp, varchar } from 'drizzle-orm/pg-core';
import { user as authUser } from './auth-schema';

/**
 * Our tables (doc 16 §2.10). Phase 13 created `feature_switch` and `rate_limit`; Phase 14 adds the library's tables,
 * `email_log` and `consent`. Doc 16 §2 itself was in the part of the blueprint this work did not receive
 * (DECISIONS.md D-066, D-070). Identifiers are UUID version 7 as text, from PostgreSQL 18's `uuidv7()` (doc 16 §2.1).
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

// The authentication library's tables (generated, doc 16 §2.4): `npm run auth:generate -w @poiana/api`.
export * from './auth-schema';

/**
 * One row per message handed to the e-mail queue (doc 16 §8). The address itself is not kept: `recipient_hash` is
 * an HMAC of it under AUTH_SECRET, enough for the hourly cap and for answering "was a message sent to me?".
 */
export const emailLog = pgTable('email_log', {
  id: text('id').primaryKey().default(sql`uuidv7()`),
  template: text('template').notNull(),
  locale: text('locale').notNull(),
  userId: text('user_id'),
  recipientHash: text('recipient_hash').notNull(),
  /** queued → sent | failed | suppressed (over the hourly cap). */
  status: text('status').notNull(),
  providerMessageId: text('provider_message_id'),
  errorCode: text('error_code'),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`now()`),
  sentAt: timestamp('sent_at', { withTimezone: true, mode: 'date' }),
}, (t) => [index('email_log_recipient_created_idx').on(t.recipientHash, t.createdAt)]);

/**
 * Consents and acknowledgements (doc 16 §4, doc 21 §4): which document, which version, when. Append-only; a newer
 * row replaces an older one for the same document. The documents and their versions are the product owner's and a
 * specialist's (LEGAL_*_VERSION); until they are set the version is recorded as `unset` (D-070).
 */
export const consent = pgTable('consent', {
  id: text('id').primaryKey().default(sql`uuidv7()`),
  userId: text('user_id').notNull().references(() => authUser.id, { onDelete: 'cascade' }),
  document: text('document').notNull(),
  version: text('version').notNull(),
  acceptedAt: timestamp('accepted_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`now()`),
}, (t) => [index('consent_user_idx').on(t.userId)]);

/**
 * Classes (doc 13 Phase 15, doc 10 §7): owned by one adult; a name and nothing about the children. `resetAt` is the
 * newest „Șterge progresul”: attempts that started at or before it do not count. Archived classes keep their progress
 * and still accept events, so a device that played offline loses nothing (D-074).
 */
export const schoolClass = pgTable('class', {
  id: text('id').primaryKey().default(sql`uuidv7()`),
  ownerId: text('owner_id').notNull().references(() => authUser.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  archivedAt: timestamp('archived_at', { withTimezone: true, mode: 'date' }),
  resetAt: timestamp('reset_at', { withTimezone: true, mode: 'date' }),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`now()`),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`now()`),
}, (t) => [index('class_owner_idx').on(t.ownerId)]);

/**
 * Progress events (doc 10 §7.4): append-only, with the id the device made, so a repeat is recognised. `seq` orders
 * them as the server received them and is the sync cursor. No child identity, address or free text.
 */
export const progressEvent = pgTable('progress_event', {
  id: text('id').primaryKey(),
  classId: text('class_id').notNull().references(() => schoolClass.id, { onDelete: 'cascade' }),
  seq: bigserial('seq', { mode: 'number' }).notNull().unique(),
  type: text('type').notNull(),
  levelId: text('level_id'),
  gameId: text('game_id'),
  occurredAt: timestamp('occurred_at', { withTimezone: true, mode: 'date' }).notNull(),
  durationMs: integer('duration_ms').notNull().default(0),
  moves: integer('moves').notNull().default(0),
  runs: integer('runs').notNull().default(0),
  retries: integer('retries').notNull().default(0),
  hintsShown: integer('hints_shown').notNull().default(0),
  restarts: integer('restarts').notNull().default(0),
  receivedAt: timestamp('received_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`now()`),
}, (t) => [index('progress_event_class_seq_idx').on(t.classId, t.seq), index('progress_event_class_occurred_idx').on(t.classId, t.occurredAt)]);

/**
 * The materialised state per class and level (doc 10 §5.2's `LevelProgress`): sums, the earliest completion and the
 * latest play, over the attempts after the class's reset. Built only from order-independent operations.
 */
export const classLevelState = pgTable('class_level_state', {
  classId: text('class_id').notNull().references(() => schoolClass.id, { onDelete: 'cascade' }),
  levelId: text('level_id').notNull(),
  gameId: text('game_id').notNull(),
  completions: integer('completions').notNull().default(0),
  firstCompletedAt: timestamp('first_completed_at', { withTimezone: true, mode: 'date' }),
  lastPlayedAt: timestamp('last_played_at', { withTimezone: true, mode: 'date' }).notNull(),
  attempts: integer('attempts').notNull().default(0),
  retries: integer('retries').notNull().default(0),
  hintsShown: integer('hints_shown').notNull().default(0),
  abandons: integer('abandons').notNull().default(0),
  durationMs: bigint('duration_ms', { mode: 'number' }).notNull().default(0),
}, (t) => [primaryKey({ columns: [t.classId, t.levelId] })]);
