import { feed, lowest, needOf, pickTool, pointAt, press, spotOpen } from './game';
import type { GameState } from './types';

/**
 * A player for the tests and the dev tools' autopilot. It plays as a child's finger does, through the same functions
 * the pointer writes: it takes the tool the spots need, slides it to the nearest spot that tool fits (no faster than
 * a hand moves), presses and rubs in little circles until the spot changes, pops a bubble that floats by, and gives
 * the treat the thought bubble shows after a moment's look.
 */

/** A hand's pace: units of the friend a step (about four a second). */
const PACE = 0.07;

function slide(s: GameState, x: number, y: number): number {
  const dx = x - s.input.x;
  const dy = y - s.input.y;
  const d = Math.hypot(dx, dy);
  if (d <= PACE) pointAt(s, x, y);
  else pointAt(s, s.input.x + (dx / d) * PACE, s.input.y + (dy / d) * PACE);
  return Math.max(0, d - PACE);
}

export function botMove(s: GameState): void {
  if (s.status !== 'playing') return;
  const fr = s.friend;
  if (s.phase === 'feed') {
    press(s, false);
    if (s.quiet > 24) feed(s, fr.choices.indexOf(fr.wants[fr.fed]!));
    return;
  }
  if (s.phase !== 'wash') { press(s, false); return; }

  // a bubble within reach: over to it and pop it (a press on a bubble is never a wrong pick)
  for (const b of s.bubbles) {
    if (!b.on || b.y < -1.9 || Math.hypot(b.x - s.input.x, b.y - s.input.y) > 1.3) continue;
    if (slide(s, b.x, b.y) < 0.15) press(s, true);
    return;
  }

  // the nearest spot the tool in hand fits; with none, the tool the bath needs next
  let best = -1;
  let near = Infinity;
  for (let i = 0; i < fr.spots.length; i++) {
    const sp = fr.spots[i]!;
    if (!spotOpen(s, sp) || needOf(sp) !== s.tool) continue;
    const d = Math.hypot(sp.x - s.input.x, sp.y - s.input.y);
    if (d < near) { near = d; best = i; }
  }
  if (best < 0) {
    press(s, false);
    const t = lowest(s);
    if (t && t !== s.tool) pickTool(s, t);
    return;
  }
  const sp = fr.spots[best]!;
  if (near > sp.r * 0.7) {
    // on the way: the tool is lifted, so it presses on nothing it should not
    press(s, false);
    slide(s, sp.x, sp.y);
    return;
  }
  // on the spot: rub in a small circle
  const a = s.step * 0.55;
  pointAt(s, sp.x + Math.cos(a) * sp.r * 0.45, sp.y + Math.sin(a) * sp.r * 0.3);
  press(s, true);
}
