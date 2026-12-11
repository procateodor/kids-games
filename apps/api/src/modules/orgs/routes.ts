import { Hono } from 'hono';
import { classCreate, orgIdParam } from '@poiana/shared';
import type { AppEnv, Deps } from '../../app';
import { currentUser, requireUser } from '../../auth/guards';
import { limit } from '../../lib/rate-limit';
import { validate } from '../../lib/validate';
import { createClass } from '../classes/service';
import { listOrgs, orgDetail } from './service';

/** `/api/v1/orgs` (doc 17 §5, Phase 16): a verified adult's schools, one school's members and classes, a new school class. */
export function orgRoutes(deps: Deps) {
  const guard = [requireUser({ verified: true }), limit(deps.limits, 'sync', deps.config.env.TRUSTED_PROXY_HOPS)] as const;
  return new Hono<AppEnv>()
    .use('/orgs', ...guard)
    .use('/orgs/*', ...guard)
    .get('/orgs', async (c) => { c.header('Cache-Control', 'no-store'); return c.json(await listOrgs(deps.db, currentUser(c).userId), 200); })
    .get('/orgs/:id', validate('param', orgIdParam), async (c) => {
      c.header('Cache-Control', 'no-store');
      // Invitations are dated by the authentication library's own clock, so their expiry is read with the real time.
      return c.json(await orgDetail(deps.db, currentUser(c).userId, c.req.valid('param').id, new Date()), 200);
    })
    .post('/orgs/:id/classes', validate('param', orgIdParam), validate('json', classCreate), async (c) => {
      c.header('Cache-Control', 'no-store');
      return c.json(await createClass(deps.db, currentUser(c).userId, c.req.valid('json').name, c.req.valid('param').id, false), 201);
    });
}
