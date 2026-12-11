import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { newId, SYNC_MAX_EVENTS, type AttemptEvent, type ClassProgress, type SyncEvent, type SyncResponse } from '@poiana/shared';
import { classLevelState, progressEvent, user } from '../src/db/schema';
import { createLimiters } from '../src/lib/rate-limit';
import { as, testApp, verifiedAdult } from './helpers';

/** Doc 13 Phase 15 §12: classes, their authorization, and the sync merge (doc 16 §6 not received: D-074). */
type T = Awaited<ReturnType<typeof testApp>>;
const NOW = Date.parse('2027-01-15T10:00:00Z');     // the test app's clock

async function newClass(t: T, cookie: string, name = 'Grupa mare') {
  const res = await t.app.request('/api/v1/classes', as(cookie, 'POST', { name }));
  expect(res.status).toBe(201);
  return (await res.json()) as { id: string; name: string };
}
const syncOnce = async (t: T, cookie: string, classId: string, events: SyncEvent[], cursor: string | null = null) => {
  const res = await t.app.request('/api/v1/sync', as(cookie, 'POST', { classId, cursor, events }));
  return { status: res.status, body: (await res.json()) as SyncResponse & { code?: string } };
};
const snapshot = async (t: T, cookie: string, classId: string) =>
  (await (await t.app.request(`/api/v1/classes/${classId}/progress`, as(cookie, 'GET'))).json()) as ClassProgress;

let clock = NOW - 10 * 24 * 3600_000;
function attempt(levelId: string, outcome: 'completed' | 'abandoned' = 'completed', over: Partial<AttemptEvent> = {}): AttemptEvent {
  clock += 60_000;
  return {
    type: outcome === 'completed' ? 'attempt.completed' : 'attempt.abandoned', id: newId(clock), levelId,
    gameId: levelId.startsWith('nav') ? 'drumul-lui-tup' : 'balanta-lui-martinel', occurredAt: new Date(clock).toISOString(),
    durationMs: 30_000, moves: 4, runs: 1, retries: 1, hintsShown: 0, restarts: 0, ...over,
  };
}

