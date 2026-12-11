import { and, asc, desc, eq, gt, ilike, inArray, isNull, lte, ne, sql } from 'drizzle-orm';
import {
  LICENCE_REMINDER_DAYS, LOOKUP_KEYS, PAID_PLANS, BILLING_INTERVALS, TRIAL_REMINDER_DAYS, lookupKeyOf,
  type BillingPlansResponse, type LicenceView, type ManualGrantView, type SchoolRequestStatus, type SchoolRequestView,
  type SubscriptionState, type SubscriptionView,
} from '@poiana/shared';
import type { EmailMessage, Locale } from '@poiana/emails';
import type { Db } from '../../db/client';
import { member, organization, user } from '../../db/auth-schema';
import { auditLog, billingCustomer, entitlementGrant, licence, reminderSent, schoolRequest, subscription } from '../../db/schema';
import { AppError } from '../../lib/errors';
import type { Mailer } from '../../auth/auth';
import type { BillingProvider, ProviderSubscription } from './provider';
import { accessUntil, isNewer, stateOf, transition } from './state';
import { dayEnd, dayStart, LIVE_STATES, PRICE_CACHE_MS } from './policy';

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

// ── Mirrored prices (doc 18 §4) ─────────────────────────────────────────────────────────────────────────────────────

let priceCache: { at: number; prices: Awaited<ReturnType<BillingProvider['prices']>> } | null = null;
export const resetPriceCacheForTests = () => { priceCache = null; };

async function providerPrices(provider: BillingProvider | null, now: Date) {
  if (!provider) return [];
  if (priceCache && now.getTime() - priceCache.at < PRICE_CACHE_MS) return priceCache.prices;
  const keys = PAID_PLANS.flatMap((p) => BILLING_INTERVALS.map((i) => LOOKUP_KEYS[p][i]));
  priceCache = { at: now.getTime(), prices: await provider.prices(keys) };
  return priceCache.prices;
}

/** `GET /billing/plans`: the provider's prices by lookup key, or none while there is no provider or it cannot be reached. */
export async function billingPlans(o: { provider: BillingProvider | null; checkout: boolean; now: Date; onError(e: unknown): void }): Promise<BillingPlansResponse> {
  let prices: Awaited<ReturnType<typeof providerPrices>> = [];
  try { prices = await providerPrices(o.provider, o.now); } catch (e) { o.onError(e); }
  const all = PAID_PLANS.flatMap((plan) => BILLING_INTERVALS.map((interval) => {
    const lookupKey = LOOKUP_KEYS[plan][interval];
    const p = prices.find((x) => x.lookupKey === lookupKey);
    return { plan, interval, lookupKey, amount: p?.amount ?? null, currency: p?.currency ?? null };
  }));
  return { checkout: o.checkout && !!o.provider && all.every((p) => p.amount !== null), prices: all };
}

// ── The record of a subscription (doc 18 §4) ────────────────────────────────────────────────────────────────────────

/** The adult a provider subscription belongs to: from its metadata, or from the customer we created for them. */
async function ownerOf(db: Db | Tx, sub: Pick<ProviderSubscription, 'userId' | 'customerId'>): Promise<string | null> {
  if (sub.userId) {
    const [u] = await db.select({ id: user.id }).from(user).where(eq(user.id, sub.userId));
    if (u) return u.id;
  }
  const [c] = await db.select({ userId: billingCustomer.userId }).from(billingCustomer).where(eq(billingCustomer.customerId, sub.customerId));
  return c?.userId ?? null;
}

export interface Applied { userId: string; state: SubscriptionState; changed: boolean; refused?: boolean }

/**
 * Moves our record with what the provider says, as of `eventAt` (doc 18 §4): an older event changes nothing, a move the
 * state machine does not allow is refused, and the plan's grant follows the state. Run inside one transaction with the
 * row locked, so two deliveries at once cannot interleave.
 */
