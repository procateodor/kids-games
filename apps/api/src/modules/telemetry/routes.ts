import { Hono } from 'hono';
import type { AppEnv, Deps } from '../../app';
import { limit } from '../../lib/rate-limit';
import { envelopeUrl, parseDsn, relayEnvelope } from './relay';

/**
 * `POST /api/v1/telemetry/errors`: the web app's error reports, relayed (relay.ts). Only a signed-in adult's reports
 * go further, only while the `errorReporting` switch is on and the web project is configured. The answer is 204
 * whatever happens, so the endpoint tells a caller nothing; the Origin check is skipped for `/telemetry/` (the
 * SDK sends `text/plain`), so this route writes nothing and only forwards.
 */
export function telemetryRoutes(deps: Deps & { forward?: typeof fetch }) {
  const { env } = deps.config;
  const web = env.SENTRY_DSN_WEB ? parseDsn(env.SENTRY_DSN_WEB) : null;
  const forward = deps.forward ?? fetch;
  return new Hono<AppEnv>().post('/telemetry/errors', limit(deps.limits, 'telemetry', env.TRUSTED_PROXY_HOPS), async (c) => {
    const actor = c.get('actor');
    if (web && actor.kind === 'user' && deps.switches.current().errorReporting) {
      const envelope = relayEnvelope(await c.req.text(), web);
      if (envelope) {
        await forward(envelopeUrl(web), { method: 'POST', body: envelope, headers: { 'Content-Type': 'application/x-sentry-envelope' }, signal: AbortSignal.timeout(5000) })
          .catch((err: unknown) => deps.log.warn({ err: (err as Error).name }, 'telemetry.forward_failed'));
      }
    }
    return c.body(null, 204);
  });
}
