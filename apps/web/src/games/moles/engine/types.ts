import type { Difficulty, Mode, Text } from '../../kit/types';

export type { Difficulty, Locale, Mode, Text } from '../../kit/types';

/**
 * The Moles („Cârtițele”, D-186): Ilinca's vegetable garden, a grid of burrows, and what pops out of them. A tap on a
 * mole tickles it: it giggles and dives back. A mole nobody tickles in time leaves with a carrot. Friends pop up to
 * wave and are not to be tapped. Time is counted in steps of 1/60 s. Pure data: nothing here knows a canvas, a clock
 * or the DOM.
 */

/** A plain mole (one tap), one with a pot on its head (two), a quick one, a golden one, a sleepy one that pops up in two burrows. */
export type MoleKind = 'mole' | 'helmet' | 'quick' | 'gold' | 'sleepy';
/** A gift that pops up like a mole: slower time, double points for a while, a scarecrow that sends every mole up at once, a big feather whose every tap tickles next door too (D-254). */
export type GiftKind = 'slow' | 'sun' | 'scare' | 'feather';
export type Kind = MoleKind | GiftKind | 'friend';
export const GIFTS: readonly GiftKind[] = ['slow', 'sun', 'scare', 'feather'];
/** The friends who come to wave (Ilinca is the gardener: she watches from the side). */
export const FRIENDS = ['tup', 'oac', 'mimi', 'martinel', 'nori', 'sori'] as const;

/** Why a thing is on its way down: tickled, tapped by mistake (a friend), taken (a gift), moved on (the sleepy mole), gone by itself, gone with a carrot. */
export type Leaving = 'tickled' | 'oops' | 'taken' | 'moved' | 'left' | 'took';

/** A burrow and what is in it. */
export interface Hole {
  kind: Kind | null;
  /** `tell`: soil crumbs wiggle, nothing to tap yet; `up`: out and tappable; `down`: on its way back in. */
  phase: 'tell' | 'up' | 'down';
  /** Steps spent in the phase (half steps count under the slow gift) and how many the phase lasts. */
  t: number;
  len: number;
  /** Taps it still takes. */
  hp: number;
  /** Which friend (an index of `FRIENDS`). */
  who: number;
  /** The sleepy mole: 0 in its first burrow, 1 in its second. */
  stage: number;
  /** Leaves without a carrot whatever its kind (the scarecrow's moles). */
  safe: boolean;
  /** Endless: one of the moles' parade (1), or the last of it, who brings a carrot back (2). 0: neither. */
  march: 0 | 1 | 2;
  how: Leaving;
  /** The step it was last tapped on (the picture squashes it), -1000 never. */
  hitAt: number;
}

/** What a level asks: tickle so many moles, reach a score, keep so many carrots to the end, tickle so many golden moles. */
export type GoalKind = 'count' | 'score' | 'carrots' | 'gold';
export interface Goal { kind: GoalKind; n: number }
export type LostCause = 'carrots' | 'friends' | 'time';

/** An adventure round: how its pop-ups are dealt (script.ts), in seconds. */
export interface Plan {
  /** The clock. */
  sec: number;
  /** The pause between pop-ups and how long a plain mole stays up, at the round's start and at its end. */
  gap: readonly [number, number];
  stay: readonly [number, number];
  /** How long the crumbs wiggle before something rises. */
  tell: number;
  /** How many things may be up or coming at once; a pop-up waits for room. */
  cap: number;
  /** How many may pop at the same moment (1 to 3). */
  atOnce: number;
  /** What pops up, by weight. */
  mix: Partial<Record<MoleKind | 'friend', number>>;
  /** The first pop-ups, in order: a level shows what it teaches right away. */
  first: ReadonlyArray<MoleKind | 'friend'>;
  /** The gifts, each once, spread over the round. */
  gifts: readonly GiftKind[];
  /** Rows of moles that pop one after another, left to right. */
  rows: number;
  /**
   * How much the garden eases for a child who is losing carrots (0: not at all). When a carrot is taken nothing new
   * rises for a moment and the moles already out wait; from the second carrot on, with each one every stay is this
   * much longer (0.5: half its own length again) and one fewer thing may be out at once. A player who loses one carrot
   * at most (the third star) never plays an eased garden.
   */
  ease: number;
}

/** Endless: the pace of the first wave and its floor, how much each wave tightens it, a wave's length and the calm after it. */
export interface Pace {
  gap: readonly [number, number];
  stay: readonly [number, number];
  tell: number;
  ramp: number;
  waveSec: number;
  restSec: number;
  /** A carrot grows back every so many points. */
  regrow: number;
}

/** One pop-up of a script: when (a step), what, and where (-1: any free burrow). */
export interface Spawn { at: number; kind: Kind; hole: number }

export interface GameConfig {
  mode: Mode;
  levelId: string;
  difficulty?: Difficulty;
  seed: number;
  grid: { cols: number; rows: number };
  /** The carrots the garden starts with (and never has more than). */
  carrots: number;
  /** Friends tapped by mistake that end the round. */
  oops: number;
  /** Whether friends come at all (the bar then counts the mistakes). */
  friends: boolean;
  goal: Goal | null;
  plan: Plan | null;
  pace: Pace | null;
  /** Adventure: the score the second star asks for, and the mistakes (carrots lost and friends tapped) the third allows. */
  par: { score: number; mistakes: number };
  /** Two play at once, each in a garden of their own: the nth thing to come is the same in both, and carrots all gone are planted anew. */
  shared?: boolean;
  /** Laughter that catches (D-284): how many moles laughing one after another make the first ball of laughter. Left out: this garden has none. */
  laugh?: number;
  /** The steps a laugh rings on for the next to catch it (as `RING_STEPS` unless said: longer where it is met). */
  ring?: number;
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
  grid: readonly [cols: number, rows: number];
  goal: Goal;
  plan: Plan;
  /** Moles laughing one after another that make the first ball of laughter (0: the level comes before it). */
  laugh: number;
  ring?: number;
  /** Mistakes the third star allows. */
  mistakes: number;
  /** The second star's score, as a share of what the round's moles are worth with no combo. */
  parShare: number;
}

