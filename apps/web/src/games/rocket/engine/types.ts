/**
 * The Rocket („Racheta”, game id `racheta`): the engine's vocabulary. Pure data, no DOM.
 *
 * The sky is measured in cells and is `WORLD_H` cells tall: y = 0 is its top, y = WORLD_H the grass. The course runs
 * left to right. The rocket has two thrusters, each fired on its own: the left one alone leans it to the right and
 * pushes it right, the right one alone the other way, both together push straight up.
 */

import type { Difficulty, Mode, Text } from '../../kit/types';

export type { Difficulty, Locale, Mode, Text } from '../../kit/types';

/** `lantern` (D-253): burrs and buds open into flowers in its light, so what was kept clear of is now gone after. */
export type PowerKind = 'shield' | 'magnet' | 'double' | 'lantern';
export const ALL_POWERS: readonly PowerKind[] = ['shield', 'magnet', 'double', 'lantern'];

export type Goal =
  /** Fly `cells` along the course and land on the pad at its end. */
  | { kind: 'pad'; cells: number }
  | { kind: 'fireflies'; count: number }
  | { kind: 'rings'; count: number }
  | { kind: 'score'; score: number };

/** What ends a lost flight: a thistle burr, or the clock. Rocks only bounce the rocket. */
export type CrashCause = 'burr' | 'time';

/**
 * How a gate is built. `floor`: a rock standing on the grass, the way is over it. `both`: a rock from above and one
 * from below, the way is between them. `float`: a rock hanging in the air, with the way beside it.
 */
export type GateShape = 'floor' | 'both' | 'float';

/** How the course is laid out: gates every `gap` cells, and what lies in the stretch between two of them. */
export interface Course {
  /** Cells between two gates. */
  gap: number;
  /** How tall a gate's opening is, in cells. */
  open: number;
  /** The shapes a gate is drawn from (repeat one to make it likelier). */
  shapes: readonly GateShape[];
  /** Fireflies in a stretch: the whole part always, the rest as a chance of one more. */
  fireflies: number;
  /** Chance a stretch holds a ring to fly through (0..1). */
  rings?: number;
  /** Burrs in a stretch: the whole part always, the rest as a chance of one more. */
  burrs?: number;
  /** Chance a burr bobs up and down (0..1). */
  movers?: number;
  /** Chance a stretch holds a current of air, up or down (0..1). */
  wind?: number;
}

/** A level: the course and the goal. The gates themselves come from the level's seed. */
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
  course: Course;
  powerUps?: readonly PowerKind[];
  /** About how many cells of flight between two power-ups. */
  powerEvery?: number;
  /** Stars: ★ finish, ★ gather `fireflies` (or, on a level whose goal is itself to collect them, where that is 0, finish within `seconds`, D-205), ★ no hard knock on the way. */
  par: { fireflies: number; seconds: number };
}

/** Everything a flight needs, built from a level or from an endless difficulty. */
export interface GameConfig {
  mode: Mode;
  levelId: string;
  difficulty?: Difficulty;
  seed: number;
  /** Null in endless: the flight lasts until a burr. */
  goal: Goal | null;
  timeLimitMs: number;
  course: Required<Course>;
  /** Endless: the openings shrink by this share for every 100 cells flown, down to `openMin`. */
  tighten: number;
  openMin: number;
  /** Endless: burrs added to a stretch for every 100 cells flown (never more than two in all). */
  thicken: number;
  powerUps: readonly PowerKind[];
  powerEvery: number;
  par: { fireflies: number; seconds: number };
  /** Endless: the scores for 1, 2 and 3 stars. */
  starsAt?: readonly [number, number, number];
}

/** A rock: a box in the sky. `rooted` says which of its ends is fixed (the grass, the sky's top) or neither. */
export interface Rock {
  id: number;
  rooted: 'floor' | 'roof' | 'none';
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** A thistle burr: round, and the one thing that ends a flight. A mover bobs `amp` cells about `cy`. */
export interface Burr {
  id: number;
  x: number;
  cy: number;
  amp: number;
  /** Radians at time 0, and radians a second. */
  phase: number;
  rate: number;
}

/** A current of air across a stretch: it pushes up (negative) or down (positive), in cells a second squared. */
export interface Wind {
  id: number;
  x0: number;
  x1: number;
  ay: number;
}

export interface Item {
  id: number;
  /** A `star` falls from the sky in a long flight. */
  kind: 'firefly' | 'power' | 'star';
  power?: PowerKind;
  x: number;
  y: number;
  /** Sim time it appeared (for the pop-in). */
  bornMs: number;
}

/** A bud that comes up beside the way when the lantern is taken, or a burr its light has opened: harmless, and a flower once open. */
export interface Bloom {
  id: number;
  x: number;
  y: number;
  bornMs: number;
  /** When it opened (sim ms); 0 = a bud still. */
  openMs: number;
}
/** A ring to fly through: it counts when the rocket crosses its line inside it. */
export interface Ring {
  id: number;
  x: number;
  y: number;
  /** 0 until the rocket reaches its line; then 1 flown through, -1 missed. */
  state: -1 | 0 | 1;
}

/** The landing pad at the end of a course: a table `half` cells to each side of `x`, its top at `top`. */
export interface Pad {
  x: number;
  top: number;
  half: number;
}

export interface Point { x: number; y: number }

/** The rocket as the flight model moves it. */
export interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Radians from upright; positive leans to the right. */
  tilt: number;
  /** How fast it is turning, radians a second. */
  w: number;
}

