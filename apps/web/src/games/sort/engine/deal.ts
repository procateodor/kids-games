import { randInt } from '../../kit/rng';
import { limitsOf } from './config';
import { CAP, anyMove, carried, isFull, isSorted, moved, pack, sizeOf, solve } from './solver';
import type { Deal, PuzzleSpec } from './types';

/**
 * Dealing a puzzle (D-166). The things are shuffled from the seed and laid four to a basket; then the deal is put to
 * three checks, and thrown away for the next one if it fails any:
 *
 * 1. The solver must sort it. No child is ever handed a board with no way out.
 * 2. Its shortest solution must be as long as the puzzle asks for (`spec.par`), so a level is as hard as it says.
 * 3. Luck must not sort it. In this kind of puzzle many deals all but solve themselves: whatever is pressed, the things
 *    fall into place. So a crowd of players who press baskets at random is let loose on the deal (`byLuck`), and it is
 *    kept only if few of them sort it inside its moves (`spec.luck`). What is left are the deals with a wrong turning
 *    in them, where it matters what a child does.
 *
 * The search is spread over calls (`createDealer`, one deal a call), so an endless run can look for its next puzzle a
 * little every frame while the child plays the one on the board.
 */

/** After this many deals that passed the first check but not the others, the nearest one seen is taken. */
const PATIENCE = 600;
/** How many random players try a deal. */
const CROWD = 160;

/** The baskets as the solver reads them. */
export const boardOf = (baskets: readonly (readonly number[])[], hidden: readonly number[]): number[] => baskets.map((b, i) => pack(b, hidden[i]));

/** How many kinds of treat there are in all (types.ts names them). */
const ALL_KINDS = 7;

/** Which kinds a puzzle uses: `n` of the seven, picked from the seed, so every friend has a turn. */
function pickKinds(n: number, s: { rng: number }): number[] {
  const all = Array.from({ length: ALL_KINDS }, (_, k) => k);
  for (let i = all.length - 1; i > 0; i--) {
    const j = randInt(s, i + 1);
    const t = all[i]!;
    all[i] = all[j]!;
    all[j] = t;
  }
  return all.slice(0, n);
}

/** One shuffle of the things into baskets, the spare baskets last, and which baskets wear a cloth. */
function shuffle(spec: PuzzleSpec, kinds: readonly number[], s: { rng: number }): { baskets: number[][]; hidden: number[] } {
  const all: number[] = [];
  for (const k of kinds) for (let i = 0; i < CAP; i++) all.push(k);
  for (let i = all.length - 1; i > 0; i--) {
    const j = randInt(s, i + 1);
    const t = all[i]!;
    all[i] = all[j]!;
    all[j] = t;
  }
  const baskets: number[][] = [];
  for (let b = 0; b < spec.kinds; b++) baskets.push(all.slice(b * CAP, b * CAP + CAP));
  for (let i = 0; i < spec.spares; i++) baskets.push([]);
  // the cloths go on baskets picked from the seed; under a cloth only the top thing is seen
  const hidden = baskets.map(() => 0);
  const free = baskets.map((_, i) => i).slice(0, spec.kinds);
  for (let c = 0; c < Math.min(spec.cloths, spec.kinds); c++) {
    const at = randInt(s, free.length);
    hidden[free[at]!] = CAP - 1;
    free.splice(at, 1);
  }
  return { baskets, hidden };
}

/**
 * One player who presses baskets at random, as `press` in game.ts takes presses: a press on a basket lifts its top run;
 * the presses after it fall on the same basket (the run goes back), on a basket the run can go to (a move) or on any
 * other (refused, and the next press is as blind). So a lifted run goes back or to each basket it can go to with the
 * same chance, and that is how this plays, without counting the refused presses. Whether the board was sorted within
 * `cap` moves.
 */
function lucky(start: readonly number[], s: { rng: number }, cap: number, targets: number[]): boolean {
  let board = start;
  let moves = 0;
  // (a board on which something can be lifted and nothing moved would never end: the guard is for that)
  for (let guard = cap * 400; guard > 0; guard--) {
    const from = randInt(s, board.length);
    if (!sizeOf(board[from]!) || isFull(board[from]!)) continue;
    targets.length = 0;
    for (let to = 0; to < board.length; to++) if (carried(board, from, to)) targets.push(to);
    const pick = randInt(s, targets.length + 1);
    if (pick === targets.length) continue;
    const to = targets[pick]!;
    board = moved(board, from, to, carried(board, from, to));
    if (isSorted(board)) return true;
    if (++moves >= cap || !anyMove(board)) return false;
  }
  return false;
}

/** The share of a crowd of random players that sorts `board` within `cap` moves. It stops counting once the answer cannot fall under `most`. */
export function byLuck(board: readonly number[], cap: number, seed: number, most = 1): number {
  const s = { rng: seed >>> 0 };
  const allowed = Math.floor(most * CROWD);
  const targets: number[] = [];
  let wins = 0;
  for (let i = 0; i < CROWD; i++) {
    if (lucky(board, s, cap, targets) && ++wins > allowed) return 1;
  }
  return wins / CROWD;
}

/** The moves luck is measured over: the puzzle's limit; with a clock only, as many as a quick random hand makes in the time; else the second star's count. */
function luckCap(spec: PuzzleSpec, par: number): number {
  const limits = limitsOf(spec, par);
  return limits.moveLimit || (limits.timeLimitMs ? par * 4 : limits.two);
}

export interface Dealer {
  /** Deals once more and checks the deal: the puzzle when it passed (and from then on), else null. */
  step(): Deal | null;
}

/**
 * The search for a puzzle of `spec` from `seed`, one deal a call. It always ends with a deal the solver sorted; one
 * whose shortest solution is outside `spec.par`, or that luck sorts too often, is taken only after hundreds of deals
 * in a row failed those checks (then the nearest seen). No basket starts done, so nothing is won at the deal. With
 * `from`, the seed's sequence starts where an earlier search found its deal, and the first deal is that one.
 */
export function createDealer(spec: PuzzleSpec, seed: number, from?: number): Dealer {
  const s = { rng: seed >>> 0 };
  const kinds = pickKinds(spec.kinds, s);
  if (from !== undefined) s.rng = from;
  let found: Deal | null = null;
  let nearest: Deal | null = null;
  let off = Infinity;
  let tries = 0;
  return {
    step() {
      if (found) return found;
      const at = s.rng;
      const { baskets, hidden } = shuffle(spec, kinds, s);
      const tried = tries++;
      const board = boardOf(baskets, hidden);
      if (board.some(isFull)) return null;
      const solution = solve(board);
      if (!solution || solution.length === 0) return null;
      const deal: Deal = { baskets, hidden, solution, tries: tried, at };
      const n = solution.length;
      let miss = n < spec.par[0] ? spec.par[0] - n : n > spec.par[1] ? n - spec.par[1] : 0;
      if (miss === 0 && byLuck(board, luckCap(spec, n), at, spec.luck) > spec.luck) miss = 0.5;
      if (miss === 0) { found = deal; return deal; }
      if (miss < off) { off = miss; nearest = deal; }
      if (tries > PATIENCE && nearest) { found = nearest; return found; }
      return null;
    },
  };
}

/** A puzzle of `spec` from `seed`, searched for at once. */
export function dealPuzzle(spec: PuzzleSpec, seed: number, from?: number): Deal {
  const dealer = createDealer(spec, seed, from);
  for (;;) {
    const deal = dealer.step();
    if (deal) return deal;
  }
}
