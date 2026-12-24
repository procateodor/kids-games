import type { Locale } from '../../kit/types';
import { LEVELS } from '../engine/levels';
import { Lexicon, readWords } from '../engine/lexicon';

/** The words of each language, in a file of their own: only the child's own is fetched. */
const PACKS = { ro: () => import('./ro'), en: () => import('./en') } as const;
const here: Partial<Record<Locale, Lexicon>> = {};
/** Every word on a level's board is known, whatever happens to the file. */
const onBoards = (locale: Locale): string[] => LEVELS.flatMap((l) => l.board[locale].put.map(([w]) => w));

export const wordsHere = (locale: Locale): Lexicon | null => here[locale] ?? null;
/** Fetches them. Where they cannot be had the game is played with the boards' words alone (and they are asked for again next time). */
export async function fetchWords(locale: Locale): Promise<Lexicon> {
  const had = here[locale];
  if (had) return had;
  try {
    const { COMMON, ALSO } = await PACKS[locale]();
    return (here[locale] = new Lexicon([...readWords(COMMON), ...onBoards(locale)], readWords(ALSO)));
  } catch { return new Lexicon(onBoards(locale)); }
}
