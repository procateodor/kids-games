import { isGift, tapAt } from './game';
import type { GameState } from './types';

/**
 * A player for the tests and the dev tools' autopilot. It sees what a child sees: it taps a mole or a gift once it has
 * been out for a moment (never while only the crumbs wiggle), the one with the least time left first, and never a
 * friend. `react` is how long it looks before it taps and `every` how often it can tap, in steps: the sharp player
 * proves a level can be won with all three stars, the slow one that the first unit is a small child's.
 */
export interface Skill { react: number; every: number }
export const SHARP: Skill = { react: 9, every: 9 };
/** A four-year-old: a second to see it and about a tap a second. */
export const SMALL: Skill = { react: 60, every: 55 };

export function botMove(s: GameState, skill: Skill = SHARP): void {
  if (s.status !== 'playing' || s.taps.length || s.step - s.tapAt < skill.every) return;
  let best = -1;
  let least = Infinity;
  for (let i = 0; i < s.holes.length; i++) {
    const h = s.holes[i]!;
    if (h.kind === null || h.kind === 'friend' || h.phase !== 'up' || h.t < skill.react) continue;
    // what would take a carrot first; a gift and the scarecrow's moles (which take nothing) can wait
    const left = h.len - h.t + (h.safe || isGift(h.kind) ? 600 : 0);
    if (left < least) { least = left; best = i; }
  }
  if (best >= 0) tapAt(s, best);
}
