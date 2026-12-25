import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { newId } from '@poiana/shared';
import { keepTogether, safeStorage } from '@/platform/storage/safeStorage';
import { keyOf } from '@/platform/storage/who';
import { useSettings } from '@/platform/settings/settingsStore';
import type { AttemptInput, AttemptRecord, LevelProgress, ProgressState } from './types';

export const PROGRESS_KEY = 'poiana.progress.v1';
export const HISTORY_MAX = 500;
/** The local class is stored under `poiana.progress.v1` (each child's its own, storage/who.ts), a synced class under `poiana.progress.v1:<classId>` (doc 10 §7.1). */
export const progressKey = (classId: string) => (classId === 'local' ? keyOf(PROGRESS_KEY) : `${PROGRESS_KEY}:${classId}`);

export const emptyProgress = (name = 'Clasa mea'): ProgressState => ({
  version: 1,
  profile: { id: 'local', name },
  levels: {},
  history: [],
});

/** What the server sent (doc 10 §7.1). `pending`: the attempts still in the outbox, re-applied on top of a snapshot. */
export interface RemoteChanges {
  levels?: LevelProgress[];
  history: AttemptRecord[];
  resetAt: string | null;
  pending?: AttemptRecord[];
  name?: string;
}

interface ProgressStore extends ProgressState {
  /** Account mode only: the newest reset of a synced class the device knows of. */
  resetAt?: string | null;
  recordCompletion(input: AttemptInput, now?: number): AttemptRecord;
  recordAbandon(input: AttemptInput, now?: number): AttemptRecord;
  setProfileName(name: string): void;
  resetAll(): void;
  /** Called after every recordCompletion / recordAbandon with the record that was stored. Returns unsubscribe. */
  onAttemptRecorded(listener: (record: AttemptRecord) => void): () => void;
  /** Merges what the server sent; see `mergeRemote`. Unused in anonymous mode. */
  applyRemote(changes: RemoteChanges): void;
}

const endOf = (r: AttemptRecord) => new Date(Date.parse(r.startedAt) + r.durationMs).toISOString();
const laterOf = (a: string, b: string) => (a >= b ? a : b);
const earlierOf = (a: string | null, b: string | null) => (a === null ? b : b === null ? a : a <= b ? a : b);

/** Folds one attempt into its level's state by rules that do not depend on order (sums, earliest, latest). */
function fold(levels: Record<string, LevelProgress>, r: AttemptRecord): Record<string, LevelProgress> {
  const end = endOf(r);
  const done = r.outcome === 'completed';
  const prev = levels[r.levelId];
  const next: LevelProgress = prev
    ? {
      ...prev,
      completions: prev.completions + (done ? 1 : 0),
      firstCompletedAt: done ? earlierOf(prev.firstCompletedAt, end) : prev.firstCompletedAt,
      lastPlayedAt: laterOf(prev.lastPlayedAt, end),
      totals: {
        attempts: prev.totals.attempts + 1, retries: prev.totals.retries + r.retries, hintsShown: prev.totals.hintsShown + r.hintsShown,
        abandons: prev.totals.abandons + (done ? 0 : 1), durationMs: prev.totals.durationMs + r.durationMs,
      },
    }
    : {
      levelId: r.levelId, gameId: r.gameId, completions: done ? 1 : 0, firstCompletedAt: done ? end : null, lastPlayedAt: end,
      totals: { attempts: 1, retries: r.retries, hintsShown: r.hintsShown, abandons: done ? 0 : 1, durationMs: r.durationMs },
    };
  return { ...levels, [r.levelId]: next };
}

const byStartDesc = (a: AttemptRecord, b: AttemptRecord) => (a.startedAt < b.startedAt ? 1 : a.startedAt > b.startedAt ? -1 : a.id < b.id ? 1 : -1);

/**
 * The merge of doc 10 §7.1, pure so that it can be tested alone.
 * - A reset newer than the one the device knows drops every record that started at or before it, and the level states
 *   are rebuilt from the history that remains (the next snapshot brings the server's exact totals).
 * - `levels` (the first-open snapshot only) replace the local states; `pending` attempts are folded on top of them.
 * - Other attempts are inserted by id: one the device already holds changes nothing. New ones are folded in.
 * Apart from a reset, no count goes down and no `firstCompletedAt` is cleared.
 */
