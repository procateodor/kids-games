import { Hono } from 'hono';
import { classCreate, classIdParam, classPatch } from '@poiana/shared';
import type { AppEnv, Deps } from '../../app';
import { currentUser, requireUser } from '../../auth/guards';
import { limit } from '../../lib/rate-limit';
import { validate } from '../../lib/validate';
import { classProgress, createClass, listClasses, updateClass } from './service';

/**
 * `/api/v1/classes` (doc 13 Phase 15): a verified adult's own classes. Another adult's class is `not_found` on every
 * route. Never cached by a browser or the service worker.
 */
export function classRoutes(deps: Deps) {
  const verified = requireUser({ verified: true });
  const limited = limit(deps.limits, 'sync', deps.config.env.TRUSTED_PROXY_HOPS);
  return new Hono<AppEnv>()
    .use('/classes', verified, limited)
    .use('/classes/*', verified, limited)
    .get('/classes', async (c) => {
      c.header('Cache-Control', 'no-store');
      return c.json(await listClasses(deps.db, currentUser(c).userId), 200);
    })
    .post('/classes', validate('json', classCreate), async (c) => {
      c.header('Cache-Control', 'no-store');
      return c.json(await createClass(deps.db, currentUser(c).userId, c.req.valid('json').name), 201);
    })
    .patch('/classes/:id', validate('param', classIdParam), validate('json', classPatch), async (c) => {
      c.header('Cache-Control', 'no-store');
      return c.json(await updateClass(deps.db, currentUser(c).userId, c.req.valid('param').id, c.req.valid('json')), 200);
    })
    .get('/classes/:id/progress', validate('param', classIdParam), async (c) => {
      c.header('Cache-Control', 'no-store');
      return c.json(await classProgress(deps.db, currentUser(c).userId, c.req.valid('param').id), 200);
    });
}
