import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { newId, type SyncEvent, type SyncRequest } from '@poiana/shared';
import { emptyProgress, HISTORY_MAX, mergeRemote, outboxNotice, PROGRESS_KEY, useProgress } from '@/platform/progress/progressStore';
import type { AttemptInput, AttemptRecord, ProgressState } from '@/platform/progress/types';
import { useSettings } from '@/platform/settings/settingsStore';
import { fromSyncEvent, toSyncEvent } from './convert';
import { addLocalProgress, resetClass, switchClass } from './activeClass';
import { appendOutbox, OUTBOX_MAX, readCursors, readOutbox, removeFromOutbox, writeCursor } from './outbox';
import { backoff, resetSchedulerForTests, startSync, syncNow } from './scheduler';
import { useSyncStatus } from './status';
import { pairWith, unpair } from './device';
import { DEVICE_KEY, useDevice } from '@/platform/session/deviceStore';

const CLASS = '0190a3b4-0000-7000-8000-00000000c1a5';
const t0 = Date.parse('2026-12-01T09:00:00.000Z');
let n = 0;
const rec = (o: Partial<AttemptRecord> = {}): AttemptRecord => ({
  id: newId(t0 + n++), levelId: 'nav-01', gameId: 'drumul-lui-tup', startedAt: new Date(t0 + n * 60_000).toISOString(), durationMs: 30_000,
  outcome: 'completed', moves: 3, runs: 1, retries: 1, hintsShown: 0, restarts: 0, ...o,
});
const input: AttemptInput = { levelId: 'nav-02', gameId: 'drumul-lui-tup', durationMs: 5000, moves: 2, runs: 1, retries: 0, hintsShown: 1, restarts: 0 };
const base = (): ProgressState & { resetAt: string | null } => ({ ...emptyProgress(), resetAt: null });

describe('convert (doc 10 §7.2)', () => {
  it('round-trips an attempt and ignores a reset', () => {
    const r = rec({ outcome: 'abandoned' });
    expect(fromSyncEvent(toSyncEvent(r))).toEqual(r);
    expect(toSyncEvent(r).type).toBe('attempt.abandoned');
    expect(fromSyncEvent({ type: 'progress.reset', id: newId(), occurredAt: r.startedAt })).toBeNull();
  });
});

describe('mergeRemote (doc 10 §7.1)', () => {
  it('inserts attempts by id, so the same changes twice change nothing', () => {
    const a = rec(); const b = rec({ outcome: 'abandoned', retries: 2 });
    const once = { ...base(), ...mergeRemote(base(), { history: [a, b], resetAt: null }) };
    const twice = mergeRemote(once, { history: [b, a], resetAt: null });
    expect(twice.levels).toEqual(once.levels);
    expect(once.levels['nav-01']).toMatchObject({ completions: 1, totals: { attempts: 2, retries: 3, abandons: 1, durationMs: 60_000 } });
    expect(once.history.map((r) => r.id)).toEqual([b.id, a.id]);
  });

  it('gives the same states whatever order the changes arrive in', () => {
    const all = Array.from({ length: 40 }, (_, i) => rec({ levelId: `nav-0${(i % 3) + 1}`, outcome: i % 4 ? 'completed' : 'abandoned', retries: i % 3 }));
    const states = [0, 1, 2, 3].map((seed) => {
      const order = [...all].sort((x, y) => ((x.id.charCodeAt(30 + seed) ^ seed) - (y.id.charCodeAt(30 + seed) ^ seed)) || (x.id < y.id ? -1 : 1));
      let s = base();
      for (let i = 0; i < order.length; i += 7) s = { ...s, ...mergeRemote(s, { history: order.slice(i, i + 7), resetAt: null }) };
      return s;
    });
    for (const s of states) expect(s.levels).toEqual(states[0]!.levels);
    expect(states[0]!.levels['nav-01']!.firstCompletedAt).toBe(
      new Date(Math.min(...all.filter((r) => r.levelId === 'nav-01' && r.outcome === 'completed').map((r) => Date.parse(r.startedAt) + r.durationMs))).toISOString());
  });

  it('never lowers completions apart from a reset, and drops what started at or before the reset', () => {
    const old = rec(); const later = rec();
    let s = { ...base(), ...mergeRemote(base(), { history: [old, later], resetAt: null }) };
    expect(s.levels['nav-01']!.completions).toBe(2);
    s = { ...s, ...mergeRemote(s, { history: [], resetAt: old.startedAt }) };
    expect(s.history.map((r) => r.id)).toEqual([later.id]);
    expect(s.levels['nav-01']!.completions).toBe(1);
    // An older reset than the one known changes nothing; an attempt from before the reset is not taken.
    s = { ...s, ...mergeRemote(s, { history: [rec({ startedAt: '2026-11-01T00:00:00.000Z' })], resetAt: '2026-11-15T00:00:00.000Z' }) };
    expect(s.levels['nav-01']!.completions).toBe(1);
    expect(s.resetAt).toBe(old.startedAt);
  });

  it('takes the snapshot\'s states and folds the attempts still waiting on top', () => {
    const pending = rec({ levelId: 'nav-02' });
    const local = { ...base(), ...mergeRemote(base(), { history: [rec(), pending], resetAt: null }) };
    const server = { levelId: 'nav-01', gameId: 'drumul-lui-tup', completions: 9, firstCompletedAt: '2026-10-01T00:00:00.000Z', lastPlayedAt: '2026-11-01T00:00:00.000Z',
      totals: { attempts: 12, retries: 4, hintsShown: 1, abandons: 3, durationMs: 100_000 } };
    const s = mergeRemote(local, { levels: [server], history: [], resetAt: null, pending: [pending], name: 'Grupa mare' });
    expect(s.levels['nav-01']).toEqual(server);
    expect(s.levels['nav-02']!.completions).toBe(1);
    expect(s.profile.name).toBe('Grupa mare');
    // Waiting here but already on the server (the answer was lost): counted once.
    const held = mergeRemote(local, { levels: [], history: [pending], resetAt: null, pending: [pending] });
    expect(held.levels['nav-02']).toBeUndefined();
  });

  it('keeps the newest 500 attempts, newest first', () => {
    const many = Array.from({ length: HISTORY_MAX + 20 }, () => rec());
    const s = mergeRemote(base(), { history: many, resetAt: null });
    expect(s.history).toHaveLength(HISTORY_MAX);
    expect(s.history[0]!.id).toBe(many.at(-1)!.id);
    expect(s.levels['nav-01']!.completions).toBe(HISTORY_MAX + 20);
  });
});

