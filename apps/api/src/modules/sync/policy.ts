import type { SyncEvent } from '@poiana/shared';

/**
 * Doc 16 §6 (placeholders, D-074): pure rules of the merge.
 * - An event is identified by the id its device made: storing it twice changes nothing.
 * - An event dated more than a day ahead of the server's clock is refused (`event.future`): a device's clock may be
 *   wrong, but not by that much, and such an event would sort above every real one.
 * - An attempt counts only if it started after the class's newest reset.
 * - Level states are sums, the earliest completion and the latest play over the attempts that count, so the order in
 *   which devices deliver them never matters.
 */
export const FUTURE_TOLERANCE_MS = 24 * 3600 * 1000;

export const isFuture = (e: Pick<SyncEvent, 'occurredAt'>, now: Date) => Date.parse(e.occurredAt) > now.getTime() + FUTURE_TOLERANCE_MS;

export const counts = (occurredAt: Date, resetAt: Date | null) => resetAt === null || occurredAt.getTime() > resetAt.getTime();

/** Opaque to clients: the server's sequence number of the last event the device has seen in this class. */
export const encodeCursor = (seq: number) => `c1.${seq}`;
export function decodeCursor(cursor: string | null): number {
  if (cursor === null) return 0;
  const m = /^c1\.(\d{1,15})$/.exec(cursor);
  return m ? Number(m[1]) : 0;
}
