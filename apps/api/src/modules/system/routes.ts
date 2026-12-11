import { Hono } from 'hono';
import { z } from 'zod';
import type { BootstrapResponse } from '@poiana/shared';
import type { AppEnv, Deps } from '../../app';
import { limit } from '../../lib/rate-limit';
import { validate } from '../../lib/validate';

/** Bootstrap takes no parameters: an unknown query key is `validation.failed`, like an unknown field anywhere (doc 15 §6). */
const noQuery = z.strictObject({});

/** `GET /api/v1/bootstrap` (doc 16 §1.3): release, minimum client, server time, switches, legal versions, sign-in options. */
export function systemRoutes(deps: Deps) {
  const { env } = deps.config;
  return new Hono<AppEnv>().get('/bootstrap', limit(deps.limits, 'public', env.TRUSTED_PROXY_HOPS), validate('query', noQuery), (c) => {
    c.header('Cache-Control', 'no-cache');
    return c.json({
      apiVersion: 1 as const, release: env.RELEASE, minClientVersion: env.MIN_CLIENT_VERSION,
      serverTime: deps.now().toISOString(), flags: deps.switches.current(),
      legal: {
        termsVersion: env.LEGAL_TERMS_VERSION ?? null,
        privacyVersion: env.LEGAL_PRIVACY_VERSION ?? null,
        withdrawalWaiverVersion: env.LEGAL_WITHDRAWAL_WAIVER_VERSION ?? null,
      },
      auth: { google: env.GOOGLE_CLIENT_ID !== undefined && env.GOOGLE_CLIENT_SECRET !== undefined },
    } satisfies BootstrapResponse, 200);
  });
}
