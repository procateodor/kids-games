import { Hono } from 'hono';
import { z } from 'zod';
import { checkoutRequest, licenceChange, licenceInput, manualGrantInput, schoolRequestInput, SCHOOL_REQUEST_STATUSES } from '@poiana/shared';
import type { AppEnv, Deps } from '../../app';
import { currentUser, requireStaff, requireUser } from '../../auth/guards';
import { AppError } from '../../lib/errors';
import { validate } from '../../lib/validate';
import { SignatureError, verifyEvent } from './provider';
import {
  billingPlans, changeLicence, createLicence, createManualGrant, createSchoolRequest, emailUser, hasCustomer, listLicences, listManualGrants,
  listSchoolRequests, openPortal, revokeManualGrant, searchOrgs, setRequestStatus, startCheckout, subscriptionOf,
} from './service';
import { handleEvent } from './webhook';

const idParam = z.strictObject({ id: z.string().min(1).max(64) });
export const WEBHOOK_PATH = '/api/v1/billing/webhook';

/**
 * `/api/v1/billing/*` and `/api/v1/me/subscription` (doc 18 §4, §8), and the back office's first part under
 * `/api/v1/admin/*` (doc 22 §10): staff with a second factor, every write in `audit_log`. Nothing here is cached.
 */
export function billingRoutes(deps: Deps) {
  const verified = requireUser({ verified: true });
  const staff = requireStaff();
  const origin = deps.config.env.APP_ORIGIN;
  const provider = () => {
    if (!deps.billing) throw new AppError('not_found');
    return deps.billing;
  };
  const noStore = async (c: { header(n: string, v: string): void }, next: () => Promise<void>) => { c.header('Cache-Control', 'no-store'); await next(); };
  return new Hono<AppEnv>()
    .use('/billing/*', noStore).use('/me/subscription', noStore).use('/admin/*', noStore)

    .get('/billing/plans', async (c) => c.json(await billingPlans({
      provider: deps.billing ?? null, checkout: deps.switches.current().checkout, now: deps.now(),
      onError: (e) => deps.log.warn({ err: { name: (e as Error).name } }, 'billing.prices_unavailable'),
    }), 200))

    // A checkout is always for the signed-in adult: the body names a price, never a user or an organization.
    .post('/billing/checkout', verified, validate('json', checkoutRequest), async (c) => {
      if (!deps.switches.current().checkout) throw new AppError('not_found');
      const url = await startCheckout({ db: deps.db, provider: provider(), userId: currentUser(c).userId, lookupKey: c.req.valid('json').lookupKey, origin, now: deps.now() });
      return c.json({ url }, 200);
    })
    .post('/billing/portal', verified, async (c) => c.json({ url: await openPortal({ db: deps.db, provider: provider(), userId: currentUser(c).userId, origin }) }, 200))
    .get('/me/subscription', requireUser(), async (c) => {
      const userId = currentUser(c).userId;
      return c.json({ subscription: await subscriptionOf(deps.db, userId, !!deps.billing && await hasCustomer(deps.db, userId)) }, 200);
    })
    .post('/billing/school-requests', verified, validate('json', schoolRequestInput), async (c) => {
      const me = currentUser(c);
      const id = await createSchoolRequest(deps.db, me.userId, c.req.valid('json'));
      deps.log.info({ request: id }, 'billing.school_request');
      await emailUser(deps.db, deps.mailer, me.userId, { template: 'school-request-received', data: { school: c.req.valid('json').school } });
      return c.json({ id }, 201);
    })

    // The provider's webhook (doc 18 §4): the raw body, its signature, then each event once.
    .post('/billing/webhook', async (c) => {
      const secret = deps.config.env.STRIPE_WEBHOOK_SECRET;
      if (!secret) throw new AppError('not_found');
      const raw = await c.req.text();
      let event;
      try { event = await verifyEvent(raw, c.req.header('Stripe-Signature'), secret); } catch (e) {
        if (e instanceof SignatureError) { deps.log.warn({ reason: e.message }, 'billing.webhook_refused'); throw new AppError('auth.forbidden'); }
        throw e;
      }
      const outcome = await handleEvent({ db: deps.db, log: deps.log, mailer: deps.mailer, origin, now: deps.now() }, event);
      deps.log.info({ event: event.id, type: event.type, outcome }, 'billing.webhook');
      return c.json({ received: true, outcome }, 200);
    })

    // ── Back office (doc 22 §10) ──
    .get('/admin/school-requests', staff, validate('query', z.strictObject({ status: z.enum(SCHOOL_REQUEST_STATUSES).optional() })), async (c) =>
      c.json({ requests: await listSchoolRequests(deps.db, c.req.valid('query').status) }, 200))
    .patch('/admin/school-requests/:id', staff, validate('param', idParam), validate('json', z.strictObject({ status: z.enum(SCHOOL_REQUEST_STATUSES) })), async (c) =>
      c.json(await setRequestStatus(deps.db, currentUser(c).userId, c.req.valid('param').id, c.req.valid('json').status), 200))
    .get('/admin/orgs', staff, validate('query', z.strictObject({ q: z.string().max(80).default('') })), async (c) =>
      c.json({ orgs: await searchOrgs(deps.db, c.req.valid('query').q) }, 200))
    .get('/admin/licences', staff, async (c) => c.json({ licences: await listLicences(deps.db) }, 200))
    .post('/admin/licences', staff, validate('json', licenceInput), async (c) => {
      const { view, managers } = await createLicence(deps.db, currentUser(c).userId, c.req.valid('json'));
      for (const m of managers) {
        await deps.mailer?.send({ to: m.email, userId: m.id, locale: m.locale, message: { template: 'licence-activated', data: { school: view.orgName, date: view.endsAt, url: `${origin}/scoala/${view.orgId}` } } });
      }
      return c.json(view, 201);
    })
    .patch('/admin/licences/:id', staff, validate('param', idParam), validate('json', licenceChange), async (c) =>
      c.json(await changeLicence(deps.db, currentUser(c).userId, c.req.valid('param').id, c.req.valid('json'), deps.now()), 200))
    .get('/admin/grants', staff, async (c) => c.json({ grants: await listManualGrants(deps.db) }, 200))
    .post('/admin/grants', staff, validate('json', manualGrantInput), async (c) =>
      c.json(await createManualGrant(deps.db, currentUser(c).userId, c.req.valid('json'), deps.now()), 201))
    .delete('/admin/grants/:id', staff, validate('param', idParam), async (c) => {
      await revokeManualGrant(deps.db, currentUser(c).userId, c.req.valid('param').id, deps.now());
      return c.body(null, 204);
    });
}
