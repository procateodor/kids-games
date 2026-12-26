import { isGift, isMole, nextDoor, tapAt } from './game';
import type { GameState } from './types';

/**
 * A player for the tests and the dev tools' autopilot. It sees what a child sees: it taps a mole or a gift once it has
 * been out for a moment (never while only the crumbs wiggle), the one with the least time left first, and never a
 * friend. `react` is how long it looks before it taps (the reaction delay) and `every` the least time between two
 * taps, in steps: the sharp player proves a level can be won with all three stars, the slow one that a small child
 * can finish every round.
 */
export interface Skill { react: number; every: number }
export const SHARP: Skill = { react: 9, every: 9 };
/**
 * Small hands: a four-year-old, who needs a second to see what came out and manages about a tap a second. Every round
 * of the adventure must be winnable by this player (levels.test.ts holds it to that), with the second and third stars
 * left as something to grow into.
 */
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
  if (best >= 0) tapAt(s, s.power.feather > 0 ? widest(s, best, skill) : best);
}

/** With the big feather in hand: of the burrows whose tap reaches `target`, the one that reaches most moles (never a friend's). */
function widest(s: GameState, target: number, skill: Skill): number {
  const { cols, rows } = s.cfg.grid;
  const out = (i: number) => s.holes[i]!.phase === 'up' && isMole(s.holes[i]!.kind) && s.holes[i]!.t >= skill.react;
  if (!out(target)) return target;
  let best = target;
  let most = 0;
  for (const i of [target, ...nextDoor(target, cols, rows)]) {
    if (s.holes[i]!.kind === 'friend' || isGift(s.holes[i]!.kind)) continue;
    const n = nextDoor(i, cols, rows).filter(out).length + (out(i) ? 1 : 0);
    if (n > most) { most = n; best = i; }
  }
  return best;
}

/** The slow player's move: `botMove` with small hands. */
export const smallHandsMove = (s: GameState): void => botMove(s, SMALL);
