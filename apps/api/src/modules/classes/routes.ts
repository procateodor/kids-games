import { Hono } from 'hono';
import { classCreate, classIdParam, classPatch } from '@poiana/shared';
import type { AppEnv, Deps } from '../../app';
import { classActorOf, currentUser, requireUser, requireUserOrDevice } from '../../auth/guards';
import { limit } from '../../lib/rate-limit';
import { validate } from '../../lib/validate';
import { capable } from '../entitlements/service';
import { classProgress, createClass, listClasses, updateClass } from './service';

/**
 * `/api/v1/classes` (doc 13 Phases 15–16): a verified adult's own classes and their schools'. A class one cannot use is
 * `not_found` on every route. A paired board may read its own class's progress and nothing else here. Never cached.
 */
export function classRoutes(deps: Deps) {
  const verified = requireUser({ verified: true });
  const limited = limit(deps.limits, 'sync', deps.config.env.TRUSTED_PROXY_HOPS);
  return new Hono<AppEnv>()
    .use('/classes', limited)
    .use('/classes/*', limited)
    .get('/classes', verified, async (c) => {
      c.header('Cache-Control', 'no-store');
      const userId = currentUser(c).userId;
      return c.json(await listClasses(deps.db, userId, await capable(deps, userId, 'classes.multiple')), 200);
    })
    .post('/classes', verified, validate('json', classCreate), async (c) => {
      c.header('Cache-Control', 'no-store');
      const userId = currentUser(c).userId;
      return c.json(await createClass(deps.db, userId, c.req.valid('json').name, null, await capable(deps, userId, 'classes.multiple')), 201);
    })
    .patch('/classes/:id', verified, validate('param', classIdParam), validate('json', classPatch), async (c) => {
      c.header('Cache-Control', 'no-store');
      const userId = currentUser(c).userId;
      return c.json(await updateClass(deps.db, userId, c.req.valid('param').id, c.req.valid('json'), await capable(deps, userId, 'classes.multiple')), 200);
    })
    .get('/classes/:id/progress', requireUserOrDevice(), validate('param', classIdParam), async (c) => {
      c.header('Cache-Control', 'no-store');
      return c.json(await classProgress(deps.db, classActorOf(c), c.req.valid('param').id), 200);
    });
}
