import type { AttemptEvent, SyncEvent } from '@poiana/shared';
import type { AttemptRecord } from '../progress/types';

/** One entry of `poiana.outbox.v1`: the event exactly as it will be sent (doc 10 §7.2). */
export interface OutboxEntry { classId: string; event: SyncEvent }

/** `poiana.sync.v1`: the last cursor per synced class, opaque text. */
export type SyncCursors = Record<string, string>;

export function toSyncEvent(r: AttemptRecord): AttemptEvent {
  return {
    type: r.outcome === 'completed' ? 'attempt.completed' : 'attempt.abandoned',
    id: r.id, levelId: r.levelId, gameId: r.gameId, occurredAt: r.startedAt, durationMs: r.durationMs,
    moves: r.moves, runs: r.runs, retries: r.retries, hintsShown: r.hintsShown, restarts: r.restarts,
  };
}

/** `null` for `progress.reset`: a reset reaches the store as the answer's `resetAt`, not as an attempt. */
export function fromSyncEvent(e: SyncEvent): AttemptRecord | null {
  if (e.type === 'progress.reset') return null;
  return {
    id: e.id, levelId: e.levelId, gameId: e.gameId, startedAt: e.occurredAt, durationMs: e.durationMs,
    outcome: e.type === 'attempt.completed' ? 'completed' : 'abandoned',
    moves: e.moves, runs: e.runs, retries: e.retries, hintsShown: e.hintsShown, restarts: e.restarts,
  };
}

export const fromSyncEvents = (events: readonly SyncEvent[]): AttemptRecord[] =>
  events.map(fromSyncEvent).filter((r): r is AttemptRecord => r !== null);
