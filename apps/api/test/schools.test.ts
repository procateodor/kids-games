import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { newId, type AttemptEvent, type ClassesResponse, type OrgDetail, type SyncResponse } from '@poiana/shared';
import { member } from '../src/db/schema';
import { as, testApp, verifiedAdult } from './helpers';

/** Doc 13 Phase 16 §12: the authorization matrix for schools (doc 16 §5 and doc 17 §5 not received: D-078). */
type T = Awaited<ReturnType<typeof testApp>>;
const NOW = Date.parse('2027-01-15T10:00:00Z');
const auth = (t: T, cookie: string, path: string, body: unknown) => t.app.request(`/api/auth/organization/${path}`, as(cookie, 'POST', body));
const attempt = (levelId = 'nav-01'): AttemptEvent => ({
  type: 'attempt.completed', id: newId(), levelId, gameId: 'drumul-lui-tup', occurredAt: new Date(NOW - 3600_000).toISOString(),
  durationMs: 30_000, moves: 4, runs: 1, retries: 0, hintsShown: 0, restarts: 0,
});

/** A school with its owner and one teacher who accepted the invitation from the e-mail. */
async function school(t: T, tag: string) {
  const owner = await verifiedAdult(t, `owner-${tag}@example.test`);
  const teacher = await verifiedAdult(t, `teacher-${tag}@example.test`);
  const created = await auth(t, owner, 'create', { name: `Școala ${tag}`, slug: `scoala-${tag}` });
  expect(created.status).toBe(200);
  const orgId = ((await created.json()) as { id: string }).id;
  expect((await auth(t, owner, 'invite-member', { email: `teacher-${tag}@example.test`, role: 'teacher', organizationId: orgId })).status).toBe(200);
  const mail = t.mails().filter((m) => m.message.template === 'invitation' && m.to === `teacher-${tag}@example.test`).at(-1)!;
  const data = mail.message.data as { url: string; school: string };
  expect(data.school).toBe(`Școala ${tag}`);
  const invitationId = new URL(data.url).searchParams.get('id')!;
  expect(new URL(data.url).pathname).toBe('/cont/invitatie');
  expect((await auth(t, teacher, 'accept-invitation', { invitationId })).status).toBe(200);
  const cls = await t.app.request(`/api/v1/orgs/${orgId}/classes`, as(owner, 'POST', { name: 'Clasa a II-a B' }));
  expect(cls.status).toBe(201);
  return { owner, teacher, orgId, classId: ((await cls.json()) as { id: string }).id };
}