export async function applySubscription(db: Db, sub: ProviderSubscription, eventAt: Date): Promise<Applied | null> {
  return db.transaction(async (tx) => {
    const userId = await ownerOf(tx, sub);
    if (!userId) return null;
    const [row] = await tx.select().from(subscription).where(eq(subscription.providerSubscriptionId, sub.id)).for('update');
    const next = stateOf(sub.status, sub.cancelAtPeriodEnd);
    if (row && !isNewer(eventAt, next, { eventAt: row.eventAt, state: row.state as SubscriptionState })) {
      // An older event still says since when the plan gave access, if it gave any.
      if (accessUntil(next, sub.currentPeriodEnd, sub.endedAt) !== null && next !== 'ended') await earliestStart(tx, row.id, eventAt);
      return { userId: row.userId, state: row.state as SubscriptionState, changed: false };
    }
    const moved = transition((row?.state as SubscriptionState | undefined) ?? null, next);
    const values = {
      plan: sub.plan, interval: sub.interval, state: moved.state, currentPeriodEnd: sub.currentPeriodEnd,
      endedAt: moved.state === 'ended' ? (sub.endedAt ?? eventAt) : null, eventAt, updatedAt: sql`now()`,
    };
    let id: string;
    if (row) {
      if (!moved.allowed) {
        await tx.update(subscription).set({ eventAt, updatedAt: sql`now()` }).where(eq(subscription.id, row.id));
        return { userId: row.userId, state: moved.state, changed: false, refused: true };
      }
      await tx.update(subscription).set(values).where(eq(subscription.id, row.id));
      id = row.id;
    } else {
      [{ id }] = await tx.insert(subscription).values({ ...values, userId, providerSubscriptionId: sub.id, customerId: sub.customerId }).returning({ id: subscription.id }) as [{ id: string }];
      await tx.insert(billingCustomer).values({ userId, customerId: sub.customerId }).onConflictDoNothing();
    }
    await syncGrant(tx, { id, userId, plan: sub.plan, state: moved.state, periodEnd: sub.currentPeriodEnd, endedAt: values.endedAt, eventAt });
    return { userId, state: moved.state, changed: !row || row.state !== moved.state || row.currentPeriodEnd.getTime() !== sub.currentPeriodEnd.getTime() };
  });
}

/** The plan's grant (source `plan`) follows the subscription: until the period's end, the grace, or the end. */
async function syncGrant(tx: Tx, s: { id: string; userId: string; plan: string; state: SubscriptionState; periodEnd: Date; endedAt: Date | null; eventAt: Date }) {
  const until = accessUntil(s.state, s.periodEnd, s.endedAt);
  const [g] = await tx.select().from(entitlementGrant).where(eq(entitlementGrant.subscriptionId, s.id));
  if (!g) {
    if (until) await tx.insert(entitlementGrant).values({ userId: s.userId, source: 'plan', plan: s.plan, startsAt: s.eventAt, endsAt: until, subscriptionId: s.id });
    return;
  }
  await tx.update(entitlementGrant).set({ plan: s.plan, endsAt: until ?? g.startsAt }).where(eq(entitlementGrant.id, g.id));
}

/** A grant starts at the earliest event seen, whatever order the events arrived in. */
async function earliestStart(tx: Tx, subscriptionId: string, eventAt: Date) {
  await tx.update(entitlementGrant).set({ startsAt: eventAt })
    .where(and(eq(entitlementGrant.subscriptionId, subscriptionId), gt(entitlementGrant.startsAt, eventAt)));
}

export async function linkCustomer(db: Db, userId: string, customerId: string) {
  const [u] = await db.select({ id: user.id }).from(user).where(eq(user.id, userId));
  if (u) await db.insert(billingCustomer).values({ userId, customerId }).onConflictDoNothing();
}

export async function userById(db: Db, id: string | undefined): Promise<{ id: string; email: string; locale: Locale } | null> {
  if (!id) return null;
  const [r] = await db.select({ id: user.id, email: user.email, locale: user.locale }).from(user).where(eq(user.id, id));
  return r ? { id: r.id, email: r.email, locale: r.locale === 'en' ? 'en' : 'ro' } : null;
}

