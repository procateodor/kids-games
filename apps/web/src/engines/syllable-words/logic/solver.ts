import type { SolveResult } from '@/engine-kit/types';
import type { SilConfig } from '../schema';
import { rightChoice, syllableGaps } from './task';
import type { SilAction } from './types';
import { spell } from './words';

/** The solver's facts (games plan §2.B, `{ words, syllables }`): the words the level makes and their syllable counts. */
export interface SilFacts { words: string[]; syllables: number[] }

/**
 * `count` / `first` / `odd`: one tap on the right caterpillar or picture. `build`: every word in turn, each segment filled
 * left to right with the first tray leaf that holds its syllable, then „Citește!” when checking is on request (the
 * leaves come back to the tray after each word, so two words may share a leaf). `split`: a cut after each syllable
 * but the last, then „Citește!”. `chain`: each word in turn as in `build`, but from the second word on the first segment
 * already holds the leaf carried over from the word before, so only the others are filled.
 */
export function solve(config: SilConfig): SolveResult<SilAction> & { facts: SilFacts } {
  const t = config.task;
  const script: SilAction[] = [];
  let solvable = true;
  let words: Array<readonly string[]> = [];
  if (t.mode === 'count' || t.mode === 'first' || t.mode === 'odd') {
    const i = rightChoice(config);
    if (i < 0) solvable = false;
    else script.push({ type: 'choose', index: i });
    words = [t.mode === 'count' ? t.word.syllables : (t.options[i]?.syllables ?? [])];
  } else if (t.mode === 'chain') {
    words = t.words.map((w) => w.syllables);
    let carried = -1;
    t.words.forEach((w, k) => {
      const used = new Set<number>(carried >= 0 ? [carried] : []);
      let last = -1;
      w.syllables.forEach((s, at) => {
        if (at === 0 && carried >= 0) { last = carried; return; }
        const tile = t.tray.findIndex((x, i) => x === s && !used.has(i));
        if (tile < 0) { solvable = false; return; }
        used.add(tile);
        last = tile;
        script.push({ type: 'place', tile, at });
      });
      if (t.checking === 'on-request') script.push({ type: 'read' });
      carried = k + 1 < t.words.length && w.syllables.at(-1) === t.words[k + 1]!.syllables[0] ? last : -1;
    });
  } else if (t.mode === 'build') {
    words = t.words.map((w) => w.syllables);
    for (const w of t.words) {
      const used = new Set<number>();
      w.syllables.forEach((s, at) => {
        const tile = t.tray.findIndex((x, i) => x === s && !used.has(i));
        if (tile < 0) { solvable = false; return; }
        used.add(tile);
        script.push({ type: 'place', tile, at });
      });
      if (t.checking === 'on-request') script.push({ type: 'read' });
      else if (t.words.length > 1) solvable = false;           // live checking makes one word
    }
  } else {
    words = [t.word.syllables];
    if (t.word.syllables.length < 2) solvable = false;
    for (const gap of syllableGaps(t.word)) script.push({ type: 'cut', gap });
    script.push({ type: 'read' });
  }
  return { solvable, facts: { words: words.map(spell), syllables: words.map((w) => w.length) }, script };
}
