import { hashString } from '../../kit/rng';
import type { Difficulty, EndlessRules, GameConfig, LevelDef, Limits, PuzzleSpec } from './types';

/** Undos and hints a puzzle allows. */
export const UNDOS = 5;
export const HINTS = 3;

/**
 * A level's run. The seed comes from the level's id, so a level is the same puzzle every time; for that seed the deal
 * is known beforehand (`def.dealAt`: where the seed's sequence stands when the deal that passes every check comes), so
 * the level opens without the search for it.
 */
export function configFromLevel(def: LevelDef, seed = hashString(def.id)): GameConfig {
  const own = seed === hashString(def.id) && def.dealAt !== undefined;
  return { mode: 'adventure', levelId: def.id, seed, level: def, ...(own ? { dealAt: def.dealAt } : {}), undos: UNDOS, hints: HINTS };
}

/**
 * Endless: puzzle after puzzle, a kind more every two. `calm` has no clock; `classic` a gentle clock for each puzzle;
 * `turbo` starts with four kinds, has one spare basket and a tighter clock. Every puzzle has a count of moves (a quarter
 * again as many as its shortest solution, and a few: with more, presses at random sorted most small puzzles, D-166),
 * and a run ends when a puzzle's moves or its time run out. The stars are for the score: seven tenths of what the
 * bot scores in two, five and nine puzzles (the convention for a par here; levels.test.ts plays them).
 */
export const ENDLESS: Record<Difficulty, EndlessRules> = {
  calm: { kindsFrom: 3, kindsTo: 7, growEvery: 2, spares: 2, moves: [1.25, 4], clock: null, starsAt: [450, 1250, 2600] },
  classic: { kindsFrom: 3, kindsTo: 7, growEvery: 2, spares: 2, moves: [1.25, 3], clock: [8, 30], starsAt: [550, 1600, 3400] },
  turbo: { kindsFrom: 4, kindsTo: 7, growEvery: 2, spares: 1, moves: [1.25, 3], clock: [5, 20], starsAt: [600, 1700, 3500] },
};

export function configForEndless(difficulty: Difficulty, seed: number): GameConfig {
  return { mode: 'endless', levelId: `endless-${difficulty}`, difficulty, seed, endless: ENDLESS[difficulty], undos: UNDOS, hints: HINTS };
}

/** How long the shortest solutions of a deal of `kinds` kinds usually are (measured over many deals): what an endless puzzle asks for. */
const USUAL_PAR: Record<number, readonly [number, number]> = { 3: [6, 9], 4: [9, 12], 5: [12, 15], 6: [15, 19], 7: [18, 22] };
/**
 * Endless: at most this share of players pressing at random sort a puzzle inside its moves. With two spare baskets
 * hardly any deal of three to five kinds keeps luck under a third (measured: the luckiest half of them is sorted by
 * random presses four times in ten and more), so those ask only that luck sorts it no more than half the time; and
 * the dealer finds such a deal in a few tries, where a stricter bound had it search six hundred deals and give up.
 */
const endlessLuck = (kinds: number): number => (kinds <= 5 ? 0.5 : 0.3);

/** The `n`th puzzle (from 1) of a run. */
export function specFor(cfg: GameConfig, n: number): PuzzleSpec {
  if (cfg.level) return cfg.level;
  const e = cfg.endless!;
  const kinds = Math.min(e.kindsTo, e.kindsFrom + Math.floor((n - 1) / e.growEvery));
  return { kinds, spares: e.spares, cloths: 0, par: USUAL_PAR[kinds]!, budget: { moves: e.moves, clock: e.clock }, luck: endlessLuck(kinds) };
}

/**
 * A puzzle's limits, from its par (the solver's shortest solution). The third star is for coming within a seventh of
 * the par (two moves at least) with no hint, the second for coming within a third (three at least); a puzzle with a
 * cloth gives two moves more, since what is under it has to be found out. A counted level ends at twice the par with
 * one spare basket, where a wrong move is a dead end, and at the par and a half with two, where any move leads
 * somewhere (eight more than the par at least). A clocked one gives eight seconds a move and half a minute, to the
 * next half minute.
 */
export function limitsOf(spec: PuzzleSpec, par: number): Limits {
  const blind = spec.cloths > 0 ? 2 : 0;
  const three = par + Math.max(2, Math.ceil(par * 0.15)) + blind;
  const two = par + Math.max(3, Math.ceil(par * 0.3)) + blind;
  if (spec.budget) {
    const { moves, clock } = spec.budget;
    return {
      par, three, two,
      moveLimit: Math.ceil(par * moves[0]) + moves[1],
      timeLimitMs: clock ? Math.ceil((par * clock[0] + clock[1]) / 10) * 10_000 : 0,
    };
  }
  return {
    par, three, two,
    moveLimit: spec.limited ? par + Math.max(8, Math.ceil(par * (spec.spares === 1 ? 1 : 0.5))) + blind : 0,
    timeLimitMs: spec.timed ? Math.ceil((par * 8 + 30) / 30) * 30_000 : 0,
  };
}
