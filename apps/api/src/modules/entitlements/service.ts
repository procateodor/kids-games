import { and, eq, inArray, isNull } from 'drizzle-orm';
import { ENTITLEMENT_TOKEN_DAYS, PLANS, TRIAL, type Capability, type EntitlementsResponse } from '@poiana/shared';
import type { ClassActor } from '../classes/policy';
import type { Db } from '../../db/client';
import { member, organization, user } from '../../db/auth-schema';
import { entitlementGrant, schoolClass } from '../../db/schema';
import { AppError } from '../../lib/errors';
import type { Signer } from '../../lib/crypto';
import { resolve, tokenExpiry, type GrantRow, type Resolution } from './policy';

/** An adult's own grants and those of the schools they belong to. */
async function userGrants(db: Db, userId: string): Promise<GrantRow[]> {
  const own = await db.select().from(entitlementGrant).where(eq(entitlementGrant.userId, userId));
  const orgs = await db.select({ orgId: member.organizationId }).from(member).where(eq(member.userId, userId));
  return [...own, ...await orgGrants(db, orgs.map((o) => o.orgId))];
}

async function orgGrants(db: Db, orgIds: string[]): Promise<GrantRow[]> {
  if (!orgIds.length) return [];
  return db.select({ source: entitlementGrant.source, plan: entitlementGrant.plan, startsAt: entitlementGrant.startsAt, endsAt: entitlementGrant.endsAt,
    revokedAt: entitlementGrant.revokedAt, orgName: organization.name })
    .from(entitlementGrant).innerJoin(organization, eq(organization.id, entitlementGrant.orgId)).where(inArray(entitlementGrant.orgId, orgIds));
}

/** A board has what its class has: a school's licence for a school class, the teacher's own for theirs (doc 17 §7). */
async function grantsOf(db: Db, actor: ClassActor): Promise<GrantRow[]> {
  if (actor.kind === 'user') return userGrants(db, actor.userId);
  const [cls] = await db.select({ ownerId: schoolClass.ownerId, orgId: schoolClass.orgId }).from(schoolClass).where(eq(schoolClass.id, actor.classId));
  if (!cls) return [];
  return cls.orgId ? orgGrants(db, [cls.orgId]) : userGrants(db, cls.ownerId);
}

export async function resolutionFor(db: Db, actor: ClassActor, plusContent: boolean, now: Date): Promise<{ resolution: Resolution; grants: GrantRow[] }> {
  const grants = await grantsOf(db, actor);
  return { resolution: resolve({ grants, actor: actor.kind, plusContent, now }), grants };
}

/** One capability of an adult (classes and children ask this instead of Phase 15's constants). */
export async function hasCapability(db: Db, userId: string, cap: Capability, plusContent: boolean, now: Date): Promise<boolean> {
  return (await resolutionFor(db, { kind: 'user', userId }, plusContent, now)).resolution.capabilities.includes(cap);
}

export async function trialUsed(db: Db, userId: string): Promise<{ used: boolean; endsAt: Date | null }> {
  const [t] = await db.select({ endsAt: entitlementGrant.endsAt }).from(entitlementGrant).where(and(eq(entitlementGrant.userId, userId), eq(entitlementGrant.source, 'trial')));
  return { used: !!t, endsAt: t?.endsAt ?? null };
}

export async function entitlementsFor(o: { db: Db; signer: Signer; actor: ClassActor; flags: { plusContent: boolean; trial: boolean }; now: Date }): Promise<EntitlementsResponse> {
  const { resolution, grants } = await resolutionFor(o.db, o.actor, o.flags.plusContent, o.now);
  let trial: EntitlementsResponse['trial'] = { available: false, endsAt: null };
  if (o.actor.kind === 'user') {
    const t = await trialUsed(o.db, o.actor.userId);
    const [u] = await o.db.select({ verified: user.emailVerified }).from(user).where(eq(user.id, o.actor.userId));
    trial = { available: o.flags.trial && !t.used && !!u?.verified, endsAt: t.endsAt?.toISOString() ?? null };
  }
  const expiresAt = tokenExpiry(grants, o.now, ENTITLEMENT_TOKEN_DAYS);
  const sub = o.actor.kind === 'user' ? `u:${o.actor.userId}` : `d:${o.actor.deviceId}`;
  const token = await o.signer.sign({ sub, cap: resolution.capabilities, plan: resolution.plan }, expiresAt, o.now);
  return { ...resolution, trial, token, expiresAt: expiresAt.toISOString() };
}

/** Doc 18 §9 (proposal): once per account, for a verified adult, while the `trial` switch is on. */
export async function startTrial(db: Db, userId: string, now: Date): Promise<void> {
  if ((await trialUsed(db, userId)).used) throw new AppError('limit.reached');
  const endsAt = new Date(now.getTime() + TRIAL.days * 86_400_000);
  // The plan column names the trial's display plan only; its capabilities are TRIAL's (policy.ts).
  const made = await db.insert(entitlementGrant).values({ userId, source: 'trial', plan: PLANS.family.id, startsAt: now, endsAt }).onConflictDoNothing().returning({ id: entitlementGrant.id });
  if (!made.length) throw new AppError('limit.reached');   // a second request raced the first
}

/** Ends a user's grants of one source (staff tools and tests; Phase 18 ends plans from the provider's events). */
export async function revokeGrants(db: Db, userId: string, source: string, now: Date) {
  await db.update(entitlementGrant).set({ revokedAt: now }).where(and(eq(entitlementGrant.userId, userId), eq(entitlementGrant.source, source), isNull(entitlementGrant.revokedAt)));
}

/** The same, for a route: reads the switches and the clock from the route's dependencies. */
export const capable = (deps: { db: Db; switches: { current(): { plusContent: boolean } }; now(): Date }, userId: string, cap: Capability) =>
  hasCapability(deps.db, userId, cap, deps.switches.current().plusContent, deps.now());
