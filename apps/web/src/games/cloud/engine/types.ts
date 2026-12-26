/**
 * The Little Cloud („Norișor”, game id `norisor`; D-154): the engine's vocabulary. Pure data, no DOM.
 *
 * Nori, the little cloud, drifts along the sky by himself and sinks, as a cloud heavy with rain does; a puff (one
 * key, one tap) lifts him. The way leads through gates: a tree from below and a bough from above, with the opening
 * between them. One button and its timing are the whole game.
 *
 * The sky is measured in cells: Nori is under a cell across. `x` is a place along the sky; `y` is a height from the
 * top of the sky (0) down to the grass (`SKY`).
 */

import type { Difficulty, Mode, Text } from '../../kit/types';

export type { Difficulty, Locale, Mode, Text } from '../../kit/types';

/** `rain` (D-253): he rains, and is the lighter for it: he sinks slowly, and flowers grow under him, the bigger the lower he flies. */
export type PowerKind = 'shield' | 'magnet' | 'slow' | 'double' | 'rain';
export const ALL_POWERS: readonly PowerKind[] = ['shield', 'magnet', 'slow', 'double', 'rain'];

export type ItemKind = 'drop' | 'golden' | 'power';

export type Goal =
  | { kind: 'distance'; cells: number }
  | { kind: 'drops'; count: number }
  | { kind: 'gates'; count: number }
  | { kind: 'score'; score: number };

export type CrashCause = 'obstacle' | 'time';

/** How the sky is laid out: gates with one opening each, and storm clouds between them. */
export interface Course {
  /** Cells between two gates. */
  gap: number;
  /** How tall a gate's opening is, in cells: from, to. */
  open: readonly [number, number];
  /** How far an opening may stand above or below the last one, as a share of the sky's height (0..1). */
  swing: number;
  /** Chance a small storm cloud hangs between two gates, off the straight way (0..1). */
  storms?: number;
  /** Chance a gate's opening slides up and down (0..1). */
  sliders?: number;
}

/** A level: the sky, its gates and the goal. The gates themselves come from the level's seed. */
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
  /** Cells a second: from `start`, growing by `accel` each second, never past `max`. */
  speed: { start: number; max: number; accel: number };
  course: Course;
  /** Chance each place along the way through holds a raindrop (0..1). */
  drops: number;
  /** Chance a raindrop is a golden one (0..1). */
  goldenChance?: number;
  powerUps?: readonly PowerKind[];
  /** About how many cells of sky between two power-ups. */
  powerEvery?: number;
  /** Stars: ★ finish, ★ gather `drops` (or, on a level whose goal is itself to collect them, where that is 0, finish within `seconds`, D-205), ★ reach `score` without a bump. */
  par: { score: number; drops: number; seconds: number };
}

/** Everything a run needs, built from a level or from an endless difficulty. */
export interface GameConfig {
  mode: Mode;
  levelId: string;
  difficulty?: Difficulty;
  seed: number;
  /** Null in endless: the run lasts until a crash. */
  goal: Goal | null;
  timeLimitMs: number;
  speed: { start: number; max: number; accel: number };
  course: Required<Course>;
  /** Endless: the gap and the openings shrink by this share for every 100 cells flown, down to `gapMin` and `openMin`. */
  tighten: number;
  gapMin: number;
  openMin: number;
  drops: number;
  goldenChance: number;
  powerUps: readonly PowerKind[];
  powerEvery: number;
  par: { score: number; drops: number; seconds: number };
  /** Endless at the classic and turbo pace: the first bump does not count if it comes within so many ms, so a run is not over as it begins. */
  freshMs?: number;
  /** Endless: the scores for 1, 2 and 3 stars. */
  starsAt?: readonly [number, number, number];
}

/** A gate: a bough from above and a tree from below at `x`, open between `lo` and `hi`. */
export interface Gate {
  id: number;
  x: number;
  /** Where the opening's middle rests, and how tall the opening is. */
  mid: number;
  open: number;
  /** A sliding gate: how far its opening swings each way, how fast (radians a second) and where in the swing it started. */
  amp: number;
  rate: number;
  phase: number;
  /** The opening now. */
  lo: number;
  hi: number;
  passed: boolean;
  /** In a run that grew calmer (`ease` in game.ts): its opening as the course had it, and the one it is parting to. */
  /** His rain has come to it. */
  drank?: boolean;
  built?: number;
  wide?: number;
}

