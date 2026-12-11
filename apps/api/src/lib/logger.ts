import { Hono, type Context, type MiddlewareHandler } from 'hono';
import { matchedRoutes } from 'hono/route';
import pino from 'pino';
import { newId } from './ids';
import { clientIp, ipPrefix } from './security';

export type Logger = pino.Logger;

/** Readiness checks (doc 16 §1.5): every one must be true for `GET /api/readyz` to answer 200. */
export interface Readiness {
  database: () => Promise<boolean>;
  migrations: () => Promise<boolean>;
  queue: () => boolean;
  accepting: () => boolean;
}

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

/** Masks e-mail addresses anywhere in a value: logs never hold one (doc 15 §6, doc 21 §5). */
export function scrub(value: unknown, depth = 0): unknown {
  if (typeof value === 'string') return value.replace(EMAIL, '[email]');
  if (depth > 6 || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => scrub(v, depth + 1));
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, scrub(v, depth + 1)]));
}

/**
 * Structured JSON logs (doc 15 §6): no e-mail addresses, names, tokens, cookies or request bodies. The redaction paths
 * of doc 21 §5 were in the part of the blueprint this work did not receive; these cover the headers and fields the API
 * handles in Phase 13, and `scrub` removes e-mail addresses wherever they appear (DECISIONS.md D-066).
 */
export function createLogger(level: string, release: string, env: string, destination?: pino.DestinationStream): Logger {
  return pino({
    level,
    base: { release, env },
    timestamp: pino.stdTimeFunctions.isoTime,
    messageKey: 'msg',
    redact: {
      paths: ['headers.authorization', 'headers.cookie', 'headers["set-cookie"]', '*.headers.authorization', '*.headers.cookie',
        '*.headers["set-cookie"]', 'authorization', 'cookie', 'password', '*.password', 'token', '*.token', 'email', '*.email', 'body', '*.body'],
      censor: '[redacted]',
    },
    formatters: { log: (obj) => scrub(obj) as Record<string, unknown> },
    hooks: { logMethod(args, method) { method.apply(this, args.map((a) => (typeof a === 'string' ? (scrub(a) as string) : a)) as Parameters<typeof method>); } },
  }, destination);
}

/** Step 1 (doc 16 §1.3): our own request id; one sent by a client is ignored. */
export function requestIds(): MiddlewareHandler {
  return async (c, next) => {
    const id = newId();
    c.set('requestId', id);
    c.header('X-Request-Id', id);
    await next();
    c.res.headers.set('X-Request-Id', id);
  };
}

/** The pattern of the handler that answered (`/api/v1/classes/:id`), never the path's values; `/api/*` for the 404 fallback. */
export function routePattern(c: Context): string {
  const handler = matchedRoutes(c).find((r) => r.method !== 'ALL' && r.path !== '/*');
  return handler?.path ?? '/api/*';
}

/** Step 2: one line per request after the handler. Route pattern, never the path's values, the query or the body. */
export function requestLog(log: Logger, hops: number): MiddlewareHandler {
  return async (c, next) => {
    const started = performance.now();
    await next();
    if (!c.req.path.startsWith('/api/')) return;      // static files of the web build are not logged
    log.info({
      reqId: c.get('requestId'), method: c.req.method, route: routePattern(c), status: c.res.status,
      ms: Math.round(performance.now() - started), actorRef: c.get('actorRef'),
      ipPrefix: ipPrefix(clientIp(c, hops)), clientVersion: c.req.header('X-Client-Version')?.slice(0, 40),
    }, 'request');
  };
}

/** `GET /api/healthz` (liveness, touches nothing) and `GET /api/readyz` (doc 16 §1.5). */
export function healthRoutes(ready: Readiness, release: string) {
  return new Hono()
    .get('/healthz', (c) => { c.header('Cache-Control', 'no-store'); return c.json({ ok: true as const, release }); })
    .get('/readyz', async (c) => {
      c.header('Cache-Control', 'no-store');
      const safe = async (f: () => boolean | Promise<boolean>) => { try { return await f(); } catch { return false; } };
      const checks = {
        accepting: await safe(ready.accepting),
        database: await safe(ready.database),
        migrations: await safe(ready.migrations),
        queue: await safe(ready.queue),
      };
      const ok = Object.values(checks).every(Boolean);
      return c.json({ ok, ...checks }, ok ? 200 : 503);
    });
}
