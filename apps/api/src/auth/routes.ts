import { eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { RateLimiterRes } from 'rate-limiter-flexible';
import { z } from 'zod';
import { CONSENT_DOCUMENTS, displayName } from '@poiana/shared';
import type { AppEnv, Deps } from '../app';
import { consent, user } from '../db/schema';
import { recipientHash } from '../email/send';
import { AppError, problem } from '../lib/errors';
import { clientIp, ipNetwork, originGuard } from '../lib/security';
import { CLIENT_IP_HEADER } from './auth';

/** The sign-up form (doc 22 §4): the library's fields plus the documents accepted, which the library never sees. */
export const signUpBody = z.strictObject({
  name: displayName,
  email: z.email().max(254),
  password: z.string().min(10).max(128),
  locale: z.enum(['ro', 'en']).default('ro'),
  callbackURL: z.string().startsWith('/').optional(),
  accept: z.strictObject({ terms: z.literal(true), privacy: z.literal(true) }),
});

export const currentVersions = (env: Deps['config']['env']): Record<(typeof CONSENT_DOCUMENTS)[number], string> => ({
  terms: env.LEGAL_TERMS_VERSION ?? 'unset',
  privacy: env.LEGAL_PRIVACY_VERSION ?? 'unset',
});

/**
 * Step 5 (doc 16 §1.3): `/api/auth/*`, the authentication library, before the maintenance gate so that signing in
 * keeps working during maintenance (doc 21 §6.5). Around the library's own checks this adds:
 * - the explicit origin check on every write (doc 17 §2), the same guard as /api/v1;
 * - the client's address, as its network only (/24, /48), in the one header the library reads; a client's own value is replaced;
 * - the sign-up form's schema and its consents (doc 21 §4), written when the account is created;
 * - five wrong passwords for one account, then `auth.locked` for 15 minutes (doc 17 §10), whatever the address.
 */
export function authRoutes(deps: Deps & { authHandler: (req: Request) => Promise<Response> }) {
  const { env } = deps.config;
  const app = new Hono<AppEnv>();
  app.use('*', originGuard(env.APP_ORIGIN, () => false));

  const forward = (raw: Request, ip: string, body?: string) => {
    const headers = new Headers(raw.headers);
    headers.set(CLIENT_IP_HEADER, ipNetwork(ip));
    if (body !== undefined) headers.delete('content-length');
    return deps.authHandler(new Request(raw.url, { method: raw.method, headers, body: body ?? (raw.method === 'GET' || raw.method === 'HEAD' ? undefined : raw.body), duplex: 'half' } as RequestInit));
  };

  app.post('/sign-up/email', async (c) => {
    const parsed = signUpBody.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      return problem(c, 'validation.failed', 400, { issues: parsed.error.issues.map((i) => ({ path: i.path.map((p) => (typeof p === 'symbol' ? String(p) : p)), code: i.code })) });
    }
    const { accept: _accept, ...form } = parsed.data;
    const email = form.email.toLowerCase();
    const existed = await deps.db.query.user.findFirst({ where: eq(user.email, email), columns: { id: true } });
    const res = await forward(c.req.raw, clientIp(c, env.TRUSTED_PROXY_HOPS), JSON.stringify({ ...form, email }));
    if (res.ok && !existed) {
      const created = await deps.db.query.user.findFirst({ where: eq(user.email, email), columns: { id: true } });
      if (created) {
        const versions = currentVersions(env);
        await deps.db.insert(consent).values(CONSENT_DOCUMENTS.map((document) => ({ userId: created.id, document, version: versions[document] })));
      }
    }
    return res;
  });

  app.post('/sign-in/email', async (c) => {
    const body = await c.req.raw.clone().json().catch(() => null) as { email?: unknown } | null;
    const limiter = deps.limits.signInFailures;
    const key = typeof body?.email === 'string' ? recipientHash(env.AUTH_SECRET, body.email) : null;
    if (limiter && key) {
      const state = await limiter.get(key);
      if (state && state.consumedPoints >= limiter.points) {
        throw new AppError('auth.locked', 429, { retryAfter: Math.max(1, Math.ceil(state.msBeforeNext / 1000)) });
      }
    }
    const res = await forward(c.req.raw, clientIp(c, env.TRUSTED_PROXY_HOPS));
    if (limiter && key) {
      if (res.status === 401) await limiter.consume(key).catch((e: unknown) => { if (!(e instanceof RateLimiterRes)) throw e; });
      else if (res.ok) await limiter.delete(key);
    }
    return res;
  });

  app.on(['GET', 'POST'], '*', (c) => forward(c.req.raw, clientIp(c, env.TRUSTED_PROXY_HOPS)));
  return app;
}
