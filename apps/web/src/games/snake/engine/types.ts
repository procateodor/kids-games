/**
 * Snake („Șarpele”, game id `sarpele`): the engine's vocabulary. Pure data, no DOM. A board is a grid of cells
 * addressed by index (`y * w + x`); the snake is a list of cell indices, head first.
 */

import type { Difficulty, GameOutcome, Mode, Text } from '../../kit/types';

/** 0 up, 1 right, 2 down, 3 left (clockwise, so `(d + 2) % 4` is the reverse). */
export type Dir = 0 | 1 | 2 | 3;
export const DX: readonly number[] = [0, 1, 0, -1];
export const DY: readonly number[] = [-1, 0, 1, 0];
export const opposite = (d: Dir): Dir => ((d + 2) % 4) as Dir;

// the words every game shares live in the kit (D-143); from here so the engine's imports stay as they were
export type { Difficulty, Locale, Mode, Text } from '../../kit/types';

/** `ring` (D-253): the snake's way draws a line it can cross; what lies inside a ring it closes is its own. */
export type PowerKind = 'slow' | 'ghost' | 'magnet' | 'shield' | 'shrink' | 'double' | 'ring';
/** Power-ups that last a while (shrink acts at once). */
export type TimedPower = Exclude<PowerKind, 'shrink'>;
export const TIMED_POWERS: readonly TimedPower[] = ['slow', 'ghost', 'magnet', 'shield', 'double', 'ring'];
export const ALL_POWERS: readonly PowerKind[] = ['slow', 'ghost', 'magnet', 'shield', 'shrink', 'double', 'ring'];

export type ItemKind = 'apple' | 'golden' | 'poison' | 'gem' | 'power';

export type Goal =
  | { kind: 'eat'; count: number }
  | { kind: 'length'; length: number }
  | { kind: 'gems' }
  | { kind: 'score'; score: number };

export type CrashCause = 'wall' | 'self' | 'hazard' | 'time';

/** A patroller: a hazard walking a path of axis-aligned waypoints (back and forth, or round a closed loop). */
export interface PatrollerDef {
  path: ReadonlyArray<readonly [number, number]>;
  /** Snake ticks per step: 2 = half the snake's speed. */
  every: number;
  /** Walk the path as a closed loop (last waypoint back to the first) instead of back and forth. */
  loop?: boolean;
}

/**
 * A handcrafted level. The map is rows of characters: `.` floor, `#` wall, `S` the snake's head, `K` a gem, `1`–`9`
 * gems taken in order (only the next one shows), and portal pairs as a lowercase letter and its uppercase twin
 * (`a`/`A`, `b`/`B`, `c`/`C`). The board's edge is a wall unless `wrap` is set.
 */
export interface LevelDef {
  id: string;
  unit: 1 | 2 | 3;
  /** 1..8 within the unit; 8 is the boss. */
  index: number;
  boss?: boolean;
  title: Text;
  /** A line about what is new here, shown before the start. */
  tip?: Text;
  map: readonly string[];
  dir: Dir;
  startLength?: number;
  wrap?: boolean;
  goal: Goal;
  timeLimitSec?: number;
  /** Ms per cell: starts at `startMs`, drops `perLenMs` per segment grown, never below `minMs`. */
  speed: { startMs: number; minMs: number; perLenMs: number };
  /** Apples on the board at once (default 1). */
  apples?: number;
  /** Chance an eaten apple brings a golden one (0..1). */
  goldenChance?: number;
  /** Poison apples on the board at once. */
  poison?: number;
  powerUps?: readonly PowerKind[];
  /** About how often a power-up appears (ms of play). */
  powerEveryMs?: number;
  patrollers?: readonly PatrollerDef[];
  /** Stars: ★ finish, ★★ reach `score`, ★★★ also within `timeSec` without getting hurt. */
  par: { score: number; timeSec: number };
}

/** Everything a run needs, built from a level or from an endless difficulty. */
export interface GameConfig {
  mode: Mode;
  levelId: string;
  difficulty?: Difficulty;
  seed: number;
  /** Two play on this course at once, each a snake of their own: the things come at the same places for both. */
  shared?: boolean;
  w: number;
  h: number;
  wrap: boolean;
  /** 1 = wall. */
  walls: Uint8Array;
  /** The paired cell of a portal, or -1. */
  portal: Int16Array;
  /** Which pair a portal belongs to (0, 1, 2…), or -1; for colours. */
  portalPair: Int8Array;
  spawn: number;
  dir: Dir;
  startLength: number;
  /** Null in endless: the run lasts until a crash. */
  goal: Goal | null;
  gems: number[];
  /** Gems that appear one after another, in this order. */
  gemTrail: number[];
  timeLimitMs: number;
  speed: { startMs: number; minMs: number; perLenMs: number };
  apples: number;
  goldenChance: number;
  poison: number;
  powerUps: readonly PowerKind[];
  powerEveryMs: number;
  /** Patrollers with their paths expanded to every cell they walk. */
  patrollers: Array<{ cells: number[]; every: number; loop: boolean }>;
  par: { score: number; timeSec: number };
  /** Endless: the scores for 1, 2 and 3 stars. */
  starsAt?: readonly [number, number, number];
  /** Cells items never appear on (patroller paths). */
  noSpawn: Uint8Array;
}

