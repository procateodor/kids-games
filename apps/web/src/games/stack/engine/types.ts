import type { Difficulty, Mode, Text } from '../../kit/types';

export type { Difficulty, Locale, Mode, Text } from '../../kit/types';

/**
 * The Tower („Turnul”, D-190): Martinel builds a lookout tower of planks. A plank slides in over the tower, one tap
 * drops it, what hangs over the edge is sawn off and the next plank is as wide as what stayed. Everything is measured
 * in units of a field 10 wide, the same on every device; a floor is 0.62 high. Pure data: nothing here knows a canvas,
 * a clock or the DOM.
 */

/**
 * What slides in: a plain plank; a short bonus plank with a star on it (won by a drop on or near the middle); a wide
 * gift plank that opens into a new platform; a sturdy log, which is never sawn and lands whole, overhang and all; a
 * plank with a horseshoe on it (D-254), which won near the middle draws the next few to the middle.
 */
export type PlankKind = 'plain' | 'bonus' | 'gift' | 'log' | 'magnet';
/** A floor of the tower: a plank that landed, the foundation, or the fresh plank Martinel brings when one came out too thin. */
export type FloorKind = PlankKind | 'base' | 'fresh';
/** How a plank moves: at one pace; slow at the ends and quick in the middle; waiting at each end; now quicker, now slower. */
export type Motion = 'steady' | 'ease' | 'pause' | 'surge';
/** What a level asks for: floors built, perfect drops, a score, stars gathered. */
export type GoalKind = 'floors' | 'perfects' | 'score' | 'stars';
/** The last try went on a plank that got away (or came out too thin), or on a tower that leaned too far. */
export type LostCause = 'slips' | 'lean';

export interface Floor {
  /** Its middle and its width. */
  x: number;
  w: number;
  kind: FloorKind;
  /** Its colour, 0 to 5, for the painted planks. */
  hue: number;
  /** A braced platform (the foundation, a gift, a fresh plank): it carries what stands on it, whatever is under it. */
  anchor: boolean;
  perfect: boolean;
  /** A star was won on it. */
  star: boolean;
  /** The step it landed on. */
  at: number;
}

/** What comes next: its kind and its motion. */
export interface Spec { kind: PlankKind; motion: Motion }

/** The plank that slides over the tower. */
export interface Mover {
  kind: PlankKind;
  motion: Motion;
  w: number;
  /** The side it came in from (-1 left, 1 right), where it is along its sweep, -1 (left end) to 1 (right end), and which way it goes. */
  from: number;
  u: number;
  dir: number;
  /** Steps it still waits at an end, and steps since it came. */
  hold: number;
  t: number;
  /** Units a second. */
  speed: number;
  /** Its middle now and a step ago (the picture draws between the two). */
  x: number;
  px: number;
}

export interface GameConfig {
  mode: Mode;
  levelId: string;
  difficulty?: Difficulty;
  seed: number;
  /** The foundation's width (a gift opens to it, a plank grows back up to it) and the first plank's. */
  width: number;
  start: number;
  /** The plank's pace in units a second: on the first floor, what each floor adds, and at most. */
  speed: number;
  gain: number;
  speedMax: number;
  /** A log's share of the pace (slower where logs are new). */
  logPace: number;
  /** How far to each side of the field's middle a plank sweeps. */
  amp: number;
  /** How near the middle a drop is perfect, and how near wins a bonus plank's star. */
  perfect: number;
  near: number;
  /** Planks come from the left only, or from the two sides in turn. */
  sides: 'left' | 'both';
  /** Slips the run allows. */
  lives: number;
  /** Adventure: what to reach. */
  goal: { kind: GoalKind; n: number } | null;
  /** Adventure: each floor's kind (p plain, b bonus, g gift, l log, m horseshoe) and motion (s steady, e ease, h pause, v surge), in turn. */
  plan: { kinds: string; motions: string } | null;
  /** Endless: the floor from which each thing joins in. */
  mix: { bonus: number; magnet: number; log: number; ease: number; pause: number; surge: number } | null;
  /** Whether a leaning tower can slide (the balance is taught in unit 2). */
  balance: boolean;
  /** Gusts: from which floor, about how many seconds apart, and how far one pushes the plank. */
  wind: { from: number; every: number; push: number } | null;
  /** Adventure: the second star (a score, or perfect drops in a row) and the slips the third allows. */
  par: { kind: 'score' | 'streak'; n: number; slips: number };
  /** Two play at once, a tower each: a floor's plank is the same on both, whatever either child has built before. */
  shared?: boolean;
  /** Endless: the score each star asks for. */
  starsAt?: readonly [number, number, number];
}

