import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { GATE_LOCK_MS, newQuestion, useGate } from './gate';
import { ACCOUNT_KEYS, SESSION_KEY, useSession, type Profile } from './sessionStore';
import { retryPendingSignOut, signOut } from './signOut';
import type { AuthError} from './authApi';
import { signInPassword } from './authApi';
import { queryClient } from '@/platform/api/queryClient';
import { loadClass, useProgress } from '@/platform/progress/progressStore';
import { useSettings } from '@/platform/settings/settingsStore';

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const ana: Profile = { id: 'u1', name: 'Ana', locale: 'ro', emailVerified: true, twoFactorEnabled: false };

describe('adult gate (doc 22 §2)', () => {
  beforeEach(() => { useGate.getState().close(); useGate.getState().unlock(); });

  it('asks a two-digit by one-digit product', () => {
    for (const r of [0, 0.5, 0.9999]) {
      const q = newQuestion(() => r);
      expect(q.a).toBeGreaterThanOrEqual(12); expect(q.a).toBeLessThanOrEqual(19);
      expect(q.b).toBeGreaterThanOrEqual(3); expect(q.b).toBeLessThanOrEqual(9);
    }
  });

  it('opens on the right answer', () => {
    const { a, b } = useGate.getState().question;
    expect(useGate.getState().answer(a * b)).toBe('pass');
    expect(useGate.getState().passed).toBe(true);
  });

  it('locks for 30 seconds after three wrong answers, then asks a new question', () => {
    const g = useGate.getState;
    const { a, b } = g().question;
    expect(g().answer(a * b + 1, 1000)).toBe('wrong');
    expect(g().answer(a * b + 1, 1000)).toBe('wrong');
    expect(g().answer(a * b + 1, 1000)).toBe('locked');
    expect(g().answer(a * b, 1000 + GATE_LOCK_MS - 1)).toBe('locked');   // even the right answer, while locked
    expect(g().passed).toBe(false);
    g().unlock();
    expect(g().wrong).toBe(0);
    const q = g().question;
    expect(g().answer(q.a * q.b, 1000 + GATE_LOCK_MS)).toBe('pass');
  });

  it('closes behind the adult', () => {
    const { a, b } = useGate.getState().question;
    useGate.getState().answer(a * b);
    useGate.getState().close();
    expect(useGate.getState().passed).toBe(false);
  });
});

describe('session store (doc 11 A.7)', () => {
  beforeEach(() => localStorage.clear());

  it('stores the public profile only', () => {
    useSession.getState().setProfile(ana);
    expect(JSON.parse(localStorage.getItem(SESSION_KEY)!)).toEqual({ v: 1, user: ana });
  });

  it('keeps a marker when the server could not be told of a sign-out', () => {
    useSession.getState().setProfile(ana);
    useSession.getState().clear(true);
    expect(JSON.parse(localStorage.getItem(SESSION_KEY)!)).toEqual({ v: 1, pendingSignOut: true });
    useSession.getState().clear(false);
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('reads a stored profile at start-up and ignores anything malformed', async () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ v: 1, user: ana }));
    vi.resetModules();
    expect((await import('./sessionStore')).useSession.getState().profile).toEqual(ana);
    for (const bad of ['{', JSON.stringify({ v: 2, user: ana }), JSON.stringify({ v: 1, user: { name: 'x' } })]) {
      localStorage.setItem(SESSION_KEY, bad);
      vi.resetModules();
      const s = (await import('./sessionStore')).useSession.getState();
      expect([s.profile, s.pendingSignOut]).toEqual([null, false]);
    }
  });
});

/** A local class with one attempt: what must survive a sign-out. */
const kept = {
  profile: { id: 'local', name: 'Clasa mea' }, levels: {},
  history: [{ id: '0190a3b4-0000-7000-8000-0000000000aa', levelId: 'nav-01', gameId: 'drumul-lui-tup', startedAt: '2026-12-01T10:00:00.000Z',
    durationMs: 1000, outcome: 'completed', moves: 1, runs: 1, retries: 0, hintsShown: 0, restarts: 0 }],
};

