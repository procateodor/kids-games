import { drop, leanWith, nextX } from './game';
import type { GameState } from './types';

/**
 * A player for the tests and the dev tools' autopilot. It sees what a child sees: the plank sliding over the tower.
 * It lets go when the plank's middle is over its mark and would be no nearer a step later (the wind counted). The
 * mark is the middle of the plank under it; for a log on a leaning tower it is the place, a little to the other side,
 * that brings the weight back over the planks below.
 */

/** Where the bot wants the plank's middle. */
export function botTarget(s: GameState): number {
  const top = s.floors[s.floors.length - 1]!;
  if (s.mover.kind !== 'log' || !s.cfg.balance) return top.x;
  // a log is not sawn, so where it lands moves the weight: try a few places over the plank under it
  let best = top.x;
  let least = Math.abs(leanWith(s.floors, top.x, s.mover.w));
  // (a steady tower takes the log right on the middle, which is a perfect drop)
  if (least <= 0.3) return best;
  for (let i = -5; i <= 5; i++) {
    const x = top.x + (i / 5) * top.w * 0.4;
    const lean = Math.abs(leanWith(s.floors, x, s.mover.w));
    if (lean < least - 0.02) { least = lean; best = x; }
  }
  return best;
}

export function botMove(s: GameState): void {
  if (s.status !== 'playing' || s.phase !== 'moving') return;
  const to = botTarget(s);
  const now = Math.abs(s.mover.x - to);
  if (now <= s.cfg.perfect * 0.9 && now <= Math.abs(nextX(s) - to)) drop(s);
}
