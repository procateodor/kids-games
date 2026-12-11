import { z } from 'zod';

/**
 * Progress sync (doc 13 Phase 15, doc 10 §7). Devices send append-only events with ids they made; the server merges
 * them by rules that do not depend on order (sums, earliest and latest dates), so any interleaving gives the same
 * state. Doc 16 §6 was not available: limits, codes and the cursor are placeholders (DECISIONS.md D-074).
 */
export const SYNC_MAX_EVENTS = 200;
/** Attempts a class keeps in the snapshot and on each device (doc 10 §5.2). */
export const SYNC_HISTORY_MAX = 500;
/** Changes in one answer; `more: true` asks the client to sync again. */
export const SYNC_MAX_CHANGES = 500;

const id = z.uuid();
const count = z.number().int().min(0).max(100_000);
const levelId = z.string().regex(/^[a-z]{2,8}-\d{2}$/);
const gameId = z.string().regex(/^[a-z0-9-]{1,60}$/);

export const attemptEvent = z.strictObject({
  type: z.enum(['attempt.completed', 'attempt.abandoned']),
  id, levelId, gameId,
  occurredAt: z.iso.datetime(),
  durationMs: z.number().int().min(0).max(24 * 3600 * 1000),
  moves: count, runs: count, retries: count, hintsShown: count, restarts: count,
});
export type AttemptEvent = z.infer<typeof attemptEvent>;

/** „Șterge progresul” for a synced class (doc 10 §7.1): every attempt that started at or before `occurredAt` stops counting. */
export const resetEvent = z.strictObject({ type: z.literal('progress.reset'), id, occurredAt: z.iso.datetime() });
export type ResetEvent = z.infer<typeof resetEvent>;

export const syncEvent = z.discriminatedUnion('type', [attemptEvent, resetEvent]);
export type SyncEvent = z.infer<typeof syncEvent>;

/** `POST /api/v1/sync`. The cursor is opaque: sent back exactly as received, `null` before the first snapshot. */
export const syncRequest = z.strictObject({
  classId: id,
  cursor: z.string().max(64).nullable(),
  events: z.array(syncEvent).max(SYNC_MAX_EVENTS),
});
export type SyncRequest = z.infer<typeof syncRequest>;

export const SYNC_REJECTIONS = ['event.future', 'event.conflict', 'event.refused'] as const;

export const syncResponse = z.strictObject({
  /** Ids stored now or already held: either way the device may drop them from its outbox. */
  accepted: z.array(z.string()),
  /** Ids the server will never accept, with why; the device drops them too. */
  rejected: z.array(z.strictObject({ id: z.string(), code: z.enum(SYNC_REJECTIONS) })),
  cursor: z.string(),
  /** Events from other devices since the cursor, oldest first, without the ones of this request. */
  changes: z.array(syncEvent),
  /** The class's newest reset; attempts that started at or before it do not count. */
  resetAt: z.iso.datetime().nullable(),
  /** More changes are waiting: sync again at once. */
  more: z.boolean(),
  /** The server holds less than this device has seen (restored from a backup): send the local history again. */
  resend: z.boolean(),
});
export type SyncResponse = z.infer<typeof syncResponse>;

export const levelState = z.strictObject({
  levelId, gameId,
  completions: count,
  firstCompletedAt: z.iso.datetime().nullable(),
  lastPlayedAt: z.iso.datetime(),
  totals: z.strictObject({ attempts: count, retries: count, hintsShown: count, abandons: count, durationMs: z.number().int().min(0) }),
});
export type LevelState = z.infer<typeof levelState>;

/** `GET /api/v1/classes/:id/progress`: the first-open snapshot, and the teacher's progress view. */
export const classProgress = z.strictObject({
  classId: id,
  name: z.string(),
  levels: z.array(levelState),
  /** The newest attempts, newest first, at most SYNC_HISTORY_MAX. */
  history: z.array(attemptEvent),
  resetAt: z.iso.datetime().nullable(),
  cursor: z.string(),
});
export type ClassProgress = z.infer<typeof classProgress>;
