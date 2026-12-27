import type { Difficulty, Mode, Text } from '../../kit/types';

export type { Difficulty, Locale, Mode, Text } from '../../kit/types';

/**
 * The Wall („Zidul”, D-184): a ball, a paddle and a wall of toy blocks. Everything is measured in blocks: the field is
 * 10 wide and 12 tall, a block is 1 × 0.5, and the wall hangs on a grid of 10 columns and 18 rows from one block under
 * the field's top. Pure data: nothing here knows a canvas, a clock or the DOM.
 */

/** A plain block breaks at one hit, a tough one at two, a stone never; a gift lets a power fall, a golden one a coin. */
export type BrickKind = 'plain' | 'tough' | 'stone' | 'gift' | 'gold';
/** What a gift holds: a wider paddle, two more balls, a slower ball, a net under the paddle that saves one ball, a ball that flies through the blocks (`comet`: on some levels only), a ball on a kite's string, which flies to where the paddle is (`kite`). */
export type PowerKind = 'wide' | 'multi' | 'slow' | 'net' | 'comet' | 'kite';

export interface Brick {
  kind: BrickKind;
  /** Hits left (a stone's never go down). */
  hp: number;
  /** Its colour, 0 to 5 (red, orange, yellow, green, blue, purple): a plain block's own, the ribbon's on a gift. */
  hue: number;
  /** A gift's power. */
  power?: PowerKind;
  /** The step it was last hit on (the picture flashes it), -1 never. */
  hitAt: number;
}

export interface Ball {
  x: number; y: number;
  /** Where it was a step ago (the picture draws between the two). */
  px: number; py: number;
  /** Its heading, of length 1, and its speed in blocks a second. */
  dx: number; dy: number;
  speed: number;
  /** Waiting on the paddle to be served. */
  stuck: boolean;
}

/** A thing falling from a broken block: a power or a coin. */
export interface Drop { id: number; kind: PowerKind | 'coin'; x: number; y: number; py: number }

/** Endless: a magpie that crosses the air under the wall now and then with a basket (D-254). A ball that touches it makes it let go of a gift and a coin. */
export interface Guest { x: number; px: number; y: number; dir: -1 | 1; given: boolean }

/** A dandelion's seed on its way to a block (D-284): which place in the wall, and the step it lands on. */
export interface Seed { i: number; at: number }

/** The dandelions on the paddle (D-284): how many wait, how many steps the next has grown, whether a tap is remembered and since when the ball has been by the wall for it, the step the ball was last served on, the seeds in the air, and the step the one just let go opens (-1: none). */
export interface Bloom { n: number; grown: number; done: boolean; armed: boolean; nearAt: number; had: number; servedAt: number; seeds: Seed[]; openAt: number; big: boolean }

export type LostCause = 'balls' | 'wall';

export interface GameConfig {
  mode: Mode;
  levelId: string;
  difficulty?: Difficulty;
  seed: number;
  /** Two play at once, each with a paddle of their own: the same walls hang for both, and the same magpies come. */
  shared?: boolean;
  /** The wall, a string of 10 signs a row (see `levels.ts`), and how many empty rows hang above it. Endless builds its own. */
  layout: readonly string[] | null;
  top: number;
  /** The ball's speed in blocks a second: at the serve, at most, and what each touch of the paddle adds. */
  speed: { start: number; max: number; gain: number };
  /** The paddle's width in blocks. */
  paddle: number;
  /** Balls for the run. */
  lives: number;
  /** The powers a gift of no fixed kind may hold. */
  powers: readonly PowerKind[];
  /** The wall comes down a row every so many seconds (0: it hangs still). */
  sinkSec: number;
  /** Adventure: the score and the balls lost that the second and third star allow. */
  par: { score: number; drops: number };
  /** Dandelions (D-284): so many blocks in one flight of the ball close one on the paddle (undefined: none yet), and how many wait there from the start. */
  bloom?: number;
  blooms?: number;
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
  layout: readonly string[];
  top: number;
  speed: [start: number, max: number];
  paddle: number;
  sinkSec?: number;
  /** Dandelions: see `GameConfig`. */
  bloom?: number;
  blooms?: number;
  /** Balls that may be lost for the third star (0 unless said). */
  drops?: number;
}

