import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { safeStorage } from '@/platform/storage/safeStorage';
import { STORAGE_KEY, STORAGE_VERSION } from './constants';
import * as engine from './engine';
import { parseData } from './schema';
import { emptyData } from './state';
import type { Clock } from './time';
import type { GamificationData, Outcome, OutcomeSummary, RolloverEvents } from './types';

type Fail = Extract<engine.SpendResult, { ok: false }>;
export type ActionResult = { ok: true } | Fail;

export interface GamificationStore {
  data: GamificationData;
  /** One finished level or run; returns what changed for the result screen. */
  recordOutcome(outcome: Outcome, opts?: engine.RecordOptions & { now?: Clock }): OutcomeSummary;
  /** Applies what time did (missed days, hearts back, a new day or week) and stores it; call on app start/focus. */
  sync(now?: Clock): RolloverEvents;
  buyHeartRefill(now?: Clock): ActionResult;
  buyStreakFreeze(now?: Clock): ActionResult;
  claimQuest(questId: string, now?: Clock): ActionResult & { gems?: number };
  acknowledgeLeagueResult(): void;
  setDailyGoal(goal: number): void;
  reset(): void;
}

// The store is the only place in the layer that reads the clock.
const clock = (now?: Clock): Clock => now ?? Date.now();

export const useGamificationStore = create<GamificationStore>()(
  persist(
    (set, get) => ({
      data: emptyData(),
      recordOutcome: (outcome, opts = {}) => {
        const { data, summary } = engine.applyOutcome(get().data, outcome, clock(opts.now), opts);
        set({ data });
        return summary;
      },
      sync: (now) => {
        const { data, events } = engine.normalize(get().data, clock(now));
        set({ data });
        return events;
      },
      buyHeartRefill: (now) => {
        const r = engine.buyHeartRefill(get().data, clock(now));
        if (!r.ok) return r;
        set({ data: r.data });
        return { ok: true };
      },
      buyStreakFreeze: (now) => {
        const r = engine.buyStreakFreeze(get().data, clock(now));
        if (!r.ok) return r;
        set({ data: r.data });
        return { ok: true };
      },
      claimQuest: (questId, now) => {
        const r = engine.claimQuest(get().data, questId, clock(now));
        if (!r.ok) return r;
        set({ data: r.data });
        return { ok: true, gems: r.gems };
      },
      acknowledgeLeagueResult: () => set((s) => ({ data: engine.acknowledgeLeagueResult(s.data) })),
      setDailyGoal: (goal) => set((s) => ({ data: engine.setDailyGoal(s.data, goal) })),
      reset: () => set({ data: emptyData() }),
    }),
    {
      name: STORAGE_KEY,
      version: STORAGE_VERSION,
      storage: createJSONStorage(safeStorage),
      partialize: (s) => ({ data: s.data }),
      // every load goes through the schema, whatever the version said
      migrate: (persisted) => ({ data: parseData((persisted as { data?: unknown } | null)?.data) }) as GamificationStore,
      merge: (persisted, current) => ({ ...current, data: parseData((persisted as { data?: unknown } | null)?.data) }),
    },
  ),
);
