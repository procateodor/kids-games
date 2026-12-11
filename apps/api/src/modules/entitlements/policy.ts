import { CAPABILITIES, DEVICE_CAPABILITIES, PLANS, TRIAL, type Capability, type GrantSource, type PlanId } from '@poiana/shared';

/**
 * Entitlement resolution (doc 18 §2), a pure function: the free plan's capabilities, plus those of every grant that is
 * active at `now`; a board keeps only content capabilities; the `plusContent` switch takes content away from
 * everyone. Doc 18 §2's truth table is not in the plan received; `policy.test.ts` holds the one this project uses
 * (D-084).
 */
export interface GrantRow { source: string; plan: string; startsAt: Date; endsAt: Date | null; revokedAt: Date | null; orgName?: string | null }
export interface Resolution {
  plan: PlanId;
  capabilities: Capability[];
  sources: { source: GrantSource; plan: PlanId; endsAt: string | null; orgName: string | null }[];
}

export const isActive = (g: GrantRow, now: Date) =>
  !g.revokedAt && g.startsAt.getTime() <= now.getTime() && (g.endsAt === null || g.endsAt.getTime() > now.getTime());

const known = (plan: string): plan is PlanId => plan in PLANS;
/** Which plan to name when several apply: a school's licence, then an adult's own plan, then staff. A trial names none. */
const RANK: Record<string, number> = { licence: 3, plan: 2, staff: 1 };
const CONTENT: readonly Capability[] = ['content.plus', 'offline.packs'];

export function resolve(o: { grants: GrantRow[]; actor: 'user' | 'device'; plusContent: boolean; now: Date }): Resolution {
  const caps = new Set<Capability>(o.actor === 'user' ? PLANS.free.capabilities : []);
  const active = o.grants.filter((g) => isActive(g, o.now) && known(g.plan) && (g.source in RANK || g.source === 'trial'));
  for (const g of active) for (const c of g.source === 'trial' ? TRIAL.capabilities : PLANS[g.plan as PlanId].capabilities) caps.add(c);
  if (o.actor === 'device') for (const c of [...caps]) if (!DEVICE_CAPABILITIES.includes(c)) caps.delete(c);
  if (!o.plusContent) for (const c of CONTENT) caps.delete(c);
  const named = active.filter((g) => g.source !== 'trial').sort((a, b) => (RANK[b.source] ?? 0) - (RANK[a.source] ?? 0))[0];
  return {
    plan: named ? (named.plan as PlanId) : 'free',
    capabilities: CAPABILITIES.filter((c) => caps.has(c)),
    sources: active.map((g) => ({ source: g.source as GrantSource, plan: g.plan as PlanId, endsAt: g.endsAt?.toISOString() ?? null, orgName: g.orgName ?? null })),
  };
}

/** The token lives as long as the shortest of: the offline allowance, and the end of the grant that gives content. */
export function tokenExpiry(grants: GrantRow[], now: Date, days: number): Date {
  const cap = now.getTime() + days * 86_400_000;
  const active = grants.filter((g) => isActive(g, now));
  // While an open-ended grant is active (or none is), the allowance alone bounds the token; otherwise the latest end does.
  const latest = active.length === 0 || active.some((g) => g.endsAt === null) ? cap : Math.max(...active.map((g) => g.endsAt!.getTime()));
  return new Date(Math.min(cap, latest));
}
