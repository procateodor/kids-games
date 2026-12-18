import type { Locale } from '@/engine-kit/types';
import type { ModConfig } from '../schema';
import { messages, tokenName } from './messages';
import { shownAt } from './reducer';
import { parseToken } from './tokens';
import type { ModState } from './types';

/** One sentence for screen readers (doc 07 §4.4): what the cord holds, then how far it is. */
export function describe(state: ModState, config: ModConfig, locale: Locale): string {
  const m = messages[locale];
  const story = parseToken(config.sequence[0]!).kind === 'pic';
  const shown = config.sequence.map((_, i) => shownAt(state, config, i));
  const list = shown.map((t) => (t === null ? m.empty : tokenName(t, locale))).join(', ');
  const parts = [story ? m.story(list) : m.cord(list)];
  const empty = shown.filter((t) => t === null).length;
  if (state.status === 'won') parts.push(story ? m.story_done : m.tied);
  else if (state.mark !== null) parts.push(m.mark(state.mark));
  else {
    // the broken necklace (D-120): the wrong beads still to find, then the empty places
    if (state.decoys.length) parts.push(m.wrongLeft(state.decoys.length));
    if (empty) parts.push(m.left(empty));
  }
  return parts.join(' ');
}
