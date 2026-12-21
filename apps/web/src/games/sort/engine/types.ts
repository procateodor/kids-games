/**
 * The Baskets („Coșurile”, game id `cosurile`; D-166): the engine's vocabulary. Pure data, no DOM.
 *
 * A sorting puzzle. The glade's treats lie mixed in baskets, four to a basket; a move takes the top thing of one
 * basket (with the things of the same kind lying on it together) and puts it on an empty basket or on its own kind.
 * A basket that holds four of one kind is done, and belongs to the friend whose favourite that is. The puzzle is
 * done when every basket is empty or done. Every deal is checked by the solver before a child sees it (deal.ts).
 */

import type { Difficulty, Mode, Text } from '../../kit/types';
import type { Move } from './solver';

export type { Difficulty, Locale, Mode, Text } from '../../kit/types';
export type { Move } from './solver';

/** The seven kinds of treat, each one friend's favourite. A kind is its place in this list. */
export const KINDS = ['carrot', 'honey', 'leaf', 'lily', 'berry', 'drop', 'sunflower'] as const;
export type KindName = (typeof KINDS)[number];

/** The friends of the glade, as the library names them (kept here so the engine imports nothing with a DOM). */
export type Friend = 'tup' | 'martinel' | 'ilinca' | 'oac' | 'mimi' | 'nori' | 'sori';
/** Whose favourite each kind is: Țup's carrots, Martinel's honey, Ilinca's leaves, Oac's water lilies, Mimi's berries, Nori's raindrops, Sori's sunflowers. */
export const FRIEND_OF: readonly Friend[] = ['tup', 'martinel', 'ilinca', 'oac', 'mimi', 'nori', 'sori'];

/** What ends a lost run: the clock, the moves, or (never in play, only as a word) nothing. */
export type LoseCause = 'time' | 'moves';

/** What a puzzle is made of: how many kinds, spare baskets and cloths, how long its shortest solution may be, and what it is played against. */
export interface PuzzleSpec {
  /** Kinds of treat: 3 to 7. There is one basket of four for each. */
  kinds: number;
  /** Empty baskets beside them: 1 or 2. */
  spares: number;
  /** Baskets whose lower things lie under a cloth until the thing over them is taken. */
  cloths: number;
  /** The shortest solution has between `par[0]` and `par[1]` moves. */
  par: readonly [number, number];
  /** The moves are counted against a limit (see `limitsOf`). */
  limited?: boolean;
  /** The puzzle is played against a clock (see `limitsOf`). */
  timed?: boolean;
  /** Endless: the moves a puzzle allows (`par * moves[0] + moves[1]`) and its seconds (`par * clock[0] + clock[1]`; null = no clock), in place of the levels' rules. */
  budget?: { moves: readonly [number, number]; clock: readonly [number, number] | null };
  /**
   * How much luck may do (0..1): the share of players pressing at random that may sort the deal inside its moves (its
   * limit; with no limit, the second star's count). A deal that luck sorts more often is thrown away.
   */
  luck: number;
}

/** A level: its puzzle and its limits. The deal itself comes from the level's seed. */
export interface LevelDef extends PuzzleSpec {
  id: string;
  unit: 1 | 2 | 3;
  /** 1..8 within the unit; 8 is the boss. */
  index: number;
  boss?: boolean;
  title: Text;
  /** A line about what is new here, shown before the start. */
  tip?: Text;
  /** Where the level's own seed's sequence stands when its deal comes (levels.ts keeps it; the tests check it). */
  dealAt?: number;
}

/** A dealt puzzle: the baskets from the bottom up as kinds, how many of each basket's lowest things are hidden, and the proof that it can be sorted. */
export interface Deal {
  baskets: number[][];
  hidden: number[];
  /** A shortest solution, as the solver found it; its length is the par. */
  solution: Move[];
  /** How many deals were thrown away before this one, and where the seed's sequence stood when this one was dealt (so it can be dealt again at once: levels.ts keeps that number for every level). */
  tries: number;
  at: number;
}

/** The limits of one puzzle, worked out from its par. 0 = no such limit. */
export interface Limits {
  par: number;
  /** Moves for the third star (with no hint) and for the second. */
  three: number;
  two: number;
  /** The run is lost when this many moves are made and the puzzle is not done. */
  moveLimit: number;
  timeLimitMs: number;
}

/** How an endless run grows and what ends it. */
export interface EndlessRules {
  /** Kinds in the first puzzle, and the most there can be. */
  kindsFrom: number;
  kindsTo: number;
  /** A kind more after every this many puzzles. */
  growEvery: number;
  spares: number;
  /** The moves a puzzle allows: `par * moves[0] + moves[1]`. */
  moves: readonly [number, number];
  /** The seconds a puzzle allows: `par * clock[0] + clock[1]`; null = no clock. */
  clock: readonly [number, number] | null;
  /** The scores for 1, 2 and 3 stars. */
  starsAt: readonly [number, number, number];
}

