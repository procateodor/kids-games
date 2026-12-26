import type { FriendId } from '../../kit/cast';
import type { Mode, Text } from '../../kit/types';

export type { Locale, Mode, Text } from '../../kit/types';

/**
 * The Pantry („Cămara”, D-192): Ilinca tidies the meadow's pantry before winter. Things lie on the table, or come
 * along a slow shelf, and each goes into the container whose sign it fits. A game of levels only, and a gentle one:
 * a level ends when everything is put away and cannot be lost. Pure data: nothing here knows a canvas, a clock or the
 * DOM.
 */

/** What a thing can be told apart by: its colour, its size, its shape (toys), its kind (food). */
export type Attr = 'hue' | 'size' | 'shape' | 'food';
export const ATTRS: readonly Attr[] = ['hue', 'size', 'shape', 'food'];
/** The toys' shapes and the pantry's foods, by the number a thing carries. */
export const SHAPES = ['circle', 'square', 'triangle', 'star', 'heart'] as const;
export type Shape = (typeof SHAPES)[number];
export const FOODS = ['apple', 'carrot', 'berry', 'acorn'] as const;
export type Food = (typeof FOODS)[number];
/** The toys' colours: red, blue, yellow, green (each has a pattern of its own too: plain, stripes, dots, a ring). */
export const HUE_COUNT = 4;
/** How many values each attribute has. */
export const DOMAIN: Record<Attr, number> = { hue: HUE_COUNT, size: 3, shape: SHAPES.length, food: FOODS.length };

/** A thing to put away. A toy has a colour and a shape and no kind; a food has a kind and neither of the others (-1). */
export interface Thing {
  id: number;
  hue: number;
  /** 0 small, 1 medium, 2 large. */
  size: number;
  shape: number;
  food: number;
  /** Worth three times as much. */
  golden: boolean;
  /** Its place on the table. */
  slot: number;
  /** Its place along the moving shelf (0 where it comes in, 1 where it leaves), and where it was a step ago. */
  x: number;
  px: number;
  /** Times it went round the shelf unpicked. */
  laps: number;
  /** Times it was put into a wrong container (after two the right one glows). */
  wrongs: number;
}

/** What a container asks for, as its sign shows it: -1 means "any". */
export interface Rule {
  hue: number;
  size: number;
  shape: number;
  food: number;
  /** It wants exactly this many things (0: as many as come). */
  count: number;
  /** The "not ours" basket: what fits no other sign. */
  other: boolean;
  /** It wants one of each, by this attribute, and these are the values (`count` is how many); null: it does not share. */
  each: { by: Attr; values: readonly number[] } | null;
}

export interface Bin {
  rule: Rule;
  /** The things put into it this round, in order. */
  pile: Thing[];
}

/** A round as a level writes it: the idea and the size. Which colours, shapes and kinds, and where things lie, come from the seed. */
export interface RoundDef {
  /** What the signs sort by: one attribute, two at once, or none (containers that only count). */
  by: readonly Attr[];
  /** Containers, 2 to 4 (the "not ours" basket included). */
  bins: number;
  things: number;
  /** How many of the things fit no sign: they go to the "not ours" basket, which is then one of the containers. */
  other?: number;
  /** The odd ones are near misses (another colour of the same toys) rather than things from the other cupboard. */
  near?: boolean;
  /** Each container wants exactly as many things as its sign has dots. */
  count?: boolean;
  /** A recipe: exactly so many things for each sign, one number a container (their sum is `things`). */
  counts?: readonly number[];
  /** Sharing out: every container wants one of each kind of this attribute (`things` is containers times kinds). */
  each?: Attr;
  /** What else differs among the things without being the rule, and in how many values (2 or 3). */
  vary?: Partial<Record<Attr, number>>;
  /** The things of the round before come back out and are sorted again by this round's one attribute. */
  same?: boolean;
  /** The first attribute's values, when the level names them (apples and carrots). */
  fixed?: readonly number[];
  /** What all the things share, where the level names it: only balls, only yellow ones. */
  as?: Partial<Record<Attr, number>>;
  /** The things come in order: all of a sign together (`blocks`), or one of each in turn, like beads (`turns`). */
  march?: 'blocks' | 'turns';
  /** Toys or food, where the rule does not say (sizes). */
  of?: 'toys' | 'food';
  /** How many of the things are golden. */
  golden?: number;
  /** The things come along the moving shelf, crossing it in this many seconds (left out: they lie on the table). */
  shelf?: number;
  /** The shelf runs the other way, from the right to the left. */
  back?: boolean;
}

