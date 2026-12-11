import { Hono, type MiddlewareHandler } from 'hono';
import type { AppEnv, Deps } from '../../app';
import { classActorOf, currentUser, requireUser } from '../../auth/guards';
import { emailUser } from '../billing/service';
import { AppError } from '../../lib/errors';
import type { ClassActor } from '../classes/policy';
import { entitlementsFor, startTrial } from './service';

/** An adult (verified or not: the free plan needs no verification) or a paired board. */
const userOrDevice: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (c.get('actor').kind !== 'device') currentUser(c);
  await next();
};
const actorOf = (c: Parameters<MiddlewareHandler<AppEnv>>[0]): ClassActor => {
  const a = c.get('actor');
  return a.kind === 'device' ? classActorOf(c) : { kind: 'user', userId: currentUser(c).userId };
};

/**
 * Entitlements (doc 18 §2, §5): what this adult or board may use, with a signed statement for offline use; the key
 * set that verifies it; the trial (doc 18 §9). The server decides; the app's checks are for presentation only.
 */
export function entitlementRoutes(deps: Deps) {
  const flags = () => deps.switches.current();
  return new Hono<AppEnv>()
    .get('/me/entitlements', userOrDevice, async (c) => {
      c.header('Cache-Control', 'no-store');
      return c.json(await entitlementsFor({ db: deps.db, signer: deps.signer, actor: actorOf(c), flags: flags(), now: deps.now() }), 200);
    })
    .post('/me/trial', requireUser({ verified: true }), async (c) => {
      c.header('Cache-Control', 'no-store');
      if (!flags().trial) throw new AppError('not_found');
      const actor = { kind: 'user' as const, userId: currentUser(c).userId };
      await startTrial(deps.db, actor.userId, deps.now());
      const result = await entitlementsFor({ db: deps.db, signer: deps.signer, actor, flags: flags(), now: deps.now() });
      if (result.trial.endsAt) {
        await emailUser(deps.db, deps.mailer, actor.userId, { template: 'trial-started', data: { date: result.trial.endsAt, url: `${deps.config.env.APP_ORIGIN}/planuri` } });
      }
      return c.json(result, 201);
    })
    .get('/entitlements/keys', (c) => {
      c.header('Cache-Control', 'public, max-age=3600');
      return c.json(deps.signer.keySet(), 200);
    });
}
