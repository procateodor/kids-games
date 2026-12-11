import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { describe, expect, it } from 'vitest';
import {
  ENTITLEMENT_AUDIENCE, ENTITLEMENT_ISSUER, contentManifest, entitlementsResponse, keySet, type ClassesResponse, type EntitlementsResponse, type PairingStart,
} from '@poiana/shared';
import { user } from '../src/db/auth-schema';
import { entitlementGrant } from '../src/db/schema';
import { createSigner } from '../src/lib/crypto';
import { loadContent } from '../src/modules/content/policy';
import { resolve, tokenExpiry, type GrantRow } from '../src/modules/entitlements/policy';
import { as, cookiesOf, json, testApp, verifiedAdult } from './helpers';

/** Doc 13 Phase 17 §12: the resolution's truth table, the token, and who may read plus content (doc 18 not received: D-084). */
type T = Awaited<ReturnType<typeof testApp>>;
const NOW = new Date('2027-01-15T10:00:00Z');
const day = 86_400_000;
const g = (o: Partial<GrantRow> & Pick<GrantRow, 'source' | 'plan'>): GrantRow => ({ startsAt: new Date(NOW.getTime() - day), endsAt: null, revokedAt: null, ...o });

describe('resolution (doc 18 §2)', () => {
  const cases: [string, GrantRow[], 'user' | 'device', boolean, string[], string][] = [
    ['no grant: the free plan', [], 'user', true, ['profiles.children'], 'free'],
    ['a board with no grant: nothing', [], 'device', true, [], 'free'],
    ['a trial: everything', [g({ source: 'trial', plan: 'family', endsAt: new Date(NOW.getTime() + day) })], 'user', true, ['content.plus', 'classes.multiple', 'profiles.children', 'offline.packs'], 'free'],
    ['an ended trial: free', [g({ source: 'trial', plan: 'family', endsAt: new Date(NOW.getTime() - 1) })], 'user', true, ['profiles.children'], 'free'],
    ['a grant not started yet: free', [g({ source: 'plan', plan: 'teacher', startsAt: new Date(NOW.getTime() + 1) })], 'user', true, ['profiles.children'], 'free'],
    ['a revoked plan: free', [g({ source: 'plan', plan: 'teacher', revokedAt: NOW })], 'user', true, ['profiles.children'], 'free'],
    ['the teacher plan', [g({ source: 'plan', plan: 'teacher' })], 'user', true, ['content.plus', 'classes.multiple', 'profiles.children', 'offline.packs'], 'teacher'],
    ['the family plan', [g({ source: 'plan', plan: 'family' })], 'user', true, ['content.plus', 'profiles.children', 'offline.packs'], 'family'],
    ['a school licence names the school plan', [g({ source: 'plan', plan: 'family' }), g({ source: 'licence', plan: 'school' })], 'user', true, ['content.plus', 'classes.multiple', 'profiles.children', 'offline.packs'], 'school'],
    ['a board keeps content only', [g({ source: 'plan', plan: 'teacher' })], 'device', true, ['content.plus', 'offline.packs'], 'teacher'],
    ['plus content switched off', [g({ source: 'plan', plan: 'teacher' })], 'user', false, ['classes.multiple', 'profiles.children'], 'teacher'],
    ['an unknown plan or source gives nothing', [g({ source: 'plan', plan: 'gold' }), g({ source: 'gift', plan: 'teacher' })], 'user', true, ['profiles.children'], 'free'],
  ];
  it.each(cases)('%s', (_, grants, actor, plusContent, caps, plan) => {
    const r = resolve({ grants, actor, plusContent, now: NOW });
    expect(r.capabilities).toEqual(caps);
    expect(r.plan).toBe(plan);
  });

  it('bounds the token by the offline allowance and by the end of the grants', () => {
    expect(tokenExpiry([], NOW, 7).getTime()).toBe(NOW.getTime() + 7 * day);
    expect(tokenExpiry([g({ source: 'trial', plan: 'family', endsAt: new Date(NOW.getTime() + 2 * day) })], NOW, 7).getTime()).toBe(NOW.getTime() + 2 * day);
    expect(tokenExpiry([g({ source: 'trial', plan: 'family', endsAt: new Date(NOW.getTime() + 2 * day) }), g({ source: 'plan', plan: 'teacher' })], NOW, 7).getTime()).toBe(NOW.getTime() + 7 * day);
  });
});

