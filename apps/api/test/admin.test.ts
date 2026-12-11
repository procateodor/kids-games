import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import type { AdminSchoolDetail, AdminUserDetail, AdminUserSummary, AuditEntry, PairingStart } from '@poiana/shared';
import { auditLog, session, user, webhookEvent } from '../src/db/schema';
import { as, cookiesOf, json, testApp, verifiedAdult } from './helpers';

/** Doc 13 Phase 19 §12: the back office (doc 14 §8.2 `admin.spec`; doc 22 §10 not received: D-093). */
type T = Awaited<ReturnType<typeof testApp>>;

async function staff(t: T, o: { twoFactor?: boolean } = {}) {
  const cookie = await verifiedAdult(t, `staff-${Math.random().toString(36).slice(2)}@example.test`);
  const me = (await (await t.app.request('/api/v1/me', as(cookie, 'GET'))).json()) as { id: string };
  await t.deps.db.update(user).set({ staff: true, twoFactorEnabled: o.twoFactor ?? true }).where(eq(user.id, me.id));
  return { cookie, id: me.id };
}

async function board(t: T, adult: string) {
  const cls = ((await (await t.app.request('/api/v1/classes', as(adult, 'POST', { name: 'Grupa mare' }))).json()) as { id: string }).id;
  const start = (await (await t.app.request('/api/v1/devices/pairings', { method: 'POST', headers: json, body: '{}' })).json()) as PairingStart;
  await t.app.request('/api/v1/devices', as(adult, 'POST', { code: start.code, classId: cls, name: 'Tabla' }));
  return cookiesOf(await t.app.request(`/api/v1/devices/pairings/${start.id}/claim`, { method: 'POST', headers: json, body: JSON.stringify({ secret: start.secret }) }));
}

/** Every back-office route the app registers, with a made-up id where the path has one. */
const adminRoutes = (t: T) => [...new Map(t.app.routes
  .filter((r) => r.path.startsWith('/api/v1/admin/') && r.method !== 'ALL')
  .map((r) => [`${r.method} ${r.path}`, { method: r.method, path: r.path.replace(/:id/g, '0190a3b4-0000-7000-8000-000000000001') }])).values()];

describe('who may enter (doc 22 §10)', () => {
  it('every back-office route answers 404 to an adult who is not staff, to a board and to no one; 403 to staff without a second factor', async () => {
    const t = await testApp({ auth: true });
    const adult = await verifiedAdult(t, 'ana@example.test');
    const device = await board(t, adult);
    const halfStaff = await staff(t, { twoFactor: false });
    const routes = adminRoutes(t);
    expect(routes.length).toBeGreaterThanOrEqual(20);
    for (const r of routes) {
      const body = r.method === 'GET' ? undefined : {};
      for (const [who, cookie] of [['adult', adult], ['board', device], ['anonymous', '']] as const) {
        const res = await t.app.request(r.path, as(cookie, r.method, body));
        expect([who, r.method, r.path, res.status]).toEqual([who, r.method, r.path, 404]);
      }
      const res = await t.app.request(r.path, as(halfStaff.cookie, r.method, body));
      expect([r.method, r.path, res.status, ((await res.json()) as { code: string }).code]).toEqual([r.method, r.path, 403, 'auth.second_factor_required']);
    }
    // Nothing was written to the audit log by any of them.
    expect(await t.deps.db.select().from(auditLog)).toEqual([]);
  });
});

