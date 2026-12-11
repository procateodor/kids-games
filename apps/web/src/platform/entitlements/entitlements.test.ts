import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { exportJWK, generateKeyPair, SignJWT, type CryptoKey } from 'jose';
import { ENTITLEMENT_AUDIENCE, ENTITLEMENT_ISSUER, type Capability, type EntitlementsResponse, type KeySet } from '@poiana/shared';
import { LevelLockedError, LevelNotFoundError } from '@/engine-kit/errors';
import { levelIndex } from '@/platform/catalog/catalog';
import { ENTITLEMENTS_KEY, grants, useEntitlements, type StoredEntitlements } from './store';
import { verifyToken } from './token';
import { levelUrl, PLUS_CACHE, remoteLevelSource } from './remoteLevels';
import { deletePack, downloadPack, PACK_KEY, packStatus, PackError } from './offlinePack';
import { clearEntitlements, refreshEntitlements, startEntitlements, startTrial } from './renew';

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

/** A CacheStorage in memory: jsdom has none. */
class MemoryCaches {
  stores = new Map<string, Map<string, Response>>();
  open(name: string) {
    const s = this.stores.get(name) ?? new Map<string, Response>();
    this.stores.set(name, s);
    return Promise.resolve({
      put: (url: string, r: Response) => { s.set(url, r.clone()); return Promise.resolve(); },
      match: (url: string) => Promise.resolve(s.get(url)?.clone()),
    });
  }
  delete(name: string) { return Promise.resolve(this.stores.delete(name)); }
}
let memory: MemoryCaches;
beforeEach(() => { memory = new MemoryCaches(); vi.stubGlobal('caches', memory); useEntitlements.getState().set(null); });
afterEach(() => { vi.unstubAllGlobals(); });

let key: CryptoKey; let other: CryptoKey; let keys: KeySet;
beforeAll(async () => {
  const a = await generateKeyPair('ES256', { extractable: true });
  const b = await generateKeyPair('ES256', { extractable: true });
  key = a.privateKey; other = b.privateKey;
  keys = { keys: [{ ...(await exportJWK(a.publicKey)), kid: 'k1', alg: 'ES256', use: 'sig' } as KeySet['keys'][number]] };
});

const now = () => Math.floor(Date.now() / 1000);
async function token(cap: Capability[], o: { exp?: number; with?: CryptoKey; kid?: string; aud?: string } = {}) {
  return new SignJWT({ cap, plan: cap.includes('content.plus') ? 'family' : 'free' })
    .setProtectedHeader({ alg: 'ES256', kid: o.kid ?? 'k1' }).setSubject('u1').setIssuer(ENTITLEMENT_ISSUER)
    .setAudience(o.aud ?? ENTITLEMENT_AUDIENCE).setIssuedAt().setExpirationTime(o.exp ?? now() + 7 * 86400).sign(o.with ?? key);
}
const response = async (cap: Capability[], o: Parameters<typeof token>[1] = {}): Promise<EntitlementsResponse> => ({
  plan: cap.includes('content.plus') ? 'family' : 'free', capabilities: cap, sources: [], trial: { available: true, endsAt: null },
  token: await token(cap, o), expiresAt: new Date((o.exp ?? now() + 7 * 86400) * 1000).toISOString(),
});
const stored = async (cap: Capability[], exp = now() + 3600): Promise<StoredEntitlements> => ({
  v: 1, token: await token(cap, { exp }), keys, claims: { cap, plan: 'family', exp: exp * 1000, sub: 'u1' },
  trial: { available: false, endsAt: null }, sources: [], fetchedAt: Date.now(),
});

describe('the offline token (doc 18 §5)', () => {
  it('is accepted before it expires and refused after', async () => {
    const t = await token(['content.plus'], { exp: now() + 60 });
    expect((await verifyToken(t, keys))?.cap).toEqual(['content.plus']);
    expect(await verifyToken(t, keys, new Date(Date.now() + 120_000))).toBeNull();
  });

  it('is refused when signed with another key, altered, or meant for another audience', async () => {
    expect(await verifyToken(await token(['content.plus'], { with: other }), keys)).toBeNull();
    const [h, p, s] = (await token([])).split('.');
    const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(p!, 'base64url').toString()), cap: ['content.plus'] })).toString('base64url');
    expect(await verifyToken(`${h}.${forged}.${s}`, keys)).toBeNull();
    expect(await verifyToken(await token([], { aud: 'elsewhere' }), keys)).toBeNull();
    expect(await verifyToken('not-a-token', keys)).toBeNull();
  });

  it('grants nothing once expired', async () => {
    const d = await stored(['content.plus']);
    expect(grants(d, 'content.plus')).toBe(true);
    expect(grants(d, 'classes.multiple')).toBe(false);
    expect(grants(d, 'content.plus', d.claims.exp + 1)).toBe(false);
    expect(grants(null, 'content.plus')).toBe(false);
  });
});

