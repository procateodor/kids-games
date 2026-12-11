import { Hono } from 'hono';
import { syncRequest } from '@poiana/shared';
import type { AppEnv, Deps } from '../../app';
import { classActorOf, requireUserOrDevice } from '../../auth/guards';
import { limit } from '../../lib/rate-limit';
import { validate } from '../../lib/validate';
import { sync } from './service';

/**
 * `POST /api/v1/sync` (doc 10 §7.2): a verified adult's device, or a board paired to the class (Phase 16), sends what it played and receives what other devices
 * sent. Never cached; the service worker never sees it (doc 11 part A). More than SYNC_MAX_EVENTS events is
 * `validation.failed`; a body over 256 kB is `request.too_large` (the client halves its batch on either).
 */
export function syncRoutes(deps: Deps) {
  return new Hono<AppEnv>()
    .post('/sync', requireUserOrDevice(), limit(deps.limits, 'sync', deps.config.env.TRUSTED_PROXY_HOPS), validate('json', syncRequest), async (c) => {
      c.header('Cache-Control', 'no-store');
      return c.json(await sync(deps.db, classActorOf(c), c.req.valid('json'), deps.now()), 200);
    });
}