describe('schools (doc 17 §5)', () => {
  it('members see the school; only owners and admins see addresses and invitations', async () => {
    const t = await testApp({ auth: true });
    const s = await school(t, 'a');
    await auth(t, s.owner, 'invite-member', { email: 'later@example.test', role: 'teacher', organizationId: s.orgId });
    const asOwner = (await (await t.app.request(`/api/v1/orgs/${s.orgId}`, as(s.owner, 'GET'))).json()) as OrgDetail;
    expect(asOwner.role).toBe('owner');
    expect(asOwner.members.map((m) => [m.role, m.email])).toEqual([['owner', 'owner-a@example.test'], ['teacher', 'teacher-a@example.test']]);
    expect(asOwner.invitations.map((i) => i.email)).toEqual(['later@example.test']);
    expect(asOwner.licence).toEqual({ status: 'none' });
    const asTeacher = (await (await t.app.request(`/api/v1/orgs/${s.orgId}`, as(s.teacher, 'GET'))).json()) as OrgDetail;
    expect(asTeacher.members.every((m) => m.email === null)).toBe(true);
    expect(asTeacher.invitations).toEqual([]);
    expect(asTeacher.classes.map((c) => [c.name, c.manage])).toEqual([['Clasa a II-a B', false]]);
    expect((await (await t.app.request('/api/v1/orgs', as(s.teacher, 'GET'))).json())).toEqual({ orgs: [{ id: s.orgId, name: 'Școala a', role: 'teacher' }] });
  });

  it('the library\'s own member and school endpoints are closed over HTTP, so a teacher cannot read addresses (doc 17 §2.6)', async () => {
    const t = await testApp({ auth: true });
    const s = await school(t, 'd');
    for (const path of [`list-members?organizationId=${s.orgId}`, `get-full-organization?organizationId=${s.orgId}`]) {
      const res = await t.app.request(`/api/auth/organization/${path}`, as(s.teacher, 'GET'));
      expect(res.status, path).toBe(404);
      expect(await res.text(), path).not.toContain('owner-d@example.test');
    }
    for (const path of ['update', 'delete'])
      expect((await auth(t, s.owner, path, { organizationId: s.orgId, data: { name: 'x' } })).status, path).toBe(404);
  });

  it('a teacher uses the school\'s class but cannot rename it or erase its progress; the owner can', async () => {
    const t = await testApp({ auth: true });
    const s = await school(t, 'b');
    const list = (await (await t.app.request('/api/v1/classes', as(s.teacher, 'GET'))).json()) as ClassesResponse;
    expect(list.classes).toEqual([expect.objectContaining({ id: s.classId, org: { id: s.orgId, name: 'Școala b' }, manage: false })]);
    const ok = (await (await t.app.request('/api/v1/sync', as(s.teacher, 'POST', { classId: s.classId, cursor: null, events: [attempt()] }))).json()) as SyncResponse;
    expect(ok.accepted).toHaveLength(1);
    const reset = { type: 'progress.reset', id: newId(), occurredAt: new Date(NOW - 60_000).toISOString() };
    const refused = (await (await t.app.request('/api/v1/sync', as(s.teacher, 'POST', { classId: s.classId, cursor: null, events: [reset] }))).json()) as SyncResponse;
    expect(refused.rejected).toEqual([{ id: reset.id, code: 'event.refused' }]);
    expect((await t.app.request(`/api/v1/classes/${s.classId}`, as(s.teacher, 'PATCH', { name: 'Alt nume' }))).status).toBe(403);
    expect((await t.app.request(`/api/v1/classes/${s.classId}`, as(s.owner, 'PATCH', { name: 'Alt nume' }))).status).toBe(200);
    const byOwner = (await (await t.app.request('/api/v1/sync', as(s.owner, 'POST', { classId: s.classId, cursor: null, events: [reset] }))).json()) as SyncResponse;
    expect(byOwner.accepted).toEqual([reset.id]);
    // A school's class does not use the adult's own one-class allowance.
    expect((await t.app.request('/api/v1/classes', as(s.teacher, 'POST', { name: 'A mea' }))).status).toBe(201);
  });

  it('a teacher of one school sees nothing of another school, on every route', async () => {
    const t = await testApp({ auth: true });
    const a = await school(t, 'c');
    const b = await school(t, 'd');
    for (const cookie of [b.owner, b.teacher]) {
      expect((await t.app.request(`/api/v1/orgs/${a.orgId}`, as(cookie, 'GET'))).status).toBe(404);
      expect((await t.app.request(`/api/v1/orgs/${a.orgId}/classes`, as(cookie, 'POST', { name: 'Intrus' }))).status).toBe(404);
      expect((await t.app.request(`/api/v1/classes/${a.classId}/progress`, as(cookie, 'GET'))).status).toBe(404);
      expect((await t.app.request(`/api/v1/classes/${a.classId}`, as(cookie, 'PATCH', { name: 'X' }))).status).toBe(404);
      expect((await t.app.request('/api/v1/sync', as(cookie, 'POST', { classId: a.classId, cursor: null, events: [] }))).status).toBe(404);
      const list = (await (await t.app.request('/api/v1/classes', as(cookie, 'GET'))).json()) as ClassesResponse;
      expect(list.classes.map((c) => c.id)).not.toContain(a.classId);
    }
    // The library refuses an outsider's invitation into another school.
    expect((await auth(t, b.owner, 'invite-member', { email: 'x@example.test', role: 'teacher', organizationId: a.orgId })).status).toBeGreaterThanOrEqual(400);
  });

  it('a removed member loses access at once', async () => {
    const t = await testApp({ auth: true });
    const s = await school(t, 'e');
    expect((await t.app.request(`/api/v1/classes/${s.classId}/progress`, as(s.teacher, 'GET'))).status).toBe(200);
    const [m] = await t.deps.db.select().from(member).where(eq(member.role, 'teacher'));
    expect((await auth(t, s.owner, 'remove-member', { memberIdOrEmail: m!.id, organizationId: s.orgId })).status).toBe(200);
    expect((await t.app.request(`/api/v1/classes/${s.classId}/progress`, as(s.teacher, 'GET'))).status).toBe(404);
    expect((await t.app.request(`/api/v1/orgs/${s.orgId}`, as(s.teacher, 'GET'))).status).toBe(404);
    expect((await t.app.request('/api/v1/sync', as(s.teacher, 'POST', { classId: s.classId, cursor: null, events: [] }))).status).toBe(404);
  });

  it('an administrator who created a school class loses it once removed', async () => {
    const t = await testApp({ auth: true });
    const s = await school(t, 'f');
    const [m] = await t.deps.db.select().from(member).where(eq(member.role, 'teacher'));
    expect((await auth(t, s.owner, 'update-member-role', { memberId: m!.id, role: 'admin', organizationId: s.orgId })).status).toBe(200);
    const made = await t.app.request(`/api/v1/orgs/${s.orgId}/classes`, as(s.teacher, 'POST', { name: 'Clasa I A' }));
    expect(made.status).toBe(201);
    const id = ((await made.json()) as { id: string }).id;
    expect((await t.app.request(`/api/v1/classes/${id}`, as(s.teacher, 'PATCH', { name: 'Clasa I B' }))).status).toBe(200);
    expect((await auth(t, s.owner, 'remove-member', { memberIdOrEmail: m!.id, organizationId: s.orgId })).status).toBe(200);
    expect((await t.app.request(`/api/v1/classes/${id}/progress`, as(s.teacher, 'GET'))).status).toBe(404);
    expect((await t.app.request(`/api/v1/classes/${id}`, as(s.teacher, 'PATCH', { name: 'A mea' }))).status).toBe(404);
    const list = (await (await t.app.request('/api/v1/classes', as(s.teacher, 'GET'))).json()) as ClassesResponse;
    expect(list.classes.map((c) => c.id)).not.toContain(id);
    expect((await t.app.request(`/api/v1/classes/${id}/progress`, as(s.owner, 'GET'))).status).toBe(200);
  });
});
