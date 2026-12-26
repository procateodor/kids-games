import type { Context, MiddlewareHandler } from 'hono';
import { getConnInfo } from '@hono/node-server/conninfo';
import { csp, STATIC_SECURITY_HEADERS } from '@poiana/shared';
import { problem } from './errors';

/**
 * Step 3 (doc 16 §1.3, doc 21 §2.1): the headers of `packages/shared/src/csp.ts` on every response, errors included.
 * The policy is report-only until `CSP_REPORT_ONLY=false`; HSTS outside local development.
 */
export function securityHeaders(o: { themeScriptHash: string; bootStyleHash?: string; cspReportOnly: boolean; hstsMaxAge: number }): MiddlewareHandler {
  const policy = csp(o.themeScriptHash, o.bootStyleHash);
  return async (c, next) => {
    await next();
    const h = c.res.headers;
    h.set(o.cspReportOnly ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy', policy);
    for (const [k, v] of Object.entries(STATIC_SECURITY_HEADERS)) h.set(k, v);
    if (o.hstsMaxAge > 0) h.set('Strict-Transport-Security', `max-age=${o.hstsMaxAge}; includeSubDomains`);
  };
}

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Step 6 (doc 21 §2.3): a write must come from the app's origin and be JSON. A body-less DELETE included. */
export function originGuard(appOrigin: string, unguarded: (path: string) => boolean): MiddlewareHandler {
  const origin = new URL(appOrigin).origin;
  return async (c, next) => {
    if (SAFE.has(c.req.method) || unguarded(c.req.path)) return next();
    if (c.req.header('Origin') !== origin) return problem(c, 'origin.refused');
    const type = c.req.header('Content-Type') ?? '';
    if (!/^application\/json(\s*;|$)/i.test(type)) return problem(c, 'request.unsupported_type');
    return next();
  };
}

/** The client's address: the socket's with no trusted proxy, else the `hops`-th address from the right of X-Forwarded-For. */
export function clientIp(c: Context, hops: number): string {
  if (hops > 0) {
    const chain = (c.req.header('X-Forwarded-For') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    const ip = chain[chain.length - hops];
    if (ip) return ip;
  }
  try { return getConnInfo(c).remote.address ?? 'unknown'; } catch { return 'unknown'; }
}

/** The network of an address as an address (`203.0.113.0`, `2001:db8:1::`): what the authentication library stores. */
export function ipNetwork(ip: string): string {
  const v4 = /^(?:::ffff:)?(\d+)\.(\d+)\.(\d+)\.\d+$/.exec(ip);
  if (v4) return `${v4[1]}.${v4[2]}.${v4[3]}.0`;
  if (ip.includes(':')) return `${ip.split(':').slice(0, 3).join(':')}::`;
  return '0.0.0.0';
}

/** What a log line may hold of an address: the /24 of IPv4, the /48 of IPv6 (doc 21 §5.1). */
export function ipPrefix(ip: string): string {
  const v4 = /^(?:::ffff:)?(\d+)\.(\d+)\.(\d+)\.\d+$/.exec(ip);
  if (v4) return `${v4[1]}.${v4[2]}.${v4[3]}.0/24`;
  if (ip.includes(':')) return `${ip.split(':').slice(0, 3).join(':')}::/48`;
  return 'unknown';
}
