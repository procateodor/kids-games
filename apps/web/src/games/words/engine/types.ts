import type { Difficulty, Locale, Mode, Text } from '../../kit/types';

/** What the game's letters are: the ones of the two languages, each a letter of its own (Ă is not an A with a hat). */
export type Letter = string;

/** A letter lying on the table. In a level it has a seat (`seat`); in the crate it is a ball that falls, rolls and rests. */
export interface Stone {
  id: number;
  ch: Letter;
  /** A golden rim: its word counts twice. */
  gold: boolean;
  seat: number;
  /** The crate's own measure: a common stone is one across; y grows downwards and the floor is 0. */
  x: number; y: number; vx: number; vy: number; r: number;
  /** Where it was a step ago, for the picture between two steps. */
  px: number; py: number;
}

/** A place of the crossing: its column and row, the letter that belongs there and what is seen of it. */
export interface Cell {
  x: number; y: number; ch: Letter;
  /** The letter lies in it. */
  open: boolean;
  /** A friend has said it: it shows pale. */
  told: boolean;
}

/** A word of the crossing: its cells in reading order, whether it runs down, and the cell of its picture. */
export interface Slot { word: string; cells: readonly number[]; down: boolean; px: number; py: number; got: boolean }

/** A letter on its way to its place: from which stone, when it leaves and when it lands (steps). */
export interface Flight { from: number; ch: Letter; cell: number; slot: number; at: number; lands: number; last: boolean }

/** Written by hand in a level: the word, the column and row of its first letter, and whether it runs down. */
export type Put = readonly [word: string, x: number, y: number, down?: 1];

export interface Board { letters: string; put: readonly Put[] }

export interface LevelDef {
  id: string;
  unit: number;
  /** 1-based within the unit. */
  index: number;
  title: Text;
  tip: Text;
  boss?: boolean;
  board: Record<Locale, Board>;
  /** Tries that may find nothing before the twig is bare. A word found grows a leaf back. */
  leaves: number;
  /** The second star: so many of them at most. */
  misses: number;
  /** The third star: so many words more than the board asks for; 0 asks to do without a friend's help instead. */
  more: number;
  /** Seconds of quiet before a friend points at the first letters. */
  patience: number;
  /** How many letters each word begins with, already there. */
  given: number;
}

export interface GameConfig {
  mode: Mode;
  levelId: string;
  locale: Locale;
  difficulty?: Difficulty;
  seed: number;
  board: Board | null;
  leaves: number;
  misses: number;
  more: number;
  patience: number;
  given: number;
  crate: Crate | null;
  starsAt?: readonly number[];
}

/** The endless crate: how many stones lie in it, how many letters wait in the sack, what a word brings back into it by its length, and what an empty try costs. */
export interface Crate { stones: number; sack: number; back: readonly number[]; miss: number }

export type GameEvent =
  /** A letter joined the line (`n` letters long now), or was taken back. */
  | { type: 'pick'; id: number; n: number }
  | { type: 'back'; n: number }
  /** A stone that the line cannot reach. */
  | { type: 'far'; id: number }
  /** A word of the board (or, in the crate, any word). */
  | { type: 'found'; word: string; ids: readonly number[]; slot: number; points: number; gold: boolean }
  /** A word that is not on the board. */
  | { type: 'jar'; word: string; ids: readonly number[]; points: number }
  /** A word found before. */
  | { type: 'again'; word: string; ids: readonly number[]; slot: number }
  /** Letters that make no word the game knows. `cost`: a leaf fell, or a letter from the sack. */
  | { type: 'no'; ids: readonly number[]; cost: boolean }
  /** A letter has landed in its place. */
  | { type: 'land'; cell: number; n: number; last: boolean }
  /** A word of the board is whole; `free`: the words that cross it finished it. */
  | { type: 'whole'; slot: number; word: string; free: boolean }
  /** The crate: a stone pops out, one drops in, one hits something. */
  | { type: 'pop'; id: number; n: number; of: number; ch: Letter; gold: boolean; x: number; y: number }
  | { type: 'drop'; id: number }
  | { type: 'hit'; id: number; force: number }
  | { type: 'shuffle' }
  | { type: 'stir' }
  /** A friend points: at which stones, one after another, and for which word of the board. */
  | { type: 'point'; ids: readonly number[]; slot: number; asked: boolean }
  /** The sack is empty: these are the last letters. */
  | { type: 'last' }
  | { type: 'won' }
  | { type: 'lost' };

/** What a friend points at now: the stones in order, how many of them so far. */
export interface Hint { ids: number[]; n: number; slot: number; since: number }

/** A choice of letters under way: what will lie there, which places are new, and the best try so far. */
export interface Plan { ids: number[]; ch: string[]; next: number[][]; words: number; tries: number; best: string[] | null; most: number }

export interface GameState {
  cfg: GameConfig;
  status: 'playing' | 'won' | 'lost';
  cause?: 'leaves' | 'letters';
  rng: number;
  step: number;
  timeMs: number;
  score: number;
  stones: Stone[];
  /** The stones of the word being made, in order. */
  path: number[];
  cells: Cell[];
  slots: Slot[];
  flights: Flight[];
  /** Words found that the board does not ask for. */
  jar: string[];
  /** Words found, all told; and the longest. */
  words: number;
  longest: string;
  tried: Set<string>;
  leaves: number;
  misses: number;
  missRow: number;
  /** How often a friend was asked. */
  asked: number;
  /** Steps without a letter touched. */
  quiet: number;
  hint: Hint | null;
  /** The crate: its width, its letters to come, what is due to leave and to arrive, and how long it has been still. */
  w: number;
  sack: number;
  popped: { id: number; at: number; n: number; of: number }[];
  coming: { stone: Stone; at: number }[];
  rest: number;
  /** The letters of the stones to come, being chosen a try a step (`lookAhead`). */
  plan: Plan | null;
  /** Nothing is seen to fall (reduced motion): the heap lies as it will at once. */
  swift: boolean;
  /** The words that lie in the crate now, once it is still (null until counted). */
  lying: { word: string; ids: number[] }[] | null;
  nextId: number;
  goldDue: number;
  endAt: number;
  events: GameEvent[];
}
