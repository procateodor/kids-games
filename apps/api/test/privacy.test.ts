import { eq, sql } from 'drizzle-orm';
import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { newId, type PairingStart, type PrivacyRequestView } from '@poiana/shared';
import { auditLog, emailLog, member, privacyExport, privacyRequest, schoolClass, schoolRequest, session, subscription, user, verification } from '../src/db/schema';
import { applyRetention } from '../src/modules/privacy/retention';
import { runDueDeletions } from '../src/modules/privacy/service';
import { exportDataJob } from '../src/jobs/export-data';
import { as, cookiesOf, json, testApp, verifiedAdult } from './helpers';

/** Doc 13 Phase 19 §12 (`privacy.spec`, doc 14 §8.3; doc 21 §4 not received: D-092). */
type T = Awaited<ReturnType<typeof testApp>>;
const NOW = new Date('2027-01-15T10:00:00Z');
const DAY = 86_400_000;
const later = (days: number) => new Date(NOW.getTime() + days * DAY);
const auth = (t: T, cookie: string, path: string, body: unknown) => t.app.request(`/api/auth/organization/${path}`, as(cookie, 'POST', body));
const attempt = () => ({
  type: 'attempt.completed', id: newId(), levelId: 'nav-01', gameId: 'drumul-lui-tup', occurredAt: new Date(NOW.getTime() - 3600_000).toISOString(),
  durationMs: 30_000, moves: 4, runs: 1, retries: 0, hintsShown: 0, restarts: 0,
});
/** The test clock runs ahead of the library's: sessions made now must outlive the retention runs at later dates. */
const keepSessions = (t: T) => t.deps.db.update(session).set({ expiresAt: later(60) });
const rowsOf = <R>(r: unknown) => (r as { rows: R[] }).rows;
const idOf = async (t: T, cookie: string) => ((await (await t.app.request('/api/v1/me', as(cookie, 'GET'))).json()) as { id: string }).id;

/**
 * An adult with something in every part of the inventory: a class with progress, a child profile, a school they own
 * with a colleague who has their own class, a board, a trial, a school request; and a colleague whose data must
 * never appear in the adult's export.
 */
async function richAdult(t: T) {
  const ana = await verifiedAdult(t, 'ana@example.test');
  const dan = await verifiedAdult(t, 'dan@example.test');
  const anaId = await idOf(t, ana);
  const danId = await idOf(t, dan);
  const cls = ((await (await t.app.request('/api/v1/classes', as(ana, 'POST', { name: 'Grupa mare' }))).json()) as { id: string }).id;
  expect((await t.app.request('/api/v1/sync', as(ana, 'POST', { classId: cls, cursor: null, events: [attempt(), attempt()] }))).status).toBe(200);
  expect((await t.app.request('/api/v1/me/trial', as(ana, 'POST', {}))).status).toBeLessThan(300);
  expect((await t.app.request('/api/v1/children', as(ana, 'POST', { nickname: 'Ilinca', avatar: 'butterfly/violet', ageBand: '5-6' }))).status).toBe(201);
  const orgId = ((await (await auth(t, ana, 'create', { name: 'Școala nr. 3', slug: 'scoala-3' })).json()) as { id: string }).id;
  await auth(t, ana, 'invite-member', { email: 'dan@example.test', role: 'admin', organizationId: orgId });
  const invitationId = new URL((t.mails().filter((m) => m.message.template === 'invitation').at(-1)!.message.data as { url: string }).url).searchParams.get('id')!;
  expect((await auth(t, dan, 'accept-invitation', { invitationId })).status).toBe(200);
  await auth(t, ana, 'invite-member', { email: 'someone-else@example.test', role: 'teacher', organizationId: orgId });
  const schoolCls = ((await (await t.app.request(`/api/v1/orgs/${orgId}/classes`, as(ana, 'POST', { name: 'Clasa a II-a B' }))).json()) as { id: string }).id;
  expect((await t.app.request('/api/v1/sync', as(ana, 'POST', { classId: schoolCls, cursor: null, events: [attempt()] }))).status).toBe(200);
  await t.app.request('/api/v1/classes', as(dan, 'POST', { name: 'Clasa lui Dan' }));
  // A board on Ana's class.
  const start = (await (await t.app.request('/api/v1/devices/pairings', { method: 'POST', headers: json, body: '{}' })).json()) as PairingStart;
  expect((await t.app.request('/api/v1/devices', as(ana, 'POST', { code: start.code, classId: cls, name: 'Tabla din 2B' }))).status).toBe(201);
  const claim = await t.app.request(`/api/v1/devices/pairings/${start.id}/claim`, { method: 'POST', headers: json, body: JSON.stringify({ secret: start.secret }) });
  const board = cookiesOf(claim);
  expect((await t.app.request('/api/v1/billing/school-requests', as(ana, 'POST', { school: 'Școala nr. 3', city: 'Iași', contactName: 'Ana Pop', role: 'director', teachers: 12, message: '' }))).status).toBe(201);
  return { ana, dan, anaId, danId, orgId, cls, schoolCls, board };
}

