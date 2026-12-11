import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { newId } from '@poiana/shared';
import { safeStorage } from '@/platform/storage/safeStorage';
import type { AttemptInput, AttemptRecord, LevelProgress, ProgressState } from './types';

export const PROGRESS_KEY = 'poiana.progress.v1';
export const HISTORY_MAX = 500;

export const emptyProgress = (name = 'Clasa mea'): ProgressState => ({
  version: 1,
  profile: { id: 'local', name },
  levels: {},
  history: [],
});

interface ProgressStore extends ProgressState {
  recordCompletion(input: AttemptInput, now?: number): AttemptRecord;
  recordAbandon(input: AttemptInput, now?: number): AttemptRecord;
  setProfileName(name: string): void;
  resetAll(): void;
}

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
    localStorage.removeItem(`${PROGRESS_KEY}.corrupt`);
    localStorage.removeItem('poiana.settings.v1.corrupt');
  } catch { /* storage unavailable */ }
};

export const useProgress = create<ProgressStore>()(
  persist(
    (set, get) => ({
      ...emptyProgress(),
      recordCompletion: (input, now = Date.now()) => {
        const { rec, patch } = record(get(), input, 'completed', now);
        set(patch);
        return rec;
      },
      recordAbandon: (input, now = Date.now()) => {
        const { rec, patch } = record(get(), input, 'abandoned', now);
        set(patch);
        return rec;
      },
      setProfileName: (name) => set((s) => ({ profile: { ...s.profile, name } })),
      resetAll: () => {
        set({ ...emptyProgress(get().profile.name), profile: get().profile });
        removeCorruptCopies();
      },
    }),
    {
      name: PROGRESS_KEY,
      version: 1,
      storage: createJSONStorage(safeStorage),
      partialize: (s): ProgressState => ({ version: 1, profile: s.profile, levels: s.levels, history: s.history }),
      migrate: (persisted) => ({ ...emptyProgress(), ...(persisted as Partial<ProgressState>) }) as ProgressStore,
      merge: (persisted, current) => {
        const p = persisted as Partial<ProgressState> | undefined;
        if (!p || typeof p.levels !== 'object' || !Array.isArray(p.history)) return current;
        return { ...current, profile: p.profile ?? current.profile, levels: p.levels, history: p.history.slice(0, HISTORY_MAX) };
      },
    },
  ),
);