export async function customerOwner(db: Db, customerId: string): Promise<{ id: string; email: string; locale: Locale } | null> {
  const [r] = await db.select({ id: user.id, email: user.email, locale: user.locale }).from(billingCustomer)
    .innerJoin(user, eq(user.id, billingCustomer.userId)).where(eq(billingCustomer.customerId, customerId));
  return r ? { id: r.id, email: r.email, locale: r.locale === 'en' ? 'en' : 'ro' } : null;
}

/** `GET /me/subscription`: the newest subscription, ended or not; null when there never was one. */
export async function subscriptionOf(db: Db, userId: string, portal: boolean): Promise<SubscriptionView | null> {
  const [s] = await db.select().from(subscription).where(eq(subscription.userId, userId)).orderBy(desc(subscription.createdAt)).limit(1);
  if (!s) return null;
  const until = accessUntil(s.state as SubscriptionState, s.currentPeriodEnd, s.endedAt);
  return {
    plan: s.plan as SubscriptionView['plan'], interval: s.interval as SubscriptionView['interval'], state: s.state as SubscriptionState,
    currentPeriodEnd: s.currentPeriodEnd.toISOString(), accessUntil: until?.toISOString() ?? null, portal,
  };
}

// ── Checkout and portal (doc 18 §4): hosted pages only ──────────────────────────────────────────────────────────────

export async function startCheckout(o: {
  db: Db; provider: BillingProvider; userId: string; lookupKey: string; origin: string; now: Date;
}): Promise<string> {
  const key = lookupKeyOf(o.lookupKey);
  if (!key) throw new AppError('validation.failed', 400, { issues: [{ path: ['lookupKey'], code: 'invalid' }] });
  const live = await o.db.select({ id: subscription.id }).from(subscription)
    .where(and(eq(subscription.userId, o.userId), inArray(subscription.state, [...LIVE_STATES])));
  if (live.length) throw new AppError('limit.reached');
  const price = (await providerPrices(o.provider, o.now)).find((p) => p.lookupKey === o.lookupKey);
  if (!price || price.amount === null) throw new AppError('service.unavailable', 503);
  const [u] = await o.db.select({ email: user.email, name: user.name, locale: user.locale }).from(user).where(eq(user.id, o.userId));
  if (!u) throw new AppError('auth.required');
  let [c] = await o.db.select().from(billingCustomer).where(eq(billingCustomer.userId, o.userId));
  if (!c) {
    const customerId = await o.provider.createCustomer({ userId: o.userId, email: u.email, name: u.name });
    await o.db.insert(billingCustomer).values({ userId: o.userId, customerId }).onConflictDoNothing();
    [c] = await o.db.select().from(billingCustomer).where(eq(billingCustomer.userId, o.userId));
  }
  return o.provider.checkout({
    customerId: c!.customerId, priceId: price.priceId, userId: o.userId, locale: u.locale === 'en' ? 'en' : 'ro',
    successUrl: `${o.origin}/planuri/gata?sesiune={CHECKOUT_SESSION_ID}`, cancelUrl: `${o.origin}/planuri?anulat=1`,
  });
}

export async function openPortal(o: { db: Db; provider: BillingProvider; userId: string; origin: string }): Promise<string> {
  const [c] = await o.db.select().from(billingCustomer).where(eq(billingCustomer.userId, o.userId));
  if (!c) throw new AppError('not_found');
  const [u] = await o.db.select({ locale: user.locale }).from(user).where(eq(user.id, o.userId));
  return o.provider.portal({ customerId: c.customerId, returnUrl: `${o.origin}/cont/abonament`, locale: u?.locale === 'en' ? 'en' : 'ro' });
}

export const hasCustomer = async (db: Db, userId: string) =>
  (await db.select({ id: billingCustomer.userId }).from(billingCustomer).where(eq(billingCustomer.userId, userId))).length > 0;

// ── Reconciliation (doc 16 §7, doc 18 §4) ───────────────────────────────────────────────────────────────────────────

