import { Hono } from 'hono';
import { z } from 'zod';
import { PRIVACY_REQUEST_STATUSES, switchesPatch, type FeatureFlags } from '@poiana/shared';
import type { AppEnv, Deps } from '../../app';
import { currentUser, requireStaff } from '../../auth/guards';
import { audit } from '../../lib/audit';
import { validate } from '../../lib/validate';
import { MIN_SEARCH } from './policy';
import {
  endSessions, listAudit, listPrivacyRequestsForStaff, listWebhookEvents, revealEmail, schoolDetail, searchSchools, searchUsers, userDetail,
} from './service';

const idParam = z.strictObject({ id: z.string().min(1).max(64) });

/**
 * The back office, second part (doc 13 Phase 19, doc 22 §10, §10.9): users, schools, data requests, the audit log,
 * the webhook log and the feature switches. Staff with a second factor only; every change and every look at one
 * person's record goes to the audit log. Never cached.
 */
export function adminRoutes(deps: Deps) {
  return new Hono<AppEnv>()
    .use('/admin/*', requireStaff())
    .use('/admin/*', async (c, next) => { c.header('Cache-Control', 'no-store'); await next(); })
    .get('/admin/users', validate('query', z.strictObject({ q: z.string().trim().min(MIN_SEARCH).max(120) })), async (c) =>
      c.json({ users: await searchUsers(deps.db, c.req.valid('query').q) }, 200))
    .get('/admin/users/:id', validate('param', idParam), async (c) =>
      c.json(await userDetail(deps.db, currentUser(c).userId, c.req.valid('param').id, deps.switches.current().plusContent, deps.now()), 200))
    .post('/admin/users/:id/sessions/end', validate('param', idParam), async (c) =>
      c.json({ ended: await endSessions(deps.db, currentUser(c).userId, c.req.valid('param').id) }, 200))
    .post('/admin/reveal', validate('json', z.strictObject({ type: z.enum(['user', 'school_request']), id: z.string().min(1).max(64) })), async (c) =>
      c.json({ email: await revealEmail(deps.db, currentUser(c).userId, c.req.valid('json')) }, 200))
    .get('/admin/schools', validate('query', z.strictObject({ q: z.string().trim().max(120).optional() })), async (c) =>
      c.json({ schools: await searchSchools(deps.db, c.req.valid('query').q ?? '', deps.now()) }, 200))
    .get('/admin/schools/:id', validate('param', idParam), async (c) =>
      c.json(await schoolDetail(deps.db, currentUser(c).userId, c.req.valid('param').id, deps.now()), 200))
    .get('/admin/privacy-requests', validate('query', z.strictObject({ status: z.enum(PRIVACY_REQUEST_STATUSES).optional() })), async (c) =>
      c.json({ requests: await listPrivacyRequestsForStaff(deps.db, c.req.valid('query').status) }, 200))
    .get('/admin/audit', validate('query', z.strictObject({
      targetType: z.string().max(40).optional(), targetId: z.string().max(64).optional(), action: z.string().max(60).optional(), before: z.string().max(64).optional(),
    })), async (c) => c.json({ entries: await listAudit(deps.db, c.req.valid('query')) }, 200))
    .get('/admin/webhooks', validate('query', z.strictObject({ before: z.iso.datetime().optional(), unprocessed: z.enum(['1']).optional() })), async (c) => {
      const q = c.req.valid('query');
      return c.json({ events: await listWebhookEvents(deps.db, { before: q.before, unprocessed: !!q.unprocessed }) }, 200);
    })
    // Doc 16 §3.2: the switches as this process holds them, and a change written to the table every process reads.
    .get('/admin/switches', async (c) => c.json({ flags: deps.switches.current() }, 200))
    .patch('/admin/switches', validate('json', switchesPatch), async (c) => {
      const patch = c.req.valid('json');
      const before = deps.switches.current();
      for (const [key, enabled] of Object.entries(patch) as [keyof FeatureFlags, boolean][]) {
        await deps.switches.set(key, enabled);
        await audit(deps.db, { actorId: currentUser(c).userId, action: 'switch.set', targetType: 'switch', targetId: key, detail: { from: before[key], to: enabled } });
      }
      return c.json({ flags: deps.switches.current() }, 200);
    });
}
