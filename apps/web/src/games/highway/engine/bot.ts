import { LANE_SPEED, PLAYER } from './game';
import type { GameState } from './types';

/**
 * A driver for the tests and the dev-tools' autopilot: it stays in a lane while the way ahead is clear, moves to a
 * neighbouring lane for a carrot when that lane is clear too, and otherwise heads for the lane with the most room.
 * It looks only at what a player sees: the vehicles ahead, and a mover's lane to come once its indicator is on.
 */
export function botSteer(s: GameState): -1 | 0 | 1 {
  if (s.status !== 'playing') return 0;
  const closing = Math.max(0.5, s.speed * (1 - s.cfg.ratio));
  /** How far ahead (from the car's nose) the first vehicle that will be in `lane` stands: Infinity when none. */
  const room = (lane: number): number => {
    let best = Infinity;
    for (const v of s.vehicles) {
      if (v.passed) continue;
      const inLane = Math.abs(v.y - lane) < 0.85 || (v.to >= 0 && Math.abs(v.to - lane) < 0.85);
      if (!inLane) continue;
      const ahead = v.x - v.len / 2 - (s.dist + PLAYER.len / 2);
      if (ahead < -(v.len + PLAYER.len)) continue;
      // (it will have made way for the siren by then)
      if (s.power.siren - s.timeMs > (ahead / closing) * 1000 + 500) continue;
      best = Math.min(best, ahead);
    }
    return best;
  };
  /** The room needed to get into a lane `steps` away: the time across, at the closing speed, and a margin. */
  const need = (steps: number) => closing * (steps / LANE_SPEED + 0.12) + 0.6;
  const here = Math.round(s.y);
  if (s.lane !== here) return 0; // already on its way
  const ahead = room(here);

  // a carrot next door, with a clear lane to take it in
  if (ahead > need(0) + 2.5) {
    for (const d of [-1, 1] as const) {
      const lane = here + d;
      if (lane < 0 || lane >= s.cfg.lanes) continue;
      const carrot = s.items.some((it) => Math.abs(it.y - lane) < 0.4 && it.x - s.dist > 1 && it.x - s.dist < 6);
      const mine = s.items.some((it) => Math.abs(it.y - here) < 0.4 && it.x - s.dist > 0 && it.x - s.dist < 6);
      if (carrot && !mine && room(lane) > need(1) + 4) return d;
    }
    return 0;
  }

  // the way ahead closes: the lane with the most room that can still be reached, the nearest first
  let best = 0 as -1 | 0 | 1;
  let bestRoom = ahead;
  for (const d of [-1, 1] as const) {
    let lane = here;
    for (let steps = 1; steps < s.cfg.lanes; steps++) {
      lane += d;
      if (lane < 0 || lane >= s.cfg.lanes) break;
      const r = room(lane);
      if (r < need(steps)) break; // it would be met on the way across
      if (r > bestRoom + 0.01) { bestRoom = r; best = d; }
    }
  }
  return best;
}
