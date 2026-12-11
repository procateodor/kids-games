import { sql } from 'drizzle-orm';
import { bigint, bigserial, boolean, check, customType, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex, varchar } from 'drizzle-orm/pg-core';
import { organization, user as authUser } from './auth-schema';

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
  /** A school's class (Phase 16): every member of the school may use it. Null: the owner's own class. */
  orgId: text('org_id').references(() => organization.id, { onDelete: 'set null' }),
  /** `class`, or `child`: a family's child profile, a class of one (doc 10 §7.4) with a nickname, an avatar and an age band. */
  kind: text('kind').notNull().default('class'),
  name: text('name').notNull(),
  avatar: text('avatar'),
  ageBand: text('age_band'),
  archivedAt: timestamp('archived_at', { withTimezone: true, mode: 'date' }),
  resetAt: timestamp('reset_at', { withTimezone: true, mode: 'date' }),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`now()`),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`now()`),
}, (t) => [index('class_owner_idx').on(t.ownerId), index('class_org_idx').on(t.orgId)]);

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

/**
 * Paired boards (doc 17 §7, Phase 16): a device session that may sync one class and nothing more. Only a hash of its
 * token is stored. `lastSeenAt` is refreshed at most hourly; a device unused for 180 days is revoked by a job.
 */
export const device = pgTable('device', {
  id: text('id').primaryKey().default(sql`uuidv7()`),
  classId: text('class_id').notNull().references(() => schoolClass.id, { onDelete: 'cascade' }),
  /** The adult who approved the pairing; the device-paired e-mail goes to them. */
  approvedBy: text('approved_by').notNull().references(() => authUser.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  tokenHash: text('token_hash').unique(),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`now()`),
  lastSeenAt: timestamp('last_seen_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`now()`),
  revokedAt: timestamp('revoked_at', { withTimezone: true, mode: 'date' }),
}, (t) => [index('device_class_idx').on(t.classId), index('device_approved_by_idx').on(t.approvedBy)]);

/**
 * A pairing in progress: the code a board shows, approved once on an adult's phone, then claimed once by the board
 * with the secret only it holds (a hash here). Expires after 10 minutes.
 */
export const devicePairing = pgTable('device_pairing', {
  id: text('id').primaryKey().default(sql`uuidv7()`),
  code: text('code').notNull(),
  secretHash: text('secret_hash').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' }).notNull(),
  deviceId: text('device_id').references(() => device.id, { onDelete: 'cascade' }),
  claimedAt: timestamp('claimed_at', { withTimezone: true, mode: 'date' }),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`now()`),
}, (t) => [index('device_pairing_code_idx').on(t.code)]);

/**
 * What an adult or a school has beyond the free plan (doc 18 §2): one row per trial, plan period, school licence or
 * staff grant, for a user or for an organization (exactly one of the two). Phase 17 writes trials; Phase 18 writes
 * plans and licences from the payment provider. A row is never deleted while it can explain an entitlement; it ends.
 */
export const entitlementGrant = pgTable('entitlement_grant', {
  id: text('id').primaryKey().default(sql`uuidv7()`),
  userId: text('user_id').references(() => authUser.id, { onDelete: 'cascade' }),
  orgId: text('org_id').references(() => organization.id, { onDelete: 'cascade' }),
  /** `trial`, `plan`, `licence`, `staff` (GRANT_SOURCES in @poiana/shared). */
  source: text('source').notNull(),
  /** A plan id of @poiana/shared: which capabilities the grant gives. */
  plan: text('plan').notNull(),
  startsAt: timestamp('starts_at', { withTimezone: true, mode: 'date' }).notNull(),
  /** Null: until revoked. */
  endsAt: timestamp('ends_at', { withTimezone: true, mode: 'date' }),
  revokedAt: timestamp('revoked_at', { withTimezone: true, mode: 'date' }),
  /** The subscription (source `plan`) or licence (source `licence`) the grant follows; null for trials and staff grants. */
  subscriptionId: text('subscription_id'),
  licenceId: text('licence_id'),
  /** Staff grants: the reason given, for the audit log's reader. */
  note: text('note'),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`now()`),
}, (t) => [
  uniqueIndex('entitlement_grant_subscription').on(t.subscriptionId),
  uniqueIndex('entitlement_grant_licence').on(t.licenceId),
  index('entitlement_grant_user_idx').on(t.userId),
  index('entitlement_grant_org_idx').on(t.orgId),
  // One trial per account, ever (doc 18 §9).
  uniqueIndex('entitlement_grant_one_trial').on(t.userId).where(sql`source = 'trial'`),
  check('entitlement_grant_owner', sql`(user_id is null) <> (org_id is null)`),
]);

/**
 * Billing (doc 18 §3–§4, Phase 18). The provider's customer for an adult: created at their first checkout and kept, so
 * the portal shows their history. Holds no card data: only the provider's id.
 */
export const billingCustomer = pgTable('billing_customer', {
  userId: text('user_id').primaryKey().references(() => authUser.id, { onDelete: 'cascade' }),
  customerId: text('customer_id').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`now()`),
});

/**
 * Our record of a subscription (doc 18 §4): the state machine of `modules/billing/state.ts` moves it, from the
 * provider's events in the order they happened (`eventAt`), never in the order they arrived.
 */
