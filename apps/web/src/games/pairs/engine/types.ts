/**
 * Pairs („Perechile”, game id `perechile`; D-163): the engine's vocabulary. Pure data, no DOM.
 *
 * Cards lie face down on the meadow. A child turns two: a pair stays up, two that differ turn back after a short
 * look. The cards show Poiana's seven friends and each friend's own thing (the rabbit's carrot, the bear's honey). A
 * pair is two cards the same, or, on the boards that ask for it, a friend and the thing that is theirs.
 *
 * A card keeps its `id` for the whole board; its `slot` is its place on the table (the picture lays the slots out as
 * rows and columns: engine/layout.ts) and changes only when two cards trade places.
 */

import type { Difficulty, Mode, Text } from '../../kit/types';

export type { Difficulty, Locale, Mode, Text } from '../../kit/types';

/** The seven friends, in the cast's own order. */
export const FRIENDS = ['tup', 'martinel', 'ilinca', 'oac', 'mimi', 'nori', 'sori'] as const;
export type FriendId = (typeof FRIENDS)[number];

/** Each friend's own thing: the carrot, the honey, the leaf, the lily pad, the bow, the raindrop, the sunflower. */
export const THINGS = ['carrot', 'honey', 'leaf', 'lily', 'bow', 'drop', 'sunflower'] as const;
export type ThingId = (typeof THINGS)[number];
export const THING_OF: Record<FriendId, ThingId> = { tup: 'carrot', martinel: 'honey', ilinca: 'leaf', oac: 'lily', mimi: 'bow', nori: 'drop', sori: 'sunflower' };

/** What a card shows. */
export type FaceId = FriendId | ThingId;
export const isFriend = (f: FaceId): f is FriendId => (FRIENDS as readonly string[]).includes(f);
/** Whose a face is: the friend themselves, or the friend the thing belongs to. */
export const friendOf = (f: FaceId): FriendId => (isFriend(f) ? f : FRIENDS.find((who) => THING_OF[who] === f)!);

/** What makes a pair on a board: two cards the same, or a friend and their thing. */
export type PairKind = 'same' | 'belong';

/**
 * How the partners lie to each other, where a board has a rule for it (told before the start): one in each half of the
 * table (a friend's thing always in the other half from the friends); side by side; the table folded in the middle like
 * a mirror; the second half laid out just as the first.
 */
export type Lay = 'halves' | 'near' | 'mirror' | 'copy';

/** One board: how many pairs, what makes a pair, and how long every card is shown before the first turn (0: not at all). */
export interface BoardSpec {
  pairs: number;
  kind: PairKind;
  peekMs: number;
  lay?: Lay;
  /** The peek goes along the table, one line of cards after another, and not over all of it at once. */
  wave?: boolean;
  /** Pairs with a lantern on them (D-254): found, one shows the cards that lie round its two for a moment. Endless deals them by the board's size. */
  lanterns?: number;
}

/** What ends a run that is not won: the tries ran out, the clock did, or (calm endless) the mistakes allowed were made. */
export type LoseCause = 'turns' | 'time' | 'mistakes';

/** A level: one board and what it asks. The deal comes from the run's seed, so every try is a new deal. */
export interface LevelDef {
  id: string;
  unit: 1 | 2 | 3;
  /** 1..8 within the unit; 8 is the boss. */
  index: number;
  boss?: boolean;
  title: Text;
  /** A line about what is new here, shown before the start. */
  tip?: Text;
  board: BoardSpec;
  /** How many tries (two cards turned is one try) the level allows; none when left out. */
  turnLimit?: number;
  timeLimitSec?: number;
  /** Seconds between two trades of places; none when left out. */
  swapEverySec?: number;
  /** Stars: ★ find every pair, ★ with at most `two` mistakes, ★ with at most `three`. */
  par: { three: number; two: number };
}

