import { heldThing, inReach, rightBin, thingById } from './game';
import type { GameState, Thing } from './types';

/**
 * A thing and the container it belongs in (D-275): the one in hand, else the one that has just come back, else one
 * that lies there (on the moving shelf the one nearest its middle, so the hand is not too late). `rightBin` reads the signs, so it is always true.
 */
export function thingToShow(s: GameState): { thing: Thing; bin: number } | null {
  if (s.status !== 'playing' || s.phase !== 'play') return null;
  const free = s.things.filter((t) => inReach(s, t) && !t.golden);
  if (s.shelf) free.sort((a, b) => Math.abs(a.x - 0.5) - Math.abs(b.x - 0.5));
  for (const t of [heldThing(s), thingById(s, s.astray), ...free, ...s.things.filter((q) => inReach(s, q))]) {
    const bin = t ? rightBin(s, t) : -1;
    if (t && bin >= 0) return { thing: t, bin };
  }
  return null;
}