describe('the offline token (doc 18 §5)', () => {
  it('is accepted before it expires and refused after, with a wrong key, or altered', async () => {
    const s = await createSigner({});
    const token = await s.sign({ sub: 'u:1', cap: ['content.plus'], plan: 'free' }, new Date(NOW.getTime() + day), NOW);
    expect((await s.verify(token, NOW)).cap).toEqual(['content.plus']);
    await expect(s.verify(token, new Date(NOW.getTime() + day + 1000))).rejects.toThrow();
    const other = await createSigner({});
    await expect(other.verify(token, NOW)).rejects.toThrow();
    const [h, p, sig] = token.split('.');
    const altered = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(p!, 'base64url').toString()), cap: ['content.plus', 'classes.multiple'] })).toString('base64url');
    await expect(s.verify(`${h}.${altered}.${sig}`, NOW)).rejects.toThrow();
    // A token signed with the right kid but another key, and one with no signature, are refused too.
    const pair = await generateKeyPair('ES256');
    const forged = await new SignJWT({ cap: ['content.plus'] }).setProtectedHeader({ alg: 'ES256', kid: s.kid }).setIssuer(ENTITLEMENT_ISSUER)
      .setAudience(ENTITLEMENT_AUDIENCE).setExpirationTime(Math.floor(NOW.getTime() / 1000) + 3600).sign(pair.privateKey);
    await expect(s.verify(forged, NOW)).rejects.toThrow();
    await expect(s.verify(`${h}.${p}.`, NOW)).rejects.toThrow();
  });

  it('keeps accepting the previous key after a rotation, and publishes only public keys', async () => {
    const old = await generateKeyPair('ES256', { extractable: true });
    const oldJwk = { ...(await exportJWK(old.privateKey)), kid: 'k1' };
    const first = await createSigner({ privateJwk: JSON.stringify(oldJwk) });
    const token = await first.sign({ sub: 'u:1', cap: [], plan: 'free' }, new Date(NOW.getTime() + day), NOW);
    const next = await generateKeyPair('ES256', { extractable: true });
    const { d: _d, ...oldPublic } = oldJwk;
    const rotated = await createSigner({ privateJwk: JSON.stringify({ ...(await exportJWK(next.privateKey)), kid: 'k2' }), previous: JSON.stringify([oldPublic]) });
    expect((await rotated.verify(token, NOW)).sub).toBe('u:1');
    const set = keySet.parse(rotated.keySet());
    expect(set.keys.map((k) => k.kid)).toEqual(['k2', 'k1']);
    expect(JSON.stringify(set)).not.toContain('"d"');
    await expect(createSigner({ privateJwk: JSON.stringify(oldPublic) })).rejects.toThrow(/private JWK/);
  });
});

/** Two plus levels, as `content:build` writes them. */
function fixtureContent() {
  const dir = mkdtempSync(join(tmpdir(), 'poiana-plus-'));
  mkdirSync(join(dir, 'levels', 'drumul-lui-tup'), { recursive: true });
  for (const id of ['nav-05', 'nav-06']) writeFileSync(join(dir, 'levels', 'drumul-lui-tup', `${id}.json`), JSON.stringify({ id, access: 'plus' }));
  return loadContent(dir);
}

async function app() {
  const t = await testApp({ auth: true, content: fixtureContent() });
  const adult = await verifiedAdult(t, 'ana@example.test');
  return { t, adult };
}
const ents = async (t: T, cookie: string) => {
  const r = await t.app.request('/api/v1/me/entitlements', as(cookie, 'GET'));
  expect(r.status).toBe(200);
  return entitlementsResponse.parse(await r.json());
};

