import type { HasRng } from '../../kit/rng';

/**
 * The Tournament's types (D-199). Pure data: a contestant's six numbers, a move's few, a match's state. The engine
 * knows nothing of the save or the screen; the play screen hands it a ready configuration.
 */

/** The six stats, always in this order: strength, agility, skill, guard, stamina, charm. */
export type Stats = readonly [number, number, number, number, number, number];
export const STR = 0;
export const AGI = 1;
export const SKL = 2;
export const GRD = 3;
export const STA = 4;
export const CHA = 5;
export const STAT_IDS = ['str', 'agi', 'skl', 'grd', 'sta', 'cha'] as const;
export type StatId = (typeof STAT_IDS)[number];

/** The nine moves a contestant chooses from, a champion's own signature move, and the child's champion's own (D-285). */
export const MOVE_IDS = ['fwd', 'back', 'hop', 'tap', 'push', 'shove', 'brace', 'cheer', 'rest'] as const;
export type MoveId = (typeof MOVE_IDS)[number] | 'sig' | 'own';

export type MoveKind = 'walk' | 'nudge' | 'brace' | 'cheer' | 'rest';

/** What a move is, in numbers. A sure move has no `base`. */
export interface MoveSpec {
  kind: MoveKind;
  /** The chance to work at equal skill and agility, in percent. */
  base?: number;
  /** Breath it costs. */
  cost: number;
  /** The distances it can be made from (1: side by side). */
  range: readonly [number, number];
  /** Walk: spots forward (back when negative). */
  steps?: number;
  /** Nudge: balance it takes at strength 0, spots it moves the other back, breath it knocks out. */
  force?: number;
  shift?: number;
  oof?: number;
  /** Nudge: its maker follows the other back, so the two stay side by side. */
  follow?: boolean;
  /** Nudge: a miss makes its maker stumble and lose a little balance. */
  risky?: boolean;
  /** A signature: how many times it lands in a row, what it gives its maker and whether it flusters. */
  hits?: number;
  self?: { brace?: boolean; pump?: boolean; balance?: number };
  fluster?: boolean;
}

/** Who is who: 0 the child's champion (on the left), 1 the rival. */
export type Who = 0 | 1;

export type Personality = 'careful' | 'bold' | 'tricky' | 'showy';

/** How a contestant looks: its animal, colours, pattern, hat (a champion's), and the gear it wears (a tier per slot, -1 none). */
export interface Look {
  animal: number;
  palette: number;
  pattern: number;
  hat: number;
  gear: readonly number[];
  /** One of Poiana's friends in place of an animal (drawn by the kit). */
  friend?: string;
}

export interface Corner { stats: Stats; look: Look }

/**
 * What is different about a match, the same for both: they start at the log's two ends, or side by side; the
 * log is wet; the crowd is in the mood; the air is fresh; both come out of breath; both come cheered on.
 */
export const TWISTS = ['far', 'near', 'wet', 'loud', 'air', 'tired', 'spur'] as const;
export type Twist = (typeof TWISTS)[number];

export interface GameConfig {
  mode: 'adventure';
  levelId: string;
  seed: number;
  /** 1 to 96 along the path; the league (1 to 12) and the match in it (1 to 8). */
  stage: number;
  league: number;
  match: number;
  boss: boolean;
  player: Corner;
  rival: Corner & { personality: Personality; wit: number; sig: number };
  /** The moves the child has in this match. */
  moves: readonly MoveId[];
  /** Its animal's own move can be earned here, and this many of its three flowers are open from the start; absent where it is not met yet. */
  own?: number;
  /** What is different about this match (one thing or two), if anything. */
  twists?: readonly Twist[];
  /** The turns the third star allows. */
  par: number;
  /** The match's length: after this many turns each, the referee calls it. */
  limit: number;
  /** The crowd's support after lost tries: each adds to the player's chances. */
  support: number;
  /** Steps an action, a rival's thinking and the ending take on the screen (tests play with 1). */
  pace: { act: number; think: number; end: number };
}

export interface Contestant {
  stats: Stats;
  /** Its spot on the log, 0 to 8; past either end it is in the pond. */
  pos: number;
  balance: number;
  maxBalance: number;
  breath: number;
  maxBreath: number;
  /** Until its next turn: the next nudge on it is halved. */
  braced: boolean;
  /** Its next nudge has a better chance. */
  pumped: boolean;
  /** Its next turn's chances are lower. */
  flustered: boolean;
}

/** How a match ends: one in the pond, one sitting with its white flag (wobbling, and its last breath gone), or the referee's call when the turns run out. */
export type Cause = 'pond' | 'flag' | 'call';
/** What the referee's call went by: who stands farther forward, then who has more balance, then the child's champion. */
export type CallBy = 'ground' | 'balance' | 'tie';

/** The last action, as the picture and the words need it: who did what from where, and what came of it. */
export interface Action {
  who: Who;
  move: MoveId;
  /** It worked (a sure move always does). */
  ok: boolean;
  /** The chance it had, in percent. */
  chance: number;
  /** Where the two stood before, and where they stand after. */
  from: [number, number];
  to: [number, number];
  /** Balance taken from the other, spots it was moved back, breath knocked out. */
  force: number;
  shift: number;
  oof: number;
  /** Balance or breath the mover got back. */
  gain: number;
  /** Balance the mover lost by stumbling after a big miss. */
  slip: number;
  /** The nudge met a brace. */
  blocked: boolean;
  /** The other left the match: into the pond, or sitting with its flag. */
  out: Exclude<Cause, 'call'> | null;
  /** The match's count of actions (the picture tells a new one by it). */
  n: number;
}

export type Phase = 'choose' | 'act' | 'end';

export interface GameState extends HasRng {
  cfg: GameConfig;
  status: 'playing' | 'won' | 'lost';
  side: [Contestant, Contestant];
  turn: Who;
  phase: Phase;
  /** Steps left of the action shown, of the rival's thinking, or of the ending. */
  wait: number;
  /** The child's choice, taken at the next step. */
  pick: MoveId | null;
  last: Action;
  /** The player's turns taken, and both sides' in all. */
  turns: number;
  /** The player's balance never fell under a third. */
  steady: boolean;
  /** Turns until the champion's signature is ready again, and whether it was seen. */
  sigWait: number;
  sigSeen: boolean;
  /** Who goes out and how, once decided. */
  out: { who: Who; cause: Cause } | null;
  /** What the referee's call went by, when the match ended so. */
  call: CallBy | null;
  /** The player's nudges that landed, and the most in a row. */
  landed: number;
  row: number;
  maxRow: number;
  /** The flowers on the lily pad (0 to 3): each nudge of the child's that lands opens one (a big shove two), and three give its champion's own move. */
  flowers: number;
  /** The third flower has just opened: the rival looks at the medal being made before it thinks of its move. */
  bloom: boolean;
  timeMs: number;
}

export type GameEvent =
  | { type: 'act'; a: Action }
  /** The third flower has opened: the child's own move is ready. */
  | { type: 'ready' }
  | { type: 'turn'; who: Who }
  | { type: 'sig' }
  | { type: 'wobbly'; who: Who }
  /** The child's turn begins with few turns left before the referee's call. */
  | { type: 'soon'; left: number }
  /** The turns ran out: the referee names the winner. */
  | { type: 'call'; winner: Who; by: CallBy }
  | { type: 'won'; cause: Cause }
  | { type: 'lost'; cause: Cause };
