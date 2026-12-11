import { z } from 'zod';

/**
 * Billing (doc 18 §3–§4, §8–§9). Doc 18 is not in the plan received: every value here is a **proposal** (DECISIONS.md
 * D-089). Prices live at the payment provider, found by lookup key, and are mirrored by `GET /billing/plans`; the
 * product's own record of who has paid is the `subscription`, `licence` and `entitlement_grant` tables.
 */
export const BILLING_INTERVALS = ['month', 'year'] as const;
export type BillingInterval = (typeof BILLING_INTERVALS)[number];

/** The plans an adult buys alone. A school's licence is invoiced (doc 18 §8) and has no lookup key. */
export const PAID_PLANS = ['family', 'teacher'] as const;
export type PaidPlan = (typeof PAID_PLANS)[number];

export const LOOKUP_KEYS: Readonly<Record<PaidPlan, Readonly<Record<BillingInterval, string>>>> = {
  family: { month: 'poiana_family_monthly', year: 'poiana_family_yearly' },
  teacher: { month: 'poiana_teacher_monthly', year: 'poiana_teacher_yearly' },
};
export const lookupKeyOf = (key: string): { plan: PaidPlan; interval: BillingInterval } | null => {
  for (const plan of PAID_PLANS) for (const interval of BILLING_INTERVALS) if (LOOKUP_KEYS[plan][interval] === key) return { plan, interval };
  return null;
};

/** After a renewal fails, access continues this long while the provider retries (doc 18 §9, proposal). */
export const GRACE_DAYS = 7;
/** Reminders (doc 18 §9, proposal): before a trial ends, before a licence ends. */
export const TRIAL_REMINDER_DAYS = 3;
export const LICENCE_REMINDER_DAYS = 30;

/** Our subscription states (`modules/billing/state.ts`); the provider's statuses map onto them. */
export const SUBSCRIPTION_STATES = ['pending', 'active', 'canceling', 'past_due', 'ended'] as const;
export type SubscriptionState = (typeof SUBSCRIPTION_STATES)[number];

export const billingPrice = z.object({
  plan: z.enum(PAID_PLANS),
  interval: z.enum(BILLING_INTERVALS),
  lookupKey: z.string(),
  /** In the currency's minor unit, as the provider returns it; null while no price exists at the provider. */
  amount: z.number().int().nullable(),
  currency: z.string().nullable(),
});
export type BillingPrice = z.infer<typeof billingPrice>;

export const billingPlansResponse = z.object({
  /** Whether „Abonează-te” may be offered: the provider is configured and the `checkout` switch is on. */
  checkout: z.boolean(),
  prices: z.array(billingPrice),
});
export type BillingPlansResponse = z.infer<typeof billingPlansResponse>;

export const subscriptionView = z.object({
  plan: z.enum(PAID_PLANS),
  interval: z.enum(BILLING_INTERVALS),
  state: z.enum(SUBSCRIPTION_STATES),
  currentPeriodEnd: z.string(),
  /** Until when the plan's capabilities last: the period's end, later during the grace after a failed renewal. */
  accessUntil: z.string().nullable(),
  /** Whether the provider's portal can be opened for this account. */
  portal: z.boolean(),
});
export type SubscriptionView = z.infer<typeof subscriptionView>;

export const checkoutRequest = z.object({ lookupKey: z.string().min(1).max(80) }).strict();
export const redirectResponse = z.object({ url: z.string() });

export const SCHOOL_ROLES = ['director', 'teacher', 'secretary', 'other'] as const;
export const SCHOOL_REQUEST_STATUSES = ['new', 'in_progress', 'licensed', 'declined'] as const;
export type SchoolRequestStatus = (typeof SCHOOL_REQUEST_STATUSES)[number];

/** „Cere o ofertă pentru școală” (doc 22 §3): what a school tells us; the address is the signed-in adult's own. */
export const schoolRequestInput = z.object({
  school: z.string().trim().min(2).max(120),
  city: z.string().trim().min(2).max(80),
  contactName: z.string().trim().min(2).max(80),
  role: z.enum(SCHOOL_ROLES),
  teachers: z.number().int().min(1).max(500),
  message: z.string().trim().max(1000).default(''),
}).strict();
export type SchoolRequestInput = z.input<typeof schoolRequestInput>;

export const schoolRequestView = z.object({
  id: z.string(), school: z.string(), city: z.string(), contactName: z.string(), email: z.string(), role: z.enum(SCHOOL_ROLES),
  teachers: z.number(), message: z.string(), status: z.enum(SCHOOL_REQUEST_STATUSES), createdAt: z.string(),
});
export type SchoolRequestView = z.infer<typeof schoolRequestView>;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD');

/** A licence created in the back office after the school's invoice (doc 18 §8, doc 22 §10). */
export const licenceInput = z.object({
  orgId: z.string().min(1).max(64),
  startsOn: isoDate,
  endsOn: isoDate,
  /** The invoice or contract number, for staff only. */
  reference: z.string().trim().min(1).max(80),
  requestId: z.string().max(64).optional(),
}).strict().refine((v) => v.endsOn > v.startsOn, { path: ['endsOn'], message: 'after start' });
export const licenceChange = z.object({ endsOn: isoDate.optional(), revoke: z.literal(true).optional() }).strict();

export const licenceView = z.object({
  id: z.string(), orgId: z.string(), orgName: z.string(), startsAt: z.string(), endsAt: z.string(), reference: z.string(),
  revokedAt: z.string().nullable(), createdAt: z.string(),
});
export type LicenceView = z.infer<typeof licenceView>;

/** A grant made by staff by hand (doc 22 §10): a reason is required and goes to the audit log. */
export const manualGrantInput = z.object({
  email: z.email().max(254),
  plan: z.enum(['family', 'teacher']),
  endsOn: isoDate,
  reason: z.string().trim().min(3).max(200),
}).strict();
export const manualGrantView = z.object({
  /** The address masked (Phase 19): revealed one at a time, through the audit log. */
  id: z.string(), userId: z.string().nullable(), email: z.string(), plan: z.string(), startsAt: z.string(), endsAt: z.string().nullable(), revokedAt: z.string().nullable(), note: z.string(),
});
export type ManualGrantView = z.infer<typeof manualGrantView>;