describe('entitlements and the trial (doc 18 §2, §9)', () => {
  it('a free adult gets the free plan, a token the key set verifies, and the trial once', async () => {
    const { t, adult } = await app();
    const free = await ents(t, adult);
    expect(free).toMatchObject({ plan: 'free', capabilities: ['profiles.children'], trial: { available: true, endsAt: null } });
    const keys = keySet.parse(await (await t.app.request('/api/v1/entitlements/keys')).json());
    expect(keys.keys[0]!.kid).toBe(t.deps.signer.kid);
    expect((await t.deps.signer.verify(free.token, NOW)).cap).toEqual(['profiles.children']);

    const started = await t.app.request('/api/v1/me/trial', as(adult, 'POST', {}));
    expect(started.status).toBe(201);
    const trial = entitlementsResponse.parse(await started.json());
    expect(trial.capabilities).toEqual(['content.plus', 'classes.multiple', 'profiles.children', 'offline.packs']);
    expect(trial.trial).toEqual({ available: false, endsAt: new Date(NOW.getTime() + 14 * day).toISOString() });
    expect(trial.expiresAt).toBe(new Date(NOW.getTime() + 7 * day).toISOString());
    expect((await t.app.request('/api/v1/me/trial', as(adult, 'POST', {}))).status).toBe(409);
  });

  it('the trial needs a verified address and the switch; a board cannot start one', async () => {
    const { t, adult } = await app();
    await t.deps.db.update(user).set({ emailVerified: false });
    expect((await ents(t, adult)).trial.available).toBe(false);
    expect((await t.app.request('/api/v1/me/trial', as(adult, 'POST', {}))).status).toBe(403);
    await t.deps.db.update(user).set({ emailVerified: true });
    await t.switches.set('trial', false);
    expect((await ents(t, adult)).trial.available).toBe(false);
    expect((await t.app.request('/api/v1/me/trial', as(adult, 'POST', {}))).status).toBe(404);
    expect((await t.app.request('/api/v1/me/entitlements', { headers: json })).status).toBe(401);
  });

  it('a trial lets an adult have a second class (Phase 15 constant replaced)', async () => {
    const { t, adult } = await app();
    expect((await t.app.request('/api/v1/classes', as(adult, 'POST', { name: 'Grupa mare' }))).status).toBe(201);
    expect((await t.app.request('/api/v1/classes', as(adult, 'POST', { name: 'Grupa mică' }))).status).toBe(403);
    await t.app.request('/api/v1/me/trial', as(adult, 'POST', {}));
    expect((await t.app.request('/api/v1/classes', as(adult, 'POST', { name: 'Grupa mică' }))).status).toBe(201);
    expect(((await (await t.app.request('/api/v1/classes', as(adult, 'GET'))).json()) as ClassesResponse).capabilities.multiple).toBe(true);
  });
});