/** Laughter that catches (D-284): the burrows a laugh still rings from, in the order they were tickled, the steps it rings on, and how many it takes. */
export interface Laugh { at: number[]; left: number; need: number }
/** A ball of laughter on its way through the garden: its steps so far, whether two went together, how many it has made laugh, and each burrow's turn: 0 not reached yet, 1 passed, 2 passed as one was coming out, who laughs once it is. */
export interface Roll { t: number; big: boolean; n: number; turn: number[] }

export interface GameState {
  cfg: GameConfig;
  rng: number;
  status: 'playing' | 'won' | 'lost';
  cause?: LostCause;
  /** Steps taken, and the time played in ms. */
  step: number;
  timeMs: number;
  /** The burrows, row by row from the top left. */
  holes: Hole[];
  /** Adventure: the round's pop-ups in order, and the next one to come. */
  script: Spawn[];
  next: number;
  /** Taps waiting for the next step (burrow numbers), and the step the last one was taken on. */
  taps: number[];
  tapAt: number;
  /** The burrow under the keyboard's or the gamepad's cursor. */
  cursor: number;
  carrots: number;
  /** From the shop (D-174): the first carrot lost is forgiven; a fence that stops so many moles. */
  spare: number;
  fence: number;
  /** Friends tapped by mistake (endless forgives one with every carrot grown). */
  oops: number;
  score: number;
  /** Moles tickled in a row; the multiplier is this, at most 5. */
  combo: number;
  maxCombo: number;
  /** Steps each timed gift still runs. */
  power: { slow: number; double: number; feather: number };
  laugh: Laugh;
  /** The balls of laughter kept in the barrow (at most 2), whether the child has just let them go, and the one that rolls now. */
  balls: number;
  letGo: boolean;
  roll: Roll | null;
  /** For the goal and the report. */
  tickled: number;
  golds: number;
  stolen: number;
  mistakes: number;
  gifts: number;
  goalMet: boolean;
  /** Steps an adventure round was given over its own (a chance spent when the clock ran out). */
  extra: number;
  /** The step the goal was met on. */
  goalAt?: number;
  /**
   * Endless: the wave, the steps of it left, the calm after it, the steps to the next pop-up and to the wave's gift, the
   * score the next carrot grows at. (`rest` is also an adventure garden's breather after a carrot is taken, `Plan.ease`.)
   */
  wave: number;
  waveLeft: number;
  rest: number;
  spawnIn: number;
  giftIn: number;
  nextGrow: number;
  /** Endless: the parade's moles still to come, and the steps to the next of them. */
  parade: number;
  paradeIn: number;
  /** Shared gardens: how many things have had their turn to come, the one that still waits for room, and the burrows meant for the last two. */
  turns: number;
  due: { kind: MoleKind | 'friend'; hole: number; nth: number } | null;
  meant: [number, number];
  /** Shared gardens: the turns of moles that laughter has already called out. */
  early: number[];
}

export type GameEvent =
  | { type: 'tell'; hole: number }
  | { type: 'up'; hole: number; kind: Kind; who: number }
  /** `wave`: the rolling laughter did it, not a finger. */
  | { type: 'tickle'; hole: number; kind: MoleKind; points: number; combo: number; wave?: boolean }
  /** The laugh rings from this burrow, the `n`th of the `need` it takes. */
  | { type: 'laugh'; hole: number; n: number; need: number }
  /** The laughs of the burrows `from` rolled together into a ball: so many wait now. */
  | { type: 'ball'; hole: number; balls: number; from: readonly number[] }
  /** The ball was let go (`big`: both together); it has gone through, and so many moles laughed (nobody: it is back in the barrow). */
  | { type: 'roll'; big: boolean }
  | { type: 'rolled'; big: boolean; n: number }
  | { type: 'pot'; hole: number; wave?: boolean }
  | { type: 'yawn'; hole: number; to: number; points: number; combo: number }
  | { type: 'oops'; hole: number; who: number; left: number; spare: boolean }
  | { type: 'miss'; hole: number }
  | { type: 'puff'; hole: number }
  | { type: 'gift'; hole: number; kind: GiftKind }
  /** The big feather went round the burrow tapped: so many moles were reached. */
  | { type: 'brush'; hole: number; reached: number }
  | { type: 'parade' }
  /** The parade's last mole gave its carrot (`carrots`: how many the garden has now; `full`: it had them all, so points). */
  | { type: 'back'; hole: number; carrots: number; full: boolean }
  | { type: 'stolen'; hole: number; left: number; saved: 'fence' | 'spare' | null }
  | { type: 'grown'; carrots: number }
  /** Shared gardens: the last carrot was taken, and new ones stand in their place. */
  | { type: 'replant' }
  | { type: 'wave'; wave: number }
  | { type: 'goal' }
  /** The clock ran out before the goal and a chance bought more time. */
  | { type: 'more' }
  | { type: 'won'; bonus: number }
  | { type: 'lost'; cause: LostCause };
