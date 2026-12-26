import { createSigner } from './lib/crypto';
import { loadContent } from './modules/content/policy';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { serve } from '@hono/node-server';
import { createApp } from './app';
import { createAuth } from './auth/auth';
import { authIdentity } from './auth/identity';
import { withDevices } from './modules/devices/identity';
import { expireDevicesJob } from './jobs/expire-devices';
import { createMailer, recipientHash, smtpTransport } from './email/send';
import { sendEmailJob } from './jobs/send-email';
import { reconcileBillingJob } from './jobs/reconcile-billing';
import { remindersJob } from './jobs/reminders';
import { exportDataJob } from './jobs/export-data';
import { deleteAccountsJob } from './jobs/delete-account';
import { retentionJob } from './jobs/retention';
import { stripeProvider } from './modules/billing/provider';
import type { Mailer } from './auth/auth';
import { ConfigError, loadConfig } from './config';
import { createDb } from './db/client';
import { startQueue } from './jobs/queue';
import { createLogger } from './lib/logger';
import { startTelemetry } from './lib/otel';
import { initErrorReporting } from './lib/sentry';
import { createLimiters } from './lib/rate-limit';
import { createReadiness } from './lib/readiness';
import { createSwitches } from './lib/switches';

/**
 * Process entry (doc 16 §1.6): config → logger → database → switches → queue → app → listen; drain on SIGTERM.
 * Metrics and traces (lib/otel.ts) start only when OTEL_EXPORTER_OTLP_ENDPOINT is set; error reporting (lib/sentry.ts,
 * doc 21 §5.3) only when SENTRY_DSN_API is set, and sends only while the `errorReporting` switch is on.
 */
/** Baked in by scripts/build.mjs; under `tsx` (npm run dev) it is read from the migration journal instead. */
function newestMigration(dir: string): number {
  if (typeof __MIGRATION_WHEN__ === 'number') return __MIGRATION_WHEN__;
  const journal = JSON.parse(readFileSync(join(dir, 'meta', '_journal.json'), 'utf8')) as { entries: { when: number }[] };
  return Math.max(...journal.entries.map((e) => e.when));
}

