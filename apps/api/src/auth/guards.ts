import type { Context, MiddlewareHandler } from 'hono';
import type { AppEnv } from '../app';
import { AppError } from '../lib/errors';
import type { DeviceActor, Identity, UserActor } from './actor';

/**
 * Step 10 (doc 16 §1.3): resolves the actor of a request. A missing or expired session is the anonymous actor, not
 * an error. `actorRef` (the user id, a random UUID) goes into the request log line; nothing else about the person.
 */
export function resolveActor(identity: Identity): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const actor = await identity.resolve(c.req.raw.headers);
    c.set('actor', actor);
    if (actor.kind === 'user') c.set('actorRef', `u:${actor.userId}`);
    else if (actor.kind === 'device') c.set('actorRef', `d:${actor.deviceId}`);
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

/**
 * Staff: the flag set by `scripts/create-staff.ts`, and a second factor, always (doc 17 §4). Anyone else, a paired
 * board included, is answered `404`, so the back office's routes are not revealed (Phase 19, doc 14 §8.2).
 */
export function requireStaff(): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const actor = c.get('actor');
    if (actor.kind !== 'user' || !actor.staff) throw new AppError('not_found');
    const user = currentUser(c, { verified: true });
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

/** A paired board (doc 17 §7). */
export function currentDevice(c: Context<AppEnv>): DeviceActor {
  const actor = c.get('actor');
  if (actor.kind !== 'device') throw new AppError('auth.required');
  return actor;
}

/**
 * The routes a paired board may call (sync, its class's progress, its own status) accept either actor: the board, or
 * a verified adult. Everything else uses `requireUser`, which a board never passes.
 */
export function requireUserOrDevice(): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    if (c.get('actor').kind !== 'device') currentUser(c, { verified: true });
    await next();
  };
}

/** The class actor of such a route. */
export function classActorOf(c: Context<AppEnv>): { kind: 'user'; userId: string } | { kind: 'device'; deviceId: string; classId: string } {
  const a = c.get('actor');
  if (a.kind === 'device') return a;
  return { kind: 'user', userId: currentUser(c, { verified: true }).userId };
}
