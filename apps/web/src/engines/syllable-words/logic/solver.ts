import type { SolveResult } from '@/engine-kit/types';
import type { SilConfig } from '../schema';
import { rightChoice, syllableGaps } from './task';
import type { SilAction } from './types';
import { spell } from './words';

/** The solver's facts (games plan §2.B, `{ words, syllables }`): the words the level makes and their syllable counts. */
export interface SilFacts { words: string[]; syllables: number[] }

/**
 * `count` / `first`: one tap on the right caterpillar or picture. `build`: every word in turn, each segment filled
 * left to right with the first tray leaf that holds its syllable, then „Citește!” when checking is on request (the
 * leaves come back to the tray after each word, so two words may share a leaf). `split`: a cut after each syllable
 * but the last, then „Citește!”.
 */
export function solve(config: SilConfig): SolveResult<SilAction> & { facts: SilFacts } {
  const t = config.task;
  const script: SilAction[] = [];
  let solvable = true;
  let words: Array<readonly string[]> = [];
  if (t.mode === 'count' || t.mode === 'first') {
    const i = rightChoice(config);
    if (i < 0) solvable = false;
    else script.push({ type: 'choose', index: i });
    words = [t.mode === 'count' ? t.word.syllables : (t.options[i]?.syllables ?? [])];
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