export const subscription = pgTable('subscription', {
  id: text('id').primaryKey().default(sql`uuidv7()`),
  userId: text('user_id').notNull().references(() => authUser.id, { onDelete: 'cascade' }),
  providerSubscriptionId: text('provider_subscription_id').notNull().unique(),
  customerId: text('customer_id').notNull(),
  plan: text('plan').notNull(),
  interval: text('interval').notNull(),
  state: text('state').notNull(),
  currentPeriodEnd: timestamp('current_period_end', { withTimezone: true, mode: 'date' }).notNull(),
  endedAt: timestamp('ended_at', { withTimezone: true, mode: 'date' }),
  /** When the provider created the newest event applied: an older one changes nothing. */
  eventAt: timestamp('event_at', { withTimezone: true, mode: 'date' }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`now()`),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`now()`),
}, (t) => [index('subscription_user_idx').on(t.userId)]);

/** Each provider event once (doc 18 §4): a second delivery of the same id is acknowledged and changes nothing. */
export const webhookEvent = pgTable('webhook_event', {
  id: text('id').primaryKey(),
  type: text('type').notNull(),
  receivedAt: timestamp('received_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`now()`),
  processedAt: timestamp('processed_at', { withTimezone: true, mode: 'date' }),
});

/** A school's licence (doc 18 §8): invoiced outside the product, created in the back office, given to members as a grant. */
export const licence = pgTable('licence', {
  id: text('id').primaryKey().default(sql`uuidv7()`),
  orgId: text('org_id').notNull().references(() => organization.id, { onDelete: 'cascade' }),
  startsAt: timestamp('starts_at', { withTimezone: true, mode: 'date' }).notNull(),
  endsAt: timestamp('ends_at', { withTimezone: true, mode: 'date' }).notNull(),
  reference: text('reference').notNull(),
  createdBy: text('created_by').references(() => authUser.id, { onDelete: 'set null' }),
  revokedAt: timestamp('revoked_at', { withTimezone: true, mode: 'date' }),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`now()`),
}, (t) => [index('licence_org_idx').on(t.orgId)]);

/** „Cere o ofertă pentru școală” (doc 22 §3): kept for staff until handled. */
export const schoolRequest = pgTable('school_request', {
  id: text('id').primaryKey().default(sql`uuidv7()`),
  userId: text('user_id').references(() => authUser.id, { onDelete: 'set null' }),
  email: text('email').notNull(),
  school: text('school').notNull(),
  city: text('city').notNull(),
  contactName: text('contact_name').notNull(),
  role: text('role').notNull(),
  teachers: integer('teachers').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('new'),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`now()`),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`now()`),
}, (t) => [index('school_request_status_idx').on(t.status)]);

/** A reminder sent (doc 18 §9): one per kind and subject, so a job that runs twice sends nothing twice. */
export const reminderSent = pgTable('reminder_sent', {
  kind: text('kind').notNull(),
  refId: text('ref_id').notNull(),
  sentAt: timestamp('sent_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`now()`),
}, (t) => [primaryKey({ columns: [t.kind, t.refId] })]);

/**
 * What staff did (doc 22 §10, doc 21 §2): who, what, to which record, and the values that changed. Never a card, a
 * password or a token. Append-only.
 */
export const auditLog = pgTable('audit_log', {
  id: text('id').primaryKey().default(sql`uuidv7()`),
  at: timestamp('at', { withTimezone: true, mode: 'date' }).notNull().default(sql`now()`),
  actorId: text('actor_id').references(() => authUser.id, { onDelete: 'set null' }),
  action: text('action').notNull(),
  targetType: text('target_type').notNull(),
  targetId: text('target_id').notNull(),
  detail: jsonb('detail').notNull().default({}),
}, (t) => [index('audit_log_target_idx').on(t.targetType, t.targetId)]);


/**
 * An adult's export or deletion request (Phase 19, doc 21 §4). A deletion is `scheduled` with its `dueAt`; once done
 * the row loses its user and stays as the record that an erasure happened, nothing more.
 */
export const privacyRequest = pgTable('privacy_request', {
  id: text('id').primaryKey().default(sql`uuidv7()`),
  userId: text('user_id').references(() => authUser.id, { onDelete: 'set null' }),
  kind: text('kind').notNull(),
  status: text('status').notNull(),
  dueAt: timestamp('due_at', { withTimezone: true, mode: 'date' }),
  expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' }),
  completedAt: timestamp('completed_at', { withTimezone: true, mode: 'date' }),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`now()`),
}, (t) => [index('privacy_request_user_idx').on(t.userId), index('privacy_request_status_idx').on(t.status, t.dueAt)]);

/** PostgreSQL `bytea` as a Node Buffer (drizzle 0.45 has no built-in column for it). */
const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => 'bytea' });

/** An export's file (a zip), kept apart from the request so lists stay light; deleted when it expires. */
export const privacyExport = pgTable('privacy_export', {
  requestId: text('request_id').primaryKey().references(() => privacyRequest.id, { onDelete: 'cascade' }),
  file: bytea('file').notNull(),
  size: integer('size').notNull(),
});
