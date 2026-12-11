import { and, eq, isNull, lt, or } from 'drizzle-orm';
import { z } from 'zod';
import type { Db } from '../../db/client';
import { webhookEvent } from '../../db/schema';
import type { Logger } from '../../lib/logger';
import type { Mailer } from '../../auth/auth';
import { HANDLED_EVENTS, parseSubscription, type VerifiedEvent } from './provider';
import { applySubscription, customerOwner, linkCustomer, userById } from './service';

/** A delivery that was received but not finished may be retried by the provider after this long (a crash midway). */
const RETRY_AFTER_MS = 5 * 60_000;

const checkoutSession = z.object({ customer: z.union([z.string(), z.object({ id: z.string() })]).nullable(), client_reference_id: z.string().nullable() });
const invoice = z.object({
  id: z.string(),
  customer: z.union([z.string(), z.object({ id: z.string() })]).nullable(),
  // The subscription's metadata, copied by the provider: names the adult even before the customer is linked.
  parent: z.object({ subscription_details: z.object({ metadata: z.record(z.string(), z.string()).nullable().optional() }).nullable().optional() }).nullable().optional(),
});
const idOf = (c: string | { id: string } | null) => (c === null ? null : typeof c === 'string' ? c : c.id);

export type Outcome = 'processed' | 'duplicate' | 'ignored';

/**
 * One verified provider event (doc 18 §4): recorded by id before anything else, so a second delivery is acknowledged
 * and changes nothing; then applied. A failure leaves it unfinished and answers 500, and the provider delivers again.
 */
export async function handleEvent(o: { db: Db; log: Logger; mailer?: Mailer; origin: string; now: Date }, e: VerifiedEvent): Promise<Outcome> {
  const { db } = o;
  const fresh = await db.insert(webhookEvent).values({ id: e.id, type: e.type }).onConflictDoNothing().returning({ id: webhookEvent.id });
  if (!fresh.length) {
    // Taken over only when an earlier delivery stopped midway long enough ago; otherwise this one is a repeat.
    const stale = await db.update(webhookEvent).set({ receivedAt: o.now })
      .where(and(eq(webhookEvent.id, e.id), isNull(webhookEvent.processedAt), lt(webhookEvent.receivedAt, new Date(o.now.getTime() - RETRY_AFTER_MS))))
      .returning({ id: webhookEvent.id });
    if (!stale.length) return 'duplicate';
  }
  let outcome: Outcome = 'processed';
  if (!(HANDLED_EVENTS as readonly string[]).includes(e.type)) outcome = 'ignored';
  else if (e.type === 'checkout.session.completed') {
    const s = checkoutSession.safeParse(e.object);
    const customer = s.success ? idOf(s.data.customer) : null;
    if (s.success && customer && s.data.client_reference_id) await linkCustomer(db, s.data.client_reference_id, customer);
  } else if (e.type.startsWith('customer.subscription.')) {
    const sub = parseSubscription(e.object);
    if (!sub) { o.log.warn({ event: e.id, type: e.type }, 'billing.subscription_unknown'); outcome = 'ignored'; }
    else {
      const r = await applySubscription(db, sub, e.created);
      if (!r) { o.log.warn({ event: e.id }, 'billing.subscription_without_owner'); outcome = 'ignored'; }
      else if (r.refused) o.log.warn({ event: e.id, state: r.state }, 'billing.transition_refused');
    }
  } else if (e.type === 'invoice.payment_failed') {
    const inv = invoice.safeParse(e.object);
    const customer = inv.success ? idOf(inv.data.customer) : null;
    const owner = (customer ? await customerOwner(db, customer) : null)
      ?? (inv.success ? await userById(db, inv.data.parent?.subscription_details?.metadata?.userId) : null);
    if (owner && o.mailer) {
      await o.mailer.send({ to: owner.email, userId: owner.id, locale: owner.locale, message: { template: 'payment-failed', data: { url: `${o.origin}/cont/abonament` } } });
    }
  }
  await db.update(webhookEvent).set({ processedAt: o.now }).where(or(eq(webhookEvent.id, e.id)));
  return outcome;
}
