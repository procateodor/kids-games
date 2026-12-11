import { newId, SYNC_HISTORY_MAX, SYNC_MAX_EVENTS, type SyncResponse } from '@poiana/shared';
import { ApiError, fetchClassProgress, NetworkError, postSync } from '@/platform/api/client';
import { useProgress } from '@/platform/progress/progressStore';
import { useSettings } from '@/platform/settings/settingsStore';
import { useDevice } from '@/platform/session/deviceStore';
import { useSession } from '@/platform/session/sessionStore';
import { fromSyncEvents, toSyncEvent, type OutboxEntry } from './convert';
import { appendOutbox, readCursors, readOutbox, removeFromOutbox, waitingFor, writeCursor } from './outbox';
import { useSyncStatus } from './status';

/**
 * Sends the outbox and merges what other devices sent (doc 10 §7.2). Runs after a completion, when the network comes
 * back, when the app returns to the foreground, and every 60 s while entries wait; after a failure it backs off from
 * 5 s to 10 min. Only one run at a time. A game is never interrupted, delayed or told: nothing here touches the stage.
 */
export const PERIOD_MS = 60_000;
export const BACKOFF_MIN_MS = 5_000;
export const BACKOFF_MAX_MS = 600_000;
export const backoff = (failures: number) => Math.min(BACKOFF_MAX_MS, BACKOFF_MIN_MS * 2 ** Math.max(0, failures - 1));

type Outcome = 'ok' | 'failed';
const activeClass = () => {
  const id = useSettings.getState().activeClassId;
  return id !== 'local' && useProgress.getState().profile.id === id ? id : null;
};
const pendingRecords = (classId: string) =>
  fromSyncEvents(waitingFor(classId).map((e) => e.event));

/** The class's first open on this device: the server's states and newest attempts, with what waits re-applied. */
async function snapshot(classId: string): Promise<void> {
  const s = await fetchClassProgress(classId);
  if (activeClass() !== classId) return;
  useProgress.getState().applyRemote({
    levels: s.levels, history: fromSyncEvents(s.history), resetAt: s.resetAt, pending: pendingRecords(classId), name: s.name,
  });
  writeCursor(classId, s.cursor);
}

/** `resend`: the server lost what it had (restored from a backup); queue this device's history and newest reset again. */
function requeue(classId: string) {
  const st = useProgress.getState();
  const entries: OutboxEntry[] = st.history.slice(0, SYNC_HISTORY_MAX).reverse().map((r) => ({ classId, event: toSyncEvent(r) }));
  if (st.resetAt) entries.unshift({ classId, event: { type: 'progress.reset', id: newId(), occurredAt: st.resetAt } });
  appendOutbox(entries);
}

function apply(classId: string, res: SyncResponse) {
  useProgress.getState().applyRemote({ history: fromSyncEvents(res.changes), resetAt: res.resetAt });
  writeCursor(classId, res.cursor);
  if (res.resend) requeue(classId);
}

/**
 * One class. The active class also receives changes and keeps its cursor; another class's entries are only delivered
 * (its cursor is left alone, so the changes reach its store the next time it is chosen).
 */
async function syncClass(classId: string): Promise<void> {
  let batch = SYNC_MAX_EVENTS;
  for (let round = 0; round < 50; round++) {
    const active = activeClass() === classId;
    if (active && !(classId in readCursors())) await snapshot(classId);
    const entries = waitingFor(classId).slice(0, batch);
    if (!entries.length && !active) return;
    let res: SyncResponse;
    try {
      res = await postSync({ classId, cursor: readCursors()[classId] ?? null, events: entries.map((e) => e.event) });
    } catch (e) {
      const tooBig = e instanceof ApiError && (e.code === 'request.too_large' || e.code === 'validation.failed');
      if (!tooBig || !entries.length) throw e;
      // Halve the batch; one event the server can never read is dropped rather than block the queue for ever.
      if (batch === 1) { removeFromOutbox(classId, [entries[0]!.event.id]); continue; }
      batch = Math.max(1, Math.floor(batch / 2));
      continue;
    }
    removeFromOutbox(classId, [...res.accepted, ...res.rejected.map((r) => r.id)]);
    if (activeClass() === classId) apply(classId, res);
    const more = waitingFor(classId).length > 0 || (activeClass() === classId && res.more);
    if (!more) return;
  }
}

