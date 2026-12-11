import { and, count, eq } from 'drizzle-orm';
import type { ChildCreate, ChildSummary, ChildrenResponse } from '@poiana/shared';
import { AGE_BANDS, AVATARS } from '@poiana/shared';
import type { Db } from '../../db/client';
import { schoolClass } from '../../db/schema';
import { AppError } from '../../lib/errors';
import { CAPABILITIES } from '../classes/policy';
import { stats, usableClass, type ClassRow } from '../classes/service';
import { mayAddChild } from './policy';

const asAvatar = (v: string | null) => (AVATARS as readonly string[]).includes(v ?? '') ? v as ChildSummary['avatar'] : AVATARS[0];
const asBand = (v: string | null) => (AGE_BANDS as readonly string[]).includes(v ?? '') ? v as ChildSummary['ageBand'] : AGE_BANDS[0];

async function summary(db: Db, r: ClassRow): Promise<ChildSummary> {
  return { id: r.id, nickname: r.name, avatar: asAvatar(r.avatar), ageBand: asBand(r.ageBand), ...(await stats(db, r.id)) };
}

const mine = (userId: string) => and(eq(schoolClass.ownerId, userId), eq(schoolClass.kind, 'child'));

export async function listChildren(db: Db, userId: string): Promise<ChildrenResponse> {
  const rows = await db.select().from(schoolClass).where(mine(userId)).orderBy(schoolClass.createdAt);
  return { children: await Promise.all(rows.map((r) => summary(db, r))), capabilities: { profiles: CAPABILITIES['profiles.children'] } };
}

export async function createChild(db: Db, userId: string, c: ChildCreate): Promise<ChildSummary> {
  const [n] = await db.select({ n: count() }).from(schoolClass).where(mine(userId));
  const refusal = mayAddChild(n?.n ?? 0);
  if (refusal) throw new AppError(refusal);
  const [row] = await db.insert(schoolClass).values({ ownerId: userId, kind: 'child', name: c.nickname, avatar: c.avatar, ageBand: c.ageBand }).returning();
  return summary(db, row!);
}

export async function updateChild(db: Db, userId: string, id: string, p: Partial<ChildCreate>): Promise<ChildSummary> {
  await usableClass(db, { kind: 'user', userId }, id, { manage: true, kind: 'child' });
  const [row] = await db.update(schoolClass).set({
    ...(p.nickname !== undefined ? { name: p.nickname } : {}), ...(p.avatar ? { avatar: p.avatar } : {}), ...(p.ageBand ? { ageBand: p.ageBand } : {}),
    updatedAt: new Date(),
  }).where(eq(schoolClass.id, id)).returning();
  return summary(db, row!);
}

/** Deleting a profile deletes its progress and any board paired to it (cascade). */
export async function deleteChild(db: Db, userId: string, id: string): Promise<void> {
  await usableClass(db, { kind: 'user', userId }, id, { manage: true, kind: 'child' });
  await db.delete(schoolClass).where(eq(schoolClass.id, id));
}
