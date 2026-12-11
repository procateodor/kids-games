/**
 * Plans and capabilities (doc 18 §1). Doc 18 is not in the plan received, so every value below is a **proposal**
 * waiting for the product owner (DECISIONS.md D-084): code checks capabilities, never plan names, so changing a plan's
 * contents changes no code. Prices are not decided: `PRICE_TBD` until Phase 18.
 */
export const CAPABILITIES = ['content.plus', 'classes.multiple', 'profiles.children', 'offline.packs'] as const;
export type Capability = (typeof CAPABILITIES)[number];

export const PLAN_IDS = ['free', 'family', 'teacher', 'school'] as const;
export type PlanId = (typeof PLAN_IDS)[number];

export const PRICE_TBD = 'PRICE_TBD' as const;

export interface Plan {
  id: PlanId;
  capabilities: readonly Capability[];
  /** `true` while the product owner has not confirmed the plan (doc 13 Phase 17 §5.1). */
  proposal: boolean;
  /** Bought by a school for its members (Phase 18), not by one adult. */
  licence: boolean;
  price: typeof PRICE_TBD;
}

export const PLANS: Readonly<Record<PlanId, Plan>> = {
  free: { id: 'free', capabilities: ['profiles.children'], proposal: true, licence: false, price: PRICE_TBD },
  family: { id: 'family', capabilities: ['content.plus', 'profiles.children', 'offline.packs'], proposal: true, licence: false, price: PRICE_TBD },
  teacher: { id: 'teacher', capabilities: ['content.plus', 'classes.multiple', 'offline.packs'], proposal: true, licence: false, price: PRICE_TBD },
  school: { id: 'school', capabilities: ['content.plus', 'classes.multiple', 'offline.packs'], proposal: true, licence: true, price: PRICE_TBD },
};

/** The trial (doc 18 §9, proposal): once per account, everything a paid plan gives, for 14 days. */
export const TRIAL = { days: 14, capabilities: ['content.plus', 'classes.multiple', 'profiles.children', 'offline.packs'] as readonly Capability[] };

/** What a classroom board may be given (doc 17 §7): content only, never what manages an account. */
export const DEVICE_CAPABILITIES: readonly Capability[] = ['content.plus', 'offline.packs'];

/** How long a signed statement of entitlements is accepted offline (doc 18 §5, proposal). */
export const ENTITLEMENT_TOKEN_DAYS = 7;
export const ENTITLEMENT_ISSUER = 'poiana';
export const ENTITLEMENT_AUDIENCE = 'poiana-app';
