import { current, thinking } from './game';
import type { GameState } from './types';

/** The answers that are surely wrong and still on the table. */
const wrongs = (s: GameState): number[] => current(s).options.map((_, i) => i).filter((i) => i !== current(s).right && !s.hidden[i]);

/**
 * The answer the friend crosses out (D-275), or -1. Unlike the friend's pick, which is right four times in five, it is always
 * a wrong one; and two answers at least stay, so the child still answers and not the friend. Not the one a friend points at
 * while there is another, nor with the golden question, which only gives.
 */
export function toCross(s: GameState): number {
  if (s.status !== 'playing' || s.phase !== 'ask' || s.golden || thinking(s)) return -1;
  const out = wrongs(s);
  if (out.length < 2) return -1;
  return out.findLast((i) => i !== s.hint) ?? -1;
}

/** Crosses it out: free, and none of the helps is spent. */
export function crossOut(s: GameState): boolean {
  const i = toCross(s);
  if (i < 0) return false;
  s.hidden[i] = true;
  s.rev++;
  return true;
}