/** A small storm cloud hanging in the sky. */
export interface Storm {
  id: number;
  x: number;
  y: number;
  /** Its radius, in cells. */
  r: number;
  passed: boolean;
}

export interface Item {
  id: number;
  kind: ItemKind;
  power?: PowerKind;
  x: number;
  y: number;
  /** Sim time it appeared (for the pop-in). */
  bornMs: number;
}

/** A flower his rain made grow on the grass at `x`: small, middling or big (0 to 2). */
export interface Flower {
  id: number;
  x: number;
  size: 0 | 1 | 2;
  bornMs: number;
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
   * moves goes by it, as its words say: the way ahead, the swaying trees, Nori's climb and fall
   * (eased, so that a flight begun under it is not pulled down when it ends).
   */
  pace: number;
  /** The world's own clock, by which what moves by itself moves: it runs at `pace`. */
  flowMs: number;
  /** Nori's place along the sky, in cells. */
  dist: number;
  /** Cells a second now (slow-motion included). */
  speed: number;
  /** His height from the top of the sky, and how fast it is changing (positive: sinking). */
  y: number;
  vy: number;
  /** A puff asked for and not yet given (the next step gives it). */
  puff: boolean;
  /** When he last puffed (sim ms), for the picture. */
  puffedMs: number;
  /** How many puffs so far. */
  puffs: number;
  gates: Gate[];
  storms: Storm[];
  items: Item[];
  nextId: number;
  /** What his rain has grown, and where the next one comes up. */
  flowers: Flower[];
  nextFlowerX: number;
  /** How light he is: 0 as ever, 1 raining. It comes and goes over a moment. */
  light: number;
  /** Endless: the open sky from `x0` to `x1` where a flock of swallows strews raindrops, its line at `y` as it begins; `on` once they are met. */
  flock: { x0: number; x1: number; y: number; on?: boolean } | null;
  nextFlockAt: number;
  /** Where the next gate will stand, and the last one with its opening's middle. */
  nextGateX: number;
  prevGateX: number;
  prevMid: number;
  /** No more gates: the finish is near. */
  spawnDone: boolean;
  /** Distance at which the next power-up is due. */
  nextPowerAt: number;
  /** The kinds of power-up still to come before any comes again. */
  powersDue: PowerKind[];
  score: number;
  drops: number;
  passed: number;
  /** Shields broken: a clean run keeps it at 0. */
  hurt: number;
  /** Times he touched the grass. */
  bumps: number;
  powerUpsUsed: number;
  /** 0 when no combo is running; otherwise the multiplier of the last raindrop. */
  combo: number;
  maxCombo: number;
  comboUntilMs: number;
  /** When each power-up ends (sim ms); 0 = off. */
  power: Record<PowerKind, number>;
  /** When each power-up started (for the HUD rings). */
  powerFrom: Record<PowerKind, number>;
  /** Nothing can hit him until then (after a shield breaks). */
  safeUntilMs: number;
  /** Crashes still forgiven by the boost of one more chance (D-174): 0, or 1 until it has saved the run. */
  spare: number;
  /** The early bump that does not count (`freshMs`) has not come yet. */
  fresh: boolean;
  /** The help of a level lost before (`ease` in game.ts): 0 none, to 3; how calm its bumps have made the run so far; and the time that calm has lent, which no clock counts. */
  ease: number;
  calm: number;
  lentMs: number;
}

export type CloudEvent =
  | { type: 'drop'; golden: boolean; x: number; y: number; points: number; multiplier: number }
  | { type: 'power'; power: PowerKind; x: number; y: number }
  | { type: 'powerEnd'; power: PowerKind }
  | { type: 'gate'; x: number; y: number; points: number }
  | { type: 'puff'; x: number; y: number }
  | { type: 'grass'; x: number; y: number }
  /** A shield broke, or (`spare`) one more chance forgave the crash (D-174), or (`first` as well) it came so early that it does not count. `calmer`: the run lets go a little from here (`ease` in game.ts). */
  | { type: 'shieldBreak'; x: number; y: number; spare?: boolean; first?: boolean; calmer?: boolean }
  /** His rain made a flower grow. */
  | { type: 'flower'; x: number; size: 0 | 1 | 2; points: number }
  /** The swallows come by. */
  | { type: 'flock'; x: number; y: number }
  | { type: 'comboEnd' }
  | { type: 'crash'; cause: CrashCause; x: number; y: number }
  | { type: 'win' }
  | { type: 'lose'; cause: CrashCause };
