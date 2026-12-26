import type { Difficulty, Mode, Text } from '../../kit/types';

export type { Difficulty, Locale, Mode, Text } from '../../kit/types';

/**
 * The Harvest („Culesul”, D-185): fruit falls from the orchard's trees and a friend runs along the grass with a basket.
 * Everything is measured in the field's own units, the same on every screen: the field is 10 wide and 12 tall, fruit
 * hangs in the crowns at `HANG_Y`, the basket's rim is at `RIM_Y` and the grass at `GROUND_Y` (game.ts). The picture
 * stretches the field to its box; the rules never know. Pure data: nothing here knows a canvas, a clock or the DOM.
 */

export type FruitKind = 'apple' | 'berry' | 'carrot' | 'acorn';
export const FRUITS: readonly FruitKind[] = ['apple', 'berry', 'carrot', 'acorn'];
/** A fruit is good, golden (worth much more, falls faster) or rotten (let it fall). */
export type Variant = 'plain' | 'golden' | 'rotten';
/** What a gift holds: a wider basket, a magnet that draws the fruit in, slower time, a leaf umbrella that forgives one rotten fruit, a trampoline along the grass that throws good fruit back up (D-253). */
export type PowerKind = 'wide' | 'magnet' | 'slow' | 'shield' | 'bounce';
export const POWERS: readonly PowerKind[] = ['wide', 'magnet', 'slow', 'shield', 'bounce'];
/** How a group of fruit comes down: one, a row across, a zigzag, two far apart, a good one between rotten ones, a golden streak. */
export type PatternKind = 'single' | 'row' | 'zigzag' | 'pair' | 'trap' | 'rush';

/** A thing in the air: a fruit, or a gift when `power` is set. */
export interface Item {
  id: number;
  kind: FruitKind;
  variant: Variant;
  power: PowerKind | null;
  /** A good fruit that counts: missing it breaks the combo and is a mistake. */
  must: boolean;
  x: number; y: number;
  /** Where it was a step ago (the picture draws between the two). */
  px: number; py: number;
  /** Its fall, in units a second. */
  speed: number;
  /** Game steps it still hangs in the crown, wobbling, before it drops. */
  hang: number;
  /** The game time it appears at. */
  at: number;
  /** Thrown back up by the trampoline: its own speed down the field, in units a second (below 0 it still rises). Caught now it is worth twice, and landing costs nothing. */
  vy?: number;
  /** The stork's melon: it swings on its leaf about this place as it comes down. */
  melonX?: number;
}

/** What a level asks: so many fruit, so many of one kind, or a score. */
export interface Goal { type: 'fruit' | 'kind' | 'score'; n: number; kind?: FruitKind }

/** How fruit falls in a run. */
export interface Rules {
  /** The basket's width. */
  basket: number;
  /** The fall in units a second, the seconds between two landings and the seconds a fruit wobbles before it drops. */
  fall: number;
  gap: number;
  hang: number;
  kinds: readonly FruitKind[];
  /** The share of single fruit that come with a rotten one beside, and the share that are golden. */
  rotten: number;
  golden: number;
  /** The gifts that may fall, the seconds between two of them, and one that falls first of all. */
  gifts: readonly PowerKind[];
  giftEvery: number;
  firstGift?: PowerKind;
  /** The groups fruit may come in (one named twice comes twice as often). */
  patterns: readonly PatternKind[];
  /** The wind in units a second (above 0 it blows to the right); with `gusts` it turns every few seconds. */
  wind: number;
  gusts: boolean;
  /** Mistakes that end the run (0: none ever does), and whether a good fruit missed is one (a rotten one caught always is). */
  maxSlips: number;
  strict: boolean;
}

/** Endless: what each wave adds. */
export interface Growth { fall: number; fallMax: number; gapK: number; gapMin: number; rotten: number; rottenMax: number; every: number }

export type LostCause = 'slips' | 'time';

