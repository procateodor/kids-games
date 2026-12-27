/**
 * The Jet Car („Bolidul”, game id `bolidul`; D-153): the engine's vocabulary. Pure data, no DOM.
 *
 * A car with two thrusters, one on each side at the back, drives along a road by itself; the thrusters steer it. The
 * catch is the rocket's (D-145): each thruster pushes its own side of the car forward, so the left one turns the car's
 * nose to the right and the right one to the left, and the car goes where its nose points. A thruster held keeps
 * turning it (D-154), so driving is the balance of the two: a touch of one to turn in, a touch of the other to
 * straighten. Both together push the car on, faster, without turning it; with none it straightens, slowly.
 *
 * The road is measured in cells: the car is about three quarters of a cell wide. `x` is a place along the road, `y` a
 * place across it, from 0 at one kerb to the road's `width` at the other.
 */

import type { Difficulty, Mode, Text } from '../../kit/types';

export type { Difficulty, Locale, Mode, Text } from '../../kit/types';

/** `jelly` (D-253): barriers and rocks are jelly for a while: driving into them is fun, and worth points. */
export type PowerKind = 'shield' | 'magnet' | 'slow' | 'double' | 'jelly';
export const ALL_POWERS: readonly PowerKind[] = ['shield', 'magnet', 'slow', 'double', 'jelly'];

/** A `star` is painted on the star road. */
export type ItemKind = 'berry' | 'golden' | 'power' | 'star';

export type Goal =
  | { kind: 'distance'; cells: number }
  | { kind: 'berries'; count: number }
  | { kind: 'gates'; count: number }
  | { kind: 'score'; score: number };

export type CrashCause = 'obstacle' | 'time';

/** How the obstacles are laid out: gates across the road, each with one opening, and rocks between them. */
export interface Course {
  /** Cells between two gates. */
  gap: number;
  /** How wide a gate's opening is, in cells: from, to. */
  open: readonly [number, number];
  /** How far an opening may stand from the last one, as a share of the road's width (0..1). */
  swing: number;
  /** Chance a rock lies between two gates, off the straight way (0..1). */
  rocks?: number;
  /** Chance a gate's opening slides from side to side (0..1). */
  sliders?: number;
}

/** A level: the road, its obstacles and the goal. The gates themselves come from the level's seed. */
export interface LevelDef {
  id: string;
  unit: 1 | 2 | 3;
  /** 1..8 within the unit; 8 is the boss. */
  index: number;
  boss?: boolean;
  title: Text;
  /** A line about what is new here, shown before the start. */
  tip?: Text;
  /** The road's width in cells. */
  width: number;
  goal: Goal;
  timeLimitSec?: number;
  /** Cells a second: from `start`, growing by `accel` each second, never past `max`. */
  speed: { start: number; max: number; accel: number };
  course: Course;
  /** Chance each place along the way through holds a strawberry (0..1). */
  berries: number;
  /** Chance a strawberry is a golden one (0..1). */
  goldenChance?: number;
  powerUps?: readonly PowerKind[];
  /** About how many cells of driving between two power-ups. */
  powerEvery?: number;
  /** Stars: ★ finish, ★ gather `berries` (or, on a level whose goal is itself to collect them, where that is 0, finish within `seconds`, D-205), ★ reach `score` without a bump. */
  par: { score: number; berries: number; seconds: number };
}

/** Everything a run needs, built from a level or from an endless difficulty. */
export interface GameConfig {
  mode: Mode;
  levelId: string;
  difficulty?: Difficulty;
  seed: number;
  width: number;
  /** Null in endless: the run lasts until a crash. */
  goal: Goal | null;
  timeLimitMs: number;
  speed: { start: number; max: number; accel: number };
  course: Required<Course>;
  /** Endless: the gap and the openings shrink by this share for every 100 cells driven, down to `gapMin` and `openMin`. */
  tighten: number;
  gapMin: number;
  openMin: number;
  berries: number;
  goldenChance: number;
  powerUps: readonly PowerKind[];
  powerEvery: number;
  par: { score: number; berries: number; seconds: number };
  /** Endless at the classic and turbo pace: the first bump does not count if it comes within so many ms, so a run is not over as it begins. */
  freshMs?: number;
  /** Endless: the scores for 1, 2 and 3 stars. */
  starsAt?: readonly [number, number, number];
  /** Two drive this road at once (screens/Duo/both): what stands on it goes by the place alone, not by how each of them got there. */
  shared?: boolean;
}

