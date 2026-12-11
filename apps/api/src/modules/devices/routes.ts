import { Hono } from 'hono';
import { deleteCookie, setCookie } from 'hono/cookie';
import { z } from 'zod';
import { pairApprove, pairingClaim } from '@poiana/shared';
import type { AppEnv, Deps } from '../../app';
import { currentDevice, currentUser, requireUser } from '../../auth/guards';
import { limit } from '../../lib/rate-limit';
import { validate } from '../../lib/validate';
import { approvePairing, claimPairing, deviceSelf, listDevices, revokeDevice, startPairing, unpairSelf } from './service';
import { COOKIE_MAX_AGE, deviceCookie } from './policy';

const idParam = z.strictObject({ id: z.string().min(1).max(64) });

/**
 * `/api/v1/devices` (doc 17 §7, Phase 16). The board starts and claims a pairing without any session; the adult
 * approves, lists and revokes with theirs; the board reads and ends its own session. Nothing here is cached.
 */
export function deviceRoutes(deps: Deps) {
  const hops = deps.config.env.TRUSTED_PROXY_HOPS;
  const secure = deps.config.env.APP_ENV === 'staging' || deps.config.env.APP_ENV === 'production';
  const cookie = deviceCookie(secure);
  const verified = requireUser({ verified: true });
  return new Hono<AppEnv>()
    .use('/devices', async (c, next) => { c.header('Cache-Control', 'no-store'); await next(); })
    .use('/devices/*', async (c, next) => { c.header('Cache-Control', 'no-store'); await next(); })
    .post('/devices/pairings', limit(deps.limits, 'pairingStart', hops), async (c) => c.json(await startPairing(deps.db, deps.now()), 201))
    .post('/devices/pairings/:id/claim', limit(deps.limits, 'pairingClaim', hops), validate('param', idParam), validate('json', pairingClaim), async (c) => {
      const { status, token } = await claimPairing(deps.db, c.req.valid('param').id, c.req.valid('json').secret, deps.now());
      if (token) setCookie(c, cookie, token, { path: '/', httpOnly: true, sameSite: 'Lax', secure, maxAge: COOKIE_MAX_AGE });
      return c.json(status, 200);
    })
    .post('/devices', verified, limit(deps.limits, 'pairingApprove', hops), validate('json', pairApprove), async (c) => {
      const user = currentUser(c, { verified: true });
      const { device: d, className } = await approvePairing(deps.db, user.userId, c.req.valid('json'), deps.now());
      const [adult] = await deps.db.query.user.findMany({ where: (u, { eq }) => eq(u.id, user.userId), limit: 1 });
      if (adult && deps.mailer) {
        await deps.mailer.send({
          to: adult.email, userId: adult.id, locale: adult.locale === 'en' ? 'en' : 'ro',
          message: { template: 'device-paired', data: { device: d.name, className, date: d.createdAt, url: `${deps.config.env.APP_ORIGIN}/cont/dispozitive` } },
        });
      }
      return c.json({ id: d.id, name: d.name, classId: d.classId, className, createdAt: d.createdAt.toISOString(), lastSeenAt: d.lastSeenAt.toISOString() }, 201);
    })
    .get('/devices', verified, async (c) => c.json({ devices: await listDevices(deps.db, currentUser(c).userId) }, 200))
    .get('/devices/self', async (c) => c.json(await deviceSelf(deps.db, currentDevice(c).deviceId), 200))
    .delete('/devices/self', async (c) => {
      await unpairSelf(deps.db, currentDevice(c).deviceId, deps.now());
      deleteCookie(c, cookie, { path: '/', secure });
      return c.body(null, 204);
    })
    .delete('/devices/:id', verified, validate('param', idParam), async (c) => {
      await revokeDevice(deps.db, currentUser(c).userId, c.req.valid('param').id, deps.now());
      return c.body(null, 204);
    });
}
