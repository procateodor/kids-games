import { and, count, desc, eq, isNull, max, sql } from 'drizzle-orm';
import type { ClassPatch, ClassProgress, ClassSummary, ClassesResponse } from '@poiana/shared';
import { SYNC_HISTORY_MAX } from '@poiana/shared';
import type { Db } from '../../db/client';
import { classLevelState, progressEvent, schoolClass } from '../../db/schema';
import { AppError } from '../../lib/errors';
import { encodeCursor } from '../sync/policy';
import { toAttemptEvent, toLevelState } from '../sync/service';
import { CAPABILITIES, mayHaveAnotherActiveClass, ownsClass } from './policy';

type ClassRow = typeof schoolClass.$inferSelect;

/** The adult's own class, or `not_found` for every other id: another teacher's class looks like none. */
export async function ownedClass(db: Db, userId: string, id: string): Promise<ClassRow> {
  const row = await db.query.schoolClass.findFirst({ where: eq(schoolClass.id, id) });
  if (!row || !ownsClass({ userId }, row)) throw new AppError('not_found');
  return row;
}

async function summaries(db: Db, rows: ClassRow[]): Promise<ClassSummary[]> {
  const out: ClassSummary[] = [];
  for (const r of rows) {
    const [stats] = await db.select({
      completed: sql<number>`count(*) filter (where ${classLevelState.completions} > 0)`.mapWith(Number),
      last: max(classLevelState.lastPlayedAt),
    }).from(classLevelState).where(eq(classLevelState.classId, r.id));
    out.push({
      id: r.id, name: r.name, archived: r.archivedAt !== null, createdAt: r.createdAt.toISOString(),
      levelsCompleted: stats?.completed ?? 0, lastActivityAt: stats?.last ? new Date(stats.last).toISOString() : null,
    });
  }
  return out;
}

export async function listClasses(db: Db, userId: string): Promise<ClassesResponse> {
  const rows = await db.select().from(schoolClass).where(eq(schoolClass.ownerId, userId)).orderBy(schoolClass.createdAt);
  return { classes: await summaries(db, rows), capabilities: { multiple: CAPABILITIES['classes.multiple'] } };
}

const activeCount = async (db: Db, userId: string) =>
  (await db.select({ n: count() }).from(schoolClass).where(and(eq(schoolClass.ownerId, userId), isNull(schoolClass.archivedAt))))[0]?.n ?? 0;

export async function createClass(db: Db, userId: string, name: string): Promise<ClassSummary> {
  if (!mayHaveAnotherActiveClass(await activeCount(db, userId))) throw new AppError('capability.required');
  const [row] = await db.insert(schoolClass).values({ ownerId: userId, name }).returning();
  return (await summaries(db, [row!]))[0]!;
}

export async function updateClass(db: Db, userId: string, id: string, patch: ClassPatch): Promise<ClassSummary> {
  const row = await ownedClass(db, userId, id);
  if (patch.archived === false && row.archivedAt !== null && !mayHaveAnotherActiveClass(await activeCount(db, userId))) {
    throw new AppError('capability.required');
  }
  const set: Partial<ClassRow> = { updatedAt: new Date() };
  if (patch.name !== undefined) set.name = patch.name;
  if (patch.archived !== undefined) set.archivedAt = patch.archived ? (row.archivedAt ?? new Date()) : null;
  const [updated] = await db.update(schoolClass).set(set).where(eq(schoolClass.id, id)).returning();
  return (await summaries(db, [updated!]))[0]!;
}

/** The first-open snapshot (doc 10 §7.1) and the teacher's view of one class: level states, newest attempts, cursor. */
export async function classProgress(db: Db, userId: string, id: string): Promise<ClassProgress> {
  return db.transaction(async (tx) => {
    // FOR SHARE waits for a sync that is writing this class, so the cursor covers exactly what is read.
    const [cls] = await tx.select().from(schoolClass).where(eq(schoolClass.id, id)).for('share');
    if (!cls || !ownsClass({ userId }, cls)) throw new AppError('not_found');
    const levels = await tx.select().from(classLevelState).where(eq(classLevelState.classId, id)).orderBy(classLevelState.levelId);
    const history = await tx.select().from(progressEvent)
      .where(and(eq(progressEvent.classId, id), sql`${progressEvent.type} like 'attempt.%'`,
        cls.resetAt ? sql`${progressEvent.occurredAt} > ${cls.resetAt}` : sql`true`))
      .orderBy(desc(progressEvent.occurredAt), desc(progressEvent.id)).limit(SYNC_HISTORY_MAX);
    const [top] = await tx.select({ seq: max(progressEvent.seq) }).from(progressEvent).where(eq(progressEvent.classId, id));
    return {
      classId: id, name: cls.name,
      levels: levels.map(toLevelState),
      history: history.map(toAttemptEvent),
      resetAt: cls.resetAt?.toISOString() ?? null,
      cursor: encodeCursor(Number(top?.seq ?? 0)),
    };
  });
}
