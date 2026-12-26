/**
 * The Dash („Goana”, game id `goana`; D-165): the engine's vocabulary. Pure data, no DOM, and nothing of how the path
 * is drawn (the picture is a flat 2D canvas, D-167; the engine does not know it).
 *
 * A friend runs along the glade's path by itself. The path has three lanes; the child changes lane, jumps and slides.
 * Lengths are metres: `z` is a place along the path, a lane is a whole number (0 left, 1 middle, 2 right) and a place
 * across the path is measured in lanes, `y` is a height over the ground.
 */

import type { Difficulty, Mode, Text } from '../../kit/types';

export type { Difficulty, Locale, Mode, Text } from '../../kit/types';

/** `kite` (D-253): the runner flies over everything under a kite, along a line of fruit in the air. */
export type PowerKind = 'shield' | 'magnet' | 'slow' | 'double' | 'kite';
export const ALL_POWERS: readonly PowerKind[] = ['shield', 'magnet', 'slow', 'double', 'kite'];

/** What a child can ask of the runner. */
export type Action = 'left' | 'right' | 'jump' | 'slide';

/** What is gathered along the way: each unit of the adventure has its own. */
export type Fruit = 'carrot' | 'berry' | 'acorn';

/**
 * What stands on the path. A `log` is jumped; a `bough` hangs low and is slid under; a `bush` and a `rock` fill their
 * lane (change lane); a `puddle` only slows; a `roller` is a log that rolls towards the runner; a `hog` is a hedgehog
 * that walks across the path, from side to side.
 */
export type ObstacleKind = 'log' | 'bough' | 'bush' | 'rock' | 'puddle' | 'roller' | 'hog';

/**
 * How a row of the path is laid out:
 * `side` one lane filled; `pair` two lanes filled; `logs` a long log across all three (jump); `hop` a log in the one
 * lane left open; `bough` a low bough across all three (slide); `duck` a bough over the one lane left open; `pick` a
 * log in one lane and a bough over another (jump or slide); `puddles` one or two puddles; `roller` a rolling log;
 * `hog` a hedgehog crossing.
 */
export type RowKind = 'side' | 'pair' | 'logs' | 'hop' | 'bough' | 'duck' | 'pick' | 'puddles' | 'roller' | 'hog';
export const ALL_ROWS: readonly RowKind[] = ['side', 'pair', 'logs', 'hop', 'bough', 'duck', 'pick', 'puddles', 'roller', 'hog'];

export type Goal =
  | { kind: 'distance'; metres: number }
  | { kind: 'items'; count: number }
  /** Reach the end without a single stumble. */
  | { kind: 'clean'; metres: number };

export type CrashCause = 'obstacle' | 'time';

/** How the path is laid out: how far apart its rows are and which rows it has. */
export interface Course {
  /** Seconds of running between two rows: from, to. */
  every: readonly [number, number];
  /** How often each kind of row comes, as weights (a kind left out never comes). */
  rows: Partial<Record<RowKind, number>>;
}

/** What the stars ask (see `LevelDef.par`): `items` is 0 on a path whose goal is to gather, `seconds` 0 on any other. */
export interface Par { score: number; items: number; seconds: number }

/** A level: the path and the goal. The rows themselves come from the level's seed. */
export interface LevelDef {
  id: string;
  unit: 1 | 2 | 3;
  /** 1..8 within the unit; 8 is the boss. */
  index: number;
  boss?: boolean;
  title: Text;
  /** A line about what is new here, shown before the start. */
  tip?: Text;
  goal: Goal;
  timeLimitSec?: number;
  /** Metres a second: from `start`, growing by `accel` each second, never past `max`. */
  speed: { start: number; max: number; accel: number };
  course: Course;
  /** Chance a row has a line of things to gather along its way through (0..1). */
  items: number;
  /** Chance a line ends in a golden one (0..1). */
  goldenChance?: number;
  powerUps?: readonly PowerKind[];
  /** About how many metres of path between two power-ups. */
  powerEvery?: number;
  /**
   * Stars: ★ finish; ★ gather `items` on the way (on a path whose goal is itself to gather, finish within `seconds`
   * instead, so the second star is never given by the first); ★ reach `score` without a stumble.
   */
  par: Par;
}

/** Everything a run needs, built from a level or from an endless difficulty. */
export interface GameConfig {
  mode: Mode;
  levelId: string;
  difficulty?: Difficulty;
  seed: number;
  /** Null in endless: the run lasts until the last stumble. */
  goal: Goal | null;
  timeLimitMs: number;
  speed: { start: number; max: number; accel: number };
  course: { every: readonly [number, number]; rows: Record<RowKind, number> };
  /** Endless: the time between rows shrinks by this share for every 100 m run, down to `everyMin` seconds. */
  tighten: number;
  everyMin: number;
  items: number;
  goldenChance: number;
  powerUps: readonly PowerKind[];
  powerEvery: number;
  fruit: Fruit;
  /** Endless: metres between two feasts (D-253): a stretch with nothing in the way and a winding line of fruit. */
  feastEvery?: number;
  /** How many stumbles end the run. */
  lives: number;
  par: Par;
  /** Endless: the scores for 1, 2 and 3 stars. */
  starsAt?: readonly [number, number, number];
}