/** Asks the provider about every subscription that is not over, and applies what it says now: a missed event is repaired. */
export async function reconcile(db: Db, provider: BillingProvider, now: Date): Promise<{ checked: number; repaired: number; missing: number }> {
  const open = await db.select({ id: subscription.providerSubscriptionId }).from(subscription).where(ne(subscription.state, 'ended'));
  let repaired = 0; let missing = 0;
  for (const s of open) {
    const sub = await provider.subscription(s.id);
    if (!sub) { missing++; continue; }
    const r = await applySubscription(db, sub, now);
    if (r?.changed) repaired++;
  }
  return { checked: open.length, repaired, missing };
}

// ── The audit log (doc 22 §10) ──────────────────────────────────────────────────────────────────────────────────────

export async function audit(db: Db | Tx, e: { actorId: string; action: string; targetType: string; targetId: string; detail?: Record<string, unknown> }) {
  await db.insert(auditLog).values({ actorId: e.actorId, action: e.action, targetType: e.targetType, targetId: e.targetId, detail: e.detail ?? {} });
}

// ── School requests (doc 22 §3, §10) ────────────────────────────────────────────────────────────────────────────────

export const OPEN_REQUESTS_MAX = 3;

export async function createSchoolRequest(db: Db, userId: string, input: { school: string; city: string; contactName: string; role: string; teachers: number; message: string }) {
  const [u] = await db.select({ email: user.email }).from(user).where(eq(user.id, userId));
  if (!u) throw new AppError('auth.required');
  const open = await db.select({ id: schoolRequest.id }).from(schoolRequest)
    .where(and(eq(schoolRequest.userId, userId), inArray(schoolRequest.status, ['new', 'in_progress'])));
  if (open.length >= OPEN_REQUESTS_MAX) throw new AppError('limit.reached');
  const [r] = await db.insert(schoolRequest).values({ ...input, userId, email: u.email }).returning({ id: schoolRequest.id });
  return r!.id;
}

const requestView = (r: typeof schoolRequest.$inferSelect): SchoolRequestView => ({
  id: r.id, school: r.school, city: r.city, contactName: r.contactName, email: r.email, role: r.role as SchoolRequestView['role'],
  teachers: r.teachers, message: r.message, status: r.status as SchoolRequestStatus, createdAt: r.createdAt.toISOString(),
});

export async function listSchoolRequests(db: Db, status?: SchoolRequestStatus) {
  const rows = await db.select().from(schoolRequest).where(status ? eq(schoolRequest.status, status) : undefined).orderBy(desc(schoolRequest.createdAt)).limit(200);
  return rows.map(requestView);
}

export async function setRequestStatus(db: Db, actorId: string, id: string, status: SchoolRequestStatus) {
  const [r] = await db.update(schoolRequest).set({ status, updatedAt: sql`now()` }).where(eq(schoolRequest.id, id)).returning();
  if (!r) throw new AppError('not_found');
  await audit(db, { actorId, action: 'school_request.status', targetType: 'school_request', targetId: id, detail: { status } });
  return requestView(r);
}

// ── Licences (doc 18 §8, doc 22 §10) ────────────────────────────────────────────────────────────────────────────────

/** Owners and administrators of a school, who receive its licence e-mails. */
export async function schoolManagers(db: Db | Tx, orgId: string) {
  const rows = await db.select({ id: user.id, email: user.email, locale: user.locale }).from(member).innerJoin(user, eq(user.id, member.userId))
    .where(and(eq(member.organizationId, orgId), inArray(member.role, ['owner', 'admin'])));
  return rows.map((r) => ({ ...r, locale: (r.locale === 'en' ? 'en' : 'ro') as Locale }));
}

export async function searchOrgs(db: Db, q: string) {
  const rows = await db.select({ id: organization.id, name: organization.name }).from(organization)
    .where(q ? ilike(organization.name, `%${q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`) : undefined).orderBy(asc(organization.name)).limit(20);
  return rows;
}

const licenceView = (l: typeof licence.$inferSelect, orgName: string): LicenceView => ({
  id: l.id, orgId: l.orgId, orgName, startsAt: l.startsAt.toISOString(), endsAt: l.endsAt.toISOString(), reference: l.reference,
  revokedAt: l.revokedAt?.toISOString() ?? null, createdAt: l.createdAt.toISOString(),
});

