import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { keepTogether, safeStorage } from '@/platform/storage/safeStorage';
import { keyOf } from '@/platform/storage/who';

/**
 * What the games hub remembers on the device (D-168): the child's favourite games, the order last chosen for the list,
 * and when each game was last played, so "my game" comes first. Like the settings it never leaves the device.
 */

/**
 * The hub's orders: by progress (the default), by name, the newest games first. (A "favourites first" order was dropped
 * for the favourites key beside it, which shows them alone in one tap and read the same word.)
 */
export type HubSort = 'progress' | 'az' | 'newest';
export const HUB_SORTS: readonly HubSort[] = ['progress', 'az', 'newest'];

export interface HubMemory {
  /** Game ids, in the order they were hearted. */
  favourites: string[];
  /** The order last picked in the hub's menu; an address that names one wins over it. */
  sort: HubSort;
  /** When each game was last played or opened from the hub (ms since the epoch). */
  played: Record<string, number>;
  /**
   * How much each game had been played when the hub last looked (its level plays and endless bests added up). The
   * gamification record keeps no dates, so a game whose number moved since then was played since: see `noteActivity`.
   */
  seen: Record<string, number>;
}

export const defaultHubMemory: HubMemory = { favourites: [], sort: 'progress', played: {}, seen: {} };

interface HubStore extends HubMemory {
  toggleFavourite(id: string): void;
  setSort(sort: HubSort): void;
  /** A game was opened from the hub now. */
  notePlayed(id: string, at: number): void;
  /** The hub's look at every game's activity: a game whose number moved since the last look was played (at `at`). */
  noteActivity(activity: Record<string, number>, at: number): void;
}

export const HUB_KEY = 'poiana.hub.v1';
export const HUB_VERSION = 1;

const isNumberMap = (v: unknown): v is Record<string, number> =>
  !!v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every((n) => typeof n === 'number' && Number.isFinite(n));

/** Keeps only well-formed fields of what was stored (a hand-edited or older value never breaks the hub). */
export function cleanHubMemory(stored: unknown): Partial<HubMemory> {
  const p = (stored ?? {}) as Partial<Record<keyof HubMemory, unknown>>;
  const out: Partial<HubMemory> = {};
  if (Array.isArray(p.favourites)) out.favourites = [...new Set(p.favourites.filter((id): id is string => typeof id === 'string'))];
  if (HUB_SORTS.includes(p.sort as HubSort)) out.sort = p.sort as HubSort;
  if (isNumberMap(p.played)) out.played = p.played;
  if (isNumberMap(p.seen)) out.seen = p.seen;
  return out;
}

/** The pure step behind `noteActivity`, for the tests: which games count as played now, and the new marks. */
export function foldActivity(memory: Pick<HubMemory, 'played' | 'seen'>, activity: Record<string, number>, at: number): Pick<HubMemory, 'played' | 'seen'> {
  let played = memory.played;
  let seen = memory.seen;
  for (const [id, n] of Object.entries(activity)) {
    const before = memory.seen[id];
    if (before === n) continue;
    seen = { ...seen, [id]: n };
    // the first look only records the number: an old record says nothing about when it was made
    if (before !== undefined && n > before) played = { ...played, [id]: at };
  }
  return { played, seen };
}

export const useHub = create<HubStore>()(
  persist(
    (set) => ({
      ...defaultHubMemory,
      toggleFavourite: (id) => set((s) => ({ favourites: s.favourites.includes(id) ? s.favourites.filter((f) => f !== id) : [...s.favourites, id] })),
      setSort: (sort) => set({ sort }),
      notePlayed: (id, at) => set((s) => ({ played: { ...s.played, [id]: at } })),
      noteActivity: (activity, at) => set((s) => {
        const next = foldActivity(s, activity, at);
        return next.played === s.played && next.seen === s.seen ? s : next;
      }),
    }),
    {
      name: keyOf(HUB_KEY),
      version: HUB_VERSION,
      storage: createJSONStorage(safeStorage),
      partialize: ({ favourites, sort, played, seen }) => ({ favourites, sort, played, seen }),
      migrate: (persisted) => ({ ...defaultHubMemory, ...cleanHubMemory(persisted) }) as HubStore,
      merge: (persisted, current) => ({ ...current, ...cleanHubMemory(persisted) }),
    },
  ),
);
keepTogether(useHub);
