import type { MiddlewareHandler } from 'hono';
import type pg from 'pg';
import { RateLimiterMemory, RateLimiterPostgres, RateLimiterRes, type RateLimiterAbstract } from 'rate-limiter-flexible';
import { AppError } from './errors';
import { clientIp } from './security';

/**
 * Limit classes (doc 21 §2.4). The numbers of doc 21 §2.4 were in the part of the blueprint this work did not receive:
 * these are placeholders, generous enough for a classroom behind one address, and are replaced when that table is
 * available (DECISIONS.md D-066). `flood` is per address and in memory; the others are stored in Postgres so that every
 * instance shares them.
 */
export const LIMIT_CLASSES = {
  flood: { points: 600, duration: 60 },
  public: { points: 120, duration: 60 },
  telemetry: { points: 30, duration: 60 },
  /** Wrong passwords for one account (doc 17 §10): the sixth attempt within 15 minutes is refused. Keyed by an HMAC of the address. */
  signInFailures: { points: 5, duration: 900 },
  /** Classes and sync, per signed-in adult: a board syncing after every level and a teacher's screens stay far below. */
  sync: { points: 120, duration: 60 },
  /** Board pairing (Phase 16, D-080), per network: codes started, the board's polling, and approvals (guessing). */
  pairingStart: { points: 20, duration: 3600 },
  pairingClaim: { points: 400, duration: 900 },
  pairingApprove: { points: 10, duration: 900 },
} as const;
export type LimitClass = keyof typeof LIMIT_CLASSES;
export type Limiters = Record<LimitClass, RateLimiterAbstract | null>;

/** `pool` null (tests, or `RATE_LIMIT_ENABLED=false`): only the in-memory flood guard. */
export function createLimiters(pool: pg.Pool | null, enabled = true): Limiters {
  if (!enabled) return { flood: null, public: null, telemetry: null, signInFailures: null, sync: null, pairingStart: null, pairingClaim: null, pairingApprove: null };
  const pgLimiter = (name: LimitClass) =>
    pool ? new RateLimiterPostgres({ storeClient: pool, storeType: 'pool', tableName: 'rate_limit', tableCreated: true, clearExpiredByTimeout: true, keyPrefix: name, ...LIMIT_CLASSES[name] }) : new RateLimiterMemory({ keyPrefix: name, ...LIMIT_CLASSES[name] });
  return { flood: new RateLimiterMemory({ keyPrefix: 'flood', ...LIMIT_CLASSES.flood }), public: pgLimiter('public'), telemetry: pgLimiter('telemetry'), signInFailures: pgLimiter('signInFailures'), sync: pgLimiter('sync'),
    pairingStart: pgLimiter('pairingStart'), pairingClaim: pgLimiter('pairingClaim'), pairingApprove: pgLimiter('pairingApprove') };
}

/** Applies one class, keyed by the actor once it is known, else by address; 429 with Retry-After (doc 16 §4.7). */
export function limit(limits: Limiters, cls: LimitClass, hops: number): MiddlewareHandler {
  return async (c, next) => {
    const limiter = limits[cls];
    if (limiter) {
      const key = (c.get('actorRef') as string | undefined) ?? clientIp(c, hops);
      try {
        await limiter.consume(key);
      } catch (e) {
        if (e instanceof RateLimiterRes) throw new AppError('rate.limited', 429, { retryAfter: Math.max(1, Math.ceil(e.msBeforeNext / 1000)) });
        throw e;
      }
    }
    await next();
  };
}
