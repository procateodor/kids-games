import { and, count, desc, eq, inArray, isNull, max, or, sql } from 'drizzle-orm';
import type { ClassPatch, ClassProgress, ClassSummary, ClassesResponse, OrgRoleName } from '@poiana/shared';
import { ORG_ROLES, SYNC_HISTORY_MAX } from '@poiana/shared';
import type { Db } from '../../db/client';
import { classLevelState, member, organization, progressEvent, schoolClass } from '../../db/schema';
import { AppError } from '../../lib/errors';
import { encodeCursor } from '../sync/policy';
import { toAttemptEvent, toLevelState } from '../sync/service';
import { classAccess, mayHaveAnotherActiveClass, type ClassAccess, type ClassActor } from './policy';

export type ClassRow = typeof schoolClass.$inferSelect;
type Tx = Pick<Db, 'select'>;

const asRole = (r: string | undefined): OrgRoleName | null => (ORG_ROLES as readonly string[]).includes(r ?? '') ? r as OrgRoleName : null;

/** The adult's role in a school, or null; read on every request, so a removed member loses access at once. */
export async function roleIn(db: Tx, userId: string, orgId: string | null): Promise<OrgRoleName | null> {
  if (!orgId) return null;
  const [m] = await db.select({ role: member.role }).from(member).where(and(eq(member.organizationId, orgId), eq(member.userId, userId)));
  return asRole(m?.role);
}

export async function accessTo(db: Tx, actor: ClassActor, cls: ClassRow): Promise<ClassAccess> {
  return classAccess(actor, cls, actor.kind === 'user' ? await roleIn(db, actor.userId, cls.orgId) : null);
}

/** A class this actor may use (and, with `manage`, change), or `not_found`: a class one cannot use looks like none. */
export async function usableClass(db: Tx, actor: ClassActor, id: string, o: { manage?: boolean; kind?: 'class' | 'child' } = {}): Promise<ClassRow> {
  const [row] = await db.select().from(schoolClass).where(eq(schoolClass.id, id));
  if (!row || (o.kind && row.kind !== o.kind)) throw new AppError('not_found');
  const access = await accessTo(db, actor, row);
  if (!access.use) throw new AppError('not_found');
  if (o.manage && !access.manage) throw new AppError('auth.forbidden');
  return row;
}

export async function stats(db: Tx, classId: string) {
  const [s] = await db.select({
    completed: sql<number>`count(*) filter (where ${classLevelState.completions} > 0)`.mapWith(Number),
    last: max(classLevelState.lastPlayedAt),
  }).from(classLevelState).where(eq(classLevelState.classId, classId));
  return { levelsCompleted: s?.completed ?? 0, lastActivityAt: s?.last ? new Date(s.last).toISOString() : null };
}

export async function summaries(db: Db, userId: string, rows: ClassRow[]): Promise<ClassSummary[]> {
  const orgIds = [...new Set(rows.map((r) => r.orgId).filter((x): x is string => !!x))];
  const orgs = orgIds.length ? await db.select({ id: organization.id, name: organization.name }).from(organization).where(inArray(organization.id, orgIds)) : [];
  const out: ClassSummary[] = [];
  for (const r of rows) {
    const access = await accessTo(db, { kind: 'user', userId }, r);
    const org = orgs.find((o) => o.id === r.orgId);
    out.push({
      id: r.id, name: r.name, archived: r.archivedAt !== null, createdAt: r.createdAt.toISOString(), ...(await stats(db, r.id)),
      org: org ? { id: org.id, name: org.name } : null, manage: access.manage,
    });
  }
  return out;
}

/** The adult's own classes, then those of the schools they belong to. Child profiles are listed on their own route. */
export async function listClasses(db: Db, userId: string, multiple: boolean): Promise<ClassesResponse> {
  const orgIds = (await db.select({ id: member.organizationId }).from(member).where(eq(member.userId, userId))).map((m) => m.id);
  const rows = await db.select().from(schoolClass).where(and(
    eq(schoolClass.kind, 'class'),
    or(and(eq(schoolClass.ownerId, userId), isNull(schoolClass.orgId)), orgIds.length ? inArray(schoolClass.orgId, orgIds) : sql`false`),
  )).orderBy(schoolClass.createdAt);
  return { classes: await summaries(db, userId, rows), capabilities: { multiple } };
}

/** Active classes of one's own: school classes and child profiles do not count (the school's licence covers its own). */
const activeCount = async (db: Db, userId: string) =>
  (await db.select({ n: count() }).from(schoolClass).where(and(
    eq(schoolClass.ownerId, userId), isNull(schoolClass.archivedAt), isNull(schoolClass.orgId), eq(schoolClass.kind, 'class'),
  )))[0]?.n ?? 0;

/** A class of one's own, or, with `orgId`, a school's class (any member may create one). */
export async function createClass(db: Db, userId: string, name: string, orgId: string | null, multiple: boolean): Promise<ClassSummary> {
  if (orgId) {
    if (!(await roleIn(db, userId, orgId))) throw new AppError('not_found');
  } else if (!mayHaveAnotherActiveClass(await activeCount(db, userId), multiple)) throw new AppError('capability.required');
  const [row] = await db.insert(schoolClass).values({ ownerId: userId, name, orgId }).returning();
  return (await summaries(db, userId, [row!]))[0]!;
}

export async function updateClass(db: Db, userId: string, id: string, patch: ClassPatch, multiple: boolean): Promise<ClassSummary> {
  const row = await usableClass(db, { kind: 'user', userId }, id, { manage: true, kind: 'class' });
  if (patch.archived === false && row.archivedAt !== null && !row.orgId && !mayHaveAnotherActiveClass(await activeCount(db, userId), multiple)) {
    throw new AppError('capability.required');
  }
  const set: Partial<ClassRow> = { updatedAt: new Date() };
  if (patch.name !== undefined) set.name = patch.name;
  if (patch.archived !== undefined) set.archivedAt = patch.archived ? (row.archivedAt ?? new Date()) : null;
  const [updated] = await db.update(schoolClass).set(set).where(eq(schoolClass.id, id)).returning();
  return (await summaries(db, userId, [updated!]))[0]!;
}

/** The first-open snapshot (doc 10 §7.1) and the teacher's view of one class: level states, newest attempts, cursor. */
export async function classProgress(db: Db, actor: ClassActor, id: string): Promise<ClassProgress> {
  return db.transaction(async (tx) => {
    // FOR SHARE waits for a sync that is writing this class, so the cursor covers exactly what is read.
    const [cls] = await tx.select().from(schoolClass).where(eq(schoolClass.id, id)).for('share');
    if (!cls || !(await accessTo(tx, actor, cls)).use) throw new AppError('not_found');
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
