import { Hono } from 'hono';
import { mePatch } from '@poiana/shared';
import type { AppEnv, Deps } from '../../app';
import { currentUser, requireUser } from '../../auth/guards';
import { validate } from '../../lib/validate';
import { readMe, updateMe } from './service';

/** `/api/v1/me` (doc 16 §4): the signed-in adult's own account. Never cached by a browser or the service worker. */
export function accountRoutes(deps: Deps) {
  return new Hono<AppEnv>()
    .use('/me', requireUser())
    .get('/me', async (c) => {
      c.header('Cache-Control', 'no-store');
      return c.json(await readMe(deps.db, currentUser(c).userId), 200);
    })
    .patch('/me', validate('json', mePatch), async (c) => {
      c.header('Cache-Control', 'no-store');
      return c.json(await updateMe(deps.db, currentUser(c).userId, c.req.valid('json')), 200);
    });
}