export function mergeRemote(state: ProgressState & { resetAt?: string | null }, c: RemoteChanges): Pick<ProgressStore, 'levels' | 'history' | 'resetAt' | 'profile'> {
  const resetAt = c.resetAt && (!state.resetAt || c.resetAt > state.resetAt) ? c.resetAt : (state.resetAt ?? null);
  const counts = (r: AttemptRecord) => !resetAt || r.startedAt > resetAt;
  let levels = state.levels;
  let history = state.history;
  if (resetAt !== (state.resetAt ?? null)) {
    history = history.filter(counts);
    levels = {};
    for (const r of history) levels = fold(levels, r);
  }
  const held = new Set(history.map((r) => r.id));
  if (c.levels) {
    levels = Object.fromEntries(c.levels.map((l) => [l.levelId, l]));
    // An attempt the server already holds (its answer was lost) is in the snapshot's states: not folded twice.
    const inSnapshot = new Set(c.history.map((r) => r.id));
    for (const r of c.pending ?? []) if (counts(r) && !inSnapshot.has(r.id)) levels = fold(levels, r);
  }
  const added: AttemptRecord[] = [];
  for (const r of c.history) {
    if (held.has(r.id) || !counts(r)) continue;
    held.add(r.id);
    added.push(r);
    if (!c.levels) levels = fold(levels, r);
  }
  if (added.length) history = [...history, ...added].sort(byStartDesc).slice(0, HISTORY_MAX);
  const profile = c.name && c.name !== state.profile.name ? { ...state.profile, name: c.name } : state.profile;
  return { levels, history, resetAt, profile };
}

/** The class the store holds; the platform build starts with the one chosen on this device (doc 10 §7.1). */
const PLATFORM = import.meta.env.VITE_PLATFORM === 'on';
let current: { id: string; name: string } = { id: PLATFORM ? useSettings.getState().activeClassId : 'local', name: 'Clasa mea' };
const listeners = new Set<(r: AttemptRecord) => void>();
const notify = (r: AttemptRecord) => { for (const l of listeners) { try { l(r); } catch { /* a listener never breaks play */ } } };

function record(state: ProgressState, input: AttemptInput, outcome: AttemptRecord['outcome'], now: number) {
  const startedAt = new Date(now - input.durationMs).toISOString();
  const rec: AttemptRecord = {
    id: newId(now), levelId: input.levelId, gameId: input.gameId, startedAt, durationMs: input.durationMs, outcome,
    moves: input.moves, runs: input.runs, retries: input.retries, hintsShown: input.hintsShown, restarts: input.restarts,
  };
  const prev: LevelProgress = state.levels[input.levelId] ?? {
    levelId: input.levelId, gameId: input.gameId, completions: 0, firstCompletedAt: null, lastPlayedAt: startedAt,
    totals: { attempts: 0, retries: 0, hintsShown: 0, abandons: 0, durationMs: 0 },
  };
  const nowIso = new Date(now).toISOString();
  const next: LevelProgress = {
    ...prev,
    completions: prev.completions + (outcome === 'completed' ? 1 : 0),
    firstCompletedAt: prev.firstCompletedAt ?? (outcome === 'completed' ? nowIso : null),
    lastPlayedAt: nowIso,
    totals: {
      attempts: prev.totals.attempts + 1,
      retries: prev.totals.retries + input.retries,
      hintsShown: prev.totals.hintsShown + input.hintsShown,
      abandons: prev.totals.abandons + (outcome === 'abandoned' ? 1 : 0),
      durationMs: prev.totals.durationMs + input.durationMs,
    },
  };
  return {
    rec,
    patch: { levels: { ...state.levels, [input.levelId]: next }, history: [rec, ...state.history].slice(0, HISTORY_MAX) },
  };
}

const removeCorruptCopies = () => {
  try {
    localStorage.removeItem(`${keyOf(PROGRESS_KEY)}.corrupt`);
    localStorage.removeItem(`${keyOf('poiana.settings.v1')}.corrupt`);
  } catch { /* storage unavailable */ }
};