describe('plus content (doc 18 §6)', () => {
  it('is refused without content.plus, and served with it, revalidated by hash', async () => {
    const { t, adult } = await app();
    expect((await t.app.request('/api/v1/content/manifest', { headers: json })).status).toBe(401);
    const refused = await t.app.request('/api/v1/content/levels/drumul-lui-tup/nav-05', as(adult, 'GET'));
    expect(refused.status).toBe(403);
    expect(await refused.text()).not.toContain('nav-05"');
    expect((await t.app.request('/api/v1/content/manifest', as(adult, 'GET'))).status).toBe(403);

    await t.app.request('/api/v1/me/trial', as(adult, 'POST', {}));
    const manifest = contentManifest.parse(await (await t.app.request('/api/v1/content/manifest', as(adult, 'GET'))).json());
    expect(manifest.levels.map((l) => l.levelId)).toEqual(['nav-05', 'nav-06']);
    const level = await t.app.request('/api/v1/content/levels/drumul-lui-tup/nav-05', as(adult, 'GET'));
    expect(level.status).toBe(200);
    expect(await level.json()).toEqual({ id: 'nav-05', access: 'plus' });
    expect(level.headers.get('Cache-Control')).toBe('private, no-cache');
    expect(level.headers.get('Vary')).toContain('Cookie');
    const etag = level.headers.get('ETag')!;
    expect(etag).toBe(`"${manifest.levels[0]!.hash}"`);
    const again = await t.app.request('/api/v1/content/levels/drumul-lui-tup/nav-05', { headers: { ...json, Cookie: adult, 'If-None-Match': etag } });
    expect(again.status).toBe(304);
    expect((await t.app.request('/api/v1/content/levels/drumul-lui-tup/nav-01', as(adult, 'GET'))).status).toBe(404);
    expect((await t.app.request('/api/v1/content/levels/drumul-lui-tup/..%2Fsecret', as(adult, 'GET'))).status).toBe(400);
    expect((await t.app.request('/api/v1/content/audio/ro/nav-05.intro.mp3', as(adult, 'GET'))).status).toBe(404);

    // The switch takes content away from everyone at once; an ended grant does too.
    await t.switches.set('plusContent', false);
    expect((await t.app.request('/api/v1/content/manifest', as(adult, 'GET'))).status).toBe(403);
    await t.switches.set('plusContent', true);
    await t.deps.db.update(entitlementGrant).set({ endsAt: new Date(NOW.getTime() - 1) });
    expect((await t.app.request('/api/v1/content/manifest', as(adult, 'GET'))).status).toBe(403);
  });

  it('a board has what its class has: the teacher\'s for their class, the school\'s licence for a school class', async () => {
    const { t, adult } = await app();
    const classId = ((await (await t.app.request('/api/v1/classes', as(adult, 'POST', { name: 'Grupa mare' }))).json()) as { id: string }).id;
    const start = (await (await t.app.request('/api/v1/devices/pairings', { method: 'POST', headers: json, body: '{}' })).json()) as PairingStart;
    await t.app.request('/api/v1/devices', as(adult, 'POST', { code: start.code, classId, name: 'Tabla' }));
    const board = cookiesOf(await t.app.request(`/api/v1/devices/pairings/${start.id}/claim`, { method: 'POST', headers: json, body: JSON.stringify({ secret: start.secret }) }));
    const boardEnts = async () => entitlementsResponse.parse(await (await t.app.request('/api/v1/me/entitlements', { headers: { ...json, Cookie: board } })).json()) as EntitlementsResponse;
    expect((await boardEnts()).capabilities).toEqual([]);
    expect((await t.app.request('/api/v1/content/manifest', { headers: { ...json, Cookie: board } })).status).toBe(403);
    await t.app.request('/api/v1/me/trial', as(adult, 'POST', {}));
    const b = await boardEnts();
    expect(b.capabilities).toEqual(['content.plus', 'offline.packs']);
    expect(b.trial.available).toBe(false);
    expect((await t.deps.signer.verify(b.token, NOW)).sub).toMatch(/^d:/);
    expect((await t.app.request('/api/v1/content/levels/drumul-lui-tup/nav-06', { headers: { ...json, Cookie: board } })).status).toBe(200);
    expect((await t.app.request('/api/v1/me/trial', { method: 'POST', headers: { ...json, Cookie: board }, body: '{}' })).status).toBe(401);

    // A school class: the teacher's own trial does not reach it, the school's licence does.
    const created = await t.app.request('/api/auth/organization/create', as(adult, 'POST', { name: 'Școala 1', slug: 'scoala-1' }));
    const orgId = ((await created.json()) as { id: string }).id;
    const schoolClassId = ((await (await t.app.request(`/api/v1/orgs/${orgId}/classes`, as(adult, 'POST', { name: 'Clasa I' }))).json()) as { id: string }).id;
    const s2 = (await (await t.app.request('/api/v1/devices/pairings', { method: 'POST', headers: json, body: '{}' })).json()) as PairingStart;
    await t.app.request('/api/v1/devices', as(adult, 'POST', { code: s2.code, classId: schoolClassId, name: 'Tabla 2' }));
    const board2 = cookiesOf(await t.app.request(`/api/v1/devices/pairings/${s2.id}/claim`, { method: 'POST', headers: json, body: JSON.stringify({ secret: s2.secret }) }));
    expect((await t.app.request('/api/v1/content/manifest', { headers: { ...json, Cookie: board2 } })).status).toBe(403);
    await t.deps.db.insert(entitlementGrant).values({ orgId, source: 'licence', plan: 'school', startsAt: new Date(NOW.getTime() - day) });
    expect((await t.app.request('/api/v1/content/manifest', { headers: { ...json, Cookie: board2 } })).status).toBe(200);
    const [own] = await t.deps.db.select().from(entitlementGrant).where(eq(entitlementGrant.source, 'licence'));
    expect(own?.orgId).toBe(orgId);
  });
});
