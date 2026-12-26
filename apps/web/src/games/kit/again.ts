import type { Locale } from './types';

/** A level lost, told once more: what happened, and a line of advice („” leaves the game's own). */
export type Telling = readonly [title: string, advice: string];
/** By game and cause (`snake.wall`): the second and the third telling. The first is the game's own (`strings.ts`). */
export type Tellings = Readonly<Record<string, readonly [Telling, Telling]>>;

const load: Record<Locale, () => Promise<{ AGAIN: Tellings }>> = { ro: () => import('./again.ro'), en: () => import('./again.en') };
const known: Partial<Record<Locale, Tellings>> = {};
/** How many times each has been told, in this visit. */
const told = new Map<string, number>();
/** Begins again at the games' own words (tests). */
export const forgetTold = (): void => told.clear();

/** Asks for the other tellings, once a language. */
export const askAgain = (locale: Locale): Promise<void> =>
  known[locale] ? Promise.resolve() : load[locale]().then((m) => { known[locale] = m.AGAIN; }, () => {});

/**
 * How to tell this loss: null for the game's own words, else others. The three go round, so a loss is never told twice
 * running in the same words; only where the others could not be loaded do the game's own come again.
 */
export function tellAgain(what: string, locale: Locale): Telling | null {
  const n = told.get(what) ?? 0;
  const others = known[locale]?.[what];
  told.set(what, others || n === 0 ? n + 1 : n);
  return (others && n % 3 > 0 && others[(n % 3) - 1]) || null;
}