describe('outbox and cursors', () => {
  beforeEach(() => { localStorage.clear(); outboxNotice.dropped = false; });
  it('appends once per id and class, removes by id, and keeps cursors per class', () => {
    const e = toSyncEvent(rec());
    appendOutbox([{ classId: CLASS, event: e }, { classId: CLASS, event: e }, { classId: 'other', event: e }]);
    expect(readOutbox()).toHaveLength(2);
    removeFromOutbox(CLASS, [e.id]);
    expect(readOutbox().map((x) => x.classId)).toEqual(['other']);
    writeCursor(CLASS, 'c1.5'); writeCursor('other', 'c1.9'); writeCursor('other', null);
    expect(readCursors()).toEqual({ [CLASS]: 'c1.5' });
  });
  it('drops the oldest entries past 2000 and says so', () => {
    const first = toSyncEvent(rec());
    appendOutbox([{ classId: CLASS, event: first }]);
    appendOutbox(Array.from({ length: OUTBOX_MAX }, () => ({ classId: CLASS, event: toSyncEvent(rec()) })));
    expect(readOutbox()).toHaveLength(OUTBOX_MAX);
    expect(readOutbox().some((x) => x.event.id === first.id)).toBe(false);
    expect(outboxNotice.dropped).toBe(true);
  });
  it('survives an unreadable outbox', () => {
    localStorage.setItem('poiana.outbox.v1', '{not json');
    expect(readOutbox()).toEqual([]);
  });
});

/** A small stand-in for `/api/v1/sync` and the snapshot: events with a sequence, changes after the cursor. */
function fakeServer() {
  const events: Array<{ seq: number; event: SyncEvent }> = [];
  const calls: SyncRequest[] = [];
  let resetAt: string | null = null;
  const max = () => events.at(-1)?.seq ?? 0;
  const seqOf = (c: string | null) => (c ? Number(c.slice(3)) : 0);
  return {
    events, calls,
    add(e: SyncEvent) { events.push({ seq: max() + 1, event: e }); },
    handlers: [
      http.get('*/api/v1/classes/:id/progress', () => HttpResponse.json({
        classId: CLASS, name: 'Grupa mare', resetAt, cursor: `c1.${max()}`,
        levels: Object.values(mergeRemote(base(), { history: events.flatMap((x) => fromSyncEvent(x.event) ?? []), resetAt }).levels),
        history: events.map((x) => x.event).filter((e) => e.type !== 'progress.reset').reverse(),
      })),
      http.post('*/api/v1/sync', async ({ request }) => {
        const body = await request.json() as SyncRequest;
        calls.push(body);
        if (body.classId !== CLASS) return HttpResponse.json({ type: 'about:blank', title: 'Not found', status: 404, code: 'not_found' }, { status: 404 });
        const from = seqOf(body.cursor);
        const known = new Set(events.map((x) => x.event.id));
        for (const e of body.events) {
          if (!known.has(e.id)) { fake.add(e); known.add(e.id); }
          if (e.type === 'progress.reset' && (!resetAt || e.occurredAt > resetAt)) resetAt = e.occurredAt;
        }
        const mine = new Set(body.events.map((e) => e.id));
        const changes = events.filter((x) => x.seq > from && !mine.has(x.event.id)).map((x) => x.event);
        return HttpResponse.json({ accepted: body.events.map((e) => e.id), rejected: [], cursor: `c1.${max()}`, changes, resetAt, more: false, resend: from > max() });
      }),
    ],
  };
}
let fake: ReturnType<typeof fakeServer>;

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => { server.resetHandlers(); resetSchedulerForTests(); });
afterAll(() => server.close());