describe('classes (doc 22 §5)', () => {
  it('a verified adult creates, renames and archives a class; one active class without the capability', async () => {
    const t = await testApp({ auth: true });
    const ana = await verifiedAdult(t, 'ana@example.test');
    const c = await newClass(t, ana);
    const second = await t.app.request('/api/v1/classes', as(ana, 'POST', { name: 'Alta' }));
    expect(second.status).toBe(403);
    expect((await second.json()).code).toBe('capability.required');
    const renamed = await t.app.request(`/api/v1/classes/${c.id}`, as(ana, 'PATCH', { name: 'Grupa mijlocie' }));
    expect(await renamed.json()).toMatchObject({ name: 'Grupa mijlocie', archived: false });
    expect((await t.app.request(`/api/v1/classes/${c.id}`, as(ana, 'PATCH', { archived: true }))).status).toBe(200);
    expect((await t.app.request('/api/v1/classes', as(ana, 'POST', { name: 'Alta' }))).status).toBe(201);
    const back = await t.app.request(`/api/v1/classes/${c.id}`, as(ana, 'PATCH', { archived: false }));
    expect((await back.json()).code).toBe('capability.required');
    const list = await (await t.app.request('/api/v1/classes', as(ana, 'GET'))).json();
    expect(list.capabilities).toEqual({ multiple: false });
    expect(list.classes.map((x: { archived: boolean }) => x.archived)).toEqual([true, false]);
  });

  it('refuses names that are empty, too long or carry markup, and unknown fields', async () => {
    const t = await testApp({ auth: true });
    const ana = await verifiedAdult(t, 'ana@example.test');
    for (const body of [{ name: '' }, { name: 'x'.repeat(31) }, { name: '<b>' }, { name: 'A', owner: 'x' }]) {
      const res = await t.app.request('/api/v1/classes', as(ana, 'POST', body));
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
  });

  it('needs a verified adult', async () => {
    const t = await testApp({ auth: true });
    expect((await t.app.request('/api/v1/classes')).status).toBe(401);
    await verifiedAdult(t, 'ana@example.test');
    await t.deps.db.update(user).set({ emailVerified: false }).where(eq(user.email, 'ana@example.test'));
    const cookie = await (async () => {
      const r = await t.app.request('/api/auth/sign-in/email', as('', 'POST', { email: 'ana@example.test', password: 'livada-cu-meri-42' }));
      return r.headers.getSetCookie().map((x) => x.split(';')[0]).join('; ');
    })();
    const res = await t.app.request('/api/v1/classes', as(cookie, 'GET'));
    expect([401, 403]).toContain(res.status);                 // an unverified address cannot even sign in (D-070)
  });
});

describe('authorization: one teacher cannot read, write or sync another teacher\'s class', () => {
  it('every class route and sync, in both directions', async () => {
    const t = await testApp({ auth: true });
    const ana = await verifiedAdult(t, 'ana@example.test');
    const ion = await verifiedAdult(t, 'ion@example.test');
    const a = await newClass(t, ana, 'A');
    const b = await newClass(t, ion, 'B');
    const ev = attempt('nav-01');
    expect((await syncOnce(t, ana, a.id, [ev])).status).toBe(200);
    for (const [who, other] of [[ion, a.id], [ana, b.id]] as const) {
      expect((await t.app.request(`/api/v1/classes/${other}/progress`, as(who, 'GET'))).status).toBe(404);
      expect((await t.app.request(`/api/v1/classes/${other}`, as(who, 'PATCH', { name: 'Furat' }))).status).toBe(404);
      expect((await t.app.request(`/api/v1/classes/${other}`, as(who, 'PATCH', { archived: true }))).status).toBe(404);
      const s = await syncOnce(t, who, other, [attempt('nav-02')]);
      expect([s.status, s.body.code]).toEqual([404, 'not_found']);
      const list = await (await t.app.request('/api/v1/classes', as(who, 'GET'))).json();
      expect(list.classes.map((c: { id: string }) => c.id)).not.toContain(other);
    }
    // Replaying Ana's event id into Ion's class neither moves it nor reveals it.
    const replay = await syncOnce(t, ion, b.id, [{ ...ev, levelId: 'bal-01', gameId: 'balanta-lui-martinel' }]);
    expect(replay.body.rejected).toEqual([{ id: ev.id, code: 'event.conflict' }]);
    expect((await snapshot(t, ana, a.id)).levels.map((l) => l.levelId)).toEqual(['nav-01']);
    expect((await snapshot(t, ion, b.id)).levels).toEqual([]);
    expect((await t.app.request(`/api/v1/classes/${a.id}/progress`)).status).toBe(401);
  });
});

describe('sync (doc 10 §7.2)', () => {
  it('stores each event once: a replayed batch changes nothing and is acknowledged', async () => {
    const t = await testApp({ auth: true });
    const ana = await verifiedAdult(t, 'ana@example.test');
    const c = await newClass(t, ana);
    const batch = [attempt('nav-01'), attempt('nav-01', 'abandoned'), attempt('nav-02')];
    const first = await syncOnce(t, ana, c.id, batch);
    expect(first.body.accepted.sort()).toEqual(batch.map((e) => e.id).sort());
    const before = await snapshot(t, ana, c.id);
    const again = await syncOnce(t, ana, c.id, batch, first.body.cursor);
    expect(again.body.accepted.sort()).toEqual(batch.map((e) => e.id).sort());
    expect(again.body.changes).toEqual([]);
    expect(await snapshot(t, ana, c.id)).toEqual(before);
    expect(await t.deps.db.select().from(progressEvent)).toHaveLength(3);
    expect(before.levels.find((l) => l.levelId === 'nav-01')).toMatchObject({ completions: 1, totals: { attempts: 2, abandons: 1, retries: 2 } });
  });

  it('sends one device what the other sent, from its cursor', async () => {
    const t = await testApp({ auth: true });
    const ana = await verifiedAdult(t, 'ana@example.test');
    const c = await newClass(t, ana);
    const fromA = [attempt('nav-01'), attempt('nav-02')];
    const a1 = await syncOnce(t, ana, c.id, fromA);
    expect(a1.body.changes).toEqual([]);                                   // its own events are not sent back
    const b1 = await syncOnce(t, ana, c.id, [attempt('bal-01')]);
    expect(b1.body.changes.map((e) => e.id)).toEqual(fromA.map((e) => e.id));
    const a2 = await syncOnce(t, ana, c.id, [], a1.body.cursor);
    expect(a2.body.changes.map((e) => (e.type === 'progress.reset' ? '' : e.levelId))).toEqual(['bal-01']);
    expect((await syncOnce(t, ana, c.id, [], a2.body.cursor)).body.changes).toEqual([]);
  });

  it('refuses events dated more than a day ahead, and more than the batch limit', async () => {
    const t = await testApp({ auth: true });
    const ana = await verifiedAdult(t, 'ana@example.test');
    const c = await newClass(t, ana);
    const future = attempt('nav-01', 'completed', { occurredAt: new Date(NOW + 2 * 24 * 3600_000).toISOString() });
    const ok = attempt('nav-02');
    const r = await syncOnce(t, ana, c.id, [future, ok]);
    expect(r.body.rejected).toEqual([{ id: future.id, code: 'event.future' }]);
    expect(r.body.accepted).toEqual([ok.id]);
    const big = Array.from({ length: SYNC_MAX_EVENTS + 1 }, () => attempt('nav-03'));
    expect((await syncOnce(t, ana, c.id, big)).status).toBe(400);
    const huge = await t.app.request('/api/v1/sync', { ...as(ana, 'POST'), body: JSON.stringify({ classId: c.id, cursor: null, events: [], pad: 'x'.repeat(300 * 1024) }) });
    expect([huge.status, (await huge.json()).code]).toEqual([413, 'request.too_large']);
  });

  it('a reset drops what started before it, on every device and whatever the order; completed never otherwise goes back', async () => {
    const t = await testApp({ auth: true });
    const ana = await verifiedAdult(t, 'ana@example.test');
    const c = await newClass(t, ana);
    const before = attempt('nav-01');
    const reset: SyncEvent = { type: 'progress.reset', id: newId(clock + 1), occurredAt: new Date(clock + 1).toISOString() };
    clock += 2;
    const after = attempt('nav-02');
    const late = { ...attempt('nav-03'), occurredAt: new Date(Date.parse(before.occurredAt) + 1).toISOString() };   // played before the reset, delivered after
    await syncOnce(t, ana, c.id, [after, reset]);
    await syncOnce(t, ana, c.id, [before, late]);
    const s = await snapshot(t, ana, c.id);
    expect(s.levels.map((l) => l.levelId)).toEqual(['nav-02']);
    expect(s.resetAt).toBe(reset.occurredAt);
    expect(s.history.map((h) => h.id)).toEqual([after.id]);
    await syncOnce(t, ana, c.id, [attempt('nav-02', 'abandoned')]);
    expect((await snapshot(t, ana, c.id)).levels[0]).toMatchObject({ levelId: 'nav-02', completions: 1, totals: { attempts: 2 } });
  });

  it('asks for the history again when the device has seen more than the server holds (restore from a backup)', async () => {
    const t = await testApp({ auth: true });
    const ana = await verifiedAdult(t, 'ana@example.test');
    const c = await newClass(t, ana);
    const r = await syncOnce(t, ana, c.id, [attempt('nav-01')], 'c1.9999');
    expect(r.body.resend).toBe(true);
  });
});

/** A small seeded generator: the property runs the same way every time, and a failure names its seed. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}

describe('property: any interleaving of the same events gives the same state', () => {
  it('two devices, random batches, repeats and resets, 25 seeds', async () => {
    const t = await testApp({ auth: true, limits: createLimiters(null, false) });   // hundreds of requests a minute
    const ana = await verifiedAdult(t, 'ana@example.test');
    const levels = ['nav-01', 'nav-02', 'bal-01'];
    let reference: unknown;
    let previous: string | null = null;
    for (let seed = 1; seed <= 25; seed++) {
      const r = rng(seed);
      // The same 30 events for every seed of a round, built once from seed 1's generator…
      if (seed === 1) {
        const g = rng(999);
        const events: SyncEvent[] = [];
        for (let i = 0; i < 30; i++) {
          if (i === 17) { clock += 1; events.push({ type: 'progress.reset', id: newId(clock), occurredAt: new Date(clock).toISOString() }); continue; }
          events.push(attempt(levels[Math.floor(g() * 3)]!, g() < 0.7 ? 'completed' : 'abandoned', { retries: Math.floor(g() * 4), hintsShown: Math.floor(g() * 2) }));
        }
        (globalThis as { __events?: SyncEvent[] }).__events = events;
      }
      // Ids are unique across classes, so each round gets its own ids for the same events, mapped back to compare.
      const original = (globalThis as { __events?: SyncEvent[] }).__events!;
      const back = new Map<string, string>();
      const events = original.map((e) => { const id = newId(Date.parse(e.occurredAt)); back.set(id, e.id); return { ...e, id }; });
      // …dealt to two devices, shuffled, sent in random batches with random repeats, interleaved at random.
      const deviceA: SyncEvent[] = []; const deviceB: SyncEvent[] = [];
      for (const e of [...events].sort(() => r() - 0.5)) (r() < 0.5 ? deviceA : deviceB).push(e);
      if (previous) await t.app.request(`/api/v1/classes/${previous}`, as(ana, 'PATCH', { archived: true }));
      const c = await newClass(t, ana, `Runda ${seed}`);
      previous = c.id;
      const queues = [deviceA, deviceB];
      while (queues.some((q) => q.length)) {
        const q = queues[r() < 0.5 && queues[0]!.length ? 0 : queues[1]!.length ? 1 : 0]!;
        const batch = q.splice(0, 1 + Math.floor(r() * 6));
        if (r() < 0.3 && batch.length) batch.push(batch[0]!);                // a repeat inside the batch
        expect((await syncOnce(t, ana, c.id, batch)).status).toBe(200);
        if (r() < 0.2) await syncOnce(t, ana, c.id, batch);                   // a replayed batch
      }
      const s = await snapshot(t, ana, c.id);
      const state = { levels: s.levels, history: s.history.map((h) => ({ ...h, id: back.get(h.id) })), resetAt: s.resetAt };
      if (seed === 1) reference = state;
      expect(state, `seed ${seed}`).toEqual(reference);
    }
    expect((reference as { levels: unknown[] }).levels.length).toBeGreaterThan(0);
    const rows = await t.deps.db.select().from(classLevelState);
    expect(rows.every((row) => row.completions <= row.attempts)).toBe(true);
  });
});