async function runOnce(): Promise<Outcome> {
  const active = activeClass();
  const classes = new Set(readOutbox().map((e) => e.classId));
  if (active) classes.add(active);
  for (const classId of classes) {
    try {
      await syncClass(classId);
    } catch (e) {
      // A class that is not (or no longer) the adult's: what waits for it can never be delivered.
      if (e instanceof ApiError && e.status === 404) {
        removeFromOutbox(classId, waitingFor(classId).map((x) => x.event.id));
        writeCursor(classId, null);
        if (classId === active) {
          const { switchClass } = await import('./activeClass');
          await switchClass('local');
        }
        continue;
      }
      // A paired board the server no longer knows (revoked on a phone, or idle for too long): it unpairs (doc 17 §7).
      if (e instanceof ApiError && e.status === 401 && useDevice.getState().device && !useSession.getState().profile) {
        const { unpair } = await import('./device');
        await unpair(false);
        return 'ok';
      }
      if (e instanceof ApiError || e instanceof NetworkError) return 'failed';
      throw e;
    }
  }
  return 'ok';
}

const state = {
  running: null as Promise<Outcome> | null, again: false, failures: 0, started: false,
  timer: undefined as ReturnType<typeof setTimeout> | undefined, stop: null as null | (() => void),
};

function report(outcome: Outcome) {
  const active = activeClass();
  const waiting = active ? waitingFor(active).length > 0 : false;
  useSyncStatus.getState().set(outcome === 'failed' ? 'unreachable' : waiting ? 'waiting' : 'synced');
}

function plan() {
  clearTimeout(state.timer);
  if (!state.started) return;
  const delay = state.failures ? backoff(state.failures) : readOutbox().length ? PERIOD_MS : null;
  if (delay !== null) state.timer = setTimeout(() => void syncNow(), delay);
}

/** Runs now, or once more right after the run in progress. Resolves when the outbox has been tried. */
export async function syncNow(): Promise<Outcome> {
  if (state.running) { state.again = true; return state.running; }
  clearTimeout(state.timer);
  state.running = (async () => {
    let outcome: Outcome;
    do {
      state.again = false;
      try { outcome = await runOnce(); } catch { outcome = 'failed'; }
    } while (state.again && outcome === 'ok');
    state.failures = outcome === 'failed' ? state.failures + 1 : 0;
    report(outcome);
    return outcome;
  })();
  try { return await state.running; } finally { state.running = null; plan(); }
}

/** After a failure, a completion waits for the backoff; the network coming back or the app returning does not. */
function soon(respectBackoff: boolean) {
  if (respectBackoff && state.failures) return;
  clearTimeout(state.timer);
  state.timer = setTimeout(() => void syncNow(), 1_000);
}

/**
 * Account mode only (SessionEffects): every attempt of a synced class enters the outbox in the tick it is stored, and
 * the triggers above start. Returns the function that stops them (sign-out).
 */
export function startSync(): () => void {
  state.stop?.();
  const offAttempt = useProgress.getState().onAttemptRecorded((record) => {
    const classId = activeClass();
    if (!classId) return;
    appendOutbox([{ classId, event: toSyncEvent(record) }]);
    if (useSyncStatus.getState().state === 'synced') useSyncStatus.getState().set('waiting');
    soon(true);
  });
  const online = () => { state.failures = 0; soon(false); };
  const visible = () => { if (document.visibilityState === 'visible') soon(false); };
  const offClass = useSettings.subscribe((s, prev) => { if (s.activeClassId !== prev.activeClassId) { report('ok'); soon(false); } });
  window.addEventListener('online', online);
  window.addEventListener('focus', visible);
  document.addEventListener('visibilitychange', visible);
  state.started = true;
  void syncNow();
  const stop = () => {
    state.started = false;
    clearTimeout(state.timer);
    offAttempt(); offClass();
    window.removeEventListener('online', online);
    window.removeEventListener('focus', visible);
    document.removeEventListener('visibilitychange', visible);
    if (state.stop === stop) state.stop = null;
  };
  state.stop = stop;
  return stop;
}

/** Sign-out: no more sends, whatever is mounted. */
export const stopSync = () => state.stop?.();

/** Sign-out: one last attempt to send what waits, bounded so that signing out offline is not slow (doc 11 A.11). */
export async function lastAttempt(timeoutMs = 5_000): Promise<void> {
  if (!readOutbox().length) return;
  await Promise.race([syncNow(), new Promise((r) => setTimeout(r, timeoutMs))]);
}

/** Tests only. */
export function resetSchedulerForTests() {
  clearTimeout(state.timer);
  state.stop?.();
  Object.assign(state, { running: null, again: false, failures: 0, timer: undefined, started: false, stop: null });
}
