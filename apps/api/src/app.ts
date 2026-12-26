import { Hono, type MiddlewareHandler } from 'hono';
import { getConnInfo } from '@hono/node-server/conninfo';
import { serveStatic } from '@hono/node-server/serve-static';
import { ipRestriction } from 'hono/ip-restriction';
import { ANONYMOUS_IDENTITY, type Actor, type Identity } from './auth/actor';
import { resolveActor } from './auth/guards';
import { authRoutes } from './auth/routes';
import type { Config } from './config';
import type { Db } from './db/client';
import type { Queue } from './jobs/queue';
import { AppError, problem } from './lib/errors';
import { healthRoutes, requestIds, requestLog, type Logger, type Readiness } from './lib/logger';
import { clientVersion, maintenanceGate, maxBody } from './lib/middleware';
import { limit, type Limiters } from './lib/rate-limit';
import { originGuard, securityHeaders } from './lib/security';
import type { Switches } from './lib/switches';
import { accountRoutes } from './modules/accounts/routes';
import { privacyRoutes } from './modules/privacy/routes';
import { classRoutes } from './modules/classes/routes';
import { syncRoutes } from './modules/sync/routes';
import { childRoutes } from './modules/children/routes';
import { orgRoutes } from './modules/orgs/routes';
import { deviceRoutes } from './modules/devices/routes';
import type { Mailer } from './auth/auth';
import { systemRoutes } from './modules/system/routes';
import { entitlementRoutes } from './modules/entitlements/routes';
import { contentRoutes } from './modules/content/routes';
import type { ContentStore } from './modules/content/policy';
import type { Signer } from './lib/crypto';
import { billingRoutes, WEBHOOK_PATH } from './modules/billing/routes';
import { telemetryRoutes } from './modules/telemetry/routes';
import { routePattern } from './lib/logger';
import type { ErrorReporter } from './lib/sentry';
import { adminRoutes } from './modules/admin/routes';
import type { BillingProvider } from './modules/billing/provider';

export type AppEnv = { Variables: { requestId: string; actorRef?: string; actor: Actor } };

/**
 * Everything a route can reach (doc 16 §1.3). Built once in `index.ts`; tests pass an in-process database and fakes.
 * The authentication library, identity, entitlements and audit writer join in Phases 14–19 (docs 17, 18).
 */
export interface Deps {
  config: Config;
  db: Db;
  log: Logger;
  limits: Limiters;
  now: () => Date;
  jobs: Pick<Queue, 'send'>;
  switches: Switches;
  ready: Readiness;
  themeScriptHash: string;
  /** The style-src hash of the page's loading picture (apps/web/build/bootScreen.ts). */
  bootStyleHash?: string;
  /** lib/otel.ts: a server span and the duration histogram per /api request; absent when telemetry is off. */
  telemetry?: MiddlewareHandler | null;
  /** The authentication library's handler (doc 17 §2), mounted at /api/auth/*; absent, no one can sign in. */
  authHandler?: (req: Request) => Promise<Response>;
  /** Reads the actor from a request's session cookie; absent, every request is anonymous. */
  identity?: Identity;
  /** The e-mail queue (src/email/send.ts), for the messages the API sends itself (doc 22 §8). */
  mailer?: Mailer;
  /** Signs entitlement tokens (lib/crypto.ts, doc 18 §5). */
  signer: Signer;
  /** The plus content; absent, it is read from CONTENT_PLUS_DIR when the routes are built. */
  content?: ContentStore;
  /** The payment provider (modules/billing/provider.ts); absent, there is no checkout, portal or reconciliation. */
  billing?: BillingProvider | null;
  /** Error reporting (lib/sentry.ts); absent, unexpected errors are only logged. */
  reporter?: ErrorReporter;
  /** How the telemetry relay reaches the provider; tests pass a stand-in. */
  forward?: typeof fetch;
}

