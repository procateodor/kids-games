import type { Difficulty, Mode, Text } from '../../kit/types';

export type { Difficulty, Locale, Mode, Text } from '../../kit/types';

/**
 * The Orchard („Livada”, D-188): the harvest laid out in a crate. Swap two neighbours to line up three or more of a
 * kind; they are picked, the rest slide down and new ones drop in from the top. Pure data: nothing here knows a canvas,
 * a clock or the DOM.
 */

/** The six kinds a cell may hold, by number (the first four are the first crate's): each has its own shape and colour. */
export const KINDS = ['apple', 'drop', 'acorn', 'berry', 'gem', 'carrot'] as const;
export type KindName = (typeof KINDS)[number];

/** What else a cell may be: no cell at all, a cell waiting for a piece, a crate that does not move; and the two helpers that have no kind, the beehive and the bee. */
export const HOLE = -2;
export const EMPTY = -1;
export const HIVE = 6;
export const CRATE = 7;
export const BEE = 8;

/**
 * The orchard's helpers (D-282): what a big match becomes. On a fruit, which keeps its kind: the hedgehog (four across)
 * runs along its row, the squirrel (four down) along its column, the jam jar (an L or a T) splashes the 3 × 3 round it, the
 * big jar (a cross) more. Of no kind: the beehive (five in a line) sends a bee to every fruit of a kind; the bee (four in a
 * square) flies to three things the goal asks for.
 */
export const ROW = 1;
export const COL = 2;
export const JAR = 3;
export const BIG = 4;
/** What the hive and the bee do (`Shot.fx`). */
export const SWEEP = 5;
export const BEES = 6;
/** A golden fruit: a fruit of its kind that sets nothing off; picked, it gives the ladder (the next swap may join any two pieces). (Not 6: a stamp of that number is the hive.) */
export const GOLD = 7;

/** The crate as the rules see it: `w` × `h` cells, row by row from the top. */
export interface Board {
  w: number;
  h: number;
  /** HOLE, EMPTY, a kind 0–5, HIVE, CRATE or BEE. */
  kind: number[];
  /** 0, ROW, COL, JAR, BIG or GOLD (on a kind 0–5 only). */
  special: number[];
  /** 1 where a leaf lies under the cell. */
  leaf: number[];
}

export type Goal =
  | { type: 'score'; n: number }
  | { type: 'pick'; kind: number; n: number }
  | { type: 'leaves' }
  | { type: 'crates'; n: number }
  /** Helpers set off. */
  | { type: 'help'; n: number };

export type LostCause = 'moves';

export interface GameConfig {
  mode: Mode;
  levelId: string;
  difficulty?: Difficulty;
  seed: number;
  /**
   * The crate, a string a row: `.` any piece, `~` any piece on a leaf, `a`–`f` a piece of that kind (`A`–`F` on a
   * leaf), `#` no cell, `X` a crate. Null in endless, which picks one of its own from the seed.
   */
  shape: readonly string[] | null;
  /** Specials standing in the crate at the start: column, row, ROW/COL/JAR/BIG/GOLD, HIVE or BEE. */
  stamps: ReadonlyArray<readonly [number, number, number]>;
  /** How many kinds drop in (4 to 6). */
  kinds: number;
  /** The moves the level gives; in endless the basket's size. */
  moves: number;
  goals: readonly Goal[];
  /** Which helpers a big match makes, each kind from its lesson on: 0 none, 1 the hedgehog, 2 the bee too, 3 the squirrel, 4 the jars, 5 (`EVERY`) the hive. */
  specials: number;
  /** The helper this level teaches: only the child's own move makes one here, never falling fruit. */
  lesson?: number;
  /** Steps of quiet before a move is hinted. */
  hintSteps: number;
  /** Adventure: the score and the moves left that the second and third star ask for. */
  par: { score: number; moves: number };
  /** Endless: the score each star asks for, and the stage (a thousand points each) from which leaves are laid. */
  starsAt?: readonly [number, number, number];
  leafStage?: number;
}

export interface LevelDef {
  id: string;
  unit: 1 | 2 | 3;
  index: number;
  boss?: boolean;
  title: Text;
  tip?: Text;
  shape: readonly string[];
  stamps?: ReadonlyArray<readonly [number, number, number]>;
  kinds: number;
  moves: number;
  goals: readonly Goal[];
  specials: number;
  lesson?: number;
  /** The lesson of two helpers swapped with each other (what its start card shows). */
  together?: true;
  /** The deal, where the id's own finishes the level by itself in a swap or two. */
  seed?: number;
  /** Seconds before the hint (6 unless said). */
  hintSec?: number;
  par: { score: number; moves: number };
}

/** A match: three or more of a kind in a line or four in a square, and what of the kind crosses or touches them so. */
export interface Group {
  kind: number;
  cells: number[];
  /** Its longest line. */
  len: number;
  /** Whether that line lies across. */
  horiz: boolean;
  /** The cell where a line across meets a line down (an L, a T or a cross), or -1; and how many ways the lines go from it (four: a cross). */
  cross: number;
  arms: number;
  /** Whether four of them lie in a square. */
  square: boolean;
}

/**
 * What a helper does when it is set off, at cell `i`: `fx` ROW or COL with `size` lines more on either side; JAR, `size` a
 * place in `REACH`; SWEEP, all of the kind `arg` (-1: everything), `size` of them made a helper of the sort `turn` first where
 * that is given; BEES, `size` of them, the first bringing the helper `turn` along. fx 0: the piece only goes (it was used up in
 * a pair). `arg` is otherwise the fruit the helper has, where that is not its cell's (-1).
 */
