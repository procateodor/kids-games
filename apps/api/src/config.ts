import { z } from 'zod';
import type { FeatureFlags } from '@poiana/shared';

/**
 * The API's configuration, read once from environment variables (doc 15 §5, doc 16 §1.6). The full variable list of
 * doc 16 §9 was in the part of the blueprint this work did not receive; these are the names doc 16 §1 uses, and the
 * later phases add theirs here (DECISIONS.md D-066). Values never appear in a message: an invalid or missing variable
 * stops the process with its name only.
 */
const bool = z.enum(['true', 'false']).transform((v) => v === 'true');
const list = z.string().transform((v) => v.split(',').map((s) => s.trim()).filter(Boolean));
const int = (def: number, min = 0) => z.coerce.number().int().min(min).default(def);

export const envSchema = z.object({
  APP_ENV: z.enum(['local', 'test', 'staging', 'production']),
  PORT: int(8787, 1),
  /** The one origin of app and API, e.g. https://app.poiana.example (doc 15 §1). */
  APP_ORIGIN: z.url(),
  /** The release tag of doc 21 §9.7, or `dev`. */
  RELEASE: z.string().min(1).default('dev'),
  MIN_CLIENT_VERSION: z.string().min(1).default('0'),
  DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, 'must be a postgres:// address'),
  DATABASE_POOL_MAX: int(10, 1),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  /** Proxies in front of the process that append to X-Forwarded-For; 0 means the socket address is the client. */
  TRUSTED_PROXY_HOPS: int(0),
  CSP_REPORT_ONLY: bool.default(true),
  ADMIN_IP_ALLOWLIST: list.default([]),
  /** The built web app (`apps/web/dist`), served by this process outside local development. */
  WEB_ROOT: z.string().min(1).default('../web/dist'),
  MIGRATIONS_DIR: z.string().min(1).default('src/db/migrations'),
  JOBS_ENABLED: bool.default(true),
  RATE_LIMIT_ENABLED: bool.default(true),
  HTTP_KEEP_ALIVE_SECONDS: int(65, 1),
  HTTP_HEADERS_TIMEOUT_SECONDS: int(66, 1),
  DRAIN_SECONDS: int(10),
  FLAG_MAINTENANCE: bool.default(false),
  FLAG_ERROR_REPORTING: bool.default(false),
  FLAG_TRIAL: bool.default(true),
  FLAG_PLUS_CONTENT: bool.default(true),
  /** Hosted checkout (doc 18 §4). Off by default: the blocking questions of doc 18 §10 are open (D-089). */
  FLAG_CHECKOUT: bool.default(false),
  /**
   * The private key that signs entitlement tokens (doc 18 §5, doc 21 §3): an EC P-256 JWK with `d` and `kid`, as JSON. A
   * secret. Required in staging and production; elsewhere a key is made for the life of the process (D-085).
   */
  ENTITLEMENT_SIGNING_KEY: z.string().min(20).optional(),
  /** Public keys still accepted after a rotation: a JSON array of public JWKs. Not secret. */
  ENTITLEMENT_PREVIOUS_KEYS: z.string().optional(),
  /**
   * The payment provider (doc 18 §3–§4): its secret API key and the secret that signs its webhooks. Secrets. The key
   * needs the webhook secret (a subscription we start must be heard back); the webhook secret alone receives events
   * with no checkout, portal or reconciliation; neither, and the webhook refuses every call. Test-mode values only
   * outside production (doc 13 Phase 18 §14).
   */
  STRIPE_SECRET_KEY: z.string().min(10).optional(),
  STRIPE_WEBHOOK_SECRET: z.string().min(10).optional(),
  /** Where `content:build` put the plus levels (doc 18 §6). */
  CONTENT_PLUS_DIR: z.string().min(1).default('content-plus'),
  LEGAL_TERMS_VERSION: z.string().min(1).optional(),
  LEGAL_PRIVACY_VERSION: z.string().min(1).optional(),
  LEGAL_WITHDRAWAL_WAIVER_VERSION: z.string().min(1).optional(),
  GOOGLE_CLIENT_ID: z.string().min(1).optional(),
  GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),
  /** Signs sessions and tokens of the authentication library (doc 17 §2). A secret: at least 32 characters. */
  AUTH_SECRET: z.string().min(32),
  /** The breached-password check (k-anonymity range query, doc 11 B.6). Off only in tests without a network. */
  AUTH_BREACHED_PASSWORD_CHECK: bool.default(true),
  /** SMTP of the transactional e-mail provider (doc 16 §8): smtp(s)://user:password@host:port. May hold a secret. */
  SMTP_URL: z.string().regex(/^smtps?:\/\//, 'must be an smtp:// or smtps:// address'),
  /** The sender, e.g. `Poiana <noreply@app.example>`. */
  EMAIL_FROM: z.string().min(3),
  /** At most this many messages to one address in an hour (doc 16 §8); more are not sent and logged as suppressed. */
  EMAIL_HOURLY_CAP: int(10, 1),
  // Metrics and traces (doc 21 §5.5): the OTLP/HTTP base URL of the backend chosen in task 11; unset, nothing is sent.
  OTEL_EXPORTER_OTLP_ENDPOINT: z.url().optional(),
  /**
   * Error reporting (doc 21 §5.3): the project addresses (DSNs) of the API and of the web app at the provider's EU
   * region. A DSN is an address, not a secret. Unset, nothing is reported; set, reports are sent only while the
   * `errorReporting` switch is on. The web app's reports reach the provider only through this process.
   */
  SENTRY_DSN_API: z.url().optional(),
  SENTRY_DSN_WEB: z.url().optional(),
});
export type Env = z.infer<typeof envSchema>;

export interface Config {
  env: Env;
  /** Defaults of the feature switches; the `feature_switch` table overrides them (doc 16 §3.2). */
  flags: FeatureFlags;
}

export class ConfigError extends Error {}

/** Parses `source`; on failure throws a message that lists variable names and reasons, never values. */
export function loadConfig(source: NodeJS.ProcessEnv = process.env): Config {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => { const name = String(i.path[0] ?? '?'); return `  ${name}: ${source[name] === undefined ? 'missing' : 'invalid'}`; });
    throw new ConfigError(`Invalid configuration:\n${[...new Set(lines)].join('\n')}`);
  }
  const env = parsed.data;
  if (env.GOOGLE_CLIENT_ID !== undefined && env.GOOGLE_CLIENT_SECRET === undefined) throw new ConfigError('Invalid configuration:\n  GOOGLE_CLIENT_SECRET: missing');
  if (env.STRIPE_SECRET_KEY !== undefined && env.STRIPE_WEBHOOK_SECRET === undefined) throw new ConfigError('Invalid configuration:\n  STRIPE_WEBHOOK_SECRET: missing');
  if (env.APP_ENV !== 'production' && env.STRIPE_SECRET_KEY?.startsWith('sk_live_')) throw new ConfigError('Invalid configuration:\n  STRIPE_SECRET_KEY: invalid');
  if ((env.APP_ENV === 'staging' || env.APP_ENV === 'production') && env.ENTITLEMENT_SIGNING_KEY === undefined) throw new ConfigError('Invalid configuration:\n  ENTITLEMENT_SIGNING_KEY: missing');
  return { env, flags: { maintenance: env.FLAG_MAINTENANCE, errorReporting: env.FLAG_ERROR_REPORTING, trial: env.FLAG_TRIAL, plusContent: env.FLAG_PLUS_CONTENT, checkout: env.FLAG_CHECKOUT } };
}