export interface LevelDef {
  id: string;
  unit: number;
  index: number;
  boss?: boolean;
  title: Text;
  tip?: Text;
  /** The friend who looks on in Ilinca's place. */
  guest?: FriendId;
  rounds: readonly RoundDef[];
  /** Misses the third star allows. */
  misses: number;
}

export interface GameConfig {
  mode: Mode;
  levelId: string;
  seed: number;
  rounds: readonly RoundDef[];
  /** Things in the whole level. */
  total: number;
  /** The score the second star asks for and the misses the third allows. */
  par: { score: number; misses: number };
}

export interface GameState {
  cfg: GameConfig;
  rng: number;
  /** A level is never lost: it is being played or it is done. */
  status: 'playing' | 'won' | 'lost';
  step: number;
  timeMs: number;
  /** The round being played, from 0. */
  round: number;
  /** `turn`: the pause between two rounds, while the signs flip and new things come. */
  phase: 'play' | 'turn';
  turnIn: number;
  bins: Bin[];
  /** The things still to put away (the one in hand among them). */
  things: Thing[];
  /** The next round's things, during the pause before they are put out. */
  coming: Thing[];
  /** Places on the table this round (the things it began with). */
  slots: number;
  /** Seconds a thing takes across the shelf this round; 0: the things lie on the table. */
  shelf: number;
  /** The shelf runs from the right to the left. */
  back: boolean;
  /** Sizes differ among this round's things. */
  sized: boolean;
  /** What all this round's things share, for the signs that show a size: their shape and their kind (-1 where they differ or have none). */
  base: { shape: number; food: number };
  nextId: number;
  /** The thing in hand (its id) or -1, and the container it is over or chosen for (-1 none). */
  held: number;
  over: number;
  /** The thing that just went back from a wrong container (its id), until another is lifted or it is put right; else -1. */
  astray: number;
  /** The container the keys last chose: a thing lifted with a key hangs over it. */
  aim: number;
  /** The thing the keyboard's ring is on (its id), and whether the keys are in use (the ring shows). */
  cursor: number;
  keys: boolean;
  /** The table's columns as the picture lays them out (the keys' up and down). */
  cols: number;
  score: number;
  /** Things put right in a row; the multiplier is this, at most 5. */
  streak: number;
  maxStreak: number;
  sorted: number;
  misses: number;
  /** Misses in this round (a round without any is a clean one). */
  roundMisses: number;
  golden: number;
  /** What the input did since the last step: the next step reports it. */
  pending: GameEvent[];
}

export type GameEvent =
  | { type: 'lift'; id: number }
  | { type: 'down'; id: number }
  | { type: 'sorted'; id: number; bin: number; points: number; streak: number; golden: boolean; full: boolean }
  | { type: 'wrong'; id: number; bin: number; full: boolean; /** It shares out, and has one of these already. */ twice?: true; hint: boolean }
  | { type: 'lap'; id: number }
  | { type: 'round'; round: number; clean: boolean; bonus: number; last: boolean }
  /** The next round's containers stand there; `fresh`: they ask for something else than the last ones did. */
  | { type: 'signs'; round: number; fresh: boolean }
  | { type: 'deal'; round: number; shelf: boolean }
  | { type: 'won' };