export async function listLicences(db: Db) {
  const rows = await db.select({ l: licence, orgName: organization.name }).from(licence).innerJoin(organization, eq(organization.id, licence.orgId))
    .orderBy(desc(licence.createdAt)).limit(200);
  return rows.map((r) => licenceView(r.l, r.orgName));
}

export async function createLicence(db: Db, actorId: string, input: { orgId: string; startsOn: string; endsOn: string; reference: string; requestId?: string }) {
  return db.transaction(async (tx) => {
    const [org] = await tx.select({ id: organization.id, name: organization.name }).from(organization).where(eq(organization.id, input.orgId));
    if (!org) throw new AppError('not_found');
    const startsAt = dayStart(input.startsOn); const endsAt = dayEnd(input.endsOn);
    const [l] = await tx.insert(licence).values({ orgId: org.id, startsAt, endsAt, reference: input.reference, createdBy: actorId }).returning();
    await tx.insert(entitlementGrant).values({ orgId: org.id, source: 'licence', plan: 'school', startsAt, endsAt, licenceId: l!.id });
    if (input.requestId) await tx.update(schoolRequest).set({ status: 'licensed', updatedAt: sql`now()` }).where(eq(schoolRequest.id, input.requestId));
    await audit(tx, { actorId, action: 'licence.create', targetType: 'licence', targetId: l!.id, detail: { orgId: org.id, startsOn: input.startsOn, endsOn: input.endsOn, reference: input.reference } });
    return { view: licenceView(l!, org.name), managers: await schoolManagers(tx, org.id) };
  });
}

export async function changeLicence(db: Db, actorId: string, id: string, change: { endsOn?: string; revoke?: true }, now: Date) {
  return db.transaction(async (tx) => {
    const [row] = await tx.select({ l: licence, orgName: organization.name }).from(licence).innerJoin(organization, eq(organization.id, licence.orgId))
      .where(eq(licence.id, id)).for('update');
    if (!row) throw new AppError('not_found');
    if (row.l.revokedAt) throw new AppError('limit.reached');
    const set: Partial<typeof licence.$inferInsert> = {};
    if (change.endsOn) {
      const endsAt = dayEnd(change.endsOn);
      if (endsAt <= row.l.startsAt) throw new AppError('validation.failed', 400, { issues: [{ path: ['endsOn'], code: 'too_small' }] });
      set.endsAt = endsAt;
    }
    if (change.revoke) set.revokedAt = now;
    const [l] = await tx.update(licence).set(set).where(eq(licence.id, id)).returning();
    await tx.update(entitlementGrant).set({ endsAt: l!.endsAt, revokedAt: l!.revokedAt }).where(eq(entitlementGrant.licenceId, id));
    await audit(tx, { actorId, action: change.revoke ? 'licence.revoke' : 'licence.change', targetType: 'licence', targetId: id, detail: { endsOn: change.endsOn ?? null } });
    return licenceView(l!, row.orgName);
  });
}

// ── Grants by hand (doc 22 §10) ─────────────────────────────────────────────────────────────────────────────────────

const grantView = (g: typeof entitlementGrant.$inferSelect, email: string): ManualGrantView => ({
  id: g.id, email, plan: g.plan, startsAt: g.startsAt.toISOString(), endsAt: g.endsAt?.toISOString() ?? null,
  revokedAt: g.revokedAt?.toISOString() ?? null, note: g.note ?? '',
});

export async function listManualGrants(db: Db) {
  const rows = await db.select({ g: entitlementGrant, email: user.email }).from(entitlementGrant).innerJoin(user, eq(user.id, entitlementGrant.userId))
    .where(eq(entitlementGrant.source, 'staff')).orderBy(desc(entitlementGrant.createdAt)).limit(200);
  return rows.map((r) => grantView(r.g, r.email));
}