describe('users and schools', () => {
  it('addresses are masked until a reveal; every look at a person and every change is audited', async () => {
    const t = await testApp({ auth: true });
    const ana = await verifiedAdult(t, 'ana.pop@example.test');
    const s = await staff(t);
    expect((await t.app.request('/api/v1/admin/users?q=a', as(s.cookie, 'GET'))).status).toBe(400);
    const found = (await (await t.app.request('/api/v1/admin/users?q=ana.pop', as(s.cookie, 'GET'))).json()) as { users: AdminUserSummary[] };
    expect(found.users).toEqual([expect.objectContaining({ email: 'a***@example.test', emailVerified: true })]);
    const id = found.users[0]!.id;
    // The library's clock is the real one and the test's is ahead: the session must still be open at the test's now.
    await t.deps.db.update(session).set({ expiresAt: new Date('2027-03-01T00:00:00Z') });
    const detail = (await (await t.app.request(`/api/v1/admin/users/${id}`, as(s.cookie, 'GET'))).json()) as AdminUserDetail;
    expect(detail).toMatchObject({ email: 'a***@example.test', plan: 'free', classes: 0, children: 0, sessions: 1, schools: [], privacy: [] });
    expect(JSON.stringify(detail)).not.toContain('ana.pop@');

    const shown = await t.app.request('/api/v1/admin/reveal', as(s.cookie, 'POST', { type: 'user', id }));
    expect(await shown.json()).toEqual({ email: 'ana.pop@example.test' });
    expect(await (await t.app.request(`/api/v1/admin/users/${id}/sessions/end`, as(s.cookie, 'POST', {}))).json()).toEqual({ ended: 1 });
    expect((await t.app.request('/api/v1/me', as(ana, 'GET'))).status).toBe(401);
    expect(await t.deps.db.select().from(session).where(eq(session.userId, id))).toEqual([]);

    const audit = (await (await t.app.request(`/api/v1/admin/audit?targetType=user&targetId=${id}`, as(s.cookie, 'GET'))).json()) as { entries: AuditEntry[] };
    expect(audit.entries.map((e) => [e.action, e.actorId])).toEqual([['user.sessions_ended', s.id], ['email.reveal', s.id], ['user.view', s.id]]);
    expect(audit.entries[0]!.detail).toEqual({ sessions: 1 });
  });

  it('a school with its people (masked), classes and licences', async () => {
    const t = await testApp({ auth: true });
    const owner = await verifiedAdult(t, 'owner@example.test');
    const orgId = ((await (await t.app.request('/api/auth/organization/create', as(owner, 'POST', { name: 'Școala nr. 9', slug: 'scoala-9' }))).json()) as { id: string }).id;
    await t.app.request(`/api/v1/orgs/${orgId}/classes`, as(owner, 'POST', { name: 'Clasa I' }));
    const s = await staff(t);
    const list = (await (await t.app.request('/api/v1/admin/schools?q=nr. 9', as(s.cookie, 'GET'))).json()) as { schools: { id: string; members: number; classes: number }[] };
    expect(list.schools).toEqual([expect.objectContaining({ id: orgId, members: 1, classes: 1, licenceEndsAt: null })]);
    const detail = (await (await t.app.request(`/api/v1/admin/schools/${orgId}`, as(s.cookie, 'GET'))).json()) as AdminSchoolDetail;
    expect(detail.people).toEqual([expect.objectContaining({ role: 'owner', email: 'o***@example.test' })]);
    expect((await t.deps.db.select().from(auditLog)).map((a) => a.action)).toEqual(['org.view']);
    // A search's own wildcard characters are only text.
    expect(((await (await t.app.request('/api/v1/admin/schools?q=%25', as(s.cookie, 'GET'))).json()) as { schools: unknown[] }).schools).toEqual([]);
  });
});

describe('switches, data requests and the webhook log (doc 16 §3.2, doc 22 §10.9)', () => {
  it('a switch changed in the back office takes effect and is audited; unknown switches are refused', async () => {
    const t = await testApp({ auth: true });
    const s = await staff(t);
    const before = (await (await t.app.request('/api/v1/admin/switches', as(s.cookie, 'GET'))).json()) as { flags: Record<string, boolean> };
    expect(before.flags.maintenance).toBe(false);
    expect((await t.app.request('/api/v1/admin/switches', as(s.cookie, 'PATCH', { nonsense: true }))).status).toBe(400);
    expect((await t.app.request('/api/v1/admin/switches', as(s.cookie, 'PATCH', {}))).status).toBe(400);
    const r = await t.app.request('/api/v1/admin/switches', as(s.cookie, 'PATCH', { trial: false }));
    expect(((await r.json()) as { flags: Record<string, boolean> }).flags.trial).toBe(false);
    expect(t.switches.current().trial).toBe(false);
    expect(await t.deps.db.select({ action: auditLog.action, targetId: auditLog.targetId, detail: auditLog.detail }).from(auditLog))
      .toEqual([{ action: 'switch.set', targetId: 'trial', detail: { from: true, to: false } }]);
  });

  it('lists data requests and provider events for staff', async () => {
    const t = await testApp({ auth: true });
    const ana = await verifiedAdult(t, 'ana@example.test');
    expect((await t.app.request('/api/v1/privacy/delete', as(ana, 'POST', { email: 'ana@example.test' }))).status).toBe(202);
    await t.deps.db.insert(webhookEvent).values([{ id: 'evt_1', type: 'customer.subscription.created', processedAt: new Date() }, { id: 'evt_2', type: 'invoice.payment_failed' }]);
    const s = await staff(t);
    const requests = (await (await t.app.request('/api/v1/admin/privacy-requests?status=scheduled', as(s.cookie, 'GET'))).json()) as { requests: { kind: string; userName: string }[] };
    expect(requests.requests).toEqual([expect.objectContaining({ kind: 'delete', userName: 'Profesor' })]);
    const events = (await (await t.app.request('/api/v1/admin/webhooks?unprocessed=1', as(s.cookie, 'GET'))).json()) as { events: { id: string }[] };
    expect(events.events.map((e) => e.id)).toEqual(['evt_2']);
  });
});
