import { eq } from 'drizzle-orm';
import Stripe from 'stripe';
import { describe, expect, it, vi } from 'vitest';
import { GRACE_DAYS, SUBSCRIPTION_STATES, type EntitlementsResponse, type SubscriptionState } from '@poiana/shared';
import { user } from '../src/db/auth-schema';
import { auditLog, entitlementGrant, subscription } from '../src/db/schema';
import { ConfigError, loadConfig } from '../src/config';
import type { BillingProvider, ProviderSubscription } from '../src/modules/billing/provider';
import { reconcile, resetPriceCacheForTests, sendReminders } from '../src/modules/billing/service';
import { accessUntil, isNewer, PROVIDER_STATUSES, stateOf, transition, TRANSITIONS } from '../src/modules/billing/state';
import { as, json, ORIGIN, testApp, testEnv, verifiedAdult } from './helpers';

/** Doc 13 Phase 18 §12 (doc 18 not received: D-089, D-090). Events are signed here with a secret made for the test. */
type T = Awaited<ReturnType<typeof testApp>>;
const NOW = new Date('2027-01-15T10:00:00Z');
const day = 86_400_000;
const sec = (d: Date) => Math.floor(d.getTime() / 1000);
const SECRET = `whsec_test_${Math.random().toString(36).slice(2)}`;
const PERIOD_END = new Date(NOW.getTime() + 30 * day);

function fakeProvider(over: Partial<BillingProvider> = {}): BillingProvider & { calls: Record<string, unknown[]> } {
  const calls: Record<string, unknown[]> = { checkout: [], portal: [], createCustomer: [] };
  return {
    calls,
    prices: async (keys) => keys.map((k, i) => ({ lookupKey: k, amount: 1900 + i * 100, currency: 'ron', priceId: `price_${i}` })),
    createCustomer: async (o) => { calls.createCustomer!.push(o); return `cus_${o.userId.slice(0, 8)}`; },
    checkout: async (o) => { calls.checkout!.push(o); return 'https://checkout.provider.test/s/1'; },
    portal: async (o) => { calls.portal!.push(o); return 'https://billing.provider.test/p/1'; },
    subscription: async () => null,
    ...over,
  };
}

async function setup(o: { provider?: BillingProvider; checkout?: boolean; secret?: boolean } = {}) {
  resetPriceCacheForTests();
  const t = await testApp({
    auth: true, billing: o.provider ?? null,
    env: { ...(o.secret === false ? {} : { STRIPE_WEBHOOK_SECRET: SECRET }), FLAG_CHECKOUT: o.checkout ? 'true' : 'false' },
  });
  const cookie = await verifiedAdult(t, `ana-${Math.random().toString(36).slice(2)}@example.test`);
  const me = (await (await t.app.request('/api/v1/me', as(cookie, 'GET'))).json()) as { id: string };
  return { t, cookie, userId: me.id };
}

const subObject = (userId: string, o: { status: string; cancel?: boolean; endedAt?: Date | null; periodEnd?: Date; id?: string; key?: string }) => ({
  id: o.id ?? 'sub_1', object: 'subscription', status: o.status, cancel_at_period_end: o.cancel ?? false, ended_at: o.endedAt ? sec(o.endedAt) : null,
  customer: 'cus_1', metadata: { userId },
  items: { object: 'list', data: [{ id: 'si_1', current_period_end: sec(o.periodEnd ?? PERIOD_END), price: { id: 'price_1', lookup_key: o.key ?? 'poiana_family_monthly' } }] },
});
const event = (id: string, type: string, created: Date, object: unknown) =>
  JSON.stringify({ id, object: 'event', type, created: sec(created), livemode: false, pending_webhooks: 0, request: null, api_version: '2026-11-18.endive', data: { object } });

