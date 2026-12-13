import type { LevelEnvelope } from '@/engine-kit/types';
import type { SilConfig, SilWord } from '../schema';
import { letters } from './task';
import { spell, WORDS, type PictureId } from './words';

const count = (xs: readonly string[]) => xs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>());
const SPLIT_GRADES = ['clasa-1', 'clasa-2'];

/** A word against the dictionary: known, the same syllables, the syllables spelling the word, its own picture. */
function checkWord(w: SilWord, p: string[], needsPicture: boolean) {
  const entry = WORDS[w.id as PictureId];
  if (!entry) { p.push(`unknown word ${w.id}`); return; }
  if (spell(w.syllables) !== entry.spelling) p.push(`${w.id}: the syllables ${w.syllables.join('-')} do not spell ${entry.spelling}`);
  else if (w.syllables.join('-') !== entry.syllables.join('-')) p.push(`${w.id}: syllables ${w.syllables.join('-')}, the dictionary has ${entry.syllables.join('-')}`);
  if (w.picture !== null && w.picture !== w.id) p.push(`${w.id}: the picture ${w.picture} is another word's`);
  if (needsPicture && w.picture === null) p.push(`${w.id}: this task needs the word's picture`);
}

/** The checks the schema cannot express (games plan §2.B, „Lint”), including those that read the envelope. */
export function lint(config: SilConfig, level?: LevelEnvelope): string[] {
  const p: string[] = [];
  const t = config.task;
  if (t.mode === 'count') {
    checkWord(t.word, p, true);
    if (!t.choices.includes(t.word.syllables.length)) p.push(`the choices do not include ${t.word.syllables.length}, the word's syllable count`);
    if (new Set(t.choices).size !== t.choices.length) p.push('two caterpillars have as many segments');
  } else if (t.mode === 'first') {
    t.options.forEach((o) => checkWord(o, p, true));
    if (new Set(t.options.map((o) => o.id)).size !== t.options.length) p.push('the same picture twice');
    const starts = t.options.filter((o) => o.syllables[0] === t.syllable).length;
    if (starts !== 1) p.push(`${starts} options start with ${t.syllable}; exactly one must`);
    const looks = t.options.filter((o) => o.syllables[0] !== t.syllable && spell(o.syllables).startsWith(t.syllable));
    for (const o of looks) p.push(`${o.id} is spelt starting with ${t.syllable} but its first syllable is ${o.syllables[0]}`);
  } else if (t.mode === 'build') {
    t.words.forEach((w) => checkWord(w, p, true));
    if (new Set(t.words.map((w) => w.id)).size !== t.words.length) p.push('the same word twice');
    if (new Set(t.words.map((w) => w.syllables.length)).size > 1) p.push('the words of one level have as many syllables (one row of segments)');
    const have = count(t.tray);
    for (const w of t.words) {
      for (const [s, k] of count(w.syllables)) if ((have.get(s) ?? 0) < k) p.push(`the tray lacks ${s} for ${w.id} (needs ${k}, has ${have.get(s) ?? 0})`);
    }
    if (t.checking === 'live' && t.words.length > 1) p.push('live checking makes one word; two words are read on request');
  } else {
    checkWord(t.word, p, false);
    if (t.word.syllables.length < 2) p.push('a word of one syllable has nothing to cut');
    if (letters(t.word).length > 9) p.push(`${letters(t.word).length} letters; at most 9 fit on Ilinca`);
  }
  if (level) {
    const young = level.ageBand === '3-6';
    if (young && t.mode !== 'count' && t.mode !== 'first') p.push(`ages 3–6 play „count” and „first”, not „${t.mode}”`);
    if (!young && (t.mode === 'count' || t.mode === 'first')) p.push(`„${t.mode}” is for ages 3–6`);
    if (t.mode === 'split' && !level.grades.every((g) => SPLIT_GRADES.includes(g))) p.push('„split” is for grades 1–2 only');
    const onRequest = (t.mode === 'build' && t.checking === 'on-request') || t.mode === 'split';
    for (const h of level.hints) {
      if ('failedRuns' in h.trigger && !onRequest) p.push('a failedRuns hint needs on-request checking');
      if ('movesWithoutSuccess' in h.trigger && onRequest) p.push('a movesWithoutSuccess hint needs live checking');
    }
  }
  return p;
}
