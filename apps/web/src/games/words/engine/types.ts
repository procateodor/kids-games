import type { Difficulty, Locale, Mode, Text } from '../../kit/types';

/** What the game's letters are: the ones of the two languages, each a letter of its own (Ă is not an A with a hat). */
export type Letter = string;
/** A ladybird sits on the stone: it stands for whatever letter its word needs (D-254). */
export const JOKER = '*';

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

/** What stands beside a word and helps to find it: its picture, its family's sign, the mirror between two words, a friend's words above the board, or nothing. */
export type Card = 'picture' | 'family' | 'mirror' | 'none';
/** A word of the board: its cells in reading order, whether it runs down, and the cell of its card. */
export interface Slot { word: string; cells: readonly number[]; down: boolean; px: number; py: number; card: Card; got: boolean }

/** A letter on its way to its place: from which stone, when it leaves and when it lands (steps). */
export interface Flight { from: number; ch: Letter; cell: number; slot: number; at: number; lands: number; last: boolean }

/** A word on the board: the word (its syllables parted by a hyphen where each is one stone; in a gap round the letter it lacks is a capital), the column and row of its first letter, and whether it runs down. */
export type Put = readonly [word: string, x: number, y: number, down?: 1];

/**
 * What is played (rounds.ts says how each is written): words that cross; words that lack a letter; any words at all;
 * a friend's sentence that lacks a word; words and their mirrors; a ladder where one letter changes; the crate.
 */
export type Kind = 'cross' | 'gap' | 'free' | 'say' | 'mirror' | 'ladder' | 'crate';
/** What is asked in the crate: words; words of four letters or more; the golden letters let out; the heap made low enough for a friend to climb out; words, of which a family's count twice. */
export type Aim = 'words' | 'long' | 'gold' | 'low' | 'animals';
export interface Round {
  kind: Kind;
  letters: readonly string[];
  put: readonly Put[];
  /** Which of the letters has a golden rim (-1: none), and how many words or stones are asked for where there are no places. */
  gold: number;
  need: number;
  family?: string;
  text?: string;
  aim?: Aim;
  stones?: number;
  sack?: number;
  /** Ladybirds that lie in the crate from the start. */
  jokers?: number;
}

export interface LevelDef {
  id: string;
  unit: number;
  /** 1-based within the unit. */
  index: number;
  title: Text;
  tip: Text;
  boss?: boolean;
  /** What it is about (levels.ts, `TIPS`): the goal's words are chosen by it. */
  idea: string;
  /** Tries that may find nothing before the twig is bare; what grows a leaf back: every word, or every board. */
  leaves: number;
  grow: 'word' | 'board';
  /** The second star: so many words for the jar; 0 asks to do with little of a friend's help instead, `asks` times at most. */
  more: number;
  asks: number;
  /** Whether a touched picture tells the first letter of its word too. */
  tells: boolean;
  /** The third star: so many tries that found nothing at most. */
  misses: number;
  /** Seconds of quiet before a friend points at the first letters. */
  patience: number;
  /** How many letters each word begins with, already there (never all of them, and none in the rounds that show a word already). */
  given: number;
}

export interface GameConfig {
  mode: Mode;
  levelId: string;
  locale: Locale;
  difficulty?: Difficulty;
  seed: number;
  /** A level's rounds, one after another; none in the endless crate. */
  rounds: readonly Round[];
  leaves: number;
  grow: 'word' | 'board';
  misses: number;
  more: number;
  asks: number;
  tells: boolean;
  patience: number;
  given: number;
  crate: Crate | null;
  /** The last board of a unit: a picture opens over it when it is full. */
  feast?: boolean;
  /** Words of the family that counts twice in a crate that asks for them. */
  family?: ReadonlySet<string>;
  /** Endless: the words a friend may hold up a picture of (those that have one). */
  wishes?: Pick<ReadonlySet<string>, 'has'>;
  starsAt?: readonly number[];
}

/** The endless crate: how many stones lie in it, how many letters wait in the sack, what a word brings back into it by its length, and what an empty try costs. */
export interface Crate { stones: number; sack: number; back: readonly number[]; miss: number; aim?: Aim }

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
  /** A word where any will do: the `n`th on the list. */
  | { type: 'listed'; word: string; ids: readonly number[]; n: number; points: number; gold: boolean }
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
  /** The word just found was a long one: the last of the stones to come, `id`, is a golden one, made of its `n` letters (D-283). */
  | { type: 'golden'; id: number; n: number }
  | { type: 'hit'; id: number; force: number }
  | { type: 'shuffle' }
  /** A ladybird has come into the crate; and the letter that one has stood for. */
  | { type: 'joker'; id: number }
  | { type: 'became'; id: number; ch: Letter }
  /** A friend holds up the picture of a word that lies in the crate, or takes it down (null); it was found: so many letters for the sack. */
  | { type: 'wish'; word: string | null }
  | { type: 'granted'; word: string; letters: number }
  | { type: 'stir' }
  /** A friend points: at which stones, one after another, and for which word of the board. */
  /** A picture was touched: what it is gets told, and in the first unit its word's first letter. */
  | { type: 'tell'; slot: number; first: string }
  | { type: 'point'; ids: readonly number[]; slot: number; asked: boolean }
  /** The sack is empty: these are the last letters. */
  | { type: 'last' }
  /** What a level's crate asks for has come nearer (a golden letter is out, the heap is lower, a word counted twice). */
  | { type: 'nearer'; by: number }
  /** The next round of the level is on the table. */
  | { type: 'round'; n: number }
  /** A unit's last board is full: its picture opens. */
  | { type: 'feast' }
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
  /** Which round is on the table, and what of its aim is done where there are no places to fill. */
  round: number;
  got: number;
  /** Words found where any will do. */
  list: { word: string; gold: boolean }[];
  /** The crate on the table, or null when it is a board. */
  crate: Crate | null;
  /** How often in a row letters were changed because no word reached a golden one. */
  stirs: number;
  /** What was typed of the line (a syllable is chosen by its first letters). */
  typed: string;
  /** Words found that the board does not ask for. */
  jar: string[];
  /** Words found, all told; and the longest. */
  words: number;
  longest: string;
  tried: Set<string>;
  leaves: number;
  misses: number;
  missRow: number;
  /** A friend has pointed since the last word: a try costs nothing now. */
  aided: boolean;
  /** How often a friend was asked. */
  asked: number;
  /** The picture last touched: help is about its word. */
  eyed: number | undefined;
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
  lying: { word: string; ids: number[]; wild?: boolean }[] | null;
  nextId: number;
  goldDue: number;
  /** Words found with no empty try before them since the last ladybird, the ladybirds due, and those used. */
  clean: number;
  jokerDue: number;
  jokers: number;
  /** The word whose picture a friend holds up, and after how many words the next one comes. */
  wish: string | null;
  wishAt: number;
  wished: string[];
  endAt: number;
  events: GameEvent[];
}
