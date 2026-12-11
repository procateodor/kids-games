import { and, asc, eq, gt, inArray, max, notInArray, sql } from 'drizzle-orm';
import type { AttemptEvent, LevelState, SyncEvent, SyncRequest, SyncResponse } from '@poiana/shared';
import { SYNC_MAX_CHANGES } from '@poiana/shared';
import type { Db } from '../../db/client';
import { classLevelState, progressEvent, schoolClass } from '../../db/schema';
import { AppError } from '../../lib/errors';
import type { ClassActor } from '../classes/policy';
import { accessTo } from '../classes/service';
import { decodeCursor, encodeCursor, isFuture } from './policy';

export { encodeCursor } from './policy';

type EventRow = typeof progressEvent.$inferSelect;
type StateRow = typeof classLevelState.$inferSelect;
type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

export function toAttemptEvent(r: EventRow): AttemptEvent {
  return {
    type: r.type as AttemptEvent['type'], id: r.id, levelId: r.levelId!, gameId: r.gameId!, occurredAt: r.occurredAt.toISOString(),
    durationMs: r.durationMs, moves: r.moves, runs: r.runs, retries: r.retries, hintsShown: r.hintsShown, restarts: r.restarts,
  };
}
export const toSyncEvent = (r: EventRow): SyncEvent =>
  r.type === 'progress.reset' ? { type: 'progress.reset', id: r.id, occurredAt: r.occurredAt.toISOString() } : toAttemptEvent(r);

export function toLevelState(r: StateRow): LevelState {
  return {
    levelId: r.levelId, gameId: r.gameId, completions: r.completions,
    firstCompletedAt: r.firstCompletedAt ? new Date(r.firstCompletedAt).toISOString() : null,
    lastPlayedAt: new Date(r.lastPlayedAt).toISOString(),
    totals: { attempts: r.attempts, retries: r.retries, hintsShown: r.hintsShown, abandons: r.abandons, durationMs: Number(r.durationMs) },
  };
}

/**
 * Recomputes the states of some levels (or all) of a class from the events that count. One aggregate over a set of
 * events: whatever order they arrived in, the result is the same (doc 13 Phase 15 §12). A play's time is its end,
 * start plus duration, as on the device (doc 10 §5.3).
 */
async function rebuild(tx: Tx, classId: string, resetAt: Date | null, levels: string[] | 'all') {
  const scope = levels === 'all' ? sql`true` : inArray(classLevelState.levelId, levels);
  await tx.delete(classLevelState).where(and(eq(classLevelState.classId, classId), scope));
  if (levels !== 'all' && levels.length === 0) return;
  const end = sql`${progressEvent.occurredAt} + ${progressEvent.durationMs} * interval '1 millisecond'`;
  const completed = sql`${progressEvent.type} = 'attempt.completed'`;
  await tx.execute(sql`
    insert into ${classLevelState} (class_id, level_id, game_id, completions, first_completed_at, last_played_at,
      attempts, retries, hints_shown, abandons, duration_ms)
    select ${progressEvent.classId}, ${progressEvent.levelId}, min(${progressEvent.gameId}),
      count(*) filter (where ${completed}), min(${end}) filter (where ${completed}), max(${end}),
      count(*), sum(${progressEvent.retries}), sum(${progressEvent.hintsShown}),
      count(*) filter (where ${progressEvent.type} = 'attempt.abandoned'), sum(${progressEvent.durationMs})
    from ${progressEvent}
    where ${progressEvent.classId} = ${classId} and ${progressEvent.type} like 'attempt.%'
      ${resetAt ? sql`and ${progressEvent.occurredAt} > ${resetAt}` : sql``}
      ${levels === 'all' ? sql`` : sql`and ${inArray(progressEvent.levelId, levels)}`}
    group by ${progressEvent.classId}, ${progressEvent.levelId}`);
}

