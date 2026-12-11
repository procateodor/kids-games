import type { MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { AppError } from './errors';

const BOOTSTRAP = /\/bootstrap$/;

/** Compares release tags like `v2027.03.2` part by part; `dev` and anything unparsable never count as older. */
export function isOlder(version: string, min: string): boolean {
  const parts = (v: string) => (/^v?\d+(\.\d+)*$/.test(v) ? v.replace(/^v/, '').split('.').map(Number) : null);
  const a = parts(version);
  const b = parts(min);
  if (!a || !b) return false;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d < 0;
  }
  return false;
}

/** Step 8 (doc 16 §1.3): `426 client.outdated` for a client older than `MIN_CLIENT_VERSION`, except `bootstrap`. */
export function clientVersion(min: string): MiddlewareHandler {
  return async (c, next) => {
    const v = c.req.header('X-Client-Version');
    if (v && !BOOTSTRAP.test(c.req.path) && isOlder(v, min)) throw new AppError('client.outdated');
    await next();
  };
}

/** Step 9: with the maintenance switch on, `503 service.unavailable` with Retry-After 600, except `bootstrap` (doc 16 §3.2). */
export function maintenanceGate(on: () => boolean): MiddlewareHandler {
  return async (c, next) => {
    if (on() && !BOOTSTRAP.test(c.req.path)) throw new AppError('service.unavailable', 503, { retryAfter: 600 });
    await next();
  };
}

/** Step 13: 64 kB by default, 256 kB for sync (doc 16 §1.5), checked before parsing. */
export function maxBody(kind: 'default' | 'sync' = 'default'): MiddlewareHandler {
  return bodyLimit({ maxSize: kind === 'sync' ? 256 * 1024 : 64 * 1024, onError: () => { throw new AppError('request.too_large'); } });
}