describe('the store', () => {
  it('keeps the statement under poiana.entitlements.v1 and forgets it on clear', async () => {
    useEntitlements.getState().set(await stored(['content.plus']));
    expect(JSON.parse(localStorage.getItem(ENTITLEMENTS_KEY)!).v).toBe(1);
    await clearEntitlements();
    expect(localStorage.getItem(ENTITLEMENTS_KEY)).toBeNull();
  });
});

describe('isPlayable (doc 18 §7)', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });
  const plus = levelIndex.filter((l) => l.access === 'plus');
  const free = levelIndex.filter((l) => l.access !== 'plus');

  it('opens everything in the games-only build', async () => {
    vi.stubEnv('VITE_PLATFORM', 'off'); vi.resetModules();
    const { isPlayable } = await import('./access');
    expect(levelIndex.every((l) => isPlayable(l.id))).toBe(true);
  });

  it('in the platform build, locks the plus levels until content.plus is granted', async () => {
    vi.stubEnv('VITE_PLATFORM', 'on'); vi.resetModules();
    const { isPlayable, isPlus } = await import('./access');
    const { useEntitlements: store } = await import('./store');
    expect(plus.length).toBeGreaterThan(0);
    expect(plus.every((l) => isPlus(l.id) && !isPlayable(l.id))).toBe(true);
    expect(free.every((l) => isPlayable(l.id))).toBe(true);
    store.getState().set(await stored(['content.plus']));
    expect(levelIndex.every((l) => isPlayable(l.id))).toBe(true);
    store.getState().set(await stored(['content.plus'], now() - 1));
    expect(plus.some((l) => isPlayable(l.id))).toBe(false);
  });
});

describe('renewal', () => {
  const routes = (r: () => Promise<EntitlementsResponse> | EntitlementsResponse) => [
    http.get('/api/v1/me/entitlements', async () => HttpResponse.json(await r())),
    http.get('/api/v1/entitlements/keys', () => HttpResponse.json(keys)),
  ];

  it('stores a statement whose signature checks', async () => {
    const r = await response(['content.plus', 'offline.packs']);
    server.use(...routes(() => r));
    expect(await refreshEntitlements()).toBe('ok');
    expect(useEntitlements.getState().data?.claims.cap).toEqual(['content.plus', 'offline.packs']);
  });

  it('drops a statement that does not check', async () => {
    useEntitlements.getState().set(await stored(['content.plus']));
    const r = await response(['content.plus'], { with: other });
    server.use(...routes(() => r));
    await refreshEntitlements();
    expect(useEntitlements.getState().data).toBeNull();
  });

  it('keeps what is stored offline and clears it when the session has ended', async () => {
    const d = await stored(['content.plus']);
    useEntitlements.getState().set(d);
    server.use(http.get('/api/v1/me/entitlements', () => HttpResponse.error()));
    expect(await refreshEntitlements()).toBe('offline');
    expect(useEntitlements.getState().data).toEqual(d);
    server.use(http.get('/api/v1/me/entitlements', () => HttpResponse.json({ type: 'about:blank', title: 'Sign in', status: 401, code: 'auth.required' }, { status: 401 })));
    expect(await refreshEntitlements()).toBe('signed-out');
    expect(useEntitlements.getState().data).toBeNull();
  });

  it('removes the offline pack when content.plus lapses', async () => {
    useEntitlements.getState().set(await stored(['content.plus']));
    await (await memory.open(PLUS_CACHE)).put('/x', new Response('{}'));
    localStorage.setItem(PACK_KEY, JSON.stringify({ version: 'v', levels: 1, at: 1 }));
    const r = await response([]);
    server.use(...routes(() => r));
    await refreshEntitlements();
    expect(memory.stores.has(PLUS_CACHE)).toBe(false);
    expect(packStatus()).toBeNull();
  });

  it('starts the trial and stores its statement', async () => {
    const r = await response(['content.plus', 'classes.multiple', 'profiles.children', 'offline.packs']);
    server.use(http.post('/api/v1/me/trial', () => HttpResponse.json(r, { status: 201 })), ...routes(() => r));
    await startTrial();
    expect(grants(useEntitlements.getState().data, 'classes.multiple')).toBe(true);
  });

  it('on start, drops a stored statement that no longer checks and fetches a fresh one', async () => {
    useEntitlements.getState().set({ ...(await stored(['content.plus'])), token: await token(['content.plus'], { with: other }) });
    const r = await response([]);
    let asked = 0;
    server.use(...routes(() => { asked++; return r; }));
    const stop = startEntitlements();
    await vi.waitFor(() => expect(asked).toBe(1));
    await vi.waitFor(() => expect(useEntitlements.getState().data?.claims.cap).toEqual([]));
    stop();
  });
});

