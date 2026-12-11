import { sql } from 'drizzle-orm';
import { bigint, boolean, index, integer, pgTable, text, timestamp, varchar } from 'drizzle-orm/pg-core';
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
