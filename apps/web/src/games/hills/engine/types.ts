/**
 * The Hills („Dealuri”, game id `dealuri`): the engine's vocabulary. Pure data, no DOM.
 *
 * The land is measured in cells and runs left to right; y grows downwards, so a hill's top has a smaller y than its
 * foot. Țup's car is one body on two sprung wheels. It has two pedals: the gas drives it forward and, in the air,
 * lifts its nose; the brake stops it, then backs it up, and in the air drops its nose.
 */

import type { Difficulty, Mode, Text } from '../../kit/types';

export type { Difficulty, Locale, Mode, Text } from '../../kit/types';

/** `balloon` (D-253): three balloons lift the car over the hills; the gas takes it higher, the brake lower. */
export type PowerKind = 'shield' | 'magnet' | 'double' | 'balloon';
export const ALL_POWERS: readonly PowerKind[] = ['shield', 'magnet', 'double', 'balloon'];

export type Goal =
  /** Drive to the finish line, `cells` along the course. */
  | { kind: 'flag'; cells: number }
  | { kind: 'acorns'; count: number }
  /** Land `count` jumps on the wheels. */
  | { kind: 'jumps'; count: number }
  | { kind: 'score'; score: number };

/** What ends a lost drive: the car on its roof, or the clock. */
export type CrashCause = 'flip' | 'time';

/**
 * What a stretch of land is shaped like. `hill` and `dip` come back to the height they left; `rise` and `fall` end
 * higher or lower; `bumps` is a washboard; `logs` are a few logs across the way; `ramp` is a kicker with a drop behind
 * it, so the car jumps.
 */
export type Shape = 'hill' | 'dip' | 'rise' | 'fall' | 'bumps' | 'logs' | 'ramp';

/** How the land is laid out: one shape after another, with a flat run before each. */
export interface Course {
  /** The shapes a stretch is drawn from (repeat one to make it likelier). */
  shapes: readonly Shape[];
  /** How tall the shapes are: 1 is gentle, 1.6 is a mountain. */
  size: number;
  /** Acorns in a stretch: the whole part always, the rest as a chance of one more. */
  acorns: number;
  /** Chance the flat run before a shape is mud, which slows the car (0..1). */
  mud?: number;
  /** Chance the flat run before a shape ends in a strip of arrows that push the car on (0..1). */
  boost?: number;
}

/** A level: the course and the goal. The land itself comes from the level's seed. */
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
  /** About how many cells of driving between two power-ups. */
  powerEvery?: number;
  /** Stars: ★ finish, ★ make `score` points (acorns one after another; where that is 0, never turn over), ★ finish within `seconds`. */
  par: { score: number; seconds: number };
}

/** Everything a drive needs, built from a level or from an endless difficulty. */
export interface GameConfig {
  mode: Mode;
  levelId: string;
  difficulty?: Difficulty;
  seed: number;
  /** Null in endless: the drive lasts until the car turns over. */
  goal: Goal | null;
  timeLimitMs: number;
  course: Required<Course>;
  /** Endless: the shapes grow by this much for every 100 cells driven, up to `sizeMax`. */
  grow: number;
  /** Endless: from `from` cells on, over the next `over`, the shapes come closer and closer together (never on a calm run). */
  close?: { from: number; over: number };
  /** A calm run: as on a level, the car's nose comes down at a hill every time the pedal is let go. */
  patient?: true;
  sizeMax: number;
  powerUps: readonly PowerKind[];
  powerEvery: number;
  par: { score: number; seconds: number };
  /** The springs can be wound here (D-285): from the drive that is about jumps on, and in endless. */
  springs?: true;
  /** Endless: the scores for 1, 2 and 3 stars. */
  starsAt?: readonly [number, number, number];
}

/** A strip of the surface that is not plain grass. */
export interface Patch {
  id: number;
  kind: 'mud' | 'boost';
  x0: number;
  x1: number;
}

/** A log across the way: the land has a hump there, and the picture a log. */
export interface Log {
  id: number;
  x: number;
  /** Half its width, and how far it stands out of the ground. */
  half: number;
  tall: number;
}

/**
 * The land: its surface as heights every `DX` cells, from `x0` on (the part far behind is dropped in endless), and
 * what lies on it.
 */
export interface Land {
  x0: number;
  ys: number[];
  patches: Patch[];
}

export interface Item {
  id: number;
  kind: 'acorn' | 'power';
  power?: PowerKind;
  x: number;
  y: number;
  /** Sim time it appeared (for the pop-in). */
  bornMs: number;
  /** An acorn hung up high, for a leap (D-285), more than the drive needs: 1 for any, 2 on a cloud, for one of two turns. */
  high?: 1 | 2;
  /** The golden one, in the middle of a cloud's row. */
  golden?: true;
}

/** The car as the driving model moves it. */
export interface Body {
  /** The middle of its body. */
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Radians from level, clockwise on the screen: a negative angle is nose up. */
  a: number;
  /** Radians a second. */
  w: number;
  /** How far each spring is pushed in: the rear wheel's, the front wheel's. */
  c0: number;
  c1: number;
  /** Which wheels stand on the land, whether the body itself touches it, and whether its roof does. */
  g0: boolean;
  g1: boolean;
  hull: boolean;
  roof: boolean;
  /** The hardest knock of the last step: the speed something met the land at. */
  hit: number;
  /** How much steadier the car stands: 0 (or none) as it is, up to 3 after a level was lost again and again. */
  calm?: number;
  /** Balloons carry it (D-253): 1 as high as they go, less as they let it down, 0 (or none) not at all. */
  lift?: number;
  /** Its wound springs have thrown it up (D-285): until it is down it holds itself to the land's lie, whatever the pedals do. */
  leap?: boolean;
  /** It stands on its tail or its nose, past the point where its own weight would bring it back. */
  reared?: boolean;
  /** Its nose has come down by itself here often enough: this time it goes over (endless only). */
  spent?: boolean;
}

