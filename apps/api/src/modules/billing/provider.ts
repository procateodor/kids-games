import Stripe from 'stripe';
import { z } from 'zod';
import { lookupKeyOf, type BillingInterval, type PaidPlan } from '@poiana/shared';
import { PROVIDER_STATUSES, type ProviderStatus } from './state';

/**
 * The payment provider behind one small interface (doc 18 §3: the fallback provider would implement the same). Only
 * hosted pages are used: the product never sees a card (doc 13 Phase 18 §3). The secret key stays in this module.
 */
export interface ProviderPrice { lookupKey: string; amount: number | null; currency: string | null; priceId: string }
export interface BillingProvider {
  prices(lookupKeys: string[]): Promise<ProviderPrice[]>;
  createCustomer(o: { userId: string; email: string; name: string }): Promise<string>;
  checkout(o: { customerId: string; priceId: string; userId: string; locale: 'ro' | 'en'; successUrl: string; cancelUrl: string }): Promise<string>;
  portal(o: { customerId: string; returnUrl: string; locale: 'ro' | 'en' }): Promise<string>;
  subscription(id: string): Promise<ProviderSubscription | null>;
}

/** What we read from the provider's subscription object; everything else in it is ignored. */
export interface ProviderSubscription {
  id: string; customerId: string; userId: string | null; status: ProviderStatus; cancelAtPeriodEnd: boolean;
  currentPeriodEnd: Date; endedAt: Date | null; plan: PaidPlan; interval: BillingInterval;
}

const seconds = z.number().int().nonnegative();
const subscriptionObject = z.object({
  id: z.string().min(1),
  object: z.literal('subscription'),
  status: z.enum(PROVIDER_STATUSES),
  cancel_at_period_end: z.boolean(),
  ended_at: seconds.nullable().optional(),
  current_period_end: seconds.optional(),   // older API versions
  customer: z.union([z.string(), z.object({ id: z.string() })]),
  metadata: z.record(z.string(), z.string()).nullable().optional(),
  items: z.object({ data: z.array(z.object({ current_period_end: seconds.optional(), price: z.object({ lookup_key: z.string().nullable() }) })).min(1) }),
});

/** The provider's subscription object, or null when it is not one of ours (an unknown price, a missing period). */
export function parseSubscription(raw: unknown): ProviderSubscription | null {
  const p = subscriptionObject.safeParse(raw);
  if (!p.success) return null;
  const s = p.data;
  const item = s.items.data[0]!;
  const key = item.price.lookup_key ? lookupKeyOf(item.price.lookup_key) : null;
  const end = item.current_period_end ?? s.current_period_end;
  if (!key || end === undefined) return null;
  return {
    id: s.id, customerId: typeof s.customer === 'string' ? s.customer : s.customer.id, userId: s.metadata?.userId ?? null,
    status: s.status, cancelAtPeriodEnd: s.cancel_at_period_end, currentPeriodEnd: new Date(end * 1000),
    endedAt: s.ended_at ? new Date(s.ended_at * 1000) : null, ...key,
  };
}

/** The events we act on (doc 18 §4); every other type is acknowledged and recorded only. */
export const HANDLED_EVENTS = [
  'checkout.session.completed',
  'customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted',
  'customer.subscription.paused', 'customer.subscription.resumed',
  'invoice.payment_failed',
] as const;

export interface VerifiedEvent { id: string; type: string; created: Date; object: unknown }

export class SignatureError extends Error {}

/** Checks the provider's signature on the raw body (doc 18 §4); a forged, unsigned or stale event is refused. */
export async function verifyEvent(raw: string, signature: string | undefined, secret: string): Promise<VerifiedEvent> {
  if (!signature) throw new SignatureError('unsigned');
  let e: Stripe.Event;
  try { e = await Stripe.webhooks.constructEventAsync(raw, signature, secret); } catch { throw new SignatureError('invalid'); }
  return { id: e.id, type: e.type, created: new Date(e.created * 1000), object: e.data.object };
}

export function stripeProvider(secretKey: string): BillingProvider {
  const stripe = new Stripe(secretKey, { maxNetworkRetries: 2, timeout: 10_000, appInfo: { name: 'poiana' } });
  return {
    async prices(lookupKeys) {
      const r = await stripe.prices.list({ lookup_keys: lookupKeys, active: true, limit: 20 });
      return r.data.filter((p) => p.lookup_key).map((p) => ({ lookupKey: p.lookup_key!, amount: p.unit_amount, currency: p.currency, priceId: p.id }));
    },
    async createCustomer(o) {
      const c = await stripe.customers.create({ email: o.email, name: o.name, metadata: { userId: o.userId } }, { idempotencyKey: `customer-${o.userId}` });
      return c.id;
    },
    async checkout(o) {
      const s = await stripe.checkout.sessions.create({
        mode: 'subscription', customer: o.customerId, client_reference_id: o.userId, locale: o.locale,
        line_items: [{ price: o.priceId, quantity: 1 }],
        subscription_data: { metadata: { userId: o.userId } },
        success_url: o.successUrl, cancel_url: o.cancelUrl,
      });
      if (!s.url) throw new Error('checkout without a url');
      return s.url;
    },
    async portal(o) {
      return (await stripe.billingPortal.sessions.create({ customer: o.customerId, return_url: o.returnUrl, locale: o.locale })).url;
    },
    async subscription(id) {
      try { return parseSubscription(await stripe.subscriptions.retrieve(id)); } catch (e) {
        if (e instanceof Stripe.errors.StripeInvalidRequestError && e.statusCode === 404) return null;
        throw e;
      }
    },
  };
}