export interface Obstacle {
  id: number;
  /** The row it belongs to, and whether it is the row's first (the one that counts the row as passed). */
  row: number;
  lead: boolean;
  kind: ObstacleKind;
  /** The lane at its middle, and how many lanes it lies across (1, or 3 for a long log or bough). */
  lane: number;
  span: 1 | 3;
  /** Its place along the path now and a step ago (only a roller's changes), and how long it is along the path. */
  z: number;
  pz: number;
  depth: number;
  /** A hedgehog: where in its walk it started (0..2, there and back) and how fast it walks (lanes a second). */
  phase: number;
  rate: number;
  /** The runner is past it. */
  passed: boolean;
  /** It was run into (or splashed through): it does nothing more. */
  hit: boolean;
}

export interface Item {
  id: number;
  kind: 'fruit' | 'golden' | 'power';
  power?: PowerKind;
  /** Across the path in lanes, along it in metres, and its height. */
  x: number;
  y: number;
  z: number;
  /** Where it was across and up a step ago (the magnet moves it), for the picture between two steps. */
  px: number;
  py: number;
}

export type Status = 'playing' | 'won' | 'lost';

export interface GameState {
  cfg: GameConfig;
  status: Status;
  cause: CrashCause | null;
  rng: number;
  tick: number;
  timeMs: number;
  /**
   * How fast the world moves: 1, eased down to `SLOW_FACTOR` by slow-motion and back up after it. Everything that
   * moves goes by it, as its words say: the way ahead, the rolling logs and hedgehogs, the runner's own jump and slide
   * (with the way ahead alone slowed, a jump begun at its usual place came down on the log).
   */
  pace: number;
  /** The world's own clock, by which what moves by itself moves: it runs at `pace`. */
  flowMs: number;
  /** How far the runner has come, and metres a second now (slow-motion, a puddle and a stumble included). */
  dist: number;
  speed: number;
  /** The lane asked for, and where the runner is across the path on the way there. */
  lane: number;
  x: number;
  /** Height over the ground and how fast it changes (positive: rising). */
  y: number;
  vy: number;
  /** The slide lasts until then (sim ms; 0 = not sliding), and how low the runner is, 0 upright to 1 flat. */
  slideUntilMs: number;
  duck: number;
  /** A jump asked for in the air, kept for the landing (sim ms it was asked; -1 = none). */
  jumpAskedMs: number;
  /** A slide asked for in the air: the runner drops and slides as it lands. */
  slideOnLand: boolean;
  /** What was asked since the last step, in order. */
  queue: Action[];
  /** When the runner last left the ground, landed and changed lane (sim ms), for the picture. */
  jumpedMs: number;
  landedMs: number;
  turnedMs: number;
  /** Which way the last lane change went. */
  turnDir: -1 | 0 | 1;
  obstacles: Obstacle[];
  items: Item[];
  nextId: number;
  /** Where the next row will lie, how many rows there have been, and the lane the last row's way through used. */
  nextRowZ: number;
  rowCount: number;
  way: number;
  /** For each lane, how many rows in a row have left it unfilled (so no lane stays open for long). */
  open: [number, number, number];
  /** The feast ahead or being run through: from where to where along the path, and whether it has been told of; and where the next is due. */
  feast: { from: number; to: number; on: boolean } | null;
  nextFeastAt: number;
  /** No more rows: the finish is near. */
  spawnDone: boolean;
  /** The place along the path at which the next power-up is due. */
  nextPowerAt: number;
  /** The kinds of power-up still to come before any comes again. */
  powersDue: PowerKind[];
  score: number;
  /** Whole metres already counted into the score. */
  paid: number;
  fruits: number;
  /** Rows passed without touching anything. */
  rows: number;
  /** The last row in which something was touched. */
  hitRow: number;
  /** Lives given by the boost of one more chance (D-174), on top of the run's own. */
  bonusLives: number;
  lives: number;
  stumbles: number;
  powerUpsUsed: number;
  /** Things gathered one after another without a break, and the multiplier that gives (1 = none). */
  streak: number;
  combo: number;
  maxCombo: number;
  comboUntilMs: number;
  /** When each power-up ends (sim ms); 0 = off. */
  power: Record<PowerKind, number>;
  /** When each power-up started (for the HUD rings). */
  powerFrom: Record<PowerKind, number>;
  /** Nothing can hit the runner until then (after a stumble or a broken shield). */
  safeUntilMs: number;
  /** A puddle slows the runner until then. */
  soggyUntilMs: number;
}

export type RunnerEvent =
  | { type: 'item'; golden: boolean; x: number; y: number; z: number; points: number; multiplier: number }
  | { type: 'power'; power: PowerKind; x: number; y: number; z: number }
  | { type: 'powerEnd'; power: PowerKind }
  | { type: 'row' }
  /** The runner comes to a feast. */
  | { type: 'feast' }
  | { type: 'jump' }
  | { type: 'land' }
  | { type: 'slide' }
  | { type: 'lane'; dir: -1 | 1 }
  /** A lane asked for past the path's edge: the runner leans that way and stays. */
  | { type: 'edge'; dir: -1 | 1 }
  | { type: 'splash'; x: number; z: number }
  | { type: 'stumble'; kind: ObstacleKind; x: number; z: number }
  | { type: 'shieldBreak'; x: number; z: number }
  | { type: 'comboEnd' }
  | { type: 'win' }
  | { type: 'lose'; cause: CrashCause };
