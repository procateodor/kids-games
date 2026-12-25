import type { Mode, Text } from '../../kit/types';

export type { Locale, Mode, Text } from '../../kit/types';

/**
 * How Many? („Câte sunt?”, D-202): the meadow's first maths game, for children of three to six who cannot read yet.
 * A level is a short row of small tasks about numbers; each is asked by a picture and answered by touching it. A
 * game of levels only, and a gentle one (D-193): there is no clock and no lives, a level ends when its tasks are
 * done and cannot be lost, and a wrong try costs nothing but a star's worth of care. Pure data: nothing here knows
 * a canvas, a clock or the DOM.
 */

/** The eight kinds of task, in the order the path introduces them. */
export type Kind = 'count' | 'howmany' | 'give' | 'compare' | 'onemore' | 'next' | 'frame' | 'join';
export const KINDS: readonly Kind[] = ['count', 'howmany', 'give', 'compare', 'onemore', 'next', 'frame', 'join'];

/**
 * The forms a kind takes. `count`: tap each thing once; `countAsk`: the same, then choose the card. `howmany`: a
 * group and cards. `give`: put that many in the basket. `more`, `fewer`: two groups; `moreNum`, `fewerNum`: two
 * number cards. `onemore`, `oneless`: a thing arrives or leaves. `next`: the row's last number is missing;
 * `between`: one before the last. `read`: how many are in the box of ten; `fill`: put that many in; `empty`: how many
 * places of it are free. `join`: two groups come together; `sum`: the same, written with the signs as well. `find`: a
 * card asks for a number, and one of two groups has it.
 */
export type Form =
  | 'count' | 'countAsk' | 'howmany' | 'give' | 'more' | 'fewer' | 'moreNum' | 'fewerNum' | 'find'
  | 'onemore' | 'oneless' | 'next' | 'between' | 'read' | 'fill' | 'empty' | 'join' | 'sum';

export const KIND_OF: Record<Form, Kind> = {
  count: 'count', countAsk: 'count', howmany: 'howmany', give: 'give',
  more: 'compare', fewer: 'compare', moreNum: 'compare', fewerNum: 'compare', find: 'compare',
  onemore: 'onemore', oneless: 'onemore', next: 'next', between: 'next',
  read: 'frame', fill: 'frame', empty: 'frame', join: 'join', sum: 'join',
};

/** The meadow's things to count, by the number a group carries. */
export const THINGS = ['apple', 'acorn', 'ladybird', 'mushroom', 'duckling', 'leaf', 'pebble', 'flower'] as const;
export type ThingName = (typeof THINGS)[number];
/** Each thing comes in this many colours, and in three sizes (0 small, 1 as it is, 2 large). */
export const TINTS = 3;

/**
 * How a group lies: in rows of five, as the dots of a die (up to six), or scattered; and, where a level says so, two by
 * two, heaped like a pile of apples, round in a ring, or one behind another along a path.
 */
export type Lay = 'line' | 'dice' | 'scatter' | 'pairs' | 'heap' | 'ring' | 'path' | 'stairs';

/** Some things of one kind, as the picture shows them. */
export interface Group {
  n: number;
  /** Which thing (an index into `THINGS`). */
  what: number;
  lay: Lay;
  /** Where the scattered ones lie comes from this, whatever the size of the screen. */
  seed: number;
  /** Each thing's colour and size (all the same until the path's later levels). */
  tints: number[];
  sizes: number[];
}

/** One small task. Everything a child sees of it is here; what is right follows from what is seen. */
export interface Task {
  form: Form;
  kind: Kind;
  /** The number the task is about (the mistake-aware practice brings this number back): how many, the one that comes next, the larger or the smaller of two. */
  n: number;
  /**
   * What is right. With cards: the number on the right card. More and fewer: which of the two (0 or 1). The basket
   * and the box: how many to put in. Tap to count: how many things there are.
   */
  answer: number;
  /** The thing of this task (the basket's, the box's, the one that arrives). */
  what: number;
  /** The groups on the table: one, or two (more and fewer, together), or none (number cards only). */
  groups: Group[];
  /** The number cards to choose from (two number cards to compare are here too); empty where none are offered. */
  cards: number[];
  /** What comes next: the row of numbers and which place of it is missing (-1: no row). */
  row: number[];
  hole: number;
  /** The box of ten: how many boxes there are (0: none). */
  boxes: number;
  /** Brought back after a wrong try, in an easier arrangement. */
  easy: boolean;
  /** As many as the task before had: „just as many”. */
  echo?: boolean;
  /** The first of its kind in a level that introduces it: the game shows how, then points. */
  guide: boolean;
}