export type Status = 'playing' | 'won' | 'lost';

export interface GameState extends Body {
  cfg: GameConfig;
  status: Status;
  cause: CrashCause | null;
  rng: number;
  tick: number;
  timeMs: number;
  /** The pedal held now: 1 the gas, -1 the brake, 0 neither. */
  pedal: -1 | 0 | 1;
  /** The furthest the car has been along the course. */
  far: number;
  land: Land;
  logs: Log[];
  items: Item[];
  /** The finish line, once it is laid. */
  finish: { x: number; y: number } | null;
  /** Endless: the last summit laid (`done` once the car has passed its flag), how many there are, and where the next is due. */
  summit: { x: number; y: number; n: number; done?: boolean } | null;
  summits: number;
  nextSummitAt: number;
  /** Endless: the rainbow hill laid last (`on` once the car has come to it), and where the next is due. */
  rainbow: { x0: number; x1: number; on?: boolean } | null;
  nextRainbowAt: number;
  /** Under the balloons: where the next acorn hangs in the air, and where the last one may. */
  sky: { next: number; to: number } | null;
  nextId: number;
  /** The land's height where the next stretch starts. */
  base: number;
  /** No more shapes: the finish is near. */
  spawnDone: boolean;
  /** Driving distance at which the next power-up is due. */
  nextPowerAt: number;
  /** The kinds of power-up still to come before any comes again. */
  powersDue: PowerKind[];
  score: number;
  acorns: number;
  jumps: number;
  /** Whole cells driven and scored so far. */
  metres: number;
  /** When the last knock was told (sim ms). */
  thudAtMs: number;
  /** How long the car has been in the air, all wheels and body (ms); 0 on the ground. */
  airMs: number;
  /** How long it has lain on its roof, and how long it has been stuck with no wheel down (ms). */
  roofMs: number;
  stuckMs: number;
  reared: boolean;
  spent: boolean;
  /** How often its nose has come down again at this hill, and the furthest place it had been when it last did. */
  saves: number;
  savedFar: number;
  /** Times a shield put the car back on its wheels. */
  hurt: number;
  powerUpsUsed: number;
  /** 0 when no combo is running; otherwise the multiplier of the last catch. */
  combo: number;
  maxCombo: number;
  comboUntilMs: number;
  /** When each power-up ends (sim ms); 0 = off. */
  power: Record<PowerKind, number>;
  /** When each power-up started (for the HUD rings). */
  powerFrom: Record<PowerKind, number>;
  /** The car cannot be lost on its roof until then (after a shield rights it). */
  safeUntilMs: number;
  /** The car stands firmer until then: the balloons have just set it down. */
  steadyUntilMs: number;
  /** How far the springs are wound (0 to 2): each jump of the child's own that comes down on both wheels winds them a turn. */
  wound: number;
  /** The key of the springs has been pressed: they let go as soon as a wheel is on the land. */
  wish: boolean;
  /** The jump being landed: how long it was in the air (ms), and how long ago its first wheel came down; 0: none. */
  downMs: number;
  /** A leap has just come down: until then it is kept rolling. */
  rollUntilMs: number;
  /** Where the next acorns hang up high. */
  nextHighAt: number;
  /** The clouds that hold acorns for a leap of two turns: the middle of each row. */
  clouds: { x: number; y: number }[];
  /** Crashes still forgiven by the boost of one more chance (D-174): 0, or 1 until it has saved the run. */
  spare: number;
}

export type HillsEvent =
  | { type: 'acorn'; x: number; y: number; points: number; multiplier: number; golden?: true }
  | { type: 'power'; power: PowerKind; x: number; y: number }
  | { type: 'powerEnd'; power: PowerKind }
  /** The car comes to a rainbow hill. */
  | { type: 'rainbow'; x: number; y: number }
  /** Something met the land hard: a wheel after a jump, or the body. */
  | { type: 'thud'; x: number; y: number; speed: number }
  | { type: 'jump'; x: number; y: number; points: number; airMs: number }
  /** A jump well landed has wound the springs to `n`, and the springs, let go at `n`, throw the car up. */
  | { type: 'wind' | 'leap'; x: number; y: number; n: number }
  /** The car has gone up on its tail (`nose`: on its nose), and it has come down on its wheels again: a near miss, worth nothing. */
  | { type: 'rear'; x: number; y: number; nose: boolean; spent: boolean }
  | { type: 'saved'; x: number; y: number }
  /** A shield broke, or (`spare`) one more chance forgave the crash (D-174). */
  | { type: 'shieldBreak'; x: number; y: number; spare?: boolean }
  | { type: 'comboEnd' }
  | { type: 'crash'; cause: CrashCause; x: number; y: number }
  /** The car passed the flag on the top of its `n`th range of hills. */
  | { type: 'summit'; x: number; y: number; n: number }
  | { type: 'win'; x: number; y: number; points: number }
  | { type: 'lose'; cause: CrashCause };
