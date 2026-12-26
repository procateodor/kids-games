import { ACROSS, GATE_LEN, LEAN, PLAYER, openingAt, starLine } from './game';
import type { GameState } from './types';

/**
 * A driver for the tests and the dev-tools' autopilot. It heads for the way the strawberries mark: the straight line
 * from the last opening to the next one, read a little ahead of the car; for a sliding gate it aims where the opening
 * will be when the car gets there; a rock in its way is passed on the side nearer that line. From how far off that
 * way it is, it reckons where its nose should point (never further than a careful lean), and taps the thruster that
 * turns it there, allowing for the turn it already has. It knows what a player sees.
 */
export function botThrust(s: GameState): { left: boolean; right: boolean } {
  const none = { left: false, right: false };
  if (s.status !== 'playing') return none;
  const { width } = s.cfg;
  const half = PLAYER.wid / 2;
  const next = s.gates.find((g) => !g.passed && g.x + GATE_LEN / 2 > s.dist - PLAYER.len / 2);
  let target = width / 2;
  if (next) {
    const away = Math.max(0, next.x - s.dist);
    const eta = away / Math.max(1, s.speed);
    const o = next.amp ? openingAt(next, s.flowMs + eta * 1000 * s.pace, width) : next;
    const mid = (o.lo + o.hi) / 2;
    // the last gate behind the car gives the line's start; with none, the car's own place does
    const prev = s.gates.findLast((g) => g.passed);
    const fromX = prev ? prev.x : s.dist - 6;
    const fromY = prev ? (prev.lo + prev.hi) / 2 : s.y;
    const look = s.dist + Math.min(away, 1.4 + s.speed * 0.3);
    const share = Math.max(0, Math.min(1, (look - fromX) / Math.max(0.1, next.x - fromX)));
    // near the gate only the opening matters: be inside it, with a margin
    target = away < 3.6 ? Math.max(o.lo + half + 0.2, Math.min(o.hi - half - 0.2, mid)) : fromY + (mid - fromY) * share;
    for (const r of s.rocks) {
      if (r.passed) continue;
      const ahead = r.x - s.dist;
      if (ahead < -PLAYER.len || ahead > 2 + s.speed * 0.7) continue;
      const need = half + r.r + 0.42;
      if (Math.abs(target - r.y) >= need) continue;
      const side = mid >= r.y ? 1 : -1;
      const round = r.y + side * need;
      target = round > half && round < width - half ? round : r.y - side * need;
    }
  }
  // the star road: along its stars
  const r = s.starRoad;
  if (r && s.dist > r.x0 - 1 && s.dist < r.x1 - 2) target = starLine(r, s.dist + 0.9 + s.speed * 0.14, width);
  // the speed across it wants for how far off it is, and so where the nose should point
  const off = target - s.y;
  const most = s.speed * Math.sin(LEAN) * ACROSS;
  const want = Math.max(-most, Math.min(most, off * 3.2));
  const nose = Math.asin(Math.max(-0.9, Math.min(0.9, want / Math.max(0.5, s.speed * ACROSS))));
  // where the turn it already has will leave the nose in a moment
  const lack = nose - (s.a + s.w * 0.22);
  if (lack > 0.06) return { left: true, right: false };
  if (lack < -0.06) return { left: false, right: true };
  return none;
}