export const useProgress = create<ProgressStore>()(
  persist(
    (set, get) => ({
      ...emptyProgress(),
      recordCompletion: (input, now = Date.now()) => {
        const { rec, patch } = record(get(), input, 'completed', now);
        set(patch);
        notify(rec);
        return rec;
      },
      recordAbandon: (input, now = Date.now()) => {
        const { rec, patch } = record(get(), input, 'abandoned', now);
        set(patch);
        notify(rec);
        return rec;
      },
      setProfileName: (name) => set((s) => ({ profile: { ...s.profile, name } })),
      resetAll: () => {
        set({ ...emptyProgress(get().profile.name), profile: get().profile });
        removeCorruptCopies();
        // The album's last-visit mark (screens/Album.tsx ALBUM_KEY) goes with the progress it was about.
        try { localStorage.removeItem(keyOf('poiana.album.v1')); } catch { /* storage blocked: nothing kept */ }
      },
      onAttemptRecorded: (listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
      applyRemote: (changes) => set(mergeRemote(get(), changes)),
    }),
    {
      name: progressKey(current.id),
      version: 1,
      storage: createJSONStorage(safeStorage),
      partialize: (s): ProgressState & { resetAt?: string | null } => ({
        version: 1, profile: s.profile, levels: s.levels, history: s.history, ...(s.resetAt ? { resetAt: s.resetAt } : {}),
      }),
      migrate: (persisted) => ({ ...emptyProgress(), ...(persisted as Partial<ProgressState>) }) as ProgressStore,
      merge: (persisted, state) => {
        const p = persisted as (Partial<ProgressState> & { resetAt?: unknown }) | undefined;
        // Nothing stored for this class: start empty, never with the class held before (switching, doc 10 §7.1).
        if (!p || typeof p.levels !== 'object' || !Array.isArray(p.history)) {
          return { ...state, ...emptyProgress(), profile: current.id === state.profile.id ? state.profile : { ...current }, resetAt: null };
        }
        return {
          ...state, profile: p.profile ?? { ...current }, levels: p.levels, history: p.history.slice(0, HISTORY_MAX),
          resetAt: typeof p.resetAt === 'string' ? p.resetAt : null,
        };
      },
    },
  ),
);
keepTogether(useProgress);

/**
 * Points the store at another class's storage key and loads it (doc 10 §7.1). Called only by `switchClass` in
 * `platform/sync/activeClass.ts`; `name` is used when the class has nothing stored on this device yet.
 */
export async function loadClass(id: string, name: string): Promise<void> {
  if (useProgress.getState().profile.id === id && current.id === id) return;
  const before = current;
  current = { id, name };
  useProgress.persist.setOptions({ name: progressKey(id) });
  try {
    await useProgress.persist.rehydrate();
  } catch (e) {
    // Not loaded: the store keeps writing where its memory came from, never into the class it failed to load.
    current = before;
    useProgress.persist.setOptions({ name: progressKey(before.id) });
    throw e;
  }
}

/**
 * Sign-out's fallback when the local class could not be loaded (storage unavailable): the class held before leaves
 * memory at once, so nothing of the signed-out account stays on screen. The emptied state is written only under a
 * throwaway key, removed at once (and by sign-out's sweep of `poiana.progress.v1:*`), so no class's stored progress
 * is overwritten, the local class's least of all; then the store points at the local class and reloads it if it can.
 */
export async function dropToLocalClass(name: string): Promise<void> {
  const scratch = `${PROGRESS_KEY}:signing-out`;
  useProgress.persist.setOptions({ name: scratch });
  useProgress.setState({ ...emptyProgress(name), resetAt: null });
  try { localStorage.removeItem(scratch); } catch { /* storage unavailable: the sweep tries again */ }
  current = { id: 'local', name };
  useProgress.persist.setOptions({ name: progressKey('local') });
  await useProgress.persist.rehydrate().catch(() => {});
}

/** Set once the outbox dropped its oldest entries (doc 10 §7.2); the progress page says so once. */
export const outboxNotice = { dropped: false };