/** Everything a run needs, built from a level or from an endless difficulty. */
export interface GameConfig {
  mode: Mode;
  levelId: string;
  difficulty?: Difficulty;
  seed: number;
  /** The boards in order. The adventure has one; endless goes through the list and then repeats its last. */
  boards: readonly BoardSpec[];
  /** Tries allowed (0: any number). */
  turnLimit: number;
  /** The clock at the start, in ms (0: no clock); in endless every pair adds `clockPerPairMs`, never past `clockCapMs`. */
  clockMs: number;
  clockPerPairMs: number;
  clockCapMs: number;
  /** What a mistake takes off the clock, in ms: turning cards without looking cannot outrun it. */
  clockPerMistakeMs: number;
  /** Calm endless: the run ends at this many mistakes (0: no such end). */
  mistakeBudget: number;
  /** Ms of play between two trades of places (0: never). */
  swapEveryMs: number;
  par: { three: number; two: number };
  /** Endless: the scores for 1, 2 and 3 stars. */
  starsAt?: readonly [number, number, number];
}

export interface Card {
  id: number;
  face: FaceId;
  /** Which pair of the board it belongs to: its partner has the same number. */
  pair: number;
  /** Its place on the table, 0 .. cards − 1. */
  slot: number;
  up: boolean;
  matched: boolean;
  /** Its face has been shown to the player (at the peek, or by a turn). */
  seen: boolean;
  /** Its pair carries the lantern. */
  lantern: boolean;
}

export type Status = 'playing' | 'won' | 'lost';
/** Where a board is: every card shown before the first turn; in play; done, the next one about to be dealt (endless). */
export type Stage = 'peek' | 'play' | 'between';

export interface GameState {
  cfg: GameConfig;
  status: Status;
  cause: LoseCause | null;
  rng: number;
  tick: number;
  /** All the time simulated, in ms. */
  timeMs: number;
  /** Which board this is (0 in the adventure) and what it asks. */
  board: number;
  spec: BoardSpec;
  /** The cards, by id. */
  cards: Card[];
  stage: Stage;
  /** When the peek ends, or when the next board is dealt. */
  stageUntilMs: number;
  /** The cards turned up and not matched, in the order they were turned: none, one, or the two that differ. */
  picked: number[];
  /** When the two that differ turn back (0: nothing to turn back). */
  hideAtMs: number;
  /** Time played on this board, the peek left out: what the speed bonus is counted from. */
  boardMs: number;
  /** The clock: ms left (stays 0 where there is no clock). */
  clockMs: number;
  /** Tries made (two cards turned is one), and tries left where they are limited. */
  turns: number;
  turnsLeft: number;
  /** Pairs found on this board, and in the whole run. */
  found: number;
  foundAll: number;
  mistakes: number;
  /** Pairs in a row with no mistake between them, and the longest such row. */
  streak: number;
  maxStreak: number;
  score: number;
  boardsDone: number;
  /** Two cards about to trade places, and when they do; null when no trade is announced. */
  swap: { a: number; b: number; atMs: number } | null;
  /** When the next trade is announced. */
  nextSwapMs: number;
  /** Boosts (D-174): boards still to be shown for a moment before play, mistakes allowed on top of the budget. */
  /** The cards a lantern shows now (face down all the same: a press turns one as ever), and until when; the lanterns found. */
  lit: number[];
  litUntilMs: number;
  lanterns: number;
  /** Endless: this board is the party table; the boards done since the last one, and the party tables dealt. */
  party: boolean;
  sinceParty: number;
  parties: number;
  peeksLeft: number;
  extraMistakes: number;
}

export type PairsEvent =
  /** A new board is on the table (endless; the first is there from the start). */
  | { type: 'deal'; board: number; party: boolean }
  /** The lantern's light falls on these cards, and is out again. */
  | { type: 'light'; ids: readonly number[] }
  | { type: 'lightEnd' }
  /** A peek that goes along the table shows its next line. */
  | { type: 'peekLine'; line: number }
  /** The peek is over: every card lies face down. */
  | { type: 'peekEnd' }
  | { type: 'up'; id: number }
  | { type: 'pair'; a: number; b: number; streak: number; points: number }
  /** Two that differ; `mistake` when the player had seen enough to know better. */
  | { type: 'miss'; a: number; b: number; mistake: boolean }
  /** The two that differed lie face down again. */
  | { type: 'down'; a: number; b: number }
  | { type: 'swapWarn'; a: number; b: number }
  | { type: 'swap'; a: number; b: number }
  | { type: 'swapOff' }
  /** Every pair of the board is found; `bonus` is the points for speed. */
  | { type: 'boardDone'; board: number; bonus: number }
  | { type: 'win' }
  | { type: 'lose'; cause: LoseCause };
