import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { newId, type ChildrenResponse, type ClassesResponse, type DeviceSummary, type PairingStart, type SyncResponse } from '@poiana/shared';
import { device, devicePairing } from '../src/db/schema';
import { createLimiters } from '../src/lib/rate-limit';
import { expireDevices } from '../src/modules/devices/service';
import { as, cookiesOf, json, testApp, verifiedAdult } from './helpers';

/** Doc 13 Phase 16 §12: child profiles and board pairing (doc 17 §6–§7 not received: D-079, D-080). */
type T = Awaited<ReturnType<typeof testApp>>;
const NOW = Date.parse('2027-01-15T10:00:00Z');
const attempt = () => ({
  type: 'attempt.completed', id: newId(), levelId: 'nav-01', gameId: 'drumul-lui-tup', occurredAt: new Date(NOW - 3600_000).toISOString(),
  durationMs: 30_000, moves: 4, runs: 1, retries: 0, hintsShown: 0, restarts: 0,
});
const board = (cookie = ''): RequestInit => ({ method: 'GET', headers: { ...json, ...(cookie ? { Cookie: cookie } : {}) } });
const boardPost = (body: unknown, cookie = ''): RequestInit => ({ ...board(cookie), method: 'POST', body: JSON.stringify(body) });

async function ownClass(t: T, cookie: string) {
  const r = await t.app.request('/api/v1/classes', as(cookie, 'POST', { name: 'Grupa mare' }));
  return ((await r.json()) as { id: string }).id;
}

/** A board paired to the adult's class; returns the board's cookie and the device id. */
async function pair(t: T, adult: string, classId: string) {
  const start = (await (await t.app.request('/api/v1/devices/pairings', boardPost({}))).json()) as PairingStart;
  expect(start.code).toMatch(/^[2-9A-HJKMNP-Z]{6}$/);
  const waiting = await t.app.request(`/api/v1/devices/pairings/${start.id}/claim`, boardPost({ secret: start.secret }));
  expect(await waiting.json()).toEqual({ status: 'waiting' });
  const approved = await t.app.request('/api/v1/devices', as(adult, 'POST', { code: start.code.toLowerCase(), classId, name: 'Tabla din 2B' }));
  expect(approved.status).toBe(201);
  const claim = await t.app.request(`/api/v1/devices/pairings/${start.id}/claim`, boardPost({ secret: start.secret }));
  const body = (await claim.json()) as { status: string; device: { id: string; classId: string; className: string } };
  expect(body).toMatchObject({ status: 'paired', device: { classId, className: 'Grupa mare' } });
  const cookie = cookiesOf(claim);
  expect(claim.headers.getSetCookie()[0]).toMatch(/^poiana\.device=.+; Max-Age=\d+; Path=\/; HttpOnly; SameSite=Lax$/);
  return { cookie, deviceId: body.device.id, start };
}

describe('child profiles (doc 17 §6)', () => {
  it('takes exactly a nickname, an avatar and an age band', async () => {
    const t = await testApp({ auth: true });
    const ana = await verifiedAdult(t, 'ana@example.test');
    const ok = await t.app.request('/api/v1/children', as(ana, 'POST', { nickname: 'Ilinca', avatar: 'butterfly/violet', ageBand: '5-6' }));
    expect(ok.status).toBe(201);
    for (const bad of [
      { nickname: 'Ilinca', avatar: 'butterfly/violet', ageBand: '5-6', birthday: '2020-01-01' },
      { nickname: 'Ilinca Popescu 2B', avatar: 'butterfly/violet', ageBand: '5-6' },
      { nickname: 'ana@example.test', avatar: 'butterfly/violet', ageBand: '5-6' },
      { nickname: 'Ilinca', avatar: 'https://example.test/me.jpg', ageBand: '5-6' },
      { nickname: 'Ilinca', avatar: 'butterfly/violet', ageBand: '11-12' },
      { nickname: 'O poreclă mult prea lungă', avatar: 'butterfly/violet', ageBand: '5-6' },
    ]) expect((await t.app.request('/api/v1/children', as(ana, 'POST', bad))).status, JSON.stringify(bad)).toBe(400);
    expect((await t.app.request('/api/v1/children', as(ana, 'POST', { nickname: 'Ana-Maria', avatar: 'carrot/sun', ageBand: '3-4' }))).status).toBe(201);
    const list = (await (await t.app.request('/api/v1/children', as(ana, 'GET'))).json()) as ChildrenResponse;
    expect(list.children.map((c) => c.nickname)).toEqual(['Ilinca', 'Ana-Maria']);
    // Profiles are not classes: not listed there, and they do not use the one-class allowance.
    expect(((await (await t.app.request('/api/v1/classes', as(ana, 'GET'))).json()) as ClassesResponse).classes).toEqual([]);
    expect((await t.app.request('/api/v1/classes', as(ana, 'POST', { name: 'Grupa mare' }))).status).toBe(201);
  });

  it('stops at six profiles, and another adult cannot reach them', async () => {
    const t = await testApp({ auth: true });
    const ana = await verifiedAdult(t, 'ana@example.test');
    const ion = await verifiedAdult(t, 'ion@example.test');
    const ids: string[] = [];
    for (let i = 0; i < 6; i++) {
      const r = await t.app.request('/api/v1/children', as(ana, 'POST', { nickname: `Copil ${'abcdef'[i]}`, avatar: 'rock/violet', ageBand: '7-8' }));
      ids.push(((await r.json()) as { id: string }).id);
    }
    const seventh = await t.app.request('/api/v1/children', as(ana, 'POST', { nickname: 'Al șaptelea', avatar: 'rock/violet', ageBand: '7-8' }));
    expect([seventh.status, ((await seventh.json()) as { code: string }).code]).toEqual([409, 'limit.reached']);
    expect((await t.app.request(`/api/v1/children/${ids[0]}`, as(ion, 'PATCH', { nickname: 'Altul' }))).status).toBe(404);
    expect((await t.app.request(`/api/v1/children/${ids[0]}`, as(ion, 'DELETE'))).status).toBe(404);
    expect((await t.app.request(`/api/v1/classes/${ids[0]}/progress`, as(ion, 'GET'))).status).toBe(404);
    // The owner syncs a profile like a class, then deletes it with its progress.
    expect(((await (await t.app.request('/api/v1/sync', as(ana, 'POST', { classId: ids[0], cursor: null, events: [attempt()] }))).json()) as SyncResponse).accepted).toHaveLength(1);
    expect((await t.app.request(`/api/v1/children/${ids[0]}`, as(ana, 'PATCH', { ageBand: '9-10' }))).status).toBe(200);
    expect((await t.app.request(`/api/v1/children/${ids[0]}`, as(ana, 'DELETE'))).status).toBe(204);
    expect((await t.app.request(`/api/v1/classes/${ids[0]}/progress`, as(ana, 'GET'))).status).toBe(404);
  });
});