/** `POST /api/v1/sync` for the class's owner (doc 10 §7.2). Writes and reads under the class's row lock. */
export async function sync(db: Db, actor: ClassActor, req: SyncRequest, now: Date): Promise<SyncResponse> {
  return db.transaction(async (tx) => {
    const [cls] = await tx.select().from(schoolClass).where(eq(schoolClass.id, req.classId)).for('update');
    const access = cls ? await accessTo(tx, actor, cls) : null;
    if (!cls || !access?.use) throw new AppError('not_found');

    const accepted: string[] = [];
    const rejected: SyncResponse['rejected'] = [];
    const fresh = req.events.filter((e) => {
      if (isFuture(e, now)) { rejected.push({ id: e.id, code: 'event.future' }); return false; }
      // A reset needs an adult who manages the class: never a paired board (doc 16 §6.6), nor a school's teacher.
      if (e.type === 'progress.reset' && !access.manage) { rejected.push({ id: e.id, code: 'event.refused' }); return false; }
      return true;
    });
    const unique = [...new Map(fresh.map((e) => [e.id, e])).values()];
    // Ids already stored: a repeat in this class is acknowledged; the same id in another class is refused.
    const known = unique.length ? await tx.select({ id: progressEvent.id, classId: progressEvent.classId }).from(progressEvent).where(inArray(progressEvent.id, unique.map((e) => e.id))) : [];
    const knownIn = new Map(known.map((k) => [k.id, k.classId]));
    const toInsert = unique.filter((e) => {
      const owner = knownIn.get(e.id);
      if (owner === undefined) return true;
      if (owner === cls.id) accepted.push(e.id); else rejected.push({ id: e.id, code: 'event.conflict' });
      return false;
    });

    let resetAt = cls.resetAt;
    if (toInsert.length) {
      await tx.insert(progressEvent).values(toInsert.map((e) => e.type === 'progress.reset'
        ? { id: e.id, classId: cls.id, type: e.type, occurredAt: new Date(e.occurredAt) }
        : { id: e.id, classId: cls.id, type: e.type, levelId: e.levelId, gameId: e.gameId, occurredAt: new Date(e.occurredAt),
            durationMs: e.durationMs, moves: e.moves, runs: e.runs, retries: e.retries, hintsShown: e.hintsShown, restarts: e.restarts }))
        .onConflictDoNothing();
      accepted.push(...toInsert.map((e) => e.id));
      const resets = toInsert.filter((e) => e.type === 'progress.reset').map((e) => new Date(e.occurredAt));
      const newest = resets.reduce<Date | null>((a, b) => (a && a > b ? a : b), resetAt);
      if (newest && (!resetAt || newest > resetAt)) {
        resetAt = newest;
        await tx.update(schoolClass).set({ resetAt, updatedAt: now }).where(eq(schoolClass.id, cls.id));
        await rebuild(tx, cls.id, resetAt, 'all');
      } else {
        const levels = [...new Set(toInsert.flatMap((e) => (e.type === 'progress.reset' ? [] : [e.levelId])))];
        await rebuild(tx, cls.id, resetAt, levels);
      }
    }

    const [top] = await tx.select({ seq: max(progressEvent.seq) }).from(progressEvent).where(eq(progressEvent.classId, cls.id));
    const maxSeq = Number(top?.seq ?? 0);
    const seen = decodeCursor(req.cursor);
    const resend = seen > maxSeq;                       // the device has seen more than the server holds: a restore
    const since = resend ? 0 : seen;
    const mine = req.events.map((e) => e.id);
    const rows = await tx.select().from(progressEvent)
      .where(and(eq(progressEvent.classId, cls.id), gt(progressEvent.seq, since), mine.length ? notInArray(progressEvent.id, mine) : sql`true`))
      .orderBy(asc(progressEvent.seq)).limit(SYNC_MAX_CHANGES + 1);
    const more = rows.length > SYNC_MAX_CHANGES;
    const changes = rows.slice(0, SYNC_MAX_CHANGES);
    return {
      accepted, rejected,
      cursor: encodeCursor(more ? changes.at(-1)!.seq : maxSeq),
      changes: changes.map(toSyncEvent),
      resetAt: resetAt?.toISOString() ?? null,
      more, resend,
    };
  });
}