async function exportOf(t: T, cookie: string) {
  const r = await t.app.request('/api/v1/privacy/export', as(cookie, 'POST', {}));
  expect(r.status).toBe(202);
  const { request } = (await r.json()) as { request: PrivacyRequestView };
  expect(t.sent.at(-1)).toEqual({ queue: 'privacy.export', data: { requestId: request.id } });
  await exportDataJob({ db: t.deps.db, log: t.logs.log, mailer: t.deps.mailer!, origin: 'http://app.test', now: () => NOW })(t.sent.at(-1)!.data);
  return request;
}

describe('the export (doc 21 §4)', () => {
  it('holds every part of the inventory for the adult and nothing of anyone else', async () => {
    const t = await testApp({ auth: true });
    const s = await richAdult(t);
    const request = await exportOf(t, s.ana);
    const list = (await (await t.app.request('/api/v1/privacy/requests', as(s.ana, 'GET'))).json()) as { requests: PrivacyRequestView[] };
    expect(list.requests[0]).toMatchObject({ id: request.id, kind: 'export', status: 'ready', expiresAt: later(7).toISOString() });
    expect(list.requests[0]!.size).toBeGreaterThan(500);
    expect(t.mails().at(-1)).toMatchObject({ to: 'ana@example.test', message: { template: 'export-ready' } });

    const res = await t.app.request(`/api/v1/privacy/requests/${request.id}/download`, as(s.ana, 'GET'));
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/zip');
    expect(res.headers.get('cache-control')).toBe('no-store');
    const files = unzipSync(new Uint8Array(await res.arrayBuffer()));
    const parts = Object.fromEntries(Object.entries(files).filter(([n]) => n.endsWith('.json')).map(([n, b]) => [n.replace('.json', ''), JSON.parse(strFromU8(b)) as unknown]));
    expect(Object.keys(files)).toEqual(expect.arrayContaining(['CITESTE.txt', 'README.txt']));
    const p = parts as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(p.account).toMatchObject({ id: s.anaId, email: 'ana@example.test' });
    expect(p.signInMethods).toEqual([expect.objectContaining({ method: 'credential' })]);
    expect(p.sessions.length).toBeGreaterThan(0);
    expect(p.consents.map((c: { document: string }) => c.document).sort()).toEqual(['privacy', 'terms']);
    expect(p.classes.map((c: { name: string; kind: string }) => [c.name, c.kind])).toEqual([['Grupa mare', 'class'], ['Ilinca', 'child'], ['Clasa a II-a B', 'class']]);
    expect(p.classes[0].events).toHaveLength(2);
    expect(p.classes[0].levels[0]).toMatchObject({ levelId: 'nav-01', completions: 2 });
    expect(p.schools).toEqual([expect.objectContaining({ name: 'Școala nr. 3', role: 'owner' })]);
    expect(p.invitationsSent).toHaveLength(2);
    expect(p.boards).toEqual([expect.objectContaining({ name: 'Tabla din 2B' })]);
    expect(p.plans).toEqual([expect.objectContaining({ source: 'trial' })]);
    expect(p.schoolRequests).toEqual([expect.objectContaining({ school: 'Școala nr. 3' })]);
    expect(p.emails.map((m: { template: string }) => m.template)).toEqual(expect.arrayContaining(['verify', 'trial-started', 'school-request-received']));
    expect(p.privacyRequests).toEqual([expect.objectContaining({ kind: 'export' })]);

    // Nothing of anyone else: not Dan's id, address, class or name; not the address Ana invited; no secrets.
    const all = Object.values(files).map((b) => strFromU8(b)).join('\n');
    for (const other of [s.danId, 'dan@example.test', 'Clasa lui Dan', 'someone-else@example.test']) expect(all).not.toContain(other);
    const data = Object.entries(files).filter(([n]) => n.endsWith('.json')).map(([, b]) => strFromU8(b)).join('\n');
    expect(data).not.toMatch(/"[a-z]*(password|token|secret|hash)[a-z]*":/i);

    // Only the adult who asked can download it; another adult is told it does not exist.
    expect((await t.app.request(`/api/v1/privacy/requests/${request.id}/download`, as(s.dan, 'GET'))).status).toBe(404);
    expect((await t.app.request(`/api/v1/privacy/requests/${request.id}/download`, { headers: { Cookie: s.board } })).status).toBe(401);
    expect((await t.app.request('/api/v1/privacy/requests', { headers: json })).status).toBe(401);
  });

  it('one at a time, at most one a day; the file goes when it expires', async () => {
    const t = await testApp({ auth: true });
    const ana = await verifiedAdult(t, 'ana@example.test');
    const request = await exportOf(t, ana);
    expect((await t.app.request('/api/v1/privacy/export', as(ana, 'POST', {}))).status).toBe(409);
    await keepSessions(t);
    await applyRetention(t.deps.db, later(6));
    expect((await t.app.request(`/api/v1/privacy/requests/${request.id}/download`, as(ana, 'GET'))).status).toBe(200);
    await applyRetention(t.deps.db, later(8));
    expect(await t.deps.db.select().from(privacyExport)).toEqual([]);
    const [r] = await t.deps.db.select().from(privacyRequest);
    expect(r!.status).toBe('expired');
    expect((await t.app.request(`/api/v1/privacy/requests/${request.id}/download`, as(ana, 'GET'))).status).toBe(404);
  });
});

