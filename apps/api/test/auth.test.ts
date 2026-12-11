import { eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import type { AppEnv } from '../src/app';
import { requireStaff, requireUser, resolveActor } from '../src/auth/guards';
import { consent, emailLog, user } from '../src/db/schema';
import { createLimiters } from '../src/lib/rate-limit';
import { AppError, problem } from '../src/lib/errors';
import { cookiesOf, json, ORIGIN, testApp } from './helpers';

/** Doc 13 Phase 14 §12 and doc 17 §10 (abuse cases; the document itself was not received, D-070). */
const PASSWORD = 'livada-cu-meri-42';
const form = (email: string, extra: object = {}) => ({ name: 'Ana', email, password: PASSWORD, locale: 'ro', accept: { terms: true, privacy: true }, ...extra });
const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  ({ method: 'POST', headers: { ...json, ...headers }, body: JSON.stringify(body) }) as RequestInit;

async function signedUp(t: Awaited<ReturnType<typeof testApp>>, email = 'ana@example.test') {
  const res = await t.app.request('/api/auth/sign-up/email', post('/api/auth/sign-up/email', form(email)));
  expect(res.status).toBe(200);
  return res;
}
/** Follows the verification link of the last e-mail; returns the session cookie it sets. */
async function verified(t: Awaited<ReturnType<typeof testApp>>) {
  const mail = t.mails().at(-1)!;
  expect(mail.message.template).toBe('verify');
  const url = new URL((mail.message.data as { url: string }).url);
  const res = await t.app.request(url.pathname + url.search, { headers: { Origin: ORIGIN } });
  expect([200, 302]).toContain(res.status);
  return cookiesOf(res);
}

describe('sign-up (doc 17 §3)', () => {
  it('needs both documents accepted, and records their versions', async () => {
    const t = await testApp({ auth: true });
    const refused = await t.app.request('/api/auth/sign-up/email', post('', form('ana@example.test', { accept: { terms: true } })));
    expect(refused.status).toBe(400);
    expect((await refused.json()).code).toBe('validation.failed');
    await signedUp(t);
    const [u] = await t.deps.db.select().from(user);
    expect(u).toMatchObject({ email: 'ana@example.test', emailVerified: false, locale: 'ro', staff: false });
    const rows = await t.deps.db.select().from(consent).where(eq(consent.userId, u!.id));
    expect(rows.map((r) => [r.document, r.version]).sort()).toEqual([['privacy', 'unset'], ['terms', 'unset']]);
  });

  it('cannot be used to learn whether an address is registered', async () => {
    const t = await testApp({ auth: true });
    const first = await t.app.request('/api/auth/sign-up/email', post('', form('ana@example.test')));
    const again = await t.app.request('/api/auth/sign-up/email', post('', form('ana@example.test', { name: 'Altcineva', password: 'alta-parola-lunga-7' })));
    expect(again.status).toBe(first.status);
    const shape = (b: Record<string, unknown>) => Object.keys(b).sort();
    expect(shape(await again.json())).toEqual(shape(await first.json()));
    expect(t.mails().filter((m) => m.message.template === 'verify')).toHaveLength(1);
    expect(await t.deps.db.select().from(user)).toHaveLength(1);
  });

  it('queues the verification e-mail without logging the address', async () => {
    const t = await testApp({ auth: true });
    await signedUp(t);
    const [mail] = t.mails();
    expect(mail).toMatchObject({ to: 'ana@example.test', locale: 'ro', message: { template: 'verify' } });
    const [row] = await t.deps.db.select().from(emailLog);
    expect(row).toMatchObject({ template: 'verify', status: 'queued' });
    expect(JSON.stringify(row)).not.toContain('ana@example.test');
    expect(t.logs.text()).not.toContain('ana@example.test');
  });
});

describe('sign-in and sessions (doc 17 §2–§3)', () => {
  it('refuses an unverified account, then signs in once the address is verified', async () => {
    const t = await testApp({ auth: true });
    await signedUp(t);
    const early = await t.app.request('/api/auth/sign-in/email', post('', { email: 'ana@example.test', password: PASSWORD }));
    expect(early.status).toBe(403);
    expect(cookiesOf(early)).toBe('');
    const cookie = await verified(t);
    const me = await t.app.request('/api/v1/me', { headers: { Cookie: cookie } });
    expect(me.status).toBe(200);
    expect(await me.json()).toMatchObject({ email: 'ana@example.test', emailVerified: true, locale: 'ro', twoFactorEnabled: false });
    const signIn = await t.app.request('/api/auth/sign-in/email', post('', { email: 'ana@example.test', password: PASSWORD }));
    expect(signIn.status).toBe(200);
  });

  it('sets a host-only, HttpOnly, Secure, SameSite=Lax cookie named __Secure-poiana.session_token outside local', async () => {
    const t = await testApp({ auth: true, env: { APP_ENV: 'staging' } });
    await signedUp(t);
    const mail = t.mails().at(-1)!;
    const url = new URL((mail.message.data as { url: string }).url);
    const res = await t.app.request(url.pathname + url.search);
    const session = res.headers.getSetCookie().find((c) => c.startsWith('__Secure-poiana.session_token='));
    expect(session).toBeTruthy();
    expect(session).toMatch(/;\s*HttpOnly/i);
    expect(session).toMatch(/;\s*Secure/i);
    expect(session).toMatch(/;\s*SameSite=Lax/i);
    expect(session).toMatch(/;\s*Path=\//i);
    expect(session).not.toMatch(/Domain=/i);
  });

  it('locks an account after five wrong passwords, whatever the address, with Retry-After', async () => {
    const t = await testApp({ auth: true, limits: createLimiters(null) });
    await signedUp(t);
    await verified(t);
    for (let i = 0; i < 5; i++) {
      const wrong = await t.app.request('/api/auth/sign-in/email', post('', { email: 'ana@example.test', password: `gresit-${i}-parola` }, { 'X-Forwarded-For': `198.51.100.${i}` }));
      expect(wrong.status).toBe(401);
    }
    const locked = await t.app.request('/api/auth/sign-in/email', post('', { email: 'ANA@example.test', password: PASSWORD }));
    expect(locked.status).toBe(429);
    expect(locked.headers.get('Retry-After')).toMatch(/^\d+$/);
    expect((await locked.json()).code).toBe('auth.locked');
    const other = await t.app.request('/api/auth/sign-in/email', post('', { email: 'ion@example.test', password: PASSWORD }));
    expect(other.status).toBe(401);                       // another account is not affected
  });

  it('refuses a state-changing request from a foreign Origin, on the library and on /api/v1', async () => {
    const t = await testApp({ auth: true });
    const auth = await t.app.request('/api/auth/sign-in/email', post('', { email: 'ana@example.test', password: PASSWORD }, { Origin: 'https://elsewhere.example' }));
    expect(auth.status).toBe(403);
    expect((await auth.json()).code).toBe('origin.refused');
    const noOrigin = await t.app.request('/api/auth/sign-up/email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form('x@example.test')) });
    expect(noOrigin.status).toBe(403);
    const me = await t.app.request('/api/v1/me', { method: 'PATCH', headers: { 'Content-Type': 'application/json', Origin: 'https://elsewhere.example' }, body: '{"name":"X"}' });
    expect(me.status).toBe(403);
  });

  it('keeps sign-in working in maintenance mode', async () => {
    const t = await testApp({ auth: true, env: { FLAG_MAINTENANCE: 'true' } });
    const res = await t.app.request('/api/auth/sign-up/email', post('', form('ana@example.test')));
    expect(res.status).toBe(200);
    expect((await t.app.request('/api/v1/me', { headers: { 'X-Client-Version': 'dev' } })).status).toBe(503);
  });
});

describe('/api/v1/me (doc 16 §4)', () => {
  it('needs a session; reads and changes only the signed-in adult; refuses unknown fields', async () => {
    const t = await testApp({ auth: true });
    expect((await t.app.request('/api/v1/me')).status).toBe(401);
    await signedUp(t);
    const cookie = await verified(t);
    const patched = await t.app.request('/api/v1/me', { method: 'PATCH', headers: { ...json, Cookie: cookie }, body: JSON.stringify({ name: 'Ana Pop', locale: 'en' }) });
    expect(await patched.json()).toMatchObject({ name: 'Ana Pop', locale: 'en' });
    const unknown = await t.app.request('/api/v1/me', { method: 'PATCH', headers: { ...json, Cookie: cookie }, body: JSON.stringify({ staff: true }) });
    expect(unknown.status).toBe(400);
    expect((await unknown.json()).code).toBe('validation.failed');
    const [u] = await t.deps.db.select().from(user);
    expect(u!.staff).toBe(false);
    const consents = await t.app.request('/api/v1/me/consents', { headers: { Cookie: cookie } });
    expect((await consents.json()).consents).toHaveLength(2);
  });

  it('signing out ends the session on the server', async () => {
    const t = await testApp({ auth: true });
    await signedUp(t);
    const cookie = await verified(t);
    const out = await t.app.request('/api/auth/sign-out', { method: 'POST', headers: { ...json, Cookie: cookie }, body: '{}' });
    expect(out.status).toBe(200);
    expect((await t.app.request('/api/v1/me', { headers: { Cookie: cookie } })).status).toBe(401);
  });
});

describe('magic link and password reset (doc 17 §3)', () => {
  it('sends a magic link only to an existing account, and answers the same either way', async () => {
    const t = await testApp({ auth: true });
    await signedUp(t);
    await verified(t);
    const before = t.mails().length;
    const known = await t.app.request('/api/auth/sign-in/magic-link', post('', { email: 'ana@example.test', callbackURL: '/cont' }));
    const unknown = await t.app.request('/api/auth/sign-in/magic-link', post('', { email: 'nimeni@example.test', callbackURL: '/cont' }));
    expect(unknown.status).toBe(known.status);
    expect(await unknown.text()).toBe(await known.text());
    expect(t.mails().slice(before).map((m) => [m.to, m.message.template])).toEqual([['ana@example.test', 'magic-link']]);
    expect(await t.deps.db.select().from(user)).toHaveLength(1);       // a magic link never creates an account
  });

  it('resets a password, revokes other sessions and tells the owner', async () => {
    const t = await testApp({ auth: true });
    await signedUp(t);
    const cookie = await verified(t);
    const asked = await t.app.request('/api/auth/request-password-reset', post('', { email: 'ana@example.test', redirectTo: '/cont/parola-noua' }));
    expect(asked.status).toBe(200);
    const mail = t.mails().at(-1)!;
    expect(mail.message.template).toBe('reset');
    const link = new URL((mail.message.data as { url: string }).url);
    const followed = await t.app.request(link.pathname + link.search);
    const token = new URL(followed.headers.get('location')!, ORIGIN).searchParams.get('token');
    expect(token).toBeTruthy();
    const reset = await t.app.request('/api/auth/reset-password', post('', { newPassword: 'parola-noua-si-lunga', token }));
    expect(reset.status).toBe(200);
    expect(t.mails().at(-1)!.message.template).toBe('password-changed');
    expect((await t.app.request('/api/v1/me', { headers: { Cookie: cookie } })).status).toBe(401);
    const old = await t.app.request('/api/auth/sign-in/email', post('', { email: 'ana@example.test', password: PASSWORD }));
    expect(old.status).toBe(401);
  });

  it('lifts the sign-in lockout once the password is reset', async () => {
    const t = await testApp({ auth: true, limits: createLimiters(null) });
    await signedUp(t);
    await verified(t);
    for (let i = 0; i < 5; i++) await t.app.request('/api/auth/sign-in/email', post('', { email: 'ana@example.test', password: `gresit-${i}-parola` }));
    expect((await t.app.request('/api/auth/sign-in/email', post('', { email: 'ana@example.test', password: PASSWORD }))).status).toBe(429);
    await t.app.request('/api/auth/request-password-reset', post('', { email: 'ana@example.test', redirectTo: '/cont/parola-noua' }));
    const link = new URL((t.mails().at(-1)!.message.data as { url: string }).url);
    const token = new URL((await t.app.request(link.pathname + link.search)).headers.get('location')!, ORIGIN).searchParams.get('token');
    expect((await t.app.request('/api/auth/reset-password', post('', { newPassword: 'parola-noua-si-lunga', token }))).status).toBe(200);
    const after = await t.app.request('/api/auth/sign-in/email', post('', { email: 'ana@example.test', password: 'parola-noua-si-lunga' }));
    expect(after.status).toBe(200);
  });
});

describe('guards (doc 16 §5.2)', () => {
  const guarded = (actor: AppEnv['Variables']['actor']) => {
    const app = new Hono<AppEnv>();
    app.onError((err, c) => (err instanceof AppError ? problem(c, err.code, err.status) : problem(c, 'internal')));
    app.use(resolveActor({ resolve: async () => actor }));
    app.post('/sync', requireUser({ verified: true }), (c) => c.text('ok'));
    app.post('/checkout', requireUser({ verified: true }), (c) => c.text('ok'));
    app.get('/admin', requireStaff(), (c) => c.text('ok'));
    return app;
  };
  const adult = { kind: 'user' as const, userId: 'u1', sessionId: 's1', emailVerified: false, staff: false, twoFactor: false, locale: 'ro' as const, sessionCreatedAt: new Date() };

  it('an unverified account cannot sync or start a checkout', async () => {
    for (const path of ['/sync', '/checkout']) {
      const res = await guarded(adult).request(path, { method: 'POST' });
      expect(res.status).toBe(403);
      expect((await res.json()).code).toBe('auth.unverified');
      expect((await guarded({ ...adult, emailVerified: true }).request(path, { method: 'POST' })).status).toBe(200);
      expect((await guarded({ kind: 'anonymous' }).request(path, { method: 'POST' })).status).toBe(401);
    }
  });

  it('staff need the staff flag and a second factor', async () => {
    const v = { ...adult, emailVerified: true };
    // Phase 19: anyone who is not staff, a paired board included, is told there is nothing here.
    expect((await (await guarded(v).request('/admin')).json()).code).toBe('not_found');
    expect((await guarded(v).request('/admin')).status).toBe(404);
    expect((await guarded({ kind: 'anonymous' }).request('/admin')).status).toBe(404);
    expect((await (await guarded({ ...v, staff: true }).request('/admin')).json()).code).toBe('auth.second_factor_required');
    expect((await guarded({ ...v, staff: true, twoFactor: true }).request('/admin')).status).toBe(200);
  });
});