/** The versioned API. Built by chaining, so that `AppType` carries every route for the typed client (doc 16 §1.4). */
export function createV1(deps: Deps) {
  const { config } = deps;
  return new Hono<AppEnv>()
    .use(clientVersion(config.env.MIN_CLIENT_VERSION))                    // 8
    .use(maintenanceGate(() => deps.switches.current().maintenance))     // 9  read per request
    .use(resolveActor(deps.identity ?? ANONYMOUS_IDENTITY))               // 10
    .route('/', systemRoutes(deps))
    .route('/', accountRoutes(deps))
    .route('/', privacyRoutes(deps))
    .route('/', classRoutes(deps))
    .route('/', syncRoutes(deps))
    .route('/', childRoutes(deps))
    .route('/', orgRoutes(deps))
    .route('/', deviceRoutes(deps))
    .route('/', entitlementRoutes(deps))
    .route('/', contentRoutes(deps))
    .route('/', billingRoutes(deps))
    .route('/', adminRoutes(deps))
    .route('/', telemetryRoutes(deps));
  // …one `.route()` per module as later phases add them
}
export type AppType = ReturnType<typeof createV1>;

/** The whole process: security middleware, health, /api/v1 and the web build (doc 16 §1.3, doc 21 §2.8, §9.3). */
export function createApp(deps: Deps) {
  const { env } = deps.config;
  const hops = env.TRUSTED_PROXY_HOPS;
  const app = new Hono<AppEnv>();

  app.use(requestIds());                                                  // 1  our id only; a client's is ignored
  app.use(requestLog(deps.log, hops));                                    // 2  one line per /api request
  if (deps.telemetry) app.use('/api/*', deps.telemetry);                  // 2b spans and metrics (doc 21 §5.5)
  app.use(securityHeaders({                                               // 3  on every response, errors included
    themeScriptHash: deps.themeScriptHash, bootStyleHash: deps.bootStyleHash,
    cspReportOnly: env.CSP_REPORT_ONLY,
    hstsMaxAge: env.APP_ENV === 'production' || env.APP_ENV === 'staging' ? 63_072_000 : 0,
  }));
  app.use('/api/*', limit(deps.limits, 'flood', hops));                   // 4  per address, in memory
  const syncBody = maxBody('sync');
  const defaultBody = maxBody();
  app.use('/api/*', (c, next) => (c.req.path === '/api/v1/sync' ? syncBody : defaultBody)(c, next));   // 13, before any parsing

  app.route('/api', healthRoutes(deps.ready, env.RELEASE));               // healthz, readyz
  if (deps.authHandler) app.route('/api/auth', authRoutes({ ...deps, authHandler: deps.authHandler }));   // 5  before maintenance
  app.use('/api/v1/*', originGuard(env.APP_ORIGIN, (p) => p.startsWith('/api/v1/telemetry/') || p === WEBHOOK_PATH));   // 6  CSRF: Origin + JSON; the provider's webhook is signed instead
  if (env.ADMIN_IP_ALLOWLIST.length) {
    app.use('/api/v1/admin/*', ipRestriction(getConnInfo, { allowList: env.ADMIN_IP_ALLOWLIST }));  // 7  optional
  }
  app.route('/api/v1', createV1(deps));                                   // 8–14
  app.all('/api/*', (c) => problem(c, 'not_found'));

  // The web build: hashed assets immutable for a year, audio for a day, everything else and the SPA fallback `no-cache`;
  // text files from their precompressed .br or .gz copy (doc 16 §1.6). The service worker file is never cached.
  // `serveStatic` of @hono/node-server 2 calls `onFound` after building its response, so headers are set around it instead.
  const cached = (value: string): MiddlewareHandler => async (c, next) => {
    await next();
    if (c.res.status === 200 || c.res.status === 206 || c.res.status === 304) {
      c.res.headers.set('Cache-Control', value);
      if (!c.res.headers.get('Vary')) c.res.headers.set('Vary', 'Accept-Encoding');
    }
  };
  app.use('/assets/*', cached('public, max-age=31536000, immutable'), serveStatic({ root: env.WEB_ROOT, precompressed: true }));
  app.use('/audio/*', cached('public, max-age=86400'), serveStatic({ root: env.WEB_ROOT }));
  app.use('*', cached('no-cache'), serveStatic({ root: env.WEB_ROOT, precompressed: true }));
  app.get('*', serveStatic({ root: env.WEB_ROOT, path: 'index.html', precompressed: true }));

  app.onError((err, c) => {
    if (err instanceof AppError) return problem(c, err.code, err.status, err.extra);
    deps.log.error({ reqId: c.get('requestId'), err: { name: err.name, message: err.message, stack: err.stack } }, 'unhandled');
    deps.reporter?.capture(err, { route: routePattern(c), status: '500' });
    return problem(c, 'internal');
  });
  return app;
}
