import type { Command, Direction } from '../schema';

export type { Command, Direction };
export interface Cell { col: number; row: number }
export type BlockedKind = 'rock' | 'bush' | 'pond' | 'void';
/** What stopped a hop: a fixed obstacle, the board's edge, a gate still locked, or a hedgehog in that cell. */
export type BumpKind = BlockedKind | 'edge' | 'gate' | 'hedgehog';
export interface ParsedMap {
  cols: number; rows: number;
  start: Cell;
  goal: Cell & { kind: 'carrot' | 'burrow' };
  collectibles: Cell[];
  blocked: Record<string, BlockedKind>;
  /** D-120: slippery puddles (`P`), by `col,row`. */
  puddles: Record<string, true>;
  /** D-120: the key (`K`), at most one, and the gates it opens (`D`), in reading order. */
  key: Cell | null;
  gates: Cell[];
}

/** A hedgehog on its route: the index of the cell it stands on, and which way along the route it walks. */
export interface HogState { i: number; d: 1 | -1 }

export interface NavState {
  actor: Cell & { facing: 'left' | 'right' };
  collected: boolean[];
  program: Command[];
  status: 'playing' | 'won';
  /** `unusedFrom`: a winning run reached the goal before the program's end; the commands from this index on never ran
   *  (still a win: the view greys them out, Țup looks at them). */
  lastRun: null | { outcome: 'won' | 'bumped' | 'short'; failedIndex: number | null; unusedFrom?: number };
  /** D-120, present only on a map with a key: whether Țup carries it (every gate is open then). */
  hasKey?: boolean;
  /** D-120, present only when the level has hedgehogs: one entry per hedgehog of `config.hedgehogs`. */
  hogs?: HogState[];
}

export type NavAction =
  | { type: 'move'; command: Command }
  | { type: 'append'; command: Command }
  | { type: 'insert'; command: Command; index: number }
  | { type: 'removeAt'; index: number }
  | { type: 'run' };

/** One hedgehog's step after Țup's: `from` and `to` are equal when it had to stay. */
export interface HogMove { index: number; from: Cell; to: Cell }

export type NavEvent =
  | { type: 'nav/hop'; from: Cell; to: Cell; dir: Direction }
  | { type: 'nav/bump'; at: Cell; dir: Direction; into: BumpKind; hog?: number }
  | { type: 'nav/slide'; from: Cell; to: Cell; dir: Direction }
  | { type: 'nav/collect'; index: number; at: Cell; remaining: number }
  | { type: 'nav/key'; at: Cell; gates: Cell[] }
  | { type: 'nav/hogs'; moves: HogMove[] }
  | { type: 'nav/burrow-closed'; missing: number }
  | { type: 'nav/arrive'; goal: 'carrot' | 'burrow' }
  | { type: 'nav/program-changed'; change: 'add' | 'remove'; index: number; command: Command }
  | { type: 'nav/run-start'; length: number }
  | { type: 'nav/step-start'; index: number; command: Command }
  | { type: 'nav/step-end'; index: number }
  | { type: 'nav/run-end'; outcome: 'won' | 'bumped' | 'short'; failedIndex: number | null; unusedFrom?: number }
  | { type: 'nav/return'; from: Cell; to: Cell }
  | { type: 'nav/reset-collectibles' };

export const DIRS: Record<Direction, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
/** A command is identified by `dir` when `times` is 1, otherwise `dir*times` (doc 06 §3). */
export const cmdKey = (c: Command): string => (c.times === 1 ? c.dir : `${c.dir}*${c.times}`);
export const sameCommand = (a: Command, b: Command) => a.dir === b.dir && a.times === b.times;
