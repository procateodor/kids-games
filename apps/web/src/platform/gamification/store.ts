import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { keepTogether, safeStorage } from '@/platform/storage/safeStorage';
import { keyOf } from '@/platform/storage/who';
import { STORAGE_KEY, STORAGE_VERSION, type BoostKind } from './constants';
import * as engine from './engine';
import { setDailyGoal } from './goal';
import { beforeRun, dropPending, noteBest, notePending, noteTry, skipLevel } from './records';
import { parseData } from './schema';
import { emptyData } from './state';
import type { Clock } from './time';
import type { GamificationData, Outcome, OutcomeSummary, PendingRun, RolloverEvents } from './types';

type Fail = Extract<engine.SpendResult, { ok: false }>;
export type ActionResult = { ok: true } | Fail;

export interface GamificationStore {
  data: GamificationData;
  /** Gems that came by themselves from an earlier day's unopened chests, to be told once; not kept (0: nothing to tell). */
  chestsLeft: number;
  /** One finished level or run; returns what changed for the result screen. `run`: the name it was put aside under, taken away in the same write, so that no record ever holds both; `stood`: its record as it began, where some of it was kept since (`beforeRun`). */
  recordOutcome(outcome: Outcome, opts?: engine.RecordOptions & { now?: Clock; run?: string; stood?: number | null }): OutcomeSummary;
  /** Applies what time did (missed days, hearts back, a new day or week) and stores it; call on app start/focus. */
  sync(now?: Clock): RolloverEvents;
  buyHeartRefill(now?: Clock): ActionResult;
  buyStreakFreeze(now?: Clock): ActionResult;
  /** Pays for something kept outside this record; refused when short. */
  spendGems(price: number, now?: Clock): ActionResult;
  claimQuest(questId: string, now?: Clock): ActionResult & { gems?: number };
  /** A boost for the next endless run of a game (D-174). */
  buyBoost(gameId: string, kind: string, now?: Clock): ActionResult;
  /** A run of the game starts: the boosts bought for it (of the kinds it offers) are taken and returned. */
  takeBoosts(gameId: string, offered?: readonly string[]): BoostKind[];
  /** Keeps a game's own save, whole (D-194); false when the save is refused (not a plain object, or too heavy). */
  saveGame(gameId: string, save: unknown): boolean;
  /** Puts in the album the stickers the record had earned before it was opened (D-255). */
  addStickers(ids: readonly string[]): void;
  /** The points of an endless run that goes on, as its record so far. */
  noteBest(gameId: string, pace: string, score: number): void;
  /** All an endless run that goes on would bring by now, for the case that its page never comes back. */
  notePending(run: PendingRun): void;
  /** A level left without a win, in a game that cannot be lost; and the way round a level that will not be won yet (D-274). */
  noteTry(gameId: string, levelId: string): void;
  skipLevel(gameId: string, levelId: string): void;
  /** The child changed something on their character: the quest that asks for it is done. */
  noteDressed(): void;
  acknowledgeLeagueResult(): void;
  setDailyGoal(goal: number, now?: Clock): void;
  reset(): void;
}

// The store is the only place in the layer that reads the clock.
const clock = (now?: Clock): Clock => now ?? Date.now();

export const useGamificationStore = create<GamificationStore>()(
  persist(
    (set, get) => ({
      data: emptyData(),
      chestsLeft: 0,
      recordOutcome: (outcome, opts = {}) => {
        const { gameId, difficulty: pace } = outcome;
        const was = get().data;
        const { data, summary } = engine.applyOutcome(beforeRun(was, gameId, pace, opts.stood), outcome, clock(opts.now), opts);
        // (a better one of another tab, met meanwhile, stays)
        set({ data: dropPending(opts.stood == null || !pace ? data : noteBest(data, gameId, pace, was.games[gameId]?.endlessBest[pace] ?? 0), opts.run) });
        return summary;
      },
      sync: (now) => {
        const { data: caughtUp, events } = engine.normalize(get().data, clock(now));
        const data = engine.creditDue(caughtUp);
        set(events.chestsLeft ? { data, chestsLeft: events.chestsLeft } : { data });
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
      spendGems: (price, now) => {
        const r = engine.spendGems(get().data, price, clock(now));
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
      buyBoost: (gameId, kind, now) => {
        const r = engine.buyBoost(get().data, gameId, kind, clock(now));
        if (!r.ok) return r;
        set({ data: r.data });
        return { ok: true };
      },
      takeBoosts: (gameId, offered) => {
        const r = engine.takeBoosts(get().data, gameId, offered);
        if (r.boosts.length) set({ data: r.data });
        return r.boosts;
      },
      saveGame: (gameId, save) => {
        const r = engine.setSave(get().data, gameId, save);
        if (r.ok) set({ data: r.data });
        return r.ok;
      },
      addStickers: (ids) => set((s) => { const data = engine.addStickers(s.data, ids); return data === s.data ? s : { data }; }),
      noteDressed: () => set((s) => { const data = engine.dressed(s.data, clock()); return data === s.data ? s : { data }; }),
      noteBest: (gameId, pace, score) => set((s) => { const data = noteBest(s.data, gameId, pace, score); return data === s.data ? s : { data }; }),
      notePending: (run) => set((s) => ({ data: notePending(s.data, run) })),
      noteTry: (gameId, levelId) => set((s) => ({ data: noteTry(s.data, gameId, levelId) })),
      skipLevel: (gameId, levelId) => set((s) => ({ data: skipLevel(s.data, gameId, levelId) })),
      acknowledgeLeagueResult: () => set((s) => ({ data: engine.acknowledgeLeagueResult(s.data) })),
      setDailyGoal: (goal, now) => set((s) => ({ data: setDailyGoal(s.data, goal, clock(now)) })),
      reset: () => set({ data: emptyData(), chestsLeft: 0 }),
    }),
    {
      name: keyOf(STORAGE_KEY),
      version: STORAGE_VERSION,
      storage: createJSONStorage(safeStorage),
      partialize: (s) => ({ data: s.data }),
      // every load goes through the schema, whatever the version said: version 1 (before D-174) gains an empty `boosts`
      migrate: (persisted) => ({ data: parseData((persisted as { data?: unknown } | null)?.data) }) as GamificationStore,
      merge: (persisted, current) => ({ ...current, data: parseData((persisted as { data?: unknown } | null)?.data) }),
    },
  ),
);
keepTogether(useGamificationStore);