describe('plus levels (doc 18 §6)', () => {
  const body = { id: 'nav-13' };
  const url = levelUrl('drumul-lui-tup', 'nav-13');

  it('are fetched with the client version and kept in their own cache', async () => {
    let version: string | null = null;
    server.use(http.get(url, ({ request }) => { version = request.headers.get('X-Client-Version'); return HttpResponse.json(body); }));
    expect(await remoteLevelSource('drumul-lui-tup', 'nav-13')).toEqual(body);
    expect(version).toBeTruthy();
    expect(memory.stores.get(PLUS_CACHE)?.has(url)).toBe(true);
  });

  it('come from the cache offline, and are locked when never kept', async () => {
    server.use(http.get(url, () => HttpResponse.error()));
    await expect(remoteLevelSource('drumul-lui-tup', 'nav-13')).rejects.toMatchObject({ reason: 'offline' });
    await (await memory.open(PLUS_CACHE)).put(url, Response.json(body));
    expect(await remoteLevelSource('drumul-lui-tup', 'nav-13')).toEqual(body);
  });

  it('are locked without the capability and not found when unknown', async () => {
    server.use(http.get(url, () => HttpResponse.json({}, { status: 403 })));
    const e = await remoteLevelSource('drumul-lui-tup', 'nav-13').catch((x: unknown) => x);
    expect(e).toBeInstanceOf(LevelLockedError);
    expect((e as LevelLockedError).reason).toBe('no-plan');
    server.use(http.get(url, () => HttpResponse.json({}, { status: 404 })));
    await expect(remoteLevelSource('drumul-lui-tup', 'nav-13')).rejects.toBeInstanceOf(LevelNotFoundError);
  });
});

describe('the offline pack', () => {
  const manifest = { version: 'v1', levels: [{ gameId: 'g', levelId: 'a', hash: 'h1', bytes: 2 }, { gameId: 'g', levelId: 'b', hash: 'h2', bytes: 2 }] };

  it('downloads every level of the manifest, reports progress, and is removed whole', async () => {
    server.use(http.get('/api/v1/content/manifest', () => HttpResponse.json(manifest)),
      http.get('/api/v1/content/levels/g/:id', ({ params }) => HttpResponse.json({ id: params.id })));
    const seen: string[] = [];
    const s = await downloadPack((d, t) => seen.push(`${d}/${t}`));
    expect(seen).toEqual(['0/2', '1/2', '2/2']);
    expect(s).toMatchObject({ version: 'v1', levels: 2 });
    expect(packStatus()).toMatchObject({ levels: 2 });
    expect(memory.stores.get(PLUS_CACHE)?.size).toBe(2);
    await deletePack();
    expect(packStatus()).toBeNull();
    expect(memory.stores.has(PLUS_CACHE)).toBe(false);
  });

  it('says why it stopped', async () => {
    server.use(http.get('/api/v1/content/manifest', () => HttpResponse.json({}, { status: 403 })));
    await expect(downloadPack()).rejects.toMatchObject({ reason: 'locked' });
    server.use(http.get('/api/v1/content/manifest', () => HttpResponse.error()));
    await expect(downloadPack()).rejects.toBeInstanceOf(PackError);
    vi.stubGlobal('caches', undefined);
    await expect(downloadPack()).rejects.toMatchObject({ reason: 'storage' });
  });
});