/** Every text column of every table, searched for a value: the proof that an erasure left nothing behind. */
async function rowsMentioning(t: T, values: string[]) {
  const cols = rowsOf<{ table_name: string; column_name: string }>(await t.deps.db.execute(sql`select table_name, column_name from information_schema.columns
    where table_schema = 'public' and data_type in ('text', 'character varying', 'jsonb')`));
  const hits: string[] = [];
  for (const { table_name: tbl, column_name: col } of cols) {
    for (const v of values) {
      const r = await t.deps.db.execute(sql.raw(`select count(*)::int as n from "${tbl}" where "${col}"::text ilike '%${v.replace(/'/g, "''")}%'`));
      if (rowsOf<{ n: number }>(r)[0]!.n > 0) hits.push(`${tbl}.${col}`);
    }
  }
  return hits;
}

describe('deletion (doc 21 §4)', () => {
  it('is asked by typing the address, can be cancelled, and erases everything after the grace period', async () => {
    const t = await testApp({ auth: true });
    const s = await richAdult(t);
    await exportOf(t, s.ana);
    // Ana owns a school with another member who is not an owner: she names an owner first (D-092).
    expect((await t.app.request('/api/v1/privacy/delete', as(s.ana, 'POST', { email: 'ana@example.test' }))).status).toBe(409);
    expect((await auth(t, s.ana, 'update-member-role', { memberId: (await t.deps.db.select().from(member).where(eq(member.userId, s.danId)))[0]!.id, role: 'owner', organizationId: s.orgId })).status).toBe(200);

    const wrong = await t.app.request('/api/v1/privacy/delete', as(s.ana, 'POST', { email: 'dan@example.test' }));
    expect(wrong.status).toBe(400);
    const r = await t.app.request('/api/v1/privacy/delete', as(s.ana, 'POST', { email: ' ANA@example.test ' }));
    expect(r.status).toBe(202);
    const { request } = (await r.json()) as { request: PrivacyRequestView };
    expect(request).toMatchObject({ kind: 'delete', status: 'scheduled', dueAt: later(14).toISOString() });
    expect(t.mails().at(-1)).toMatchObject({ to: 'ana@example.test', message: { template: 'deletion-scheduled' } });
    expect(await (await t.app.request('/api/v1/privacy/delete/cancel', as(s.ana, 'POST', {}))).json()).toEqual({ cancelled: true });
    expect(t.mails().at(-1)).toMatchObject({ message: { template: 'deletion-cancelled' } });
    expect(await (await t.app.request('/api/v1/privacy/delete/cancel', as(s.ana, 'POST', {}))).json()).toEqual({ cancelled: false });
    expect((await t.app.request('/api/v1/privacy/delete', as(s.ana, 'POST', { email: 'ana@example.test' }))).status).toBe(202);

    // Before the grace period ends, nothing happens; after it, the account and its data are gone.
    const notify: { email: string }[] = [];
    expect(await runDueDeletions(t.deps.db, later(13), async (m) => { notify.push(m); })).toEqual({ erased: 0 });
    expect(await runDueDeletions(t.deps.db, later(15), async (m) => { notify.push(m); })).toEqual({ erased: 1 });
    expect(notify).toEqual([{ email: 'ana@example.test', locale: 'ro' }]);
    expect((await t.app.request('/api/v1/me', as(s.ana, 'GET'))).status).toBe(401);
    expect((await t.app.request('/api/v1/sync', { method: 'POST', headers: { ...json, Cookie: s.board }, body: JSON.stringify({ classId: s.cls, cursor: null, events: [] }) })).status).toBe(401);

    // Not a row anywhere mentions her id or her address...
    expect(await rowsMentioning(t, [s.anaId, 'ana@example.test'])).toEqual([]);
    // ...except that the record of the erasure stays, without her, and the staff audit keeps what was done to the school.
    expect(await t.deps.db.select({ kind: privacyRequest.kind, status: privacyRequest.status, userId: privacyRequest.userId }).from(privacyRequest).orderBy(privacyRequest.createdAt))
      .toEqual([{ kind: 'delete', status: 'cancelled', userId: null }, { kind: 'delete', status: 'done', userId: null }]);
    // Her own classes, child profile and their progress are gone; the school's class stays with the school's owner.
    const classes = await t.deps.db.select({ name: schoolClass.name, ownerId: schoolClass.ownerId }).from(schoolClass);
    expect(classes.sort((a, b) => a.name.localeCompare(b.name))).toEqual([{ name: 'Clasa a II-a B', ownerId: s.danId }, { name: 'Clasa lui Dan', ownerId: s.danId }]);
    expect(await t.deps.db.select().from(schoolRequest)).toEqual([]);
    expect((await t.deps.db.select().from(emailLog)).every((m) => m.userId !== s.anaId)).toBe(true);
    // Dan keeps his account, his school and its class with its progress.
    expect((await t.app.request('/api/v1/me', as(s.dan, 'GET'))).status).toBe(200);
    expect((await t.app.request(`/api/v1/orgs/${s.orgId}`, as(s.dan, 'GET'))).status).toBe(200);
  });

  it('a school whose only member asks for deletion goes with them; a live subscription must be cancelled first', async () => {
    const t = await testApp({ auth: true });
    const ana = await verifiedAdult(t, 'ana@example.test');
    const anaId = await idOf(t, ana);
    await auth(t, ana, 'create', { name: 'Școala mică', slug: 'scoala-mica' });
    await t.deps.db.insert(subscription).values({ userId: anaId, providerSubscriptionId: 'sub_1', customerId: 'cus_1', plan: 'family', interval: 'month', state: 'active', currentPeriodEnd: later(20), eventAt: NOW });
    const live = await t.app.request('/api/v1/privacy/delete', as(ana, 'POST', { email: 'ana@example.test' }));
    expect(live.status).toBe(409);
    expect(((await live.json()) as { code: string }).code).toBe('privacy.subscription_live');
    await t.deps.db.update(subscription).set({ state: 'canceling' });
    expect((await t.app.request('/api/v1/privacy/delete', as(ana, 'POST', { email: 'ana@example.test' }))).status).toBe(202);
    await runDueDeletions(t.deps.db, later(15), async () => {});
    expect(rowsOf(await t.deps.db.execute(sql`select count(*)::int as n from organization`))[0]).toEqual({ n: 0 });
    expect(await t.deps.db.select().from(subscription)).toEqual([]);
  });

  it('only for a signed-in adult; a board cannot ask', async () => {
    const t = await testApp({ auth: true });
    expect((await t.app.request('/api/v1/privacy/delete', { method: 'POST', headers: json, body: JSON.stringify({ email: 'x@example.test' }) })).status).toBe(401);
    expect((await t.app.request('/api/v1/privacy/export', { method: 'POST', headers: json, body: '{}' })).status).toBe(401);
  });
});

