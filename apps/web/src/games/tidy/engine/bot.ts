import { dropInto, heldThing, hover, inReach, lift, rightBin } from './game';
import type { GameState, Thing } from './types';

/**
 * A player for the tests and the dev tools' autopilot. It sees what a child sees (the signs and the things) and does
 * what a child's finger does, through the same input: it lifts the thing that will leave the shelf soonest (the first
 * on the table), holds it over the container whose sign it fits, and lets go. One move every quarter of a second.
 */
export const BOT_PACE = 15;

export function botMove(s: GameState): void {
  if (s.status !== 'playing' || s.phase !== 'play' || s.step % BOT_PACE !== 0) return;
  const held = heldThing(s);
  if (held) {
    const bin = rightBin(s, held);
    if (s.over !== bin) hover(s, bin);
    else dropInto(s, bin);
    return;
  }
  let next: Thing | null = null;
  for (const t of s.things) {
    if (!inReach(s, t)) continue;
    if (!next || (s.shelf > 0 ? t.x > next.x : t.slot < next.slot)) next = t;
  }
  if (next) lift(s, next.id);
}