export interface GameState {
  cfg: GameConfig;
  rng: number;
  status: 'playing' | 'won' | 'lost';
  cause?: LostCause;
  /** Steps taken, and the time played in ms. */
  step: number;
  timeMs: number;
  /** The wall: 10 × 18 places, row by row from the top; null where no block hangs. */
  bricks: Array<Brick | null>;
  /** Blocks still to break (stones do not count). */
  left: number;
  /** The blocks the wall began with (a wave's, in endless). */
  total: number;
  balls: Ball[];
  drops: Drop[];
  nextId: number;
  /** The paddle's middle, where it was a step ago, and its width now. */
  paddle: { x: number; px: number; w: number };
  /** What the player asks: a place to go to (a finger, the mouse), or a side held (keys, a stick: -1 to 1), and a serve. */
  input: { target: number | null; dir: number; serve: boolean; blow: boolean };
  lives: number;
  /** One more ball held from the shop (D-174). */
  spare: number;
  score: number;
  /** Blocks broken since the ball last left the paddle; the multiplier is this, at most 5. */
  combo: number;
  maxCombo: number;
  bloom: Bloom;
  /** Steps each timed power still runs, and what it began with (the bar's ring). */
  power: { wide: number; slow: number; double: number; comet: number; kite: number };
  /** The magpie on its way across (null: none), and the steps until the next comes (endless only). */
  guest: Guest | null;
  guestIn: number;
  /** Magpies so far. */
  guests: number;
  /** The net under the paddle: balls it will still save. */
  net: number;
  /** Steps until the ball on the paddle serves itself. */
  serveIn: number;
  /** Steps since a block was last hit: after a long quiet the paddle aims the ball at a block by itself. */
  quiet: number;
  /** Steps until the wall next comes down a row, and the step it last did. */
  sinkIn: number;
  sunkAt: number;
  /** Endless: the wall being played, from 1. */
  wave: number;
  /** For the report. */
  broken: number;
  dropped: number;
  coins: number;
  powerUpsUsed: number;
}

export type GameEvent =
  | { type: 'serve' }
  | { type: 'paddle'; x: number; y: number }
  | { type: 'wall'; x: number; y: number }
  | { type: 'brick'; x: number; y: number; kind: BrickKind; hue: number; broke: boolean; points: number; combo: number; seed?: boolean }
  /** A dandelion has closed on the paddle; one was let go for the ball at a place; and it opened there, its seeds off to their blocks (`wait` steps each, from `fx, fy`). */
  | { type: 'bloom'; n: number }
  | { type: 'blow'; big: boolean }
  /** A tap while the ball is far from the wall: the dandelion leans, ready, and goes by itself when it is there; or a second one, which puts it back. */
  | { type: 'lean'; on: boolean }
  | { type: 'open'; x: number; y: number; big: boolean; seeds: ReadonlyArray<{ x: number; y: number; fx: number; fy: number; from: number; to: number }> }
  | { type: 'caught'; kind: PowerKind | 'coin'; x: number; y: number; points: number }
  | { type: 'net'; x: number }
  | { type: 'dropped'; left: number; spare: boolean }
  | { type: 'sink'; danger: boolean }
  /** One more chance spent on a wall that had come all the way down: it went back up. */
  | { type: 'lifted' }
  /** The magpie comes in, or a ball has touched its basket. */
  | { type: 'guest'; x: number; y: number; given: boolean }
  | { type: 'wave'; wave: number; bonus: number; life: boolean; feast: boolean }
  | { type: 'won'; bonus: number }
  | { type: 'lost'; cause: LostCause };