export interface LevelDef {
  id: string;
  unit: 1 | 2 | 3;
  index: number;
  boss?: boolean;
  title: Text;
  tip?: Text;
  goal: [kind: GoalKind, n: number];
  kinds: string;
  motions: string;
  speed: number;
  gain?: number;
  /** The first plank's width, where it is narrower than the foundation. */
  start?: number;
  amp?: number;
  sides?: 'left' | 'both';
  logPace?: number;
  balance?: boolean;
  wind?: { every: number; push: number };
  /** The second star, where it is not a score: perfect drops in a row. */
  streak?: number;
  /** Slips the third star allows (0 unless said). */
  slips?: number;
}

export interface GameState {
  cfg: GameConfig;
  rng: number;
  status: 'playing' | 'won' | 'lost';
  cause?: LostCause;
  /** Steps taken, and the time played in ms. */
  step: number;
  timeMs: number;
  /** The tower from the ground up; the first is the foundation. */
  floors: Floor[];
  /** The next plank's width: what stayed of the last. */
  width: number;
  spec: Spec;
  mover: Mover;
  /** The plank slides; falls on to the tower; has landed; missed; the tower's top slides off. */
  phase: 'moving' | 'falling' | 'settle' | 'miss' | 'topple';
  /** Steps until the phase ends (not while the plank slides). */
  wait: number;
  /** What the player asks: drop the plank. */
  input: { drop: boolean };
  lives: number;
  /** From the shop (D-174): one more slip held, a rope that catches the first miss, floors still slow, floors still worth double. */
  spare: number;
  shield: number;
  slowLeft: number;
  doubleLeft: number;
  /** Planks the horseshoe still draws to the middle. */
  pull: number;
  /** Endless: planks left of the shower of stars, each with a star on it. */
  feast: number;
  score: number;
  /** Perfect drops in a row; the multiplier is this, at most 5. */
  streak: number;
  maxStreak: number;
  perfects: number;
  stars: number;
  slips: number;
  /** Floors landed in all, and the highest floor reached. */
  built: number;
  best: number;
  /** The run's one free fresh plank was used. */
  rescued: boolean;
  /** The tower's lean: where the weight above the worst joint lies over the plank under it, -1 (its left edge) to 1. */
  lean: number;
  joint: number;
  /** The lean in words: -1 leaning left, 0 steady, 1 leaning right. */
  tilt: number;
  wind: { dir: number; warn: number; blow: number; next: number; off: number; /** Gusts so far. */ gusts: number };
  /** For the picture: the last offcut, the last plank that missed, the floors that last slid off. */
  cut: { x: number; w: number; side: number; floor: number; hue: number; at: number };
  missed: { x: number; w: number; kind: PlankKind; side: number; caught: boolean; at: number };
  fallen: Floor[];
  fallenAt: number;
  fallenDir: number;
  powerUpsUsed: number;
}

export type GameEvent =
  | { type: 'drop' }
  | {
    type: 'land'; x: number; w: number; floor: number; kind: FloorKind; perfect: boolean; streak: number; points: number;
    /** How much was sawn off, a star won, the plank grown back, a fresh plank brought (and whether it cost a slip). */
    cut: number; star: boolean; magnet: boolean; grew: boolean; fresh: boolean; slip: boolean; left: number;
  }
  | { type: 'miss'; x: number; side: number; left: number; spare: boolean }
  | { type: 'caught'; x: number }
  | { type: 'topple'; count: number; dir: number; left: number; spare: boolean }
  | { type: 'tilt'; tilt: number }
  | { type: 'marker'; floor: number }
  | { type: 'milestone'; floor: number; bonus: number }
  | { type: 'feast' }
  | { type: 'gust'; dir: number; blowing: boolean }
  | { type: 'won' }
  | { type: 'lost'; cause: LostCause };
