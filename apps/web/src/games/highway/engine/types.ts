/**
 * The Highway („Autostrada”, game id `autostrada`): the engine's vocabulary. Pure data, no DOM.
 *
 * The road runs left to right and is measured in cells: one cell is a lane's width. Lanes are numbered from the top
 * (0). The player's car drives at `speed` cells a second; every other vehicle drives the same way at a fixed share of
 * that speed (`ratio`), so the traffic keeps its formation and the player closes on it at `speed × (1 − ratio)`.
 */

import type { Difficulty, Mode, Text } from '../../kit/types';

export type { Difficulty, Locale, Mode, Text } from '../../kit/types';

export type PowerKind = 'shield' | 'magnet' | 'slow' | 'double' | 'siren';
export const ALL_POWERS: readonly PowerKind[] = ['shield', 'magnet', 'slow', 'double', 'siren'];

export type ItemKind = 'carrot' | 'golden' | 'power';
/** A mover changes lane once, a little ahead of the player, with its indicator on first. */
export type VehicleKind = 'car' | 'truck' | 'mover';

export type Goal =
  | { kind: 'distance'; cells: number }
  | { kind: 'carrots'; count: number }
  | { kind: 'pass'; count: number }
  | { kind: 'score'; score: number };

export type CrashCause = 'traffic' | 'time';

/** How the traffic is laid out: waves of vehicles across the lanes, one lane always left open. */
export interface Traffic {
  /** Cells between two waves. */
  gap: number;
  /** Vehicles in a wave: from, to (never more than the lanes less one). */
  block: readonly [number, number];
  /** Chance a vehicle is a truck (0..1). */
  trucks?: number;
  /** Chance a car changes lane as the player comes up (0..1). */
  movers?: number;
}

/** A level: the road, the traffic and the goal. The waves themselves come from the level's seed. */
export interface LevelDef {
  id: string;
  unit: 1 | 2 | 3;
  /** 1..8 within the unit; 8 is the boss. */
  index: number;
  boss?: boolean;
  title: Text;
  /** A line about what is new here, shown before the start. */
  tip?: Text;
  lanes: 3 | 4 | 5;
  goal: Goal;
  timeLimitSec?: number;
  /** Cells a second: from `start`, growing by `accel` each second, never past `max`. */
  speed: { start: number; max: number; accel: number };
  traffic: Traffic;
  /** Chance each place along the open way holds a carrot (0..1). */
  carrots: number;
  /** Chance a carrot is a golden one (0..1). */
  goldenChance?: number;
  powerUps?: readonly PowerKind[];
  /** About how many cells of driving between two power-ups. */
  powerEvery?: number;
  /** Stars: ★ finish, ★ gather `carrots` (or, on a level whose goal is itself to collect them, where that is 0, finish within `seconds`, D-205), ★ reach `score` without a bump. */
  par: { score: number; carrots: number; seconds: number };
}

/** Everything a run needs, built from a level or from an endless difficulty. */
export interface GameConfig {
  mode: Mode;
  levelId: string;
  difficulty?: Difficulty;
  seed: number;
  lanes: number;
  /** Null in endless: the run lasts until a crash. */
  goal: Goal | null;
  timeLimitMs: number;
  speed: { start: number; max: number; accel: number };
  /** The traffic's speed as a share of the player's. */
  ratio: number;
  traffic: Required<Traffic>;
  /** Endless: the gap shrinks by this share for every 100 cells driven, down to `gapMin`. */
  tighten: number;
  gapMin: number;
  carrots: number;
  goldenChance: number;
  powerUps: readonly PowerKind[];
  powerEvery: number;
  par: { score: number; carrots: number; seconds: number };
  /** Endless: the scores for 1, 2 and 3 stars. */
  starsAt?: readonly [number, number, number];
  /** Endless: about how many cells between two visits of the carrot truck (D-253). */
  visitEvery?: number;
}

export interface Vehicle {
  id: number;
  kind: VehicleKind;
  /** Its middle along the road. */
  x: number;
  /** Its lane as a number that moves while a mover changes lane. */
  y: number;
  len: number;
  /** Which of the traffic's colours it wears (the renderer's choice of paint). */
  paint: number;
  /** A mover's lane to come, or -1. */
  to: number;
  /** -1, 0 or 1 while a mover is changing lane. */
  vy: number;
  passed: boolean;
  /** Where it has gone, or is going, to make way for the siren: a lane, or the grass beside the road. Passing it is worth more. */
  aside?: number;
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

/**
 * A friend's truck that comes by in a long run (D-253): the road empties, it drives ahead from lane to lane and carrots
 * roll off it. It cannot be run into, and nothing is lost by not following it.
 */
export interface Visit {
  /** `soon`: the last cars are still being passed; `here`: it drives ahead; `off`: it speeds away. */
  phase: 'soon' | 'here' | 'off';
  /** How far ahead of the player its middle is, and its lane as a number that moves. */
  ahead: number;
  y: number;
  lane: number;
  /** Carrots still to come, and when the next one falls. */
  left: number;
  nextMs: number;
}

export type Status = 'playing' | 'won' | 'lost';

export interface GameState {
  cfg: GameConfig;
  status: Status;
  cause: CrashCause | null;
  /** The vehicle the player ran into, or -1. */
  crashId: number;
  rng: number;
  tick: number;
  timeMs: number;
  /**
   * How fast the world moves: 1, eased down to `SLOW_FACTOR` by slow-motion and back up after it. Everything that
   * moves goes by it, as its words say: the road, the traffic and the cars that change lane
   * (so a crossing car is met where it always is, with longer to see it).
   */
  pace: number;
  /** The player's place along the road, in cells. */
  dist: number;
  /** Cells a second now (slow-motion included). */
  speed: number;
  /** The lane the player is heading for. */
  lane: number;
  /** Where the car is between lanes. */
  y: number;
  /** -1, 0 or 1: which way the car is moving across. */
  vy: number;
  vehicles: Vehicle[];
  items: Item[];
  nextId: number;
  /** Where the next wave will stand, and the last one (both travel with the traffic). */
  nextWaveX: number;
  prevWaveX: number;
  /** The lane the last wave left open. */
  freeLane: number;
  /** No more waves: the finish is near. */
  spawnDone: boolean;
  /** Driving distance at which the next power-up is due. */
  nextPowerAt: number;
  /** The kinds of power-up still to come before any comes again. */
  powersDue: PowerKind[];
  score: number;
  carrots: number;
  passed: number;
  /** Shields broken: a clean run keeps it at 0. */
  hurt: number;
  powerUpsUsed: number;
  /** 0 when no combo is running; otherwise the multiplier of the last carrot. */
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
  /** The carrot truck, while it is about, and the distance at which it comes next. */
  visit: Visit | null;
  nextVisitAt: number;
}

export type HighwayEvent =
  | { type: 'carrot'; golden: boolean; x: number; y: number; points: number; multiplier: number }
  | { type: 'power'; power: PowerKind; x: number; y: number }
  | { type: 'powerEnd'; power: PowerKind }
  | { type: 'pass'; x: number; y: number; points: number }
  /** Cars ahead begin to make way for the siren. */
  | { type: 'way'; x: number; y: number }
  /** The carrot truck has come. */
  | { type: 'visit' }
  /** A shield broke, or (`spare`) one more chance forgave the crash. */
  | { type: 'shieldBreak'; x: number; y: number; spare?: boolean }
  | { type: 'comboEnd' }
  | { type: 'crash'; cause: CrashCause; x: number; y: number }
  | { type: 'win' }
  | { type: 'lose'; cause: CrashCause };
