import type { SilConfig, SilWord } from '../schema';
import type { SilState } from './types';

type Task<M extends SilConfig['task']['mode']> = Extract<SilConfig['task'], { mode: M }>;

/** Ilinca's segments at the start: as many as the (first) word has syllables (`build`: every word of a level has as many;
 *  `chain`: the row grows or shrinks to each next word). */
export const slotCount = (config: SilConfig) => (config.task.mode === 'build' || config.task.mode === 'chain' ? config.task.words[0]!.syllables.length : 0);

/** The modes that put syllable leaves from the tray on Ilinca. */
export const usesTray = (t: SilConfig['task']): t is Task<'build'> | Task<'chain'> => t.mode === 'build' || t.mode === 'chain';

/** `chain`: the word being made (the next one after those found; the last one once won). */
export const chainAt = (state: SilState, t: Task<'chain'>) => Math.min(state.found.length, t.words.length - 1);

/** The syllables on Ilinca's segments (`build`, `chain`), null for an empty one. */
export const built = (state: SilState, config: SilConfig): Array<string | null> => {
  const t = config.task as Task<'build'> | Task<'chain'>;
  return state.placed.map((p) => (p === null || p === undefined ? null : t.tray[p]!));
};

/** The letters of a written word, one per entry (`split`). */
export const letters = (w: SilWord) => [...w.syllables.join('')];

/** The gaps a right cut uses: after each syllable but the last (`split`). */
export function syllableGaps(w: SilWord): number[] {
  const out: number[] = [];
  let at = -1;
  for (const s of w.syllables.slice(0, -1)) { at += [...s].length; out.push(at); }
  return out;
}

/** The pieces of a word cut at `cuts` (`split`). */
export function pieces(w: SilWord, cuts: readonly number[]): string[] {
  const ls = letters(w);
  const out: string[] = [];
  let from = 0;
  for (const g of [...cuts].sort((a, b) => a - b)) { out.push(ls.slice(from, g + 1).join('')); from = g + 1; }
  out.push(ls.slice(from).join(''));
  return out;
}

/** The word each level is about, as `describe` and the scene name it: the target of count / split, null otherwise. */
export const mainWord = (config: SilConfig): SilWord | null =>
  config.task.mode === 'count' || config.task.mode === 'split' ? config.task.word : null;

/** `first`: the syllable a picture is chosen by, its first one (or its last, `at: 'end'`). */
export const edgeSyllable = (w: SilWord, at: 'start' | 'end' = 'start') => (at === 'end' ? w.syllables.at(-1)! : w.syllables[0]!);

/** `odd`: the one option whose syllable count no other option has, when all the others share theirs; otherwise -1. */
export function oddOne(options: readonly SilWord[]): number {
  const n = options.map((o) => o.syllables.length);
  const lone = n.flatMap((k, i) => (n.filter((x) => x === k).length === 1 ? [i] : []));
  return lone.length === 1 && new Set(n).size === 2 ? lone[0]! : -1;
}

/** The right choice: the caterpillar with as many segments as syllables, the picture that starts (ends) with the
 *  syllable, or the picture with a different number of syllables. */
export function rightChoice(config: SilConfig): number {
  const t = config.task;
  if (t.mode === 'count') return t.choices.indexOf(t.word.syllables.length);
  if (t.mode === 'first') return t.options.findIndex((o) => edgeSyllable(o, t.at) === t.syllable);
  if (t.mode === 'odd') return oddOne(t.options);
  return -1;
}