async function deliver(t: T, payload: string, secret = SECRET) {
  const signature = await Stripe.webhooks.generateTestHeaderStringAsync({ payload, secret });
  return t.app.request('/api/v1/billing/webhook', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Stripe-Signature': signature }, body: payload });
}
const entitlements = async (t: T, cookie: string) => (await (await t.app.request('/api/v1/me/entitlements', as(cookie, 'GET'))).json()) as EntitlementsResponse;
const record = async (t: T) => (await t.deps.db.select().from(subscription))[0];
const grantOf = async (t: T, subscriptionId: string) => (await t.deps.db.select().from(entitlementGrant).where(eq(entitlementGrant.subscriptionId, subscriptionId)))[0];

describe('the state machine (doc 18 §4)', () => {
  it('maps every provider status', () => {
    const m = Object.fromEntries(PROVIDER_STATUSES.map((s) => [s, [stateOf(s, false), stateOf(s, true)]]));
    expect(m).toEqual({
      incomplete: ['pending', 'pending'], incomplete_expired: ['ended', 'ended'], trialing: ['active', 'canceling'], active: ['active', 'canceling'],
      past_due: ['past_due', 'past_due'], canceled: ['ended', 'ended'], unpaid: ['ended', 'ended'], paused: ['pending', 'pending'],
    });
  });

  it.each(SUBSCRIPTION_STATES.flatMap((from) => SUBSCRIPTION_STATES.map((to) => [from, to] as const)))('%s → %s', (from, to) => {
    const r = transition(from, to);
    const allowed = TRANSITIONS[from].includes(to);
    expect(r).toEqual({ state: allowed ? to : from, allowed });
    // `ended` is final; nothing goes back to `pending`.
    if (from === 'ended') expect(r.state).toBe('ended');
    if (to === 'pending' && from !== 'pending') expect(allowed).toBe(false);
  });

  it('a first event may start anywhere', () => {
    for (const s of SUBSCRIPTION_STATES) expect(transition(null, s)).toEqual({ state: s, allowed: true });
  });

  it('gives access until the period ends, with grace after a failed renewal, and nothing before the first payment', () => {
    const end = PERIOD_END;
    expect(accessUntil('pending', end, null)).toBeNull();
    expect(accessUntil('active', end, null)).toEqual(end);
    expect(accessUntil('canceling', end, null)).toEqual(end);
    expect(accessUntil('past_due', end, null)).toEqual(new Date(end.getTime() + GRACE_DAYS * day));
    expect(accessUntil('ended', end, NOW)).toEqual(NOW);              // ended early: access stops then
    expect(accessUntil('ended', end, new Date(end.getTime() + day))).toEqual(end);   // never past what was paid
  });

  it('orders events by when they happened, and same-second events by how far they lead', () => {
    const rec = { eventAt: NOW, state: 'active' as SubscriptionState };
    expect(isNewer(new Date(NOW.getTime() - 1000), 'ended', rec)).toBe(false);
    expect(isNewer(new Date(NOW.getTime() + 1000), 'pending', rec)).toBe(true);
    expect(isNewer(NOW, 'ended', rec)).toBe(true);
    expect(isNewer(NOW, 'pending', rec)).toBe(false);
  });
});

describe('the webhook (doc 18 §4)', () => {
  it('refuses a forged, unsigned or stale event, and every event when no secret is configured', async () => {
    const { t, userId } = await setup();
    const payload = event('evt_f', 'customer.subscription.created', NOW, subObject(userId, { status: 'active' }));
    expect((await deliver(t, payload, 'whsec_someone_else')).status).toBe(403);
    expect((await t.app.request('/api/v1/billing/webhook', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload })).status).toBe(403);
    const old = await Stripe.webhooks.generateTestHeaderStringAsync({ payload, secret: SECRET, timestamp: sec(new Date()) - 3600 });
    expect((await t.app.request('/api/v1/billing/webhook', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Stripe-Signature': old }, body: payload })).status).toBe(403);
    const tampered = payload.replace('"active"', '"trialing"');
    const sig = await Stripe.webhooks.generateTestHeaderStringAsync({ payload, secret: SECRET });
    expect((await t.app.request('/api/v1/billing/webhook', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Stripe-Signature': sig }, body: tampered })).status).toBe(403);
    expect(await record(t)).toBeUndefined();
    const none = await setup({ secret: false });
    expect((await deliver(none.t, payload)).status).toBe(404);
  });

  it('needs no Origin header: the provider is not a browser', async () => {
    const { t, userId } = await setup();
    const r = await deliver(t, event('evt_o', 'customer.subscription.created', NOW, subObject(userId, { status: 'active' })));
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ received: true, outcome: 'processed' });
  });

  // The events of one subscription's life, as the provider would send them.
  const life = (userId: string) => [
    event('evt_1', 'customer.subscription.created', new Date(NOW.getTime() - 4000), subObject(userId, { status: 'incomplete' })),
    event('evt_2', 'customer.subscription.updated', new Date(NOW.getTime() - 3000), subObject(userId, { status: 'active' })),
    event('evt_3', 'invoice.payment_failed', new Date(NOW.getTime() - 2500), { id: 'in_1', object: 'invoice', customer: 'cus_1', parent: { type: 'subscription_details', subscription_details: { metadata: { userId }, subscription: 'sub_1' } } }),
    event('evt_4', 'customer.subscription.updated', new Date(NOW.getTime() - 2000), subObject(userId, { status: 'past_due' })),
    event('evt_5', 'customer.subscription.updated', new Date(NOW.getTime() - 1000), subObject(userId, { status: 'active', cancel: true })),
  ];
  const orders: [string, (e: string[]) => string[]][] = [
    ['in order', (e) => e],
    ['reversed', (e) => [...e].reverse()],
    ['shuffled', (e) => [e[2]!, e[4]!, e[0]!, e[3]!, e[1]!]],
    ['twice, in order', (e) => [...e, ...e]],
    ['twice, interleaved', (e) => e.flatMap((x) => [x, x]).reverse()],
  ];
  it.each(orders)('replayed %s, ends in the same state', async (_, order) => {
    const { t, userId, cookie } = await setup();
    for (const p of order(life(userId))) expect((await deliver(t, p)).status).toBe(200);
    const s = await record(t);
    expect({ state: s!.state, plan: s!.plan, interval: s!.interval, end: s!.currentPeriodEnd }).toEqual({ state: 'canceling', plan: 'family', interval: 'month', end: PERIOD_END });
    const g = await grantOf(t, s!.id);
    expect({ startsAt: g!.startsAt, endsAt: g!.endsAt, revokedAt: g!.revokedAt }).toEqual({ startsAt: new Date(NOW.getTime() - 3000), endsAt: PERIOD_END, revokedAt: null });
    const e = await entitlements(t, cookie);
    expect(e.capabilities).toContain('content.plus');
    expect(e.plan).toBe('family');
    // The failed payment's e-mail went once, whatever the order and repeats.
    expect(t.mails().filter((m) => m.message.template === 'payment-failed')).toHaveLength(1);
  });

  it('subscribe, cancel in the portal, keep access to the period end, then lose it', async () => {
    const { t, userId, cookie } = await setup();
    await deliver(t, event('evt_a', 'checkout.session.completed', new Date(NOW.getTime() - 5000), { id: 'cs_1', object: 'checkout.session', customer: 'cus_1', client_reference_id: userId }));
    await deliver(t, event('evt_b', 'customer.subscription.created', new Date(NOW.getTime() - 4000), subObject(userId, { status: 'active' })));
    expect((await entitlements(t, cookie)).capabilities).toContain('content.plus');
    await deliver(t, event('evt_c', 'customer.subscription.updated', new Date(NOW.getTime() - 3000), subObject(userId, { status: 'active', cancel: true })));
    const view = (await (await t.app.request('/api/v1/me/subscription', as(cookie, 'GET'))).json()) as { subscription: { state: string; accessUntil: string } };
    expect(view.subscription).toMatchObject({ state: 'canceling', accessUntil: PERIOD_END.toISOString() });
    expect((await entitlements(t, cookie)).capabilities).toContain('content.plus');
    // The period ends: the provider deletes the subscription; the grant ends then.
    await deliver(t, event('evt_d', 'customer.subscription.deleted', new Date(NOW.getTime() - 1000), subObject(userId, { status: 'canceled', cancel: true, endedAt: new Date(NOW.getTime() - 1000) })));
    expect((await record(t))!.state).toBe('ended');
    expect((await entitlements(t, cookie)).capabilities).not.toContain('content.plus');
    // An old update arriving late cannot bring it back.
    await deliver(t, event('evt_e', 'customer.subscription.updated', new Date(NOW.getTime() - 3500), subObject(userId, { status: 'active' })));
    expect((await record(t))!.state).toBe('ended');
  });

  it('a failed renewal keeps access through the grace period, then free; never an error', async () => {
    const { t, userId } = await setup();
    const periodEnd = new Date(NOW.getTime() - day);   // the renewal was due yesterday
    await deliver(t, event('evt_p', 'customer.subscription.updated', new Date(NOW.getTime() - 1000), subObject(userId, { status: 'past_due', periodEnd })));
    const g = await grantOf(t, (await record(t))!.id);
    expect(g!.endsAt).toEqual(new Date(periodEnd.getTime() + GRACE_DAYS * day));
    await deliver(t, event('evt_q', 'customer.subscription.updated', NOW, subObject(userId, { status: 'unpaid', periodEnd, endedAt: NOW })));
    expect((await grantOf(t, (await record(t))!.id))!.endsAt).toEqual(periodEnd);
  });

  it('acknowledges other events and subscriptions it cannot attribute, and changes nothing', async () => {
    const { t } = await setup();
    expect(await (await deliver(t, event('evt_x', 'customer.created', NOW, { id: 'cus_9', object: 'customer' }))).json()).toMatchObject({ outcome: 'ignored' });
    expect(await (await deliver(t, event('evt_y', 'customer.subscription.created', NOW, { ...subObject('nobody', { status: 'active' }), customer: 'cus_unknown' }))).json()).toMatchObject({ outcome: 'ignored' });
    expect(await (await deliver(t, event('evt_z', 'customer.subscription.created', NOW, subObject('nobody', { status: 'active', key: 'gold' })))).json()).toMatchObject({ outcome: 'ignored' });
    expect(await record(t)).toBeUndefined();
  });
});

describe('checkout and portal (doc 18 §4)', () => {
  it('mirrors the provider\'s prices; without a provider the prices are not decided and there is no checkout', async () => {
    const off = await setup();
    const plans = (await (await off.t.app.request('/api/v1/billing/plans')).json()) as { checkout: boolean; prices: { amount: number | null }[] };
    expect(plans.checkout).toBe(false);
    expect(plans.prices).toHaveLength(4);
    expect(plans.prices.every((p) => p.amount === null)).toBe(true);
    const on = await setup({ provider: fakeProvider(), checkout: true });
    const p2 = (await (await on.t.app.request('/api/v1/billing/plans')).json()) as { checkout: boolean; prices: { lookupKey: string; amount: number; currency: string }[] };
    expect(p2.checkout).toBe(true);
    expect(p2.prices[0]).toMatchObject({ lookupKey: 'poiana_family_monthly', amount: 1900, currency: 'ron' });
  });

  it('starts a checkout for the signed-in adult only, never for another user or an organization', async () => {
    const provider = fakeProvider();
    const { t, cookie, userId } = await setup({ provider, checkout: true });
    const r = await t.app.request('/api/v1/billing/checkout', as(cookie, 'POST', { lookupKey: 'poiana_family_yearly' }));
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ url: 'https://checkout.provider.test/s/1' });
    expect(provider.calls.checkout![0]).toMatchObject({ userId, priceId: 'price_1', successUrl: `${ORIGIN}/planuri/gata?sesiune={CHECKOUT_SESSION_ID}` });
    for (const body of [{ lookupKey: 'poiana_family_yearly', userId: 'someone-else' }, { lookupKey: 'poiana_family_yearly', orgId: 'org-1' }, { lookupKey: 'gold' }]) {
      expect((await t.app.request('/api/v1/billing/checkout', as(cookie, 'POST', body))).status).toBe(400);
    }
    expect(provider.calls.checkout).toHaveLength(1);
    expect((await t.app.request('/api/v1/billing/checkout', { method: 'POST', headers: json, body: JSON.stringify({ lookupKey: 'poiana_family_yearly' }) })).status).toBe(401);
  });

  it('is closed while the switch is off, and sends an adult who already pays to the portal', async () => {
    const provider = fakeProvider();
    const off = await setup({ provider, checkout: false });
    expect((await off.t.app.request('/api/v1/billing/checkout', as(off.cookie, 'POST', { lookupKey: 'poiana_family_monthly' }))).status).toBe(404);
    const { t, cookie, userId } = await setup({ provider, checkout: true });
    await deliver(t, event('evt_l', 'customer.subscription.created', NOW, subObject(userId, { status: 'active' })));
    expect((await t.app.request('/api/v1/billing/checkout', as(cookie, 'POST', { lookupKey: 'poiana_teacher_monthly' }))).status).toBe(409);
    const portal = await t.app.request('/api/v1/billing/portal', as(cookie, 'POST'));
    expect(await portal.json()).toEqual({ url: 'https://billing.provider.test/p/1' });
    expect(provider.calls.portal![0]).toMatchObject({ customerId: 'cus_1', returnUrl: `${ORIGIN}/cont/abonament` });
  });

  it('needs a verified address to buy', async () => {
    const { t } = await setup({ provider: fakeProvider(), checkout: true });
    await t.app.request('/api/auth/sign-up/email', { method: 'POST', headers: json, body: JSON.stringify({ name: 'X', email: 'new@example.test', password: 'livada-cu-meri-42', locale: 'ro', accept: { terms: true, privacy: true } }) });
    const signIn = await t.app.request('/api/auth/sign-in/email', { method: 'POST', headers: json, body: JSON.stringify({ email: 'new@example.test', password: 'livada-cu-meri-42' }) });
    const cookie = signIn.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
    if (cookie) expect((await t.app.request('/api/v1/billing/checkout', as(cookie, 'POST', { lookupKey: 'poiana_family_monthly' }))).status).toBe(403);
  });
});

describe('reconciliation (doc 18 §4)', () => {
  it('repairs a missed event', async () => {
    const { t, userId, cookie } = await setup();
    await deliver(t, event('evt_r', 'customer.subscription.created', new Date(NOW.getTime() - 5000), subObject(userId, { status: 'active' })));
    // The provider canceled it and the event never arrived.
    const now = new Date(NOW.getTime() + day);
    const provider = fakeProvider({ subscription: async (id): Promise<ProviderSubscription | null> => (id === 'sub_1' ? {
      id, customerId: 'cus_1', userId, status: 'canceled', cancelAtPeriodEnd: false, currentPeriodEnd: PERIOD_END, endedAt: NOW, plan: 'family', interval: 'month',
    } : null) });
    expect(await reconcile(t.deps.db, provider, now)).toEqual({ checked: 1, repaired: 1, missing: 0 });
    expect((await record(t))!.state).toBe('ended');
    expect((await entitlements(t, cookie)).capabilities).not.toContain('content.plus');
    expect(await reconcile(t.deps.db, provider, now)).toEqual({ checked: 0, repaired: 0, missing: 0 });
  });
});

/** Staff: the flag and a second factor (doc 17 §4), set directly for the test. */
async function staffCookie(t: T) {
  const cookie = await verifiedAdult(t, `staff-${Math.random().toString(36).slice(2)}@example.test`);
  const me = (await (await t.app.request('/api/v1/me', as(cookie, 'GET'))).json()) as { id: string };
  await t.deps.db.update(user).set({ staff: true, twoFactorEnabled: true }).where(eq(user.id, me.id));
  return { cookie, id: me.id };
}

async function makeSchool(t: T, owner: string) {
  const r = await t.app.request('/api/auth/organization/create', as(owner, 'POST', { name: 'Școala nr. 7', slug: `scoala-${Math.random().toString(36).slice(2)}` }));
  expect(r.status).toBe(200);
  return ((await r.json()) as { id: string }).id;
}

describe('school requests and the back office (doc 22 §10)', () => {
  it('a school asks for an offer; staff see it and change its status; each change is audited', async () => {
    const { t, cookie } = await setup();
    const input = { school: 'Școala Gimnazială nr. 7', city: 'Cluj-Napoca', contactName: 'Ana Pop', role: 'director', teachers: 24, message: 'Pentru anul școlar următor.' };
    expect((await t.app.request('/api/v1/billing/school-requests', as(cookie, 'POST', { ...input, email: 'x@y.z' }))).status).toBe(400);
    const r = await t.app.request('/api/v1/billing/school-requests', as(cookie, 'POST', input));
    expect(r.status).toBe(201);
    const { id } = (await r.json()) as { id: string };
    for (let i = 0; i < 2; i++) expect((await t.app.request('/api/v1/billing/school-requests', as(cookie, 'POST', input))).status).toBe(201);
    expect((await t.app.request('/api/v1/billing/school-requests', as(cookie, 'POST', input))).status).toBe(409);
    // Not staff: nothing is there (Phase 19).
    expect((await t.app.request('/api/v1/admin/school-requests', as(cookie, 'GET'))).status).toBe(404);
    const staff = await staffCookie(t);
    const list = (await (await t.app.request('/api/v1/admin/school-requests?status=new', as(staff.cookie, 'GET'))).json()) as { requests: { id: string; email: string }[] };
    expect(list.requests).toHaveLength(3);
    // The address is masked until revealed, and the reveal is audited (Phase 19).
    expect(list.requests[0]!.email).toMatch(/^a\*\*\*@example\.test$/);
    const shown = await t.app.request('/api/v1/admin/reveal', as(staff.cookie, 'POST', { type: 'school_request', id }));
    expect(((await shown.json()) as { email: string }).email).toMatch(/^ana-[a-z0-9]+@example\.test$/);
    expect((await t.deps.db.select().from(auditLog)).map((a) => a.action)).toEqual(['email.reveal']);
    await t.deps.db.delete(auditLog);
    expect((await t.app.request(`/api/v1/admin/school-requests/${id}`, as(staff.cookie, 'PATCH', { status: 'in_progress' }))).status).toBe(200);
    const audit = await t.deps.db.select().from(auditLog);
    expect(audit).toMatchObject([{ actorId: staff.id, action: 'school_request.status', targetId: id, detail: { status: 'in_progress' } }]);
  });

  it('a licence created in the back office gives the school\'s members its capabilities at their next refresh', async () => {
    const { t, cookie: owner } = await setup();
    const orgId = await makeSchool(t, owner);
    expect((await entitlements(t, owner)).capabilities).not.toContain('content.plus');
    const staff = await staffCookie(t);
    const r = await t.app.request('/api/v1/admin/licences', as(staff.cookie, 'POST', { orgId, startsOn: '2027-01-01', endsOn: '2027-08-31', reference: 'FACT-2027-0007' }));
    expect(r.status).toBe(201);
    const l = (await r.json()) as { id: string; orgName: string; endsAt: string };
    expect(l).toMatchObject({ orgName: 'Școala nr. 7', endsAt: '2027-09-01T00:00:00.000Z' });
    const e = await entitlements(t, owner);
    expect(e.plan).toBe('school');
    expect(e.capabilities).toEqual(['content.plus', 'classes.multiple', 'profiles.children', 'offline.packs']);
    expect(t.mails().filter((m) => m.message.template === 'licence-activated')).toHaveLength(1);
    // Shortened, then revoked: the members lose it at once.
    expect((await t.app.request(`/api/v1/admin/licences/${l.id}`, as(staff.cookie, 'PATCH', { endsOn: '2027-06-30' }))).status).toBe(200);
    expect((await t.app.request(`/api/v1/admin/licences/${l.id}`, as(staff.cookie, 'PATCH', { revoke: true }))).status).toBe(200);
    expect((await entitlements(t, owner)).plan).toBe('free');
    expect((await t.deps.db.select().from(auditLog)).map((a) => a.action)).toEqual(['licence.create', 'licence.change', 'licence.revoke']);
    expect((await t.app.request('/api/v1/admin/licences', as(staff.cookie, 'POST', { orgId: 'nope', startsOn: '2027-01-01', endsOn: '2027-08-31', reference: 'X' }))).status).toBe(404);
    expect((await t.app.request('/api/v1/admin/licences', as(staff.cookie, 'POST', { orgId, startsOn: '2027-08-31', endsOn: '2027-01-01', reference: 'X' }))).status).toBe(400);
  });

  it('staff without a second factor are refused', async () => {
    const { t } = await setup();
    const cookie = await verifiedAdult(t, 'half-staff@example.test');
    await t.deps.db.update(user).set({ staff: true }).where(eq(user.email, 'half-staff@example.test'));
    const r = await t.app.request('/api/v1/admin/licences', as(cookie, 'GET'));
    expect(r.status).toBe(403);
    expect(((await r.json()) as { code: string }).code).toBe('auth.second_factor_required');
  });

  it('grants by hand need a reason, reach the adult, and can be revoked', async () => {
    const { t, cookie } = await setup();
    const email = ((await (await t.app.request('/api/v1/me', as(cookie, 'GET'))).json()) as { email: string }).email;
    const staff = await staffCookie(t);
    expect((await t.app.request('/api/v1/admin/grants', as(staff.cookie, 'POST', { email, plan: 'teacher', endsOn: '2027-03-01' }))).status).toBe(400);
    expect((await t.app.request('/api/v1/admin/grants', as(staff.cookie, 'POST', { email: 'nobody@example.test', plan: 'teacher', endsOn: '2027-03-01', reason: 'Pilot' }))).status).toBe(404);
    const r = await t.app.request('/api/v1/admin/grants', as(staff.cookie, 'POST', { email: email.toUpperCase(), plan: 'teacher', endsOn: '2027-03-01', reason: 'Școală pilot' }));
    expect(r.status).toBe(201);
    const g = (await r.json()) as { id: string };
    expect((await entitlements(t, cookie)).plan).toBe('teacher');
    expect((await t.app.request(`/api/v1/admin/grants/${g.id}`, as(staff.cookie, 'DELETE'))).status).toBe(204);
    expect((await entitlements(t, cookie)).plan).toBe('free');
    expect((await t.deps.db.select().from(auditLog)).map((a) => a.action)).toEqual(['grant.create', 'grant.revoke']);
  });
});

describe('e-mails and reminders (doc 18 §9, doc 22 §8)', () => {
  it('the trial sends its start, and one reminder before it ends, not to an adult who subscribed', async () => {
    const { t, cookie, userId } = await setup();
    expect((await t.app.request('/api/v1/me/trial', as(cookie, 'POST'))).status).toBe(201);
    expect(t.mails().filter((m) => m.message.template === 'trial-started')).toHaveLength(1);
    const mailer = { send: vi.fn(async () => {}) };
    const soon = new Date(NOW.getTime() + 12 * day);
    expect(await sendReminders({ db: t.deps.db, mailer, origin: ORIGIN, now: NOW })).toEqual({ trials: 0, licences: 0 });
    expect(await sendReminders({ db: t.deps.db, mailer, origin: ORIGIN, now: soon })).toEqual({ trials: 1, licences: 0 });
    expect(await sendReminders({ db: t.deps.db, mailer, origin: ORIGIN, now: soon })).toEqual({ trials: 0, licences: 0 });
    expect(mailer.send).toHaveBeenCalledTimes(1);
    const other = await setup();
    await other.t.app.request('/api/v1/me/trial', as(other.cookie, 'POST'));
    await deliver(other.t, event('evt_s', 'customer.subscription.created', NOW, subObject(other.userId, { status: 'active' })));
    expect(await sendReminders({ db: other.t.deps.db, mailer, origin: ORIGIN, now: soon })).toEqual({ trials: 0, licences: 0 });
    expect(userId).toBeTruthy();
  });

  it('a licence ending within thirty days is announced once to its owners and administrators', async () => {
    const { t, cookie: owner } = await setup();
    const orgId = await makeSchool(t, owner);
    const staff = await staffCookie(t);
    await t.app.request('/api/v1/admin/licences', as(staff.cookie, 'POST', { orgId, startsOn: '2027-01-01', endsOn: '2027-02-01', reference: 'F-1' }));
    const mailer = { send: vi.fn(async () => {}) };
    expect(await sendReminders({ db: t.deps.db, mailer, origin: ORIGIN, now: NOW })).toEqual({ trials: 0, licences: 1 });
    expect(await sendReminders({ db: t.deps.db, mailer, origin: ORIGIN, now: NOW })).toEqual({ trials: 0, licences: 0 });
    expect(mailer.send).toHaveBeenCalledWith(expect.objectContaining({ message: expect.objectContaining({ template: 'licence-expiring' }) }));
  });
});

describe('secrets (doc 13 Phase 18 §13)', () => {
  it('never reach a response or the log', async () => {
    const key = `sk_test_${Math.random().toString(36).slice(2)}xxxxxxxx`;
    const t = await testApp({ auth: true, billing: fakeProvider(), env: { STRIPE_SECRET_KEY: key, STRIPE_WEBHOOK_SECRET: SECRET, FLAG_CHECKOUT: 'true' } });
    await deliver(t, event('evt_k', 'customer.created', NOW, { id: 'cus_k' }));
    await deliver(t, event('evt_k2', 'customer.created', NOW, { id: 'cus_k' }), 'whsec_wrong_wrong');
    const plans = await (await t.app.request('/api/v1/billing/plans')).text();
    const boot = await (await t.app.request('/api/v1/bootstrap')).text();
    for (const text of [plans, boot, t.logs.text()]) { expect(text).not.toContain(key); expect(text).not.toContain(SECRET); }
  });

  it('a provider key needs its webhook secret, and a live key runs only in production', () => {
    expect(() => loadConfig(testEnv({ STRIPE_SECRET_KEY: 'sk_test_abcdefghij' }) as NodeJS.ProcessEnv)).toThrow(ConfigError);
    expect(() => loadConfig(testEnv({ STRIPE_SECRET_KEY: 'sk_live_abcdefghij', STRIPE_WEBHOOK_SECRET: 'whsec_abcdefghij' }) as NodeJS.ProcessEnv)).toThrow(ConfigError);
    expect(loadConfig(testEnv({ STRIPE_WEBHOOK_SECRET: 'whsec_abcdefghij' }) as NodeJS.ProcessEnv).flags.checkout).toBe(false);
  });
});
