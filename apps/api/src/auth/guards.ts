import type { Context, MiddlewareHandler } from 'hono';
import type { AppEnv } from '../app';
import { AppError } from '../lib/errors';
import type { Identity, UserActor } from './actor';

/**
 * Step 10 (doc 16 §1.3): resolves the actor of a request. A missing or expired session is the anonymous actor, not
 * an error. `actorRef` (the user id, a random UUID) goes into the request log line; nothing else about the person.
 */
export function resolveActor(identity: Identity): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const actor = await identity.resolve(c.req.raw.headers);
    c.set('actor', actor);
    if (actor.kind === 'user') c.set('actorRef', `u:${actor.userId}`);
    await next();
  };
}

/** A signed-in adult; with `verified`, one whose e-mail address is verified (doc 17 §3: sync and checkout need it). */
export function requireUser(o: { verified?: boolean } = {}): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    currentUser(c, o);
    await next();
  };
}

/** Staff: the flag set by `scripts/create-staff.ts`, and a second factor, always (doc 17 §4). */
export function requireStaff(): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const user = currentUser(c, { verified: true });
    if (!user.staff) throw new AppError('auth.forbidden');
    if (!user.twoFactor) throw new AppError('auth.second_factor_required');
    await next();
  };
}

export function currentUser(c: Context<AppEnv>, o: { verified?: boolean } = {}): UserActor {
  const actor = c.get('actor');
  if (actor.kind !== 'user') throw new AppError('auth.required');
  if (o.verified && !actor.emailVerified) throw new AppError('auth.unverified');
  return actor;
}
