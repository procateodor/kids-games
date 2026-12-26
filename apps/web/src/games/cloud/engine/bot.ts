import { GATE_LEN, NORI_R, SINK_MAX, SKY, STEP_MS, flockLine, openingAt, puffNow, sinkNow } from './game';
import type { GameState } from './types';

const DT = STEP_MS / 1000;
/** How much room it keeps from anything, over what the simulation itself forgives. */
const ROOM = 0.14;

/**
 * Whether Nori at (`x`, `y`) at `timeMs` would be touching a gate, a storm cloud or the grass. With `under` false
 * what lies under him (a tree, the grass) is left out: another puff can still lift him over that.
 */
function touching(s: GameState, x: number, y: number, timeMs: number, under = true): boolean {
  if (under && y > SKY - NORI_R - 0.05) return true;
  for (const g of s.gates) {
    if (g.passed || Math.abs(g.x - x) >= GATE_LEN / 2 + NORI_R + 0.05) continue;
    const o = g.amp ? openingAt(g, timeMs) : g;
    if (y - NORI_R < o.lo + ROOM || (under && y + NORI_R > o.hi - ROOM)) return true;
  }
  for (const r of s.storms) {
    if (!r.passed && Math.hypot(r.x - x, r.y - y) < NORI_R + r.r + ROOM) return true;
  }
  return false;
}

/**
 * Follows him for `steps` steps, with a puff now or without one and none after: does he touch anything? After
 * `underFor` steps what lies under him no longer counts (by then he could have puffed again).
 */
function meets(s: GameState, puffing: boolean, steps: number, underFor = steps): boolean {
  let y = s.y;
  let vy = puffing ? -puffNow(s) : s.vy;
  let x = s.dist;
  // slow-motion slows his sinking as it slows the sky
  const slow = s.pace;
  const sink = sinkNow(s);
  for (let i = 1; i <= steps; i++) {
    vy = Math.min(SINK_MAX, vy + sink * slow * DT);
    y = Math.max(NORI_R, y + vy * slow * DT);
    x += s.speed * DT;
    if (touching(s, x, y, s.flowMs + i * STEP_MS * slow, i <= underFor)) return true;
  }
  return false;
}

/**
 * A pilot for the tests and the dev-tools' autopilot. It follows the way the raindrops mark: the straight line from
 * the last opening to the next one, a little under it (every puff carries him up); for a sliding gate it aims where
 * the opening will be when Nori gets there. It puffs when he is about to sink under that way, or when sinking on would
 * bring him against something, and never when the puff itself would carry him into a bough or a storm cloud. It knows
 * what a player sees.
 */
export function botPuff(s: GameState): boolean {
  if (s.status !== 'playing') return false;
  const next = s.gates.find((g) => !g.passed && g.x + GATE_LEN / 2 > s.dist - NORI_R);
  let target = SKY / 2;
  if (next) {
    const away = Math.max(0, next.x - s.dist);
    const eta = away / Math.max(1, s.speed);
    const o = next.amp ? openingAt(next, s.flowMs + eta * 1000 * s.pace) : next;
    const mid = (o.lo + o.hi) / 2;
    const prev = s.gates.findLast((g) => g.passed);
    const fromX = prev ? prev.x + GATE_LEN : s.dist - 6;
    const fromY = prev ? (prev.lo + prev.hi) / 2 : s.y;
    const share = Math.max(0, Math.min(1, (s.dist + 0.6 - fromX) / Math.max(0.1, next.x - GATE_LEN - fromX)));
    target = fromY + (mid - fromY) * share + 0.3;
    // inside the opening's own height once he is near it
    if (away < 2.2) target = Math.max(o.lo + NORI_R + 0.6, Math.min(o.hi - NORI_R - 0.3, mid + 0.3));
  }
  // where the swallows are there is nothing but their raindrops
  const f = s.flock;
  if (f && s.dist > f.x0 - 1 && s.dist < f.x1 - 0.6) target = flockLine(f, s.dist + 0.6) + 0.3;
  // a puff carries him up for about PUFF / SINK seconds and he is as long again coming back down: no bough and no
  // storm cloud may be in the way of all that, and nothing at all in the way of the rise
  const slow = s.pace;
  const rise = (puffNow(s) / sinkNow(s)) * 60 / slow;
  if (meets(s, true, Math.round(rise * 2.1), Math.round(rise))) return false;
  // sinking on for a moment would bring him against something
  if (meets(s, false, 9)) return true;
  const t = 0.1 * slow;
  return s.y + s.vy * t + 0.5 * sinkNow(s) * t * t > target;
}