export type Status = 'playing' | 'won' | 'lost';

export interface GameState extends Body {
  cfg: GameConfig;
  status: Status;
  cause: CrashCause | null;
  /** The burr the rocket met, or -1. */
  crashId: number;
  rng: number;
  tick: number;
  timeMs: number;
  /** The thrusters now firing. */
  left: boolean;
  right: boolean;
  /** The furthest the rocket has been along the course; it cannot fly far back from there. */
  far: number;
  /** Resting on the grass or the pad. */
  grounded: boolean;
  rocks: Rock[];
  burrs: Burr[];
  winds: Wind[];
  items: Item[];
  rings: Ring[];
  blooms: Bloom[];
  /** Endless: how far along the stars fall next, how many are still to fall, when the next one does, and their own dice (the course is the same whenever they come). */
  nextStarsAt: number;
  starsLeft: number;
  nextStarMs: number;
  starDice: { rng: number };
  pad: Pad | null;
  /** The clear way through the course, as a line of points: the fireflies lie along it, and the autopilot flies it. */
  guide: Point[];
  nextId: number;
  /** Where the next gate will stand, and where the last one's opening was. */
  nextGateX: number;
  prevGate: Point;
  /** No more gates: the pad is near. */
  spawnDone: boolean;
  /** Flight distance at which the next power-up is due. */
  nextPowerAt: number;
  /** The kinds of power-up still to come before any comes again. */
  powersDue: PowerKind[];
  score: number;
  fireflies: number;
  ringsDone: number;
  /** Whole cells flown and scored so far. */
  metres: number;
  /** Hard knocks against a rock or the pad: a clean flight keeps it at 0. */
  bumps: number;
  bumpAtMs: number;
  /** Shields broken. */
  hurt: number;
  /** The landing was a gentle one. */
  softLanding: boolean;
  powerUpsUsed: number;
  /** 0 when no combo is running; otherwise the multiplier of the last catch. */
  combo: number;
  maxCombo: number;
  comboUntilMs: number;
  /** When each power-up ends (sim ms); 0 = off. */
  power: Record<PowerKind, number>;
  /** When each power-up started (for the HUD rings). */
  powerFrom: Record<PowerKind, number>;
  /** No burr can hurt the rocket until then (after a shield breaks). */
  safeUntilMs: number;
  /** The latest its safety lasts, however long it stays in what it was let through. */
  clearByMs: number;
  /** Crashes still forgiven by the boost of one more chance (D-174): 0, or 1 until it has saved the run. */
  spare: number;
}

export type RocketEvent =
  | { type: 'firefly'; x: number; y: number; points: number; multiplier: number }
  | { type: 'ring'; x: number; y: number; points: number; multiplier: number }
  | { type: 'ringMiss'; x: number; y: number }
  | { type: 'power'; power: PowerKind; x: number; y: number }
  | { type: 'powerEnd'; power: PowerKind }
  /** A bud or a burr opened in the lantern's light. */
  | { type: 'bloom'; x: number; y: number; points: number; multiplier: number }
  /** Stars begin to fall; one was caught. */
  | { type: 'starfall' }
  | { type: 'star'; x: number; y: number; points: number; multiplier: number }
  | { type: 'bump'; x: number; y: number; speed: number }
  /** A shield broke, or (`spare`) one more chance forgave the crash (D-174). */
  | { type: 'shieldBreak'; x: number; y: number; spare?: boolean }
  | { type: 'comboEnd' }
  | { type: 'land'; soft: boolean; x: number; y: number; points: number }
  | { type: 'crash'; cause: CrashCause; x: number; y: number }
  | { type: 'win' }
  | { type: 'lose'; cause: CrashCause };
