import { bestFar, bestMove, moveValue } from './board';
import { atRest, setOff, swap, wantOf } from './game';
import type { GameState } from './types';

/**
 * A player for the tests and the dev tools' autopilot. It sees what a child sees, the crate as it lies: it tries every
 * legal swap (and each helper where it stands) on a copy (the matches, the specials, what falls and matches again; never what will drop in, which nobody
 * can see, so the run's own generator is not touched) and plays the one that does most for the goal, then for the
 * score, liking the swaps that make a special. It looks at the crate for a second first, as a quick child would.
 */
export const BOT_THINK = 60;

export function botMove(s: GameState): void {
  if (!atRest(s) || s.idle < BOT_THINK) return;
  const m = bestMove(s, s.cfg.specials, wantOf(s));
  // (with a ladder in hand it looks at the whole crate, and climbs when that does more)
  const far = s.ladder > 0 ? bestFar(s, s.cfg.specials, wantOf(s)) : null;
  if (far && (!m || far.value > moveValue(s, m.a, m.b, s.cfg.specials, wantOf(s)))) swap(s, far.a, far.b);
  else if (m && m.a === m.b) setOff(s, m.a);
  else if (m) swap(s, m.a, m.b);
}