describe('board pairing (doc 17 §7)', () => {
  it('pairs a board to a class, which then syncs that class and nothing else', async () => {
    const t = await testApp({ auth: true });
    const ana = await verifiedAdult(t, 'ana@example.test');
    const classId = await ownClass(t, ana);
    const { cookie, deviceId } = await pair(t, ana, classId);
    expect(t.mails().at(-1)).toMatchObject({ to: 'ana@example.test', message: { template: 'device-paired', data: { device: 'Tabla din 2B', className: 'Grupa mare' } } });

    expect(await (await t.app.request('/api/v1/devices/self', board(cookie))).json()).toEqual({ id: deviceId, classId, className: 'Grupa mare' });
    const synced = (await (await t.app.request('/api/v1/sync', boardPost({ classId, cursor: null, events: [attempt()] }, cookie))).json()) as SyncResponse;
    expect(synced.accepted).toHaveLength(1);
    expect((await t.app.request(`/api/v1/classes/${classId}/progress`, board(cookie))).status).toBe(200);
    // A paired board may not erase progress (doc 16 §6.6).
    const reset = { type: 'progress.reset', id: newId(), occurredAt: new Date(NOW - 1000).toISOString() };
    expect(((await (await t.app.request('/api/v1/sync', boardPost({ classId, cursor: null, events: [reset] }, cookie))).json()) as SyncResponse).rejected)
      .toEqual([{ id: reset.id, code: 'event.refused' }]);

    // Every other route refuses the device session.
    const other = await ownClassOf(t, 'ion@example.test');
    expect((await t.app.request('/api/v1/sync', boardPost({ classId: other, cursor: null, events: [] }, cookie))).status).toBe(404);
    expect((await t.app.request(`/api/v1/classes/${other}/progress`, board(cookie))).status).toBe(404);
    for (const [method, path, body] of [
      ['GET', '/api/v1/me', undefined], ['PATCH', '/api/v1/me', { name: 'X' }], ['GET', '/api/v1/classes', undefined],
      ['POST', '/api/v1/classes', { name: 'X' }], ['PATCH', `/api/v1/classes/${classId}`, { name: 'X' }], ['GET', '/api/v1/children', undefined],
      ['GET', '/api/v1/orgs', undefined], ['GET', '/api/v1/devices', undefined], ['DELETE', `/api/v1/devices/${deviceId}`, undefined],
      ['POST', '/api/v1/devices', { code: 'ABCDEF', classId, name: 'X' }], ['GET', '/api/v1/me/consents', undefined],
    ] as const) {
      const r = await t.app.request(path, { ...board(cookie), method, body: body === undefined ? undefined : JSON.stringify(body) });
      expect(r.status, `${method} ${path}`).toBe(401);
    }
    expect((await t.app.request('/api/auth/get-session', board(cookie))).status).toBe(200);
    expect(await (await t.app.request('/api/auth/get-session', board(cookie))).json()).toBeNull();
  });

  it('a code cannot be approved twice or claimed twice; a wrong secret and an expired code are refused', async () => {
    const t = await testApp({ auth: true });
    const ana = await verifiedAdult(t, 'ana@example.test');
    const classId = await ownClass(t, ana);
    const { start } = await pair(t, ana, classId);
    expect((await t.app.request('/api/v1/devices', as(ana, 'POST', { code: start.code, classId, name: 'Din nou' }))).status).toBe(404);
    expect((await t.app.request(`/api/v1/devices/pairings/${start.id}/claim`, boardPost({ secret: start.secret }))).status).toBe(404);

    const next = (await (await t.app.request('/api/v1/devices/pairings', boardPost({}))).json()) as PairingStart;
    expect((await t.app.request(`/api/v1/devices/pairings/${next.id}/claim`, boardPost({ secret: 'x'.repeat(43) }))).status).toBe(404);
    await t.deps.db.update(devicePairing).set({ expiresAt: new Date(NOW - 1000) }).where(eq(devicePairing.id, next.id));
    expect((await t.app.request('/api/v1/devices', as(ana, 'POST', { code: next.code, classId, name: 'Târziu' }))).status).toBe(404);
    expect((await t.app.request(`/api/v1/devices/pairings/${next.id}/claim`, boardPost({ secret: next.secret }))).status).toBe(404);
    // Approval needs a class the adult may use.
    const third = (await (await t.app.request('/api/v1/devices/pairings', boardPost({}))).json()) as PairingStart;
    const ion = await verifiedAdult(t, 'ion@example.test');
    expect((await t.app.request('/api/v1/devices', as(ion, 'POST', { code: third.code, classId, name: 'Intrus' }))).status).toBe(404);
  });

  it('codes cannot be guessed within the rate limit', async () => {
    const t = await testApp({ auth: true, limits: createLimiters(null) });
    const ana = await verifiedAdult(t, 'ana@example.test');
    const classId = await ownClass(t, ana);
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) statuses.push((await t.app.request('/api/v1/devices', as(ana, 'POST', { code: 'ZZZZZ' + 'ABCDEFGHJKM'[i], classId, name: 'Ghicit' }))).status);
    expect(statuses.slice(0, 10).every((s) => s === 404)).toBe(true);
    expect(statuses[10]).toBe(429);
  });

  it('revoking on the phone stops the board at its next request; the board can also unpair itself', async () => {
    const t = await testApp({ auth: true });
    const ana = await verifiedAdult(t, 'ana@example.test');
    const ion = await verifiedAdult(t, 'ion@example.test');
    const classId = await ownClass(t, ana);
    const a = await pair(t, ana, classId);
    const list = (await (await t.app.request('/api/v1/devices', as(ana, 'GET'))).json()) as { devices: DeviceSummary[] };
    expect(list.devices.map((d) => [d.id, d.name, d.className])).toEqual([[a.deviceId, 'Tabla din 2B', 'Grupa mare']]);
    expect(((await (await t.app.request('/api/v1/devices', as(ion, 'GET'))).json()) as { devices: unknown[] }).devices).toEqual([]);
    expect((await t.app.request(`/api/v1/devices/${a.deviceId}`, as(ion, 'DELETE'))).status).toBe(404);
    expect((await t.app.request(`/api/v1/devices/${a.deviceId}`, as(ana, 'DELETE'))).status).toBe(204);
    expect((await t.app.request('/api/v1/sync', boardPost({ classId, cursor: null, events: [] }, a.cookie))).status).toBe(401);
    expect((await t.app.request('/api/v1/devices/self', board(a.cookie))).status).toBe(401);

    const b = await pair(t, ana, classId);
    const gone = await t.app.request('/api/v1/devices/self', { ...board(b.cookie), method: 'DELETE' });
    expect(gone.status).toBe(204);
    expect(gone.headers.getSetCookie()[0]).toMatch(/^poiana\.device=; Max-Age=0/);
    expect((await t.app.request('/api/v1/devices/self', board(b.cookie))).status).toBe(401);
  });

  it('a board unused for 180 days is signed out, and the daily job revokes it', async () => {
    const t = await testApp({ auth: true });
    const ana = await verifiedAdult(t, 'ana@example.test');
    const classId = await ownClass(t, ana);
    const { cookie, deviceId } = await pair(t, ana, classId);
    await t.deps.db.update(device).set({ lastSeenAt: new Date(NOW - 181 * 86_400_000) }).where(eq(device.id, deviceId));
    expect((await t.app.request('/api/v1/devices/self', board(cookie))).status).toBe(401);
    expect(await expireDevices(t.deps.db, new Date(NOW))).toEqual({ devices: 1, pairings: 0 });
    const [row] = await t.deps.db.select().from(device).where(eq(device.id, deviceId));
    expect([row!.revokedAt?.toISOString(), row!.tokenHash]).toEqual([new Date(NOW).toISOString(), null]);
  });
});

async function ownClassOf(t: T, email: string) {
  return ownClass(t, await verifiedAdult(t, email));
}