describe('switching class (doc 10 §7.1)', () => {
  beforeEach(async () => { localStorage.clear(); await switchClass('local'); useProgress.getState().resetAll(); });
  it('keeps each class under its own key and leaves the local class as it was', async () => {
    useProgress.getState().recordCompletion(input);
    await switchClass(CLASS, 'Grupa mare');
    expect(useSettings.getState().activeClassId).toBe(CLASS);
    expect(useProgress.getState().profile).toEqual({ id: CLASS, name: 'Grupa mare' });
    expect(useProgress.getState().history).toEqual([]);
    useProgress.getState().recordAbandon(input);
    expect(localStorage.getItem(`${PROGRESS_KEY}:${CLASS}`)).toContain('abandoned');
    await switchClass('local');
    expect(useProgress.getState().history.map((r) => r.outcome)).toEqual(['completed']);
    expect(useProgress.getState().profile.id).toBe('local');
  });
  it('adds the local history to a class once, ids kept', async () => {
    useProgress.getState().recordCompletion(input);
    useProgress.getState().recordCompletion(input);
    await switchClass(CLASS, 'Grupa mare');
    expect(addLocalProgress(CLASS)).toBe(2);
    addLocalProgress(CLASS);
    expect(readOutbox()).toHaveLength(2);
    expect(useProgress.getState().levels['nav-02']!.completions).toBe(2);
  });
});

describe('scheduler (doc 10 §7.2)', () => {
  beforeEach(async () => {
    localStorage.clear(); await switchClass('local'); useProgress.getState().resetAll();
    fake = fakeServer();
    server.use(...fake.handlers);
  });

  it('writes nothing to the outbox while the local class is active', () => {
    const stop = startSync();
    useProgress.getState().recordCompletion(input);
    stop();
    expect(readOutbox()).toEqual([]);
  });

  it('takes a snapshot on first open, sends what was played, and merges what other devices sent', async () => {
    const other = rec({ levelId: 'nav-03' });
    fake.add(toSyncEvent(other));
    await switchClass(CLASS, '');
    const stop = startSync();
    const mine = useProgress.getState().recordCompletion(input);
    expect(readOutbox().map((e) => e.event.id)).toEqual([mine.id]);   // in the same tick as the progress write
    stop();
    expect(await syncNow()).toBe('ok');
    expect(readOutbox()).toEqual([]);
    expect(fake.events.map((x) => x.event.id)).toEqual([other.id, mine.id]);
    expect(useProgress.getState().levels['nav-03']!.completions).toBe(1);
    expect(useProgress.getState().profile.name).toBe('Grupa mare');
    expect(readCursors()[CLASS]).toBe('c1.2');
    expect(useSyncStatus.getState().state).toBe('synced');
    // Another device plays; the next sync brings it, once.
    const later = rec({ levelId: 'nav-03' });
    fake.add(toSyncEvent(later));
    await syncNow(); await syncNow();
    expect(useProgress.getState().levels['nav-03']!.completions).toBe(2);
  });

  it('halves the batch when the body is too large, and sends everything in the end', async () => {
    server.use(http.post('*/api/v1/sync', async ({ request }) => {
      const body = await request.clone().json() as SyncRequest;
      if (body.events.length > 30) return HttpResponse.json({ type: 'about:blank', title: 'Too large', status: 413, code: 'request.too_large' }, { status: 413 });
      return undefined;
    }), ...fake.handlers);
    await switchClass(CLASS, 'Grupa mare');
    writeCursor(CLASS, 'c1.0');
    appendOutbox(Array.from({ length: 150 }, () => ({ classId: CLASS, event: toSyncEvent(rec()) })));
    expect(await syncNow()).toBe('ok');
    expect(readOutbox()).toEqual([]);
    expect(fake.events).toHaveLength(150);
    expect(Math.max(...fake.calls.map((c) => c.events.length))).toBeLessThanOrEqual(30);
  });

  it('keeps the outbox and says the server cannot be reached when the network fails', async () => {
    server.use(http.post('*/api/v1/sync', () => HttpResponse.error()));
    await switchClass(CLASS, 'Grupa mare');
    writeCursor(CLASS, 'c1.0');
    appendOutbox([{ classId: CLASS, event: toSyncEvent(rec()) }]);
    expect(await syncNow()).toBe('failed');
    expect(readOutbox()).toHaveLength(1);
    expect(useSyncStatus.getState().state).toBe('unreachable');
    expect(backoff(1)).toBe(5_000);
    expect(backoff(20)).toBe(600_000);
  });

  it('sends the local history again when the server answers resend', async () => {
    await switchClass(CLASS, 'Grupa mare');
    const a = useProgress.getState().recordCompletion(input);
    writeCursor(CLASS, 'c1.40');   // the device has seen more than the server holds
    await syncNow();
    expect(fake.calls[0]!.events).toEqual([]);
    expect(fake.events.map((x) => x.event.id)).toContain(a.id);
  });

  it('a reset made in the adult area empties the class here and reaches the server', async () => {
    await switchClass(CLASS, 'Grupa mare');
    writeCursor(CLASS, 'c1.0');
    useProgress.getState().recordCompletion(input, Date.now() - 60_000);
    resetClass(CLASS);
    expect(useProgress.getState().levels).toEqual({});
    await syncNow();
    expect(fake.calls.flatMap((c) => c.events.map((e) => e.type))).toContain('progress.reset');
  });

  it('drops what waits for a class that is not the adult\'s, and goes back to the local class', async () => {
    const stranger = '0190a3b4-0000-7000-8000-0000000000ff';
    await switchClass(stranger, 'X');
    writeCursor(stranger, 'c1.0');
    appendOutbox([{ classId: stranger, event: toSyncEvent(rec()) }]);
    expect(await syncNow()).toBe('ok');
    expect(readOutbox()).toEqual([]);
    expect(useSettings.getState().activeClassId).toBe('local');
  });
});

