import { generateKeyPairSync } from 'node:crypto';
import { createSigner } from '../src/lib/crypto';
import { Writable } from 'node:stream';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { createApp, type Deps } from '../src/app';
import { createAuth } from '../src/auth/auth';
import { authIdentity } from '../src/auth/identity';
import { withDevices } from '../src/modules/devices/identity';
import { createMailer, recipientHash, type EmailJob } from '../src/email/send';
import { loadConfig, type Config } from '../src/config';
import type { Db } from '../src/db/client';
import * as schema from '../src/db/schema';
import { createLogger } from '../src/lib/logger';
import { createLimiters, type Limiters } from '../src/lib/rate-limit';
import { createSwitches } from '../src/lib/switches';

export const ORIGIN = 'http://app.test';

/** A signing key made when the tests run (never a committed one), for configurations that require it. */
const runKey = JSON.stringify({ ...generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ format: 'jwk' }), kid: 'test-run' });
export const testEnv = (over: Record<string, string> = {}) => ({
  ...(over.APP_ENV === 'staging' || over.APP_ENV === 'production' ? { ENTITLEMENT_SIGNING_KEY: runKey } : {}),
  APP_ENV: 'test', APP_ORIGIN: ORIGIN, DATABASE_URL: 'postgres://unused', WEB_ROOT: 'test/fixtures/web', RELEASE: 'v2027.01.1',
  AUTH_SECRET: 'test-only-secret-test-only-secret-0000', AUTH_BREACHED_PASSWORD_CHECK: 'false',
  SMTP_URL: 'smtp://localhost:1025', EMAIL_FROM: 'Poiana <noreply@app.test>', ...over,
});

/** An in-process database with every migration applied (doc 16 §11.1). */
export async function testDb(): Promise<Db> {
  const client = new PGlite();
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: 'src/db/migrations' });
  return db as unknown as Db;
}

/** Captures log lines as parsed JSON. */
export function captureLog(level = 'info') {
  const lines: Record<string, unknown>[] = [];
  const stream = new Writable({ write(chunk, _e, cb) { for (const l of String(chunk).split('\n').filter(Boolean)) lines.push(JSON.parse(l) as Record<string, unknown>); cb(); } });
  return { log: createLogger(level, 'test', 'test', stream), lines, text: () => lines.map((l) => JSON.stringify(l)).join('\n') };
}

export async function testApp(over: { env?: Record<string, string>; limits?: Limiters; ready?: Partial<Deps['ready']>; config?: Config; telemetry?: Deps['telemetry']; auth?: boolean; content?: Deps['content']; billing?: Deps['billing']; forward?: Deps['forward']; reporter?: Deps['reporter'] } = {}) {
  const config = over.config ?? loadConfig(testEnv(over.env) as NodeJS.ProcessEnv);
  const db = await testDb();
  const logs = captureLog();
  const switches = createSwitches(db, config.flags);
  await switches.refresh();
  const sent: { queue: string; data: object }[] = [];
  const jobs = { send: async (queue: string, data: object) => { sent.push({ queue, data }); } };
  const limits = over.limits ?? createLimiters(null);
  const deps: Deps = {
    config, db, log: logs.log, limits, now: () => new Date('2027-01-15T10:00:00Z'),
    jobs, switches, themeScriptHash: 'sha256-test',
    ready: { database: async () => true, migrations: async () => true, queue: () => true, accepting: () => true, ...over.ready },
    telemetry: over.telemetry,
    signer: await createSigner({}),
    content: over.content,
    billing: over.billing,
    forward: over.forward,
    reporter: over.reporter,
  };
  if (over.auth) {
    const mailer = createMailer({ db, jobs, secret: config.env.AUTH_SECRET, hourlyCap: config.env.EMAIL_HOURLY_CAP, log: logs.log });
    const auth = createAuth({ env: config.env, db, mailer, onPasswordReset: async (email) => { await limits.signInFailures?.delete(recipientHash(config.env.AUTH_SECRET, email)); } });
    deps.authHandler = (req) => auth.handler(req);
    deps.identity = withDevices(authIdentity(auth), db, false, deps.now);
    deps.mailer = mailer;
  }
  /** The e-mails queued so far, newest last. */
  const mails = () => sent.filter((j) => j.queue === 'email.send').map((j) => j.data as EmailJob);
  return { app: createApp(deps), deps, logs, sent, mails, switches };
}

/** The `name=value` pairs of a response's Set-Cookie headers, as a Cookie header. */
export const cookiesOf = (res: Response) => res.headers.getSetCookie().map((c) => c.split(';')[0] ?? '').filter((c) => c && !c.endsWith('=')).join('; ');

export const json = { 'Content-Type': 'application/json', Origin: ORIGIN };

/** An adult signed up and verified through the real library; returns the session cookie. Needs `testApp({ auth: true })`. */
export async function verifiedAdult(t: Awaited<ReturnType<typeof testApp>>, email: string, password = 'livada-cu-meri-42') {
  const res = await t.app.request('/api/auth/sign-up/email', {
    method: 'POST', headers: json,
    body: JSON.stringify({ name: 'Profesor', email, password, locale: 'ro', accept: { terms: true, privacy: true } }),
  });
  if (res.status !== 200) throw new Error(`sign-up ${res.status}`);
  const mail = t.mails().filter((m) => m.to === email && m.message.template === 'verify').at(-1)!;
  const url = new URL((mail.message.data as { url: string }).url);
  return cookiesOf(await t.app.request(url.pathname + url.search, { headers: { Origin: ORIGIN } }));
}

/** A JSON request with a session cookie. */
export const as = (cookie: string, method: string, body?: unknown): RequestInit =>
  ({ method, headers: { ...json, Cookie: cookie }, body: body === undefined ? undefined : JSON.stringify(body) });