describe('retention (doc 21 §4, D-092)', () => {
  it('removes each kind of row once its period has passed, and keeps what is still within it', async () => {
    const t = await testApp({ auth: true });
    const ana = await verifiedAdult(t, 'ana@example.test');
    const anaId = await idOf(t, ana);
    const db = t.deps.db;
    const old = new Date(NOW.getTime() - 800 * DAY);
    await keepSessions(t);
    await db.insert(user).values({ id: 'u-unverified', name: 'X', email: 'never@example.test', emailVerified: false, createdAt: new Date(NOW.getTime() - 31 * DAY), updatedAt: NOW });
    await db.insert(user).values({ id: 'u-fresh', name: 'Y', email: 'fresh@example.test', emailVerified: false, createdAt: new Date(NOW.getTime() - 2 * DAY), updatedAt: NOW });
    await db.insert(session).values({ id: 's-old', token: 't-old', userId: anaId, expiresAt: new Date(NOW.getTime() - DAY), createdAt: old, updatedAt: old });
    await db.insert(verification).values({ id: 'v-old', identifier: 'x', value: 'y', expiresAt: new Date(NOW.getTime() - DAY) });
    await db.insert(emailLog).values([{ template: 'verify', locale: 'ro', recipientHash: 'h', status: 'sent', createdAt: new Date(NOW.getTime() - 91 * DAY) }]);
    await db.insert(auditLog).values([{ actorId: null, action: 'old', targetType: 'x', targetId: 'y', at: old }, { actorId: null, action: 'new', targetType: 'x', targetId: 'y', at: NOW }]);
    await db.insert(schoolRequest).values([
      { email: 'a@b.c', school: 'S', city: 'C', contactName: 'N', role: 'other', teachers: 1, message: '', status: 'declined', updatedAt: old },
      { email: 'a@b.c', school: 'S', city: 'C', contactName: 'N', role: 'other', teachers: 1, message: '', status: 'new', updatedAt: old },
    ]);
    const before = (await db.select().from(emailLog)).length;
    const r = await applyRetention(db, NOW);
    expect(r).toMatchObject({ unverifiedAccounts: 1, sessions: 1, verifications: 1, emailLog: 1, auditLog: 1, schoolRequests: 1 });
    expect((await db.select({ id: user.id }).from(user)).map((u) => u.id).sort()).toEqual([anaId, 'u-fresh'].sort());
    expect((await db.select().from(emailLog)).length).toBe(before - 1);
    expect((await db.select().from(auditLog)).map((a) => a.action)).toEqual(['new']);
    expect((await db.select().from(schoolRequest)).map((s) => s.status)).toEqual(['new']);
    // A second run removes nothing more.
    expect(Object.values(await applyRetention(db, NOW)).every((n) => n === 0)).toBe(true);
  });
});