/** How a level's groups lie: 0 in rows; 1 as on a die; 2 scattered; 3 scattered, in several sizes and colours. */
export type Spread = 0 | 1 | 2 | 3;

export interface LevelDef {
  id: string;
  unit: number;
  index: number;
  boss?: boolean;
  title: Text;
  tip?: Text;
  /** The tasks in order: the level's idea and its size. Their numbers, things and places come from the seed. */
  forms: readonly Form[];
  /** The numbers the level works with (inside its unit's range). */
  lo: number;
  hi: number;
  /** Number cards to choose from: 2 to 4. */
  cards: number;
  spread: Spread;
  /** Two groups to compare may differ by one (otherwise by two at least). */
  fine?: boolean;
  /** How this level's groups to look at and to count lie, in place of what `spread` says. */
  lay?: Lay;
  /** The level's own things (indexes into `THINGS`), where its story names them. */
  things?: readonly number[];
  /** One number all the level long. */
  day?: number;
  /** The numbers go up and down one step at a time, from `from` or from a step the seed chooses. */
  run?: boolean;
  /** One comes and one goes at the same group all the level long: each task begins with what the one before left. */
  chain?: boolean;
  /** Where a run or a chain begins. */
  from?: number;
  /** Every second task asks for just as many as the one before it. */
  echo?: boolean;
  /** Two groups that come together are twins: as many in each. */
  twin?: boolean;
  /** The kind this level introduces: its first task of that kind is shown, then pointed at. */
  intro?: Kind;
  /** Wrong tries the second star allows, and tasks that may take more than one try for the third. */
  misses: number;
  slips: number;
}

export interface GameConfig {
  mode: Mode;
  levelId: string;
  seed: number;
  level: LevelDef;
  /** The numbers the unit allows on a card. */
  range: readonly [number, number];
  /** The level's own tasks (those brought back for practice come on top). */
  tasks: number;
  par: { misses: number; first: number };
}

/** What wobbled last (a second tap on a counted thing, a wrong card, an empty basket's key). */
export type Target = 'thing' | 'card' | 'side' | 'done' | 'basket' | 'heap';

export interface GameState {
  cfg: GameConfig;
  rng: number;
  /** A level is never lost: it is being played or it is done. */
  status: 'playing' | 'won' | 'lost';
  step: number;
  timeMs: number;
  /** The tasks of the level, those brought back among them, and the one being played. */
  queue: Task[];
  at: number;
  /** `in`: the task arrives; `ask`: it waits for the child, as long as it takes; `out`: it was done, a short cheer. */
  phase: 'in' | 'ask' | 'out';
  phaseIn: number;
  /** Tap to count: the number each thing got (0: not yet), and how many are counted. */
  marks: number[];
  count: number;
  /** The basket: the pool's things put in, in order. The box: how many are in. */
  basket: number[];
  placed: number;
  /** The cards (or the two sides) already tried and found wrong: they take no more presses. */
  off: boolean[];
  /** Wrong tries at this task. */
  wrongs: number;
  /** The game counts aloud after a wrong try or as a guide: steps since it began (-1: it does not), and numbers said. */
  teach: number;
  told: number;
  /** The right thing to touch is pointed at. */
  hint: boolean;
  /** The basket's things are shown against the card's dots. */
  paired: boolean;
  /** The last wrong „that is how many”: 1 too many, -1 too few (0: none yet). */
  over: number;
  /** The change at which this task began (what wobbled before it belongs to the task before). */
  since: number;
  /** What wobbled last, which one, and at which change (so the picture plays it once). */
  nope: Target;
  nopeI: number;
  nopeAt: number;
  score: number;
  /** The level's own tasks done, and how many of them at the first try. */
  done: number;
  firsts: number;
  /** Wrong tries in the whole level. */
  misses: number;
  /** Tasks in a row at the first try (never shown: the quests count it). */
  streak: number;
  maxStreak: number;
  /** Things counted by tapping, and tasks brought back. */
  tapped: number;
  encores: number;
  /** Grows with everything that changes the picture. */
  rev: number;
  /** What the input did since the last step: the next step reports it. */
  pending: GameEvent[];
}

export type GameEvent =
  | { type: 'task'; kind: Kind; form: Form; guide: boolean; easy: boolean }
  | { type: 'ask' }
  | { type: 'count'; n: number; last: boolean }
  | { type: 'tell'; n: number; last: boolean; said: boolean }
  | { type: 'put'; n: number }
  | { type: 'back'; n: number }
  | { type: 'nope' }
  | { type: 'right'; first: boolean; points: number; n: number }
  | { type: 'wrong'; hint: boolean; over: number }
  | { type: 'won' };