export interface Shot { i: number; fx: number; arg: number; size: number; turn: number }
/** A shot fired: when (in steps from the clearing's start), and the cells its bees call at (each bee its own row of them). */
export interface Blast extends Shot { at: number; to: number[][] }

/** What one clearing does to the crate: worked out when it starts, applied when the pieces have popped. */
export interface Plan {
  groups: Group[];
  /** 1 for each cell picked, and the step each goes at (a crate's too). `len`: the last of them; `rate`: how much a long chain was drawn together (1: not at all). */
  clear: number[];
  at: number[];
  len: number;
  rate: number;
  /** Fruit that become helpers before they go off: where, what, and at which step. */
  turned: Array<{ i: number; special: number; at: number }>;
  /** The specials the matches leave behind. */
  spawns: Array<{ i: number; kind: number; special: number }>;
  /** The helpers set off, in the order they go. */
  blasts: Blast[];
  /** The crates broken. */
  crates: number[];
  /** Pieces picked in all, and of each kind; leaves cleared. */
  count: number;
  picked: number[];
  leaves: number;
  /** Golden fruit among them. */
  gold: number;
}

export type Phase = 'idle' | 'swap' | 'bump' | 'clear' | 'fall' | 'shuffle' | 'bonus';

export interface GameState extends Board {
  cfg: GameConfig;
  rng: number;
  status: 'playing' | 'won' | 'lost';
  cause?: LostCause;
  /** Steps taken, and the time played in ms. */
  step: number;
  timeMs: number;
  /** What the crate is doing, how far along (in steps) and for how long. A swap asked for before it is `idle` is played as soon as it is. */
  phase: Phase;
  phaseStep: number;
  phaseLen: number;
  /** The two cells of the swap under way (or of the swap that bumped back). */
  swapA: number;
  swapB: number;
  /** The clearing under way: 1 a cell being picked, 2 the cell a special is born in. */
  clearing: number[];
  plan: Plan | null;
  seeds: Shot[];
  /** How many rows each piece is falling from (0: at rest). */
  drop: number[];
  /** The clearing this is in the chain a move set going (1 the first): the multiplier, at most 5. */
  cascade: number;
  /** The swap asked for and not yet taken (-1: none; twice the same cell: the helper there is set off): taken when the crate is at rest, forgotten if one of the two is picked or falls first (a helper to be set off is followed as it falls). */
  want: { a: number; b: number };
  /** A hand has gone on while the crate still moved: what is under way runs twice as fast. */
  hurry: boolean;
  /** The keyboard's and the gamepad's cursor, whether it shows, and the piece picked up (-1: none). */
  cursor: number;
  cursorOn: boolean;
  sel: number;
  /** Steps since the crate came to rest, and the move hinted (-1: none). */
  idle: number;
  hintA: number;
  hintB: number;
  hintSteps: number;
  moves: number;
  /** Endless: the most moves the basket holds. */
  movesCap: number;
  /** Adventure: the moves that were left when the goal was reached (-1 before). */
  left: number;
  /** Whether a chance has given more moves (the star for moves spared is then not to be had). */
  refilled: boolean;
  /** Endless boosts (D-174): five more moves held for when the basket runs out; moves still worth double. */
  spare: number;
  /** Ladders in hand (each a swap of any two pieces that makes a match), and endless: moves until the next golden fruit drops in. */
  ladder: number;
  goldIn: number;
  /** Endless: moves of the harvest day left, and whether the move under way is one of them. */
  feast: number;
  feasting: boolean;
  doubleMoves: number;
  doubled: boolean;
  score: number;
  /** Pieces picked of each kind, leaves still lying (and all there have been), crates broken, and which goals are met. */
  picked: number[];
  leavesLeft: number;
  leavesTotal: number;
  cratesBroken: number;
  goalDone: boolean[];
  /** Endless: how many times a thousand points have been passed, and the kinds dropping in now. */
  stage: number;
  kinds: number;
  /** For the report. */
  pickedAll: number;
  movesMade: number;
  maxCascade: number;
  specialsUsed: number;
  /** Helpers set off. */
  helped: number;
}

export type GameEvent =
  | { type: 'swap' }
  | { type: 'nope'; a: number; b: number }
  | { type: 'clear'; at: number; points: number; cascade: number; count: number }
  | { type: 'made'; i: number; special: number }
  | { type: 'blast'; i: number; fx: number; size: number; turn: number; at: number; n: number }
  /** Two helpers set off together: what they were (ROW, COL, JAR, BIG, HIVE, BEE). */
  | { type: 'pair'; i: number; one: number; two: number }
  | { type: 'leaf'; n: number }
  /** A golden fruit has dropped in; it was picked and the ladder is there; the ladder is climbed from a to b; harvest day begins. */
  | { type: 'gold'; i: number }
  | { type: 'ladder'; i: number }
  | { type: 'climb'; a: number; b: number }
  | { type: 'feast' }
  | { type: 'crate'; i: number }
  | { type: 'land' }
  | { type: 'goal'; index: number }
  | { type: 'moves'; n: number }
  | { type: 'low'; left: number }
  /** A move is hinted (`helper`: the helper there, to be set off where it stands). */
  | { type: 'hint'; helper: boolean }
  | { type: 'shuffle' }
  | { type: 'stage'; stage: number; what: 'kind' | 'leaves' }
  | { type: 'chance' }
  | { type: 'bonus'; left: number; points: number }
  | { type: 'won' }
  | { type: 'lost'; cause: LostCause };