/** Everything a run needs, built from a level or from an endless difficulty. */
export interface GameConfig {
  mode: Mode;
  levelId: string;
  difficulty?: Difficulty;
  seed: number;
  /** Adventure: the level's puzzle, and where its deal stands in the seed's sequence when that is known (levels.ts). */
  level?: PuzzleSpec;
  dealAt?: number;
  /** Endless: how the puzzles grow. */
  endless?: EndlessRules;
  /** Undos and hints a puzzle allows. */
  undos: number;
  hints: number;
}

export type Status = 'playing' | 'won' | 'lost';

/** A move as it was made, kept so it can be taken back. */
export interface Done { from: number; to: number; count: number }

export interface GameState {
  cfg: GameConfig;
  status: Status;
  cause: LoseCause | null;
  rng: number;
  tick: number;
  /** The whole run's time, and the time spent on the puzzle on the board (the clock's). */
  timeMs: number;
  puzzleMs: number;
  /** Which puzzle of the run this is, from 1 (always 1 in the adventure). */
  puzzle: number;
  spec: PuzzleSpec;
  deal: Deal;
  limits: Limits;
  /** The baskets from the bottom up: each thing is a number of its own (`kindOf` says what it is), so the picture can follow it. */
  baskets: number[][];
  kindOf: number[];
  /** How many of each basket's lowest things are still under the cloth. */
  hidden: number[];
  /** The basket whose top run is lifted, or null. */
  held: number | null;
  /** Moves made on this puzzle (a move taken back stays counted). */
  moves: number;
  history: Done[];
  undosLeft: number;
  hintsLeft: number;
  /** Hints taken on this puzzle, and in the whole run. */
  hintsUsed: number;
  /** The move the last hint showed, until a move is made. */
  hint: Move | null;
  /**
   * Whether the board as it is can still be sorted (D-171): `open` it can (and `way` is a shortest way from it, the
   * solver's), `dead` it cannot (no move is left, or none leads to a sorted board), null not known yet (the screen asks
   * the solver in slices, `judgeSearch`; the tests at once, `judgeNow`).
   */
  verdict: 'open' | 'dead' | null;
  way: Move[] | null;
  /** A number that changes whenever the board does, so a search begun for one board is known to be stale. */
  boardId: number;
  /** Times the board was brought back from a dead end on this puzzle, and in the whole run (D-171). */
  rescues: number;
  rescuesTotal: number;
  /** Endless: the puzzle is sorted and the next one comes at this run time (0 = not waiting). */
  nextAtMs: number;
  score: number;
  /** Baskets done on this puzzle, and in the whole run. */
  done: number;
  doneTotal: number;
  /** Puzzles sorted in this run. */
  solved: number;
  movesTotal: number;
  undosTotal: number;
  hintsTotal: number;
  /** Boosts (D-174): which the run started with, and what they add to the puzzle on the board (none past the first few). */
  boosts: { moves: boolean; time: boolean; hints: boolean };
  extraMoves: number;
  extraMs: number;
}

export type SortEvent =
  /** The top run of `basket` rose: `things` are its numbers, top first. */
  | { type: 'lift'; basket: number; things: number[] }
  | { type: 'putBack'; basket: number }
  /** `things` went from `from` to `to`; `back` are the lifted ones that did not fit and went back down. */
  | { type: 'move'; from: number; to: number; kind: number; things: number[]; back: number[] }
  /** That press cannot be: nothing to lift there, or the lifted thing does not go there. */
  | { type: 'wrong'; basket: number }
  /** A press on a basket that is done: its friend is glad of it. */
  | { type: 'cheer'; basket: number }
  /** The thing under the one taken came out from under the cloth. */
  | { type: 'reveal'; basket: number; thing: number }
  | { type: 'done'; basket: number; kind: number }
  | { type: 'undo'; from: number; to: number; things: number[] }
  | { type: 'hint'; from: number; to: number }
  /** A hint was asked for where no way is left. */
  | { type: 'noWay' }
  /** No move can be made at all (the board is dead too). */
  | { type: 'stuck' }
  /** Moves can still be made, but none of them leads to a sorted board any more (D-171). */
  | { type: 'dead' }
  /** The board was taken back `steps` moves, to the nearest place it can be sorted from; `fromStart`: to the deal itself (D-171). */
  | { type: 'rescue'; steps: number; fromStart: boolean }
  | { type: 'reset' }
  /** Endless: the puzzle is sorted (`bonus` points for it), and later the next one is on the board. */
  | { type: 'sorted'; bonus: number }
  | { type: 'next'; puzzle: number }
  | { type: 'win' }
  | { type: 'lose'; cause: LoseCause };