describe('a paired board (doc 13 Phase 16)', () => {
  beforeEach(async () => {
    localStorage.clear(); useDevice.getState().set(null); await switchClass('local'); useProgress.getState().resetAll();
    fake = fakeServer();
    server.use(...fake.handlers);
  });
  const board = { id: 'd1', classId: CLASS, className: 'Clasa a II-a B' };

  it('plays for its class, keeping only the class\'s id and name', async () => {
    useProgress.getState().recordCompletion(input);
    await pairWith(board);
    expect(useSettings.getState().activeClassId).toBe(CLASS);
    expect(JSON.parse(localStorage.getItem(DEVICE_KEY)!)).toEqual({ v: 1, ...board });
    const stop = startSync();
    useProgress.getState().recordCompletion(input);
    expect(await syncNow()).toBe('ok');
    stop();
    expect(fake.events).toHaveLength(1);
  });

  it('forgets the class when the server no longer knows the board, and the local class is as it was', async () => {
    useProgress.getState().recordCompletion(input);
    await pairWith(board);
    server.use(http.post('*/api/v1/sync', () => HttpResponse.json({ type: 'about:blank', title: 'Unauthorized', status: 401, code: 'auth.required' }, { status: 401 })));
    useProgress.getState().recordCompletion(input);
    appendOutbox([{ classId: CLASS, event: toSyncEvent(rec()) }]);
    writeCursor(CLASS, 'c1.0');
    await syncNow();
    await expect.poll(() => useDevice.getState().device).toBeNull();
    expect(localStorage.getItem(DEVICE_KEY)).toBeNull();
    expect(useSettings.getState().activeClassId).toBe('local');
    expect(readOutbox()).toEqual([]);
    expect(readCursors()).toEqual({});
    expect(localStorage.getItem(`${PROGRESS_KEY}:${CLASS}`)).toBeNull();
    expect(useProgress.getState().history).toHaveLength(1);
  });

  it('unpairs itself: one last send, then the server is told', async () => {
    let told = false;
    server.use(http.delete('*/api/v1/devices/self', () => { told = true; return new HttpResponse(null, { status: 204 }); }));
    await pairWith(board);
    startSync();
    useProgress.getState().recordCompletion(input);
    await unpair(true);
    expect(told).toBe(true);
    expect(fake.events).toHaveLength(1);
    expect(useDevice.getState().device).toBeNull();
    expect(useSettings.getState().activeClassId).toBe('local');
  });
});
