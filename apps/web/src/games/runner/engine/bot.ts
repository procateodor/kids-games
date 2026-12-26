import { AIR, HOG_ACROSS, LANES, ROLL_FROM, ROLL_SPEED, hogX, powerOn } from './game';
import type { Action, GameState, Item, Obstacle } from './types';

/** What a lane of the next row asks of the runner. */
type Need = 'free' | 'jump' | 'slide' | 'puddle' | 'filled';

const NEEDS: Need[] = ['free', 'free', 'free'];
const WORTH = [0, 0, 0];

/** Seconds of the world's own clock until the runner reaches `o` at the speed it has now (a rolling log comes to meet it). */
function eta(s: GameState, o: Obstacle): number {
  const dz = o.z - s.dist;
  return dz / (s.speed / s.pace + (o.kind === 'roller' && dz < ROLL_FROM ? ROLL_SPEED : 0));
}

/**
 * A runner for the tests and the dev-tools' autopilot, through the same four actions a child has. It looks at the next
 * row only, as a child does: it picks the lane that is not filled and has the most to gather (staying where it is when
 * nothing speaks against it), goes there as soon as the row before is passed, and jumps or slides a moment before the
 * row, when the thing is as far off as half a jump lasts. It jumps a hedgehog only if it will be in its lane.
 * The actions are appended to `out`.
 */
export function botActs(s: GameState, out: Action[]): Action[] {
  if (s.status !== 'playing') return out;
  // under the kite, or at a feast: from one fruit to the next
  const flying = powerOn(s, 'kite') && s.power.kite - s.timeMs > 500;
  if (flying || (s.feast?.on && s.dist < s.feast.to - 3)) {
    let next: Item | null = null;
    for (const it of s.items) if (it.z > s.dist + 0.7 && (!flying || it.y > 2) && Math.abs(it.x - s.lane) <= (it.z - s.dist) && (!next || it.z < next.z)) next = it;
    const lane = next ? Math.round(next.x) : s.lane;
    if (lane !== s.lane) out.push(lane < s.lane ? 'left' : 'right');
    if (!flying && next && next.y > 1 && s.y <= 0 && next.z - s.dist < s.speed * 0.12 + 0.7) out.push('jump');
    return out;
  }
  // the next row: the lowest row not yet passed
  let row = 0;
  for (const o of s.obstacles) if (!o.passed && (row === 0 || o.row < row)) row = o.row;
  if (!row) return out;
  NEEDS[0] = NEEDS[1] = NEEDS[2] = 'free';
  let near = Infinity;
  let rowZ = 0;
  let hog: Obstacle | null = null;
  for (const o of s.obstacles) {
    if (o.row !== row) continue;
    if (o.passed) continue;
    const t = eta(s, o);
    if (t < near) { near = t; rowZ = o.z; }
    if (o.kind === 'hog') { hog = o; continue; }
    const need: Need = o.kind === 'log' || o.kind === 'roller' ? 'jump' : o.kind === 'bough' ? 'slide' : o.kind === 'puddle' ? 'puddle' : 'filled';
    if (o.span === 3) NEEDS[0] = NEEDS[1] = NEEDS[2] = need;
    else NEEDS[o.lane] = need;
  }

  // which lane: what there is to gather on the way to the row and just past it, less the trouble of getting there
  WORTH[0] = WORTH[1] = WORTH[2] = 0;
  const magnet = powerOn(s, 'magnet');
  for (const it of s.items) {
    if (it.z < s.dist || it.z > rowZ + 4) continue;
    const lane = Math.round(it.x);
    if (it.kind === 'power') WORTH[lane]! += 8;
    else if (!magnet) WORTH[lane]! += it.kind === 'golden' ? 5 : 1;
  }
  let best = -1;
  let bestWorth = -Infinity;
  for (let l = 0; l < LANES; l++) {
    if (NEEDS[l] === 'filled') continue;
    const worth = WORTH[l]! - Math.abs(l - s.lane) * 0.3 - (NEEDS[l] === 'puddle' ? 0.5 : 0);
    if (worth > bestWorth) { bestWorth = worth; best = l; }
  }
  // (once the row is this near the lane is settled, unless the one it is in is filled)
  if (best >= 0 && best !== s.lane && (near > 0.35 || NEEDS[s.lane] === 'filled')) out.push(best < s.lane ? 'left' : 'right');

  const grounded = s.y <= 0 && s.vy <= 0;
  const need = NEEDS[s.lane]!;
  if ((need === 'jump' || need === 'puddle') && grounded && near <= AIR / 2 && near > -0.05) out.push('jump');
  else if (need === 'slide' && near <= 0.2 && near > -0.05 && s.slideUntilMs - s.timeMs < 350) out.push('slide');
  else if (hog && !hog.passed && grounded) {
    const t = eta(s, hog);
    if (t <= AIR / 2 && t > -0.05 && Math.abs(hogX(hog, s.flowMs + t * 1000) - s.lane) < HOG_ACROSS + 0.45) out.push('jump');
  }
  return out;
}
