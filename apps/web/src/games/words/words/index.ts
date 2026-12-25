import type { Locale } from '../../kit/types';
import { whole } from '../engine/board';
import { Lexicon, readWords } from '../engine/lexicon';
import { readRounds } from '../engine/rounds';
import type { Round } from '../engine/types';
import { unfold } from './forms';

/** Everything a language brings: its words, its rounds, what its pictures say and which words are animals. */
export interface Book { lex: Lexicon; rounds: ReadonlyMap<string, readonly Round[]>; clues: Readonly<Record<string, string>>; animals: ReadonlySet<string> }

/** In files of their own: only the child's own language is fetched. */
const PACKS = {
  ro: () => Promise.all([import('./ro'), import('../rounds/ro')]),
  en: () => Promise.all([import('./en'), import('../rounds/en')]),
} as const;
type Pack = Awaited<ReturnType<(typeof PACKS)[Locale]>>;

export function bind([words, { ROUNDS, CLUES }]: Pack): Book {
  const rounds = readRounds(ROUNDS);
  // (every word on a board is known, whatever the lists say)
  const boards = [...rounds.values()].flat().flatMap((r) => r.put.map(([w]) => whole(w)));
  return {
    lex: new Lexicon([...readWords(words.COMMON), ...boards], [...readWords(words.ALSO), ...unfold(words.FORMS, words.CLASSES)]),
    rounds, clues: Object.fromEntries(CLUES.trim().split('\n').map((l) => { const at = l.indexOf(' '); return [l.slice(0, at), l.slice(at + 1)]; })), animals: new Set(readWords(words.ANIMALS)),
  };
}

const here: Partial<Record<Locale, Book>> = {};
export const bookHere = (locale: Locale): Book | null => here[locale] ?? null;
export async function fetchBook(locale: Locale): Promise<Book> { return (here[locale] ??= bind(await PACKS[locale]())); }