/** A gate: a barrier across the road at `x`, open between `lo` and `hi`. */
export interface Gate {
  id: number;
  x: number;
  /** Where the opening's middle rests, and how wide the opening is. */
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
  /** In a run that grew calmer (`ease` in game.ts): its opening as the course had it, the one it is parting to, and whether it shuts the middle of the road. */
  built?: number;
  wide?: number;
  shut?: boolean;
  /** Where across the road the car went through it as jelly. */
  hole?: number;
}

/** A rock lying on the road. */
export interface Rock {
  id: number;
  x: number;
  y: number;
  /** Its radius, in cells. */
  r: number;
  passed: boolean;
  /** The car went through it as jelly. */
  burst?: boolean;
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
   * moves goes by it, as its words say: the road, the sliding gates and the car's own turns
   * (with the road alone slowed a tap turned the car nearly twice as far to the metre, and slow-motion was the harder drive).
   */
  pace: number;
  /** The world's own clock, by which what moves by itself moves: it runs at `pace`. */
  flowMs: number;
  /** The car's place along the road, in cells. */
  dist: number;
  /** Where the road's own pace has come to, for two on one road (`shared`). */
  par: number;
  /** Cells a second now (slow-motion and the push of both thrusters included). */
  speed: number;
  /** The car's place across the road, and how fast it is moving across (cells a second). */
  y: number;
  vy: number;
  /** Where its nose points, in radians from straight along the road (positive: towards the far kerb, its right), and how fast that is turning. */
  a: number;
  w: number;
  /** Which thrusters are firing. */
  left: boolean;
  right: boolean;
  gates: Gate[];
  rocks: Rock[];
  items: Item[];
  nextId: number;
  /** Endless: the star road, from `x0` to `x1` with its middle at `y` as it begins, `on` once the car is there; and where the next one is laid. */
  starRoad: { x0: number; x1: number; y: number; on?: boolean } | null;
  nextStarsAt: number;
  /** Where the next gate will stand, and the last one with its opening's middle. */
  nextGateX: number;
  prevGateX: number;
  prevMid: number;
  /** Whether the last gate let the middle of the road through, and to which side the next one that must not will stand. */
  middleOpen: boolean;
  asideTo: 1 | -1;
  /** No more gates: the finish is near. */
  spawnDone: boolean;
  /** Driving distance at which the next power-up is due. */
  nextPowerAt: number;
  /** The kinds of power-up still to come before any comes again. */
  powersDue: PowerKind[];
  score: number;
  berries: number;
  passed: number;
  /** Shields broken: a clean run keeps it at 0. */
  hurt: number;
  /** Times the car met a kerb. */
  kerbs: number;
  powerUpsUsed: number;
  /** 0 when no combo is running; otherwise the multiplier of the last strawberry. */
  combo: number;
  maxCombo: number;
  comboUntilMs: number;
  /** When each power-up ends (sim ms); 0 = off. */
  power: Record<PowerKind, number>;
  /** When each power-up started (for the HUD rings). */
  powerFrom: Record<PowerKind, number>;
  /** Nothing can hit the car until then (after a shield breaks). */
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

export type JetEvent =
  | { type: 'berry'; golden: boolean; x: number; y: number; points: number; multiplier: number }
  | { type: 'power'; power: PowerKind; x: number; y: number }
  | { type: 'powerEnd'; power: PowerKind }
  | { type: 'gate'; x: number; y: number; points: number }
  | { type: 'kerb'; x: number; y: number }
  /** A shield broke, or (`spare`) one more chance forgave the crash (D-174), or (`first` as well) it came so early that it does not count. `calmer`: the run lets go a little from here (`ease` in game.ts). */
  | { type: 'shieldBreak'; x: number; y: number; spare?: boolean; first?: boolean; calmer?: boolean }
  /** Through a barrier or a rock of jelly. */
  | { type: 'splash'; x: number; y: number; points: number; multiplier: number }
  /** The star road begins; a star of it was driven over. */
  | { type: 'starRoad' }
  | { type: 'star'; x: number; y: number; points: number; multiplier: number }
  | { type: 'comboEnd' }
  | { type: 'crash'; cause: CrashCause; x: number; y: number }
  | { type: 'win' }
  | { type: 'lose'; cause: CrashCause };
