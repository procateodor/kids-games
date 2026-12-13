import type { SilConfig, SilWord } from '../schema';
import type { SilState } from './types';

type Task<M extends SilConfig['task']['mode']> = Extract<SilConfig['task'], { mode: M }>;

/** Ilinca's segments in `build`: as many as the (first) word has syllables; every word of a level has as many. */
export const slotCount = (config: SilConfig) => (config.task.mode === 'build' ? config.task.words[0]!.syllables.length : 0);

/** The syllables on Ilinca's segments (`build`), null for an empty one. */
export const built = (state: SilState, config: SilConfig): Array<string | null> => {
  const t = config.task as Task<'build'>;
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

/** The right choice: the caterpillar with as many segments as syllables, or the picture that starts with the syllable. */
export function rightChoice(config: SilConfig): number {
  const t = config.task;
  if (t.mode === 'count') return t.choices.indexOf(t.word.syllables.length);
  if (t.mode === 'first') return t.options.findIndex((o) => o.syllables[0] === t.syllable);
  return -1;
}
