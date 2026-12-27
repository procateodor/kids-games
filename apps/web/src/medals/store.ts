import { useMemo } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { MATERIALS, type GamificationData, type Material } from '@/platform/gamification';
import { keepTogether, safeStorage } from '@/platform/storage/safeStorage';
import { keyOf } from '@/platform/storage/who';
import { allMedals, floorOf, grown, stepsOf, type MedalView } from './steps';

/**
 * What the child's record does not say about the medals (D-271): when a step was won, how many the child has been told
 * of, and which are worn. A record of its own, not a part of the gamification one: a version from before the medals drops
 * what it does not know when it writes, and this way the days outlive it. What a medal is made of is never here.
 */
export interface MedalMemory {
  /** Whether the record has been looked at with medals in mind; until then nothing here says anything. */
  met: boolean;
  /** The day each step was won, in order; '' for one won before there were medals, or not in a run. */
  days: Record<string, string[]>;
  /** How many steps of each medal the child has been told of. */
  told: Record<string, number>;
  /** The medals worn, the first chosen first. */
  worn: string[];
  /** What a badge from before the medals already was, where the medal would stand lower (steps.ts). */
  floor: Record<string, Material>;
  /** Won before there were medals, and not said yet: one calm card says it, once. */
  before: boolean;
}
export const MEDALS_KEY = 'poiana.medals.v1';
export const MEDALS_VERSION = 1;
/** How many a child wears at once. */
export const MOST_WORN = 3;

const empty: MedalMemory = { met: false, days: {}, told: {}, worn: [], floor: {}, before: false };
/** A child who begins again: looked at, and nothing there. */
export const noMedals = (): MedalMemory => ({ ...empty, met: true });

const mapOf = <T>(v: unknown, good: (x: unknown) => x is T): Record<string, T> =>
  (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter((e): e is [string, T] => good(e[1]))) : {});
const isDays = (v: unknown): v is string[] => Array.isArray(v) && v.every((d) => typeof d === 'string' && /^(\d{4}-\d\d-\d\d)?$/.test(d));

/** Keeps the well-formed parts of what was stored (a value edited by hand or written by another version never breaks the page). */
export function cleanMedals(stored: unknown): MedalMemory {
  const p = (stored && typeof stored === 'object' ? stored : {}) as Partial<Record<keyof MedalMemory, unknown>>;
  return {
    met: p.met === true, before: p.before === true,
    days: mapOf(p.days, isDays),
    told: mapOf(p.told, (n): n is number => Number.isInteger(n) && (n as number) > 0),
    worn: Array.isArray(p.worn) ? [...new Set(p.worn.filter((id): id is string => typeof id === 'string'))].slice(0, MOST_WORN) : [],
    floor: mapOf(p.floor, (m): m is Material => MATERIALS.includes(m as Material)),
  };
}

export const useMedalStore = create<MedalMemory>()(
  persist(() => empty, {
    name: keyOf(MEDALS_KEY),
    version: MEDALS_VERSION,
    storage: createJSONStorage(safeStorage),
    migrate: cleanMedals,
    // (always from empty: a child who has nothing stored must not be left with the one before)
    merge: cleanMedals,
  }),
);
keepTogether(useMedalStore);

const { getState: at, setState: put } = useMedalStore;

/** What the memory would be at the first look at a record: everything on the shelf already, told of in one card, no old rank lowered. */
export function firstLook(data: GamificationData): MedalMemory {
  const floor = floorOf(data);
  const told = stepsOf(allMedals(data, floor));
  return { ...empty, met: true, floor, told, before: Object.keys(told).length > 0 };
}
/** Looks at the record for the first time, before anything new is counted in it. Every page of the games asks for it. */
export function meetMedals(data: GamificationData): void {
  if (!at().met) put(firstLook(data));
}

/** What a run has just brought: each step it won is given its day. */
export function noteWon(before: GamificationData, after: GamificationData, day: string): MedalView[] {
  meetMedals(before);
  const { floor, days } = at();
  const had = stepsOf(allMedals(before, floor));
  const won = grown(allMedals(after, floor), had);
  if (won.length) put({ days: { ...days, ...Object.fromEntries(won.map((m) => {
    const known = days[m.id] ?? [];
    const old = Array.from({ length: had[m.id] ?? 0 }, (_, i) => known[i] ?? '');
    return [m.id, [...old, ...Array.from({ length: m.step - old.length }, () => day)]];
  })) } });
  return won;
}

/**
 * Whether the last run on this page ended in a loss, or in the way round a level: the medals won before it wait for the
 * arrival after a better one (News.tsx). It is not kept: they are „not told” in the record, so on the next visit they come.
 */
export const afterLoss = { on: false };

/** The child has been told of these, as they stand now. */
export const tellWon = (medals: readonly MedalView[]): void => { if (medals.length) put((s) => ({ told: { ...s.told, ...stepsOf(medals) } })); };
export const tellBefore = (): void => { if (at().before) put({ before: false }); };

/** Puts a medal on, or takes it off; a fourth takes the place of the one worn longest. */
export const wear = (id: string): void => { put(({ worn }) => ({ worn: worn.includes(id) ? worn.filter((w) => w !== id) : [...worn, id].slice(-MOST_WORN) })); };

export interface Medals {
  all: MedalView[];
  /** Won and not told of yet, the most precious first. */
  news: MedalView[];
  /** Those worn, as they stand now. */
  worn: MedalView[];
  before: boolean;
}
/** The child's medals. (Before the first look, as they will be after it.) */
export function useMedals(data: GamificationData): Medals {
  const kept = useMedalStore();
  return useMemo(() => {
    const now = kept.met ? kept : firstLook(data);
    const all = allMedals(data, now.floor);
    return { all, news: grown(all, now.told), worn: now.worn.flatMap((id) => all.find((m) => m.id === id && m.step > 0) ?? []), before: now.before };
  }, [kept, data]);
}