export interface GameConfig {
  mode: Mode;
  levelId: string;
  difficulty?: Difficulty;
  seed: number;
  /** Two play at once, each with a basket of their own: at the same pace the same fruit falls for both, whatever either has caught. */
  shared?: boolean;
  /** What the level asks (null in endless). */
  goal: Goal | null;
  /** The harvest's length in seconds: when the clock ends the level is won if the goal was met. 0: no clock, the level ends at its goal. */
  clockSec: number;
  rules: Rules;
  grow?: Growth;
  /** Adventure: the score the second star asks for and the mistakes the third allows. */
  par: { score: number; slips: number };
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
  goal: Goal;
  clockSec: number;
  rules: Rules;
  /** The second star's score, where the goal's fruit do not tell it (a harvest by the clock). */
  par?: number;
  /** Mistakes the third star allows (0 unless said). */
  slips: number;
}

export interface GameState {
  cfg: GameConfig;
  rng: number;
  status: 'playing' | 'won' | 'lost';
  cause?: LostCause;
  /** Steps taken, and the time played in ms. */
  step: number;
  timeMs: number;
  /** The game's own time in steps: slow time stretches it, and the fruit, the wind and the clock all run on it. */
  t: number;
  items: Item[];
  /** What is planned and not yet in the trees. */
  queue: Item[];
  nextId: number;
  /** The basket's middle, where it was a step ago, and its width now. */
  basket: { x: number; px: number; w: number };
  /** The step the basket last moved at. */
  movedAt: number;
  /** What the player asks: a place to go to (a finger, the mouse), or a side held (keys, a stick: -1 to 1). */
  input: { target: number | null; dir: number };
  score: number;
  /** Good fruit caught in a row. */
  combo: number;
  maxCombo: number;
  /** Fruit caught, those of the kind the goal names, and the golden ones. */
  caught: number;
  kindCaught: number;
  goldens: number;
  /** Good fruit missed and rotten fruit caught: the mistakes the third star counts. */
  missed: number;
  rotten: number;
  /** Mistakes counted against the run's limit. */
  slips: number;
  /** One more mistake forgiven, from the shop (D-174). */
  spare: number;
  /** Rotten fruit the leaf umbrella will still forgive. */
  shield: number;
  /** Steps each timed power still runs. */
  power: { wide: number; magnet: number; slow: number; bounce: number };
  /** The wind now, what it is turning to, and the steps until the next gust. */
  wind: number;
  windTo: number;
  gustIn: number;
  /** Gusts so far. */
  gusts: number;
  /**
   * The planner: when the next group lands, where and when the last fruit to go for lands, the groups made, when the
   * next gift is due, and when the next wave's first fruit shows (-1: none waits). `visitT`: when the stork is due (-1: it is not).
   */
  plan: { nextT: number; x: number; lastT: number; n: number; giftT: number; waveT: number; visitT: number };
  /** Endless: the stork on its way across, with the place it lets its melon go over (null once it has). */
  stork: { x: number; dir: number; drop: number | null } | null;
  /** Endless: the wave being played, from 1. */
  wave: number;
  /** A clocked level's goal is met (the harvest goes on to the clock's end). */
  goalMet: boolean;
  /** Seconds a clocked level was given over its own (a chance spent when the clock ran out). */
  extra: number;
  powerUpsUsed: number;
}

export type GameEvent =
  | { type: 'spawn'; x: number }
  | { type: 'catch'; x: number; kind: FruitKind; golden: boolean; points: number; combo: number; counted: boolean }
  | { type: 'gift'; x: number; power: PowerKind; points: number }
  | { type: 'rotten'; x: number; shielded: boolean; spare: boolean; left: number }
  | { type: 'miss'; x: number; kind: FruitKind; counted: boolean; spare: boolean; left: number }
  | { type: 'gone'; x: number; variant: Variant; gift: boolean }
  | { type: 'gust'; dir: number }
  /** The trampoline threw a fruit back up. */
  | { type: 'bounce'; x: number }
  /** The stork comes by; its melon was caught. */
  | { type: 'stork' }
  | { type: 'melon'; x: number; points: number }
  | { type: 'goal' }
  /** The clock ran out before the goal and a chance bought more time. */
  | { type: 'more' }
  | { type: 'wave'; wave: number }
  | { type: 'won' }
  | { type: 'lost'; cause: LostCause };