async function main() {
  const config = loadConfig();
  const { env } = config;
  const log = createLogger(env.LOG_LEVEL, env.RELEASE, env.APP_ENV);
  const telemetry = startTelemetry({ endpoint: env.OTEL_EXPORTER_OTLP_ENDPOINT, release: env.RELEASE, env: env.APP_ENV });
  const { pool, db } = createDb(env.DATABASE_URL, env.DATABASE_POOL_MAX);
  const switches = createSwitches(db, config.flags);
  const stopSwitches = await switches.start((err) => log.warn({ err: (err as Error).message }, 'switches.refresh_failed'));
  const reporter = initErrorReporting({ dsn: env.SENTRY_DSN_API, release: env.RELEASE, environment: env.APP_ENV, on: () => switches.current().errorReporting });
  const transport = smtpTransport(env.SMTP_URL);
  // The payment provider (doc 18 §3): only with its key; the key never leaves modules/billing/provider.ts.
  const billing = env.STRIPE_SECRET_KEY ? stripeProvider(env.STRIPE_SECRET_KEY) : null;
  // The reminder and privacy jobs send through the mailer, which sends through the queue: the job reaches it once both exist.
  const late: { mailer: Mailer | null } = { mailer: null };
  const viaMailer: Mailer = { send: async (m) => { await late.mailer?.send(m); } };
  const queue = await startQueue(env.DATABASE_URL, log, env.JOBS_ENABLED ? {
    'email.send': sendEmailJob({ db, transport, from: env.EMAIL_FROM, log }),
    'devices.expire': expireDevicesJob({ db, log }),
    'billing.reconcile': reconcileBillingJob({ db, log, provider: billing }),
    'billing.reminders': remindersJob({ db, log, mailer: viaMailer, origin: env.APP_ORIGIN }),
    'privacy.export': exportDataJob({ db, log, mailer: viaMailer, origin: env.APP_ORIGIN }),
    'privacy.deletions': deleteAccountsJob({ db, log, mailer: viaMailer }),
    'privacy.retention': retentionJob({ db, log }),
  } : null, (err, job) => reporter.capture(err, { job }));
  const mailer = createMailer({ db, jobs: queue, secret: env.AUTH_SECRET, hourlyCap: env.EMAIL_HOURLY_CAP, log });
  late.mailer = mailer;
  log.info({ payments: billing ? 'provider' : env.STRIPE_WEBHOOK_SECRET ? 'webhook-only' : 'off' }, 'billing.mode');
  const limits = createLimiters(pool, env.RATE_LIMIT_ENABLED);
  const auth = createAuth({ env, db, mailer, onPasswordReset: async (email) => { await limits.signInFailures?.delete(recipientHash(env.AUTH_SECRET, email)); } });
  // The hashes of the inline theme script and loading picture of index.html, written to dist/csp.json by the web build (doc 21 §2.1).
  const cspFile = join(env.WEB_ROOT, 'csp.json');
  if (!existsSync(cspFile) && env.APP_ENV !== 'local') throw new ConfigError(`WEB_ROOT: no csp.json (build the web app first)`);
  const { themeScriptHash, bootStyleHash } = existsSync(cspFile) ? JSON.parse(readFileSync(cspFile, 'utf8')) as { themeScriptHash: string; bootStyleHash?: string } : { themeScriptHash: 'sha256-local' } as { themeScriptHash: string; bootStyleHash?: string };

  const signer = await createSigner({ privateJwk: env.ENTITLEMENT_SIGNING_KEY, previous: env.ENTITLEMENT_PREVIOUS_KEYS });
  if (!env.ENTITLEMENT_SIGNING_KEY) log.warn({ kid: signer.kid }, 'entitlements.key_for_this_process');
  const content = loadContent(env.CONTENT_PLUS_DIR);
  log.info({ plusLevels: content.manifest.levels.length }, 'content.loaded');

  let started = false;
  let draining = false;
  const app = createApp({
    config, db, log, limits, now: () => new Date(), jobs: queue, switches, themeScriptHash, bootStyleHash, telemetry: telemetry.middleware,
    authHandler: (req) => auth.handler(req), mailer, signer, content, billing, reporter,
    identity: withDevices(authIdentity(auth), db, env.APP_ENV === 'staging' || env.APP_ENV === 'production', () => new Date()),
    ready: createReadiness(pool, newestMigration(env.MIGRATIONS_DIR), { started: () => started, draining: () => draining, queue: () => queue.started() }),
  });
  const server = serve({
    fetch: app.fetch, port: env.PORT, hostname: '0.0.0.0',
    // Idle connections are closed by the proxy, never by us first (doc 16 §1.6): 65 s and 66 s for a 60 s proxy.
    serverOptions: { keepAliveTimeout: env.HTTP_KEEP_ALIVE_SECONDS * 1000, headersTimeout: env.HTTP_HEADERS_TIMEOUT_SECONDS * 1000 },
  }, (info) => {
    started = true;
    log.info({ port: info.port, telemetry: telemetry.enabled, errorReporting: reporter.enabled }, 'listening');
  });

  // SIGTERM: 1. readyz answers 503; 2. wait DRAIN_SECONDS; 3. finish in-flight requests; 4. stop the queue; 5. close the pool.
  const shutdown = (signal: string) => {
    if (draining) return;
    draining = true;
    log.info({ signal, drainSeconds: env.DRAIN_SECONDS }, 'draining');
    const force = setTimeout(() => process.exit(1), (env.DRAIN_SECONDS + 30) * 1000);
    setTimeout(() => {
      server.close(async () => {
        stopSwitches();
        await queue.stop();
        await pool.end();
        await telemetry.shutdown().catch(() => {});          // flushes the last spans and metrics
        await reporter.flush().catch(() => {});
        clearTimeout(force);
        log.info('stopped');
        process.exit(0);
      });
      if ('closeIdleConnections' in server) server.closeIdleConnections();
    }, env.DRAIN_SECONDS * 1000);
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
