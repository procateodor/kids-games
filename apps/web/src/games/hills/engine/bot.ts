import { BALLOON, RIDE, drive, lieAt, softGround, upsideDown } from './game';
import type { Body, GameState, Item } from './types';

/** How fast it likes to drive when nothing is in the way (cells a second). */
export const CRUISE = 6;
/**
 * How it looks ahead, in steps: a pedal is tried alone for `HOLD`, then its own plain rule drives on; the distance
 * is read at `AHEAD`, and a car still in the air then is followed until it is down (`LONGEST` at most).
 */
const HOLD = 12;
const AHEAD = 54;
const LONGEST = 150;
const PEDALS = [1, 0, -1] as const;

/** The plain rule: on the ground keep the pace and keep the nose down; in the air, turn towards the lie of the land ahead, allowing for the spin it has. */
function plain(b: Body, s: GameState): -1 | 0 | 1 {
  if (!b.g0 && !b.g1) {
    let off = lieAt(s.land, b.x + b.vx * 0.4) - b.a;
    off -= Math.round(off / (Math.PI * 2)) * Math.PI * 2;
    // where the turn it already has will leave it in a moment: the pedals turn the car fast (D-153), so it eases off early
    const soon = off - b.w * 0.12;
    return soon < -0.2 ? 1 : soon > 0.2 ? -1 : 0;
  }
  // the gas lifts the nose (D-154): with the nose well above the land's lie it eases off, and brakes it down when it is high
  let up = lieAt(s.land, b.x) - b.a;
  up -= Math.round(up / (Math.PI * 2)) * Math.PI * 2;
  if (up > 0.34) return -1;
  if (up > 0.16) return 0;
  const pace = b.vx * Math.cos(b.a) + b.vy * Math.sin(b.a);
  return pace < CRUISE ? 1 : pace > CRUISE + 1.6 ? -1 : 0;
}

const copy = (from: Body, to: Body) => {
  to.x = from.x; to.y = from.y; to.vx = from.vx; to.vy = from.vy; to.a = from.a; to.w = from.w;
  to.c0 = from.c0; to.c1 = from.c1; to.g0 = from.g0; to.g1 = from.g1; to.hull = from.hull; to.roof = from.roof; to.hit = from.hit; to.calm = from.calm; to.leap = from.leap;
};
const trial: Body = { x: 0, y: 0, vx: 0, vy: 0, a: 0, w: 0, c0: 0, c1: 0, g0: false, g1: false, hull: false, roof: false, hit: 0 };

/**
 * A driver for the tests and the dev-tools' autopilot. Every other step it tries each pedal on a copy of the car for
 * a fifth of a second, lets its plain rule drive the copy on for most of a second more (and until it is back on its
 * wheels, if it is in the air then), and takes the pedal whose copy got furthest without touching the land with its
 * body or ending on its roof. It knows what a player sees: the land ahead.
 */
export function botDrive(s: GameState): -1 | 0 | 1 {
  if (s.status !== 'playing') return 0;
  if (s.tick % 2) return s.pedal;
  if (s.lift) {
    // under the balloons: up or down to the next acorn that hangs in the air
    let next: Item | null = null;
    for (const it of s.items) if (it.x > s.x + 0.4 && it.x < s.x + 6 && (!next || it.x < next.x)) next = it;
    if (!next) return 0;
    const high = (softGround(s.land, next.x) - RIDE - next.y - BALLOON.up) / BALLOON.reach;
    return high > 0.33 ? 1 : high < -0.33 ? -1 : 0;
  }
  const usual = plain(s, s);
  let best: -1 | 0 | 1 = usual;
  let most = -Infinity;
  for (const pedal of PEDALS) {
    copy(s, trial);
    let bad = 0;
    let reach = 0;
    for (let i = 0; i < LONGEST; i++) {
      drive(trial, s.land, i < HOLD ? pedal : plain(trial, s));
      if (trial.roof || upsideDown(trial)) { bad += 40; break; }
      if (trial.hull) bad += 0.3;
      if (i < AHEAD) reach = trial.x;
      else if (trial.g0 && trial.g1) break;
    }
    const gain = reach - s.x - bad - (pedal === usual ? 0 : 0.05);
    if (gain > most) { most = gain; best = pedal; }
  }
  return best;
}