describe('sign-out (doc 11 A.11)', () => {
  beforeEach(() => {
    localStorage.clear();
    useSession.getState().setProfile(ana);
    for (const k of ACCOUNT_KEYS) localStorage.setItem(k, '{}');
    localStorage.setItem('poiana.progress.v1', JSON.stringify({ state: { ...kept, version: 1 }, version: 1 }));
    localStorage.setItem('poiana.progress.v1:0190a3b4-0000-7000-8000-000000000001', JSON.stringify({ state: kept, version: 1 }));
    queryClient.setQueryData(['me'], { name: 'Ana' });
  });

  it('revokes the session, then removes account data and keeps the local class', async () => {
    let called = 0;
    server.use(http.post('*/api/auth/sign-out', () => { called++; return HttpResponse.json({ success: true }); }));
    expect(await signOut()).toBe(true);
    expect(called).toBe(1);
    expect(ACCOUNT_KEYS.map((k) => localStorage.getItem(k))).toEqual(ACCOUNT_KEYS.map(() => null));
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
    expect((JSON.parse(localStorage.getItem('poiana.progress.v1') ?? '{}') as { state: typeof kept }).state.history).toEqual(kept.history);
    expect(localStorage.getItem('poiana.progress.v1:0190a3b4-0000-7000-8000-000000000001')).toBeNull();
    expect(queryClient.getQueryData(['me'])).toBeUndefined();
  });

  it('signs out here when offline and finishes on the server later', async () => {
    server.use(http.post('*/api/auth/sign-out', () => HttpResponse.error()));
    expect(await signOut()).toBe(false);
    expect(useSession.getState()).toMatchObject({ profile: null, pendingSignOut: true });
    expect(ACCOUNT_KEYS.map((k) => localStorage.getItem(k))).toEqual(ACCOUNT_KEYS.map(() => null));
    server.use(http.post('*/api/auth/sign-out', () => HttpResponse.json({ success: true })));
    await retryPendingSignOut();
    expect(useSession.getState().pendingSignOut).toBe(false);
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('still removes the account data when switching class or deleting the pack fails', async () => {
    server.use(http.post('*/api/auth/sign-out', () => HttpResponse.json({ success: true })));
    const classes = await import('@/platform/sync/activeClass');
    const renew = await import('@/platform/entitlements/renew');
    const s1 = vi.spyOn(classes, 'switchClass').mockRejectedValue(new Error('storage unavailable'));
    const s2 = vi.spyOn(renew, 'clearEntitlements').mockRejectedValue(new Error('storage unavailable'));
    // The device plays for a synced class, whose progress is in memory.
    const synced = '0190a3b4-0000-7000-8000-000000000001';
    useSettings.getState().set('activeClassId', synced);
    await loadClass(synced, 'Grupa mare');                   // the store saves under the synced class's key now
    const syncedAttempt = { ...kept.history[0]!, outcome: 'completed' as const, id: '0190a3b4-0000-7000-8000-0000000000bb' };
    useProgress.setState({ profile: { id: synced, name: 'Grupa mare' }, history: [syncedAttempt] });
    try {
      expect(await signOut()).toBe(true);
      // The synced class left memory and the device is back on the local class, even though loading it failed.
      expect(useSettings.getState().activeClassId).toBe('local');
      expect(useProgress.getState().profile.id).toBe('local');
      expect(useProgress.getState().history.map((h) => h.id)).not.toContain(syncedAttempt.id);
      expect(localStorage.getItem(`poiana.progress.v1:${synced}`)).toBeNull();
      expect(ACCOUNT_KEYS.map((k) => localStorage.getItem(k))).toEqual(ACCOUNT_KEYS.map(() => null));
      expect(useSession.getState().profile).toBeNull();
      expect(queryClient.getQueryData(['me'])).toBeUndefined();
    } finally { s1.mockRestore(); s2.mockRestore(); }
  });

  it('never overwrites the local class\'s stored progress when reloading it fails', async () => {
    server.use(http.post('*/api/auth/sign-out', () => HttpResponse.json({ success: true })));
    // One module graph for the test and for sign-out's own dynamic imports (an earlier test resets the modules).
    vi.resetModules();
    const { signOut } = await import('./signOut');
    const { loadClass, useProgress } = await import('@/platform/progress/progressStore');
    const { useSettings } = await import('@/platform/settings/settingsStore');
    const synced = '0190a3b4-0000-7000-8000-000000000001';
    useSettings.getState().set('activeClassId', synced);
    await loadClass(synced, 'Grupa mare');                   // the store saves under the synced class's key now
    useProgress.setState({ profile: { id: synced, name: 'Grupa mare' }, history: [] });
    // The real switch runs; only its reload of the local class fails, once (storage hiccup).
    const spy = vi.spyOn(useProgress.persist, 'rehydrate').mockRejectedValueOnce(new Error('storage unavailable'));
    try {
      expect(await signOut()).toBe(true);
      const stored = JSON.parse(localStorage.getItem('poiana.progress.v1') ?? '{}') as { state?: typeof kept };
      expect(stored.state?.history.map((h) => h.id)).toEqual(kept.history.map((h) => h.id));
      expect(useSettings.getState().activeClassId).toBe('local');
      expect(useProgress.getState().profile.id).toBe('local');
      expect(ACCOUNT_KEYS.map((k) => localStorage.getItem(k))).toEqual(ACCOUNT_KEYS.map(() => null));
    } finally { spy.mockRestore(); }
  });

  it('counts a session the server already ended as signed out', async () => {
    server.use(http.post('*/api/auth/sign-out', () => HttpResponse.json({ code: 'UNAUTHORIZED' }, { status: 401 })));
    expect(await signOut()).toBe(true);
    expect(useSession.getState().pendingSignOut).toBe(false);
  });
});

describe('authentication errors', () => {
  const failure = async (res: () => Response) => {
    server.use(http.post('*/api/auth/sign-in/email', res));
    try { await signInPassword({ email: 'ana@example.test', password: 'x' }); } catch (e) { return e as AuthError; }
    throw new Error('expected a failure');
  };

  it('maps the library and the API codes to messages', async () => {
    expect((await failure(() => HttpResponse.json({ code: 'INVALID_EMAIL_OR_PASSWORD' }, { status: 401 }))).failure).toBe('invalidCredentials');
    expect((await failure(() => HttpResponse.json({ code: 'EMAIL_NOT_VERIFIED' }, { status: 403 }))).failure).toBe('unverified');
    const locked = await failure(() => HttpResponse.json(
      { type: 'about:blank', title: 'Locked', status: 429, code: 'auth.locked', requestId: 'r' },
      { status: 429, headers: { 'Content-Type': 'application/problem+json', 'Retry-After': '600' } }));
    expect([locked.failure, locked.retryAfter]).toEqual(['locked', 600]);
    expect((await failure(() => HttpResponse.error())).failure).toBe('network');
    expect((await failure(() => new HttpResponse(null, { status: 502 }))).failure).toBe('network');
  });

  it('sends the client version and no credentials beyond the same-origin cookie', async () => {
    let headers: Headers | undefined;
    server.use(http.post('*/api/auth/sign-in/email', ({ request }) => { headers = request.headers; return HttpResponse.json({}); }));
    await signInPassword({ email: 'ana@example.test', password: 'x' });
    expect(headers?.get('X-Client-Version')).toBeTruthy();
    expect(headers?.get('Authorization')).toBeNull();
  });
});