export async function createManualGrant(db: Db, actorId: string, input: { email: string; plan: string; endsOn: string; reason: string }, now: Date) {
  return db.transaction(async (tx) => {
    const [u] = await tx.select({ id: user.id, email: user.email }).from(user).where(eq(sql`lower(${user.email})`, input.email.toLowerCase()));
    if (!u) throw new AppError('not_found');
    const endsAt = dayEnd(input.endsOn);
    if (endsAt <= now) throw new AppError('validation.failed', 400, { issues: [{ path: ['endsOn'], code: 'too_small' }] });
    const [g] = await tx.insert(entitlementGrant).values({ userId: u.id, source: 'staff', plan: input.plan, startsAt: now, endsAt, note: input.reason }).returning();
    await audit(tx, { actorId, action: 'grant.create', targetType: 'entitlement_grant', targetId: g!.id, detail: { userId: u.id, plan: input.plan, endsOn: input.endsOn, reason: input.reason } });
    return grantView(g!, u.email);
  });
}

export async function revokeManualGrant(db: Db, actorId: string, id: string, now: Date) {
  const [g] = await db.update(entitlementGrant).set({ revokedAt: now })
    .where(and(eq(entitlementGrant.id, id), eq(entitlementGrant.source, 'staff'), isNull(entitlementGrant.revokedAt))).returning();
  if (!g) throw new AppError('not_found');
  await audit(db, { actorId, action: 'grant.revoke', targetType: 'entitlement_grant', targetId: id });
}

// ── Reminders (doc 18 §9) ───────────────────────────────────────────────────────────────────────────────────────────

/** Records a reminder before it is sent; false when it was already sent (a job that runs twice sends once). */
async function claim(db: Db, kind: string, refId: string) {
  return (await db.insert(reminderSent).values({ kind, refId }).onConflictDoNothing().returning({ kind: reminderSent.kind })).length > 0;
}

export async function sendReminders(o: { db: Db; mailer: Mailer; origin: string; now: Date }): Promise<{ trials: number; licences: number }> {
  const { db, now } = o;
  let trials = 0; let licences = 0;
  const trialHorizon = new Date(now.getTime() + TRIAL_REMINDER_DAYS * 86_400_000);
  const ending = await db.select({ id: entitlementGrant.id, endsAt: entitlementGrant.endsAt, userId: user.id, email: user.email, locale: user.locale })
    .from(entitlementGrant).innerJoin(user, eq(user.id, entitlementGrant.userId))
    .where(and(eq(entitlementGrant.source, 'trial'), isNull(entitlementGrant.revokedAt), gt(entitlementGrant.endsAt, now), lte(entitlementGrant.endsAt, trialHorizon)));
  for (const t of ending) {
    // An adult who has subscribed meanwhile is not told that anything ends.
    const paying = await db.select({ id: subscription.id }).from(subscription).where(and(eq(subscription.userId, t.userId), inArray(subscription.state, [...LIVE_STATES])));
    if (paying.length || !(await claim(db, 'trial-ending', t.id))) continue;
    await o.mailer.send({ to: t.email, userId: t.userId, locale: t.locale === 'en' ? 'en' : 'ro', message: { template: 'trial-ending', data: { date: t.endsAt!, url: `${o.origin}/planuri` } } });
    trials++;
  }
  const licenceHorizon = new Date(now.getTime() + LICENCE_REMINDER_DAYS * 86_400_000);
  const expiring = await db.select({ l: licence, orgName: organization.name }).from(licence).innerJoin(organization, eq(organization.id, licence.orgId))
    .where(and(isNull(licence.revokedAt), gt(licence.endsAt, now), lte(licence.endsAt, licenceHorizon)));
  for (const { l, orgName } of expiring) {
    if (!(await claim(db, 'licence-expiring', l.id))) continue;
    for (const m of await schoolManagers(db, l.orgId)) {
      await o.mailer.send({ to: m.email, userId: m.id, locale: m.locale, message: { template: 'licence-expiring', data: { school: orgName, date: l.endsAt, url: `${o.origin}/scoala/${l.orgId}` } } });
    }
    licences++;
  }
  return { trials, licences };
}

export async function emailUser(db: Db, mailer: Mailer | undefined, userId: string, message: EmailMessage) {
  if (!mailer) return;
  const [u] = await db.select({ email: user.email, locale: user.locale }).from(user).where(eq(user.id, userId));
  if (u) await mailer.send({ to: u.email, userId, locale: u.locale === 'en' ? 'en' : 'ro', message });
}
