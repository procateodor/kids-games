import type { Locale } from '@/engine-kit/types';
import type { SilConfig } from '../schema';
import { messages } from './messages';
import { built, chainAt, letters, pieces } from './task';
import type { SilState } from './types';
import { hyphenate, spell, WORDS, type PictureId } from './words';

const name = (id: string, locale: Locale) => WORDS[id as PictureId]?.[locale] ?? id;

/** One sentence for screen readers (doc 07 §4.4): what the child sees, then how far it is. */
export function describe(state: SilState, config: SilConfig, locale: Locale): string {
  const m = messages[locale];
  const t = config.task;
  const won = state.status === 'won';
  if (t.mode === 'count') {
    if (won) return m.grown(t.word.syllables.length, hyphenate(t.word.syllables));
    return m.count(name(t.word.id, locale), m.or(t.choices.map(String)));
  }
  if (t.mode === 'first') {
    const end = t.at === 'end';
    if (won && state.chosen !== null) return (end ? m.endsWith : m.startsWith)(spell(t.options[state.chosen]!.syllables), t.syllable);
    return (end ? m.last : m.first)(t.syllable, m.and(t.options.map((o) => name(o.id, locale))));
  }
  if (t.mode === 'odd') {
    const w = state.chosen === null ? null : t.options[state.chosen]!;
    if (won && w) return m.oddWon(hyphenate(w.syllables), w.syllables.length);
    return m.odd(m.and(t.options.map((o) => name(o.id, locale))));
  }
  if (t.mode === 'split') {
    const w = spell(t.word.syllables);
    const parts = [state.cuts.length ? m.cut(w, pieces(t.word, state.cuts).join(' | ')) : m.whole(w)];
    if (won) parts.push(m.built(hyphenate(t.word.syllables)));
    else if (state.mark !== null) { const ls = letters(t.word); parts.push(m.gap(ls[state.mark]!, ls[state.mark + 1]!)); }
    return parts.join(' ');
  }
  const syl = built(state, config);
  const parts = [m.body(syl.map((s) => s ?? m.empty).join(', '))];
  if (state.found.length && !won) parts.push(m.made(m.and(state.found.map((i) => spell(t.words[i]!.syllables)))));
  if (t.mode === 'chain' && state.found.length && !won) parts.push(m.next(t.words[chainAt(state, t)]!.syllables[0]!));
  const empty = syl.filter((s) => s === null).length;
  if (won) parts.push(m.built(spell(t.words[state.found.at(-1) ?? 0]!.syllables)));
  else if (state.mark !== null) parts.push(m.mark(state.mark));
  else if (empty) parts.push(m.left(empty));
  return parts.join(' ');
}
