import { botPlan, type Move } from './bot';
import { bloomed, fitsSomewhere, place, sunNeeds } from './game';
import { FULL, N, fits, put } from './plot';
import { CAN, shapeAt } from './shapes';
import type { GameState } from './types';

/**
 * The move „Arată-mi” shows (D-275). It must be a right one, so it is never the bot's opinion alone:
 *
 * - it is the first of a plan that plants every patch of the tray, played out here by the game's own rules. The dealer
 *   only hands out patches that can all be planted, so a child who follows such moves always gets the next three;
 * - where there is time for it, the plan is played on to the end (the deals come from the run's seed), and `won` says that
 *   this very way reaches the goal within the patches left.
 *
 * Null where no such move is: the three can no longer all go down. Then no hand is offered, since it could only point at
 * a loss.
 */
export interface Hint extends Move { won: boolean }

const copy = (s: GameState): GameState => ({ ...s, cells: s.cells.slice(), rows: s.rows.slice(), suns: s.suns.slice(), tray: s.tray.slice(), rescues: { seedling: 0, clearing: 0 } });

/** An order and places for everything still in the tray, by trying: null if there is none. The can is left for last (it fits anywhere, and is only a gift). */
function wholeTray(s: GameState): Move[] | null {
  const slots = [0, 1, 2].filter((i) => s.tray[i] && s.tray[i]!.shape !== CAN);
  // the largest first: it is the one that decides
  const size = (i: number) => shapeAt(s.tray[i]!.shape).size;
  slots.sort((a, b) => size(b) - size(a));
  const down = (rows: readonly number[], suns: readonly number[], left: readonly number[]): Move[] | null => {
    if (!left.length) return [];
    for (const slot of left) {
      const shape = shapeAt(s.tray[slot]!.shape);
      for (let y = 0; y + shape.h <= N; y++) for (let x = 0; x + shape.w <= N; x++) {
        if (!fits(rows, shape, x, y)) continue;
        const next = rows.slice();
        put(next, shape, x, y);
        const stand = bloomed(next, suns, shape, x, y, sunNeeds(s)).suns;
        const rest = down(next, stand, left.filter((i) => i !== slot));
        if (rest) return [{ slot, x, y }, ...rest];
      }
    }
    return null;
  };
  const way = down(s.rows, s.suns, slots);
  if (way && !way.length) {
    const can = s.tray.findIndex((p) => p?.shape === CAN);
    return can >= 0 && fitsSomewhere(s, can) ? botPlan(s) : null;
  }
  return way;
}

/** Plays a tray's plan on `s`: whether it went down to its end (or the run was won on the way). */
function follow(s: GameState, plan: readonly Move[]): boolean {
  const { deals } = s;
  for (const m of plan) {
    if (s.status !== 'playing' || s.deals !== deals) break;
    if (!place(s, m.slot, m.x, m.y).length) return false;
  }
  if (s.status === 'won' || s.deals !== deals) return true;
  // the last patches a level hands out, all planted and the goal not met: every patch went down, and still it is lost
  return s.cause === 'budget';
}

/** Whether every patch in the tray can still be planted: whether there is a right move to show. */
export const canHint = (s: GameState): boolean => s.status === 'playing' && s.rows.some((r) => r !== FULL) && wholeTray(s) !== null;

/** The search, a tray at a time: each `next()` is a few hundredths of a second at most, and the last value is the hint. */
export function* searchHint(s: GameState): Generator<Hint | null, Hint | null> {
  if (s.status !== 'playing') return null;
  const run = copy(s);
  let first: Hint | null = null;
  for (let trays = 0; trays < 60; trays++) {
    // the bot's plan is the better one where it plants them all; it keeps only its best few ways, so it may miss the last that fits
    let plan = botPlan(run);
    let after = copy(run);
    if (!follow(after, plan)) {
      const whole = wholeTray(run);
      if (!whole) return first;
      plan = whole;
      after = copy(run);
      if (!follow(after, plan)) return first;
    }
    first ??= plan[0] ? { ...plan[0], won: false } : null;
    if (!first) return null;
    if (after.status === 'won') return { ...first, won: true };
    if (after.status === 'lost' || !s.cfg.goal) return first;
    Object.assign(run, after);
    yield first;
  }
  return first;
}

/** The hint at once (the tests): the whole search in one go. */
export function hintNow(s: GameState): Hint | null {
  const search = searchHint(s);
  for (;;) { const r = search.next(); if (r.done) return r.value; }
}
