import { HINT_LIMIT, between, board } from './game';
import { solve } from './solver';
import type { GameState, Move } from './types';

/** The way the bot is following on each run: worked out again whenever the board has changed. */
const plans = new WeakMap<GameState, { stamp: string; way: Move[] | null }>();

/**
 * A player for the tests and the dev-tools' autopilot (D-166). It is the solver with a finger: it asks for a shortest
 * way from the board as it is and presses, as a child does, first the basket to lift from and then the basket to put
 * down on (and puts back a run that someone else lifted). It returns the basket to press now, or null when there is
 * nothing to press. Under a cloth it knows what a child cannot see; everything else it does through `press`.
 */
export function botPress(s: GameState): number | null {
  if (s.status !== 'playing' || between(s)) return null;
  const stamp = String(s.boardId);
  let plan = plans.get(s);
  if (!plan || plan.stamp !== stamp) {
    plan = { stamp, way: solve(board(s), HINT_LIMIT) };
    plans.set(s, plan);
  }
  const next = plan.way?.[0];
  if (!next) return null;
  if (s.held === null) return next.from;
  return s.held === next.from ? next.to : s.held;
}