export interface Item {
  id: number;
  kind: ItemKind;
  power?: PowerKind;
  /** A trail gem's number (1-based). */
  seq?: number;
  cell: number;
  /** Sim time it appeared (for the pop-in). */
  bornMs: number;
  /** Sim time it goes (golden apples, power-ups) or moves (poison); 0 = stays. */
  expiresMs: number;
  /** An apple of the dance: it goes round with the others, and nothing grows by it. */
  dance?: boolean;
}

export interface Patroller {
  cells: number[];
  /** Index into `cells`. */
  i: number;
  /** +1 or -1 along the path. */
  step: 1 | -1;
  every: number;
  loop: boolean;
  /** Ticks since the last step. */
  wait: number;
  cell: number;
  prevCell: number;
}

export type Status = 'playing' | 'won' | 'lost';

export interface GameState {
  cfg: GameConfig;
  status: Status;
  cause: CrashCause | null;
  /** Where the crash happened (-1 when the head ran off the edge; see `crashX/crashY`). */
  crashCell: number;
  crashX: number;
  crashY: number;
  snake: number[];
  /** The way the head faces: the way it goes, or, held still after a hit, the way it tried to go. */
  dir: Dir;
  /** The way of the last step taken: the neck lies behind it. */
  moved: Dir;
  /** Up to two buffered turns. */
  queue: Dir[];
  pendingGrowth: number;
  items: Item[];
  nextId: number;
  /** How many of each kind have been laid out so far. */
  laid: Partial<Record<ItemKind, number>>;
  patrollers: Patroller[];
  rng: number;
  tick: number;
  timeMs: number;
  /** The current ms per cell (slow-mo included): the loop's fixed step. */
  stepMs: number;
  score: number;
  foodEaten: number;
  gemsTotal: number;
  gemsTaken: number;
  /** The next gem of the trail to show. */
  trailNext: number;
  maxLength: number;
  /** Shield breaks and poison eaten: a clean run keeps it at 0. */
  hurt: number;
  powerUpsUsed: number;
  /** 0 when no combo is running; otherwise the multiplier of the next bite is `min(5, combo + 1)`. */
  combo: number;
  /** The longest combo of the run, for the quests. */
  maxCombo: number;
  comboUntilMs: number;
  /** When each timed power-up ends (sim ms); 0 = off. */
  power: Record<TimedPower, number>;
  /** When each timed power-up started (for the HUD rings). */
  powerFrom: Record<TimedPower, number>;
  graceUsed: boolean;
  /** The last tick held still (grace or a shield break) instead of moving. */
  held: boolean;
  /** Until when a snake still facing what it hit waits for a turn, after a hit that was forgiven. */
  restUntilMs: number;
  nextPowerMs: number;
  /** The cells the head has been on since the ring's power began, or since the last ring was closed; empty without it. */
  trail: number[];
  /** Endless: the apples' dance on the board, the cells they go round; and after how many bites the next one comes. */
  dance: { cells: number[]; until: number } | null;
  nextDance: number;
  /** The snake may go across itself until then: the apples danced a moment ago. */
  freeUntilMs: number;
  /** The kinds of power-up still to come before any comes again. */
  powersDue: PowerKind[];
  /** Crashes still forgiven by the boost of one more chance (D-174): 0, or 1 until it has saved the run. */
  spare: number;
}

export type SnakeEvent =
  | { type: 'eat'; item: 'apple' | 'golden' | 'gem'; cell: number; points: number; multiplier: number }
  | { type: 'poison'; cell: number; points: number; cut: number }
  | { type: 'power'; power: PowerKind; cell: number }
  | { type: 'shrink'; cut: number }
  /** A ring closed: the line it was drawn with, and the cells inside. */
  | { type: 'ring'; loop: number[]; cells: number[]; points: number }
  /** Six apples come and dance in a round. */
  | { type: 'dance'; cells: number[] }
  | { type: 'powerEnd'; power: TimedPower }
  /** A shield broke, or (`spare`) one more chance forgave the crash (D-174). */
  | { type: 'shieldBreak'; cell: number; spare?: boolean }
  | { type: 'grace' }
  | { type: 'portal'; from: number; to: number }
  | { type: 'wrap' }
  | { type: 'spawn'; item: Item }
  | { type: 'expire'; item: Item }
  | { type: 'comboEnd' }
  | { type: 'crash'; cause: CrashCause; cell: number }
  | { type: 'win' }
  | { type: 'lose'; cause: CrashCause };

/** What a finished run reports to the caller: the shared outcome (kit/types.ts), with Snake's counters always filled. */
export interface SnakeOutcome extends GameOutcome {
  foodEaten: number;
  maxLength: number;
  powerUpsUsed: number;
  /** What ended a lost run. */
  cause?: CrashCause;
}
