import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { safeStorage } from '@/platform/storage/safeStorage';
import { dayKey, starsOf, type Stars } from './rules';
import type { AttemptRecord } from '@/platform/progress/types';

/** One class profile's progression (D-119): kept on the device, beside the synced progress records, never sent. */
export interface ProgressionData {
  /** Best stars per level. */
  stars: Record<string, Stars>;
  /** Personal bests per level (the endless garden: the furthest count). */
  bests: Record<string, number>;
  /** The best count of each endless level today (for the day's quest). */
  today: { day: string; best: Record<string, number> };
  /** Quests whose surprise was taken, by id. */
  claimed: string[];
  /** The stickers turned golden, by level id. */
  golden: string[];
}
export const emptyProgression = (): ProgressionData => ({ stars: {}, bests: {}, today: { day: '', best: {} }, claimed: [], golden: [] });

interface ProgressionStore {
  byProfile: Record<string, ProgressionData>;
  /** A finished attempt: its stars, if better than the level's. */
  noteCompletion(profile: string, a: Pick<AttemptRecord, 'levelId' | 'hintsShown' | 'retries'>): void;
  /** A personal record (the engine's `record`): true when it beats the level's best. */
  noteRecord(profile: string, levelId: string, value: number, now?: Date): boolean;
  /** Takes a quest's surprise once; the golden sticker joins the collection. */
  claim(profile: string, questId: string, golden: string | null): void;
  reset(profile: string): void;
  /** Sign-out: only the anonymous local class's progression stays, as its progress does (doc 11 A.11). */
  keepLocalOnly(): void;
}

const get = (s: ProgressionStore, p: string) => s.byProfile[p] ?? emptyProgression();

export const useProgression = create<ProgressionStore>()(
  persist(
    (set) => ({
      byProfile: {},
      noteCompletion: (profile, a) => set((s) => {
        const d = get(s, profile);
        const stars = starsOf(a);
        if ((d.stars[a.levelId] ?? 0) >= stars) return s;
        return { byProfile: { ...s.byProfile, [profile]: { ...d, stars: { ...d.stars, [a.levelId]: stars } } } };
      }),
      noteRecord: (profile, levelId, value, now = new Date()) => {
        let beaten = false;
        set((s) => {
          const d = get(s, profile);
          const day = dayKey(now);
          const today = d.today.day === day ? d.today : { day, best: {} };
          beaten = value > (d.bests[levelId] ?? 0);
          return { byProfile: { ...s.byProfile, [profile]: {
            ...d,
            bests: beaten ? { ...d.bests, [levelId]: value } : d.bests,
            today: { day, best: { ...today.best, [levelId]: Math.max(today.best[levelId] ?? 0, value) } },
          } } };
        });
        return beaten;
      },
      claim: (profile, questId, golden) => set((s) => {
        const d = get(s, profile);
        if (d.claimed.includes(questId)) return s;
        return { byProfile: { ...s.byProfile, [profile]: {
          ...d, claimed: [...d.claimed, questId].slice(-90), golden: golden && !d.golden.includes(golden) ? [...d.golden, golden] : d.golden,
        } } };
      }),
      reset: (profile) => set((s) => ({ byProfile: { ...s.byProfile, [profile]: emptyProgression() } })),
      keepLocalOnly: () => set((s) => ({ byProfile: Object.fromEntries(Object.entries(s.byProfile).filter(([id]) => id === 'local')) })),
    }),
    { name: 'poiana.progression.v1', version: 1, storage: createJSONStorage(safeStorage) },
  ),
);

/** The progression of a profile, for a component. */
export const useProfileProgression = (profile: string) => useProgression((s) => s.byProfile[profile]) ?? EMPTY;
const EMPTY = emptyProgression();
/** The day's best endless count, for the quest. */
export const endlessBestToday = (d: ProgressionData, day = dayKey()) => (d.today.day === day ? Math.max(0, ...Object.values(d.today.best)) : 0);
