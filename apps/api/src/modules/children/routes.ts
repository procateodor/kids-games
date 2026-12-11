import { Hono } from 'hono';
import { childCreate, childPatch, classIdParam } from '@poiana/shared';
import type { AppEnv, Deps } from '../../app';
import { currentUser, requireUser } from '../../auth/guards';
import { limit } from '../../lib/rate-limit';
import { validate } from '../../lib/validate';
import { capable } from '../entitlements/service';
import { createChild, deleteChild, listChildren, updateChild } from './service';

/** `/api/v1/children` (doc 17 §6, Phase 16): a verified adult's child profiles. Another adult's profile is `not_found`. */
export function childRoutes(deps: Deps) {
  const guard = [requireUser({ verified: true }), limit(deps.limits, 'sync', deps.config.env.TRUSTED_PROXY_HOPS)] as const;
  return new Hono<AppEnv>()
    .use('/children', ...guard)
    .use('/children/*', ...guard)
    .get('/children', async (c) => { c.header('Cache-Control', 'no-store'); const userId = currentUser(c).userId;
      return c.json(await listChildren(deps.db, userId, await capable(deps, userId, 'profiles.children')), 200);
    })
    .post('/children', validate('json', childCreate), async (c) => {
      c.header('Cache-Control', 'no-store');
      const userId = currentUser(c).userId;
      return c.json(await createChild(deps.db, userId, c.req.valid('json'), await capable(deps, userId, 'profiles.children')), 201);
    })
    .patch('/children/:id', validate('param', classIdParam), validate('json', childPatch), async (c) => {
      c.header('Cache-Control', 'no-store');
      return c.json(await updateChild(deps.db, currentUser(c).userId, c.req.valid('param').id, c.req.valid('json')), 200);
    })
    .delete('/children/:id', validate('param', classIdParam), async (c) => {
      await deleteChild(deps.db, currentUser(c).userId, c.req.valid('param').id);
      return c.body(null, 204);
    });
}
