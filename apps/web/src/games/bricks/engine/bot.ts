import { BALL_R, FIELD, GRID, PADDLE, aimAt, blow as letGo, inReach } from './game';
import type { Ball, GameState } from './types';

/**
 * A player for the tests and the dev tools' autopilot. It sees what a child sees: it goes under the ball that will
 * land first (following its bounces off the field's sides), a little to one side of it so the ball leaves towards the
 * blocks still up, and catches what falls while no ball is on its way down.
 */

/** Where a ball coming down will cross the paddle's height, and in how many seconds (bounces off the sides counted, blocks not). */
function landing(b: Ball): { x: number; t: number } {
  const t = (PADDLE.y - BALL_R - b.y) / (b.dy * b.speed);
  const span = FIELD.w - 2 * BALL_R;
  let x = (b.x - BALL_R + b.dx * b.speed * t) % (2 * span);
  if (x < 0) x += 2 * span;
  if (x > span) x = 2 * span - x;
  return { x: x + BALL_R, t };
}

/** The lowest row with a block that breaks, and the middle of its blocks (the bot aims there). */
function target(s: GameState): number {
  let sum = 0;
  let n = 0;
  for (let r = GRID.rows - 1; r >= 0 && !n; r--) {
    for (let c = 0; c < GRID.cols; c++) {
      const b = s.bricks[r * GRID.cols + c];
      if (b && b.kind !== 'stone') { sum += c + 0.5; n++; }
    }
  }
  return n ? sum / n : FIELD.w / 2;
}

/** (`blow`: whether it lets its dandelions go, where they reach enough) */
export function botMove(s: GameState, blow = true): void {
  if (s.status !== 'playing') return;
  if (blow && s.bloom.n && inReach(s) >= (s.left > 14 ? 4 : s.left > 6 ? 3 : 1)) letGo(s);
  const half = s.paddle.w / 2;
  let first: { x: number; t: number } | null = null;
  for (const b of s.balls) {
    if (b.stuck || b.dy <= 0 || b.y < 5.5) continue;
    const l = landing(b);
    if (!first || l.t < first.t) first = l;
  }
  if (first) {
    // land the ball off the paddle's middle, on the side away from the blocks, so it leaves towards them
    const lean = Math.max(-0.7, Math.min(0.7, (target(s) - first.x) / 4));
    aimAt(s, first.x - lean * half);
    return;
  }
  // nothing coming down: under what falls, or under the highest ball
  const drop = s.drops.reduce<{ x: number; y: number } | null>((low, d) => (!low || d.y > low.y ? d : low), null);
  if (drop) { aimAt(s, drop.x); return; }
  const ball = s.balls.find((b) => !b.stuck);
  aimAt(s, ball ? ball.x : FIELD.w / 2);
}
