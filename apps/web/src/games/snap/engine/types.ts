import type { FriendId } from '../../kit/cast';
import type { Mode, Text } from '../../kit/types';

export type { Locale, Mode, Text } from '../../kit/types';

/**
 * Snap! („Trosc!”): the friends get a picnic ready, and long things are bent until they give and are shared. One thing
 * at a time lies on the table; it is taken by its ends and bent. How far it is bent is one number, the bend: 0 is
 * straight, 1 is where a plain thing gives, below 0 it is bent the other way. Each material has one rule of its own.
 * Pure data: nothing here knows a canvas, a clock or the DOM.
 */

/**
 * plain: bent far enough, it gives · brisk: in one go, or it only frays · gentle: slowly, or it crumbles · hold: to
 * the mark, and stay there · order: several lines, one after another · beat: a push while the light is over the
 * crease · fro: to and fro until it is worn · spring: pushed right through, or it swings back.
 */
export type Rule = 'plain' | 'brisk' | 'gentle' | 'hold' | 'order' | 'beat' | 'fro' | 'spring';
export const RULES: readonly Rule[] = ['plain', 'brisk', 'gentle', 'hold', 'order', 'beat', 'fro', 'spring'];

/**
 * What is snapped. For the picnic: a breadstick, chocolate, a biscuit, a salty pretzel stick. For the fire: a dry twig,
 * birch bark. From the garden: a pea pod, a carrot, celery. In the snow: an icicle, thin ice, a candy cane,
 * gingerbread. For the nest: a green twig, a willow switch.
 */
export type ThingKind = 'grisina' | 'ciocolata' | 'biscuit' | 'covrig' | 'creanga' | 'scoarta' | 'pastaie' | 'morcov' | 'telina'
  | 'turture' | 'gheata' | 'baston' | 'turta' | 'verde' | 'nuia';
export const KINDS: readonly ThingKind[] = ['grisina', 'ciocolata', 'biscuit', 'covrig', 'creanga', 'scoarta', 'pastaie', 'morcov', 'telina', 'turture', 'gheata', 'baston', 'turta', 'verde', 'nuia'];
/** What is eaten once it is snapped; the rest is used. */
export const FOOD: ReadonlySet<ThingKind> = new Set(['grisina', 'ciocolata', 'biscuit', 'covrig', 'pastaie', 'morcov', 'telina', 'baston', 'turta']);

export interface ThingSpec {
  kind: ThingKind;
  rule: Rule;
  /** `order`: the lines from left to right, each with its place in the order (1 first). */
  lines?: readonly number[];
  /** A giant of its kind: thicker, longer, and there is some for everybody. */
  big?: boolean;
}

/** One line a thing gives along: where it is, -1 (the left end) to 1, its place in the order, and whether it has given. */
export interface Line { at: number; order: number; done: boolean }

/** What went wrong, softly: some crumbs fell and the thing is still there to try again. */
export type SlipKind = 'fray' | 'crumble' | 'crush' | 'wrong' | 'early' | 'swing';

/**
 * What the player does, written before a step. A finger, a mouse or a stick grips the thing and says how far
 * (`raw`, in bends from where it took hold); a key, a button or a switch only pushes: a tap is a small nudge that stays,
 * holding is a push that gathers pace.
 */
export interface Input {
  grip: boolean;
  raw: number;
  /** 1 the ends go down, -1 up, 0 not pushed. */
  push: -1 | 0 | 1;
  /** The push has no direction of its own: to and fro takes the side whose turn it is. */
  auto: boolean;
  /** The half that is held, where it matters (lines in order): -1 left, 1 right, 0 whichever is next. */
  side: -1 | 0 | 1;
}

/** The thing on the table. */
export interface Thing {
  spec: ThingSpec;
  lines: Line[];
  /** The line that bends now (an index into `lines`). */
  at: number;
  /** How hard it is pushed, in bends, and the bend it answers with, now and a step ago (the picture draws between). */
  drive: number;
  bend: number;
  was: number;
  /** The bend's pace, smoothed, in bends a second. */
  pace: number;
  /** The finger's reading that counts as straight. */
  base: number;
  /** After a slip the hold is lost until the player lets go or turns back. */
  lock: boolean;
  lockAt: number;
  /** Steps a push has lasted (-1: none), whether it is used up, and the side it bends to. */
  pushAge: number;
  /** Steps of a tap's nudge still to come. */
  nudge: number;
  spent: boolean;
  dir: -1 | 1;
  /** Whether the last force on it was a push (it then settles slowly, so taps add up). */
  byPush: boolean;
  /** How far the cracks have run, 0 to 1. */
  crack: number;
  /** brisk: seconds since it began to bend in earnest; past the time it frays, 0 to 1. */
  rise: number;
  fray: number;
  /** gentle: how near it is to crumbling, 0 to 1. */
  stress: number;
  /** hold: how much of the stay is done, 0 to 1. */
  stay: number;
  /** fro: bends made, and the side of the last. */
  wear: number;
  last: -1 | 0 | 1;
  /** beat: where the light is, -1 to 1 along the thing (and a little past both ends), whether it is over the crease, and the push as it came. */
  light: number;
  lit: boolean;
  litAt: number;
  /** spring: seconds under strain. */
  strain: number;
  /** order: the wrong line was tried and told. */
  told: boolean;
  slips: number;
  /** Steps nobody has touched it. */
  idle: number;
}

export interface GameConfig {
  mode: Mode;
  levelId: string;
  seed: number;
  things: readonly ThingSpec[];
  unit: number;
  /** In the second half of its unit: the place is an hour on. */
  late: boolean;
  who: readonly [FriendId, FriendId];
  /** Slips the table bears; one more and there are too many crumbs. */
  crumbs: number;
  /** 1 as designed; above 1 every rule is more patient. */
  ease: number;
  /** The second star: clean snaps in a row. The third: at most so many slips. */
  par: { streak: number; slips: number };
}

export interface LevelDef {
  id: string;
  unit: number;
  index: number;
  title: Text;
  tip?: Text;
  boss?: boolean;
  /** Whose table it is, and who came to help. */
  who: readonly [FriendId, FriendId];
  things: readonly ThingSpec[];
  crumbs: number;
  ease?: number;
  streak: number;
  slips: number;
}

export interface GameState {
  cfg: GameConfig;
  status: 'playing' | 'won' | 'lost';
  cause?: 'crumbs';
  step: number;
  timeMs: number;
  input: Input;
  /** A thing comes to the table; it is there to be bent; it has just given. */
  phase: 'enter' | 'work' | 'after';
  wait: number;
  /** Which thing of the list it is, and the thing. */
  index: number;
  thing: Thing;
  /** Things snapped, those without a slip, and slips in all. */
  done: number;
  clean: number;
  /** Of what was snapped, what was shared out and eaten. */
  eaten: number;
  slips: number;
  streak: number;
  maxStreak: number;
  score: number;
}

export type GameEvent =
  | { type: 'enter'; index: number }
  | { type: 'ready'; index: number }
  /** The thing was taken hold of. */
  | { type: 'grab' }
  /** A little more bent: the creak (`level` 0 to 1, how near it is to giving). */
  | { type: 'creak'; level: number }
  /** brisk: too slow, it begins to fray. gentle: too quick, it begins to crumble. */
  | { type: 'warn'; rule: Rule }
  /** hold: it is at the mark. beat: the light is over the crease. */
  | { type: 'mark' }
  | { type: 'light' }
  /** fro: worn a little more. */
  | { type: 'wear'; n: number; of: number; side: -1 | 1 }
  /** order: the other line is first. */
  | { type: 'notyet' }
  /** order: a line has given and the piece beyond it is free (`side` its end), `left` more to go. */
  | { type: 'line'; at: number; side: -1 | 1; left: number; points: number; bend: number }
  | { type: 'slip'; kind: SlipKind; left: number }
  /** It gave: `clean` without a slip. */
  | { type: 'snap'; at: number; clean: boolean; streak: number; points: number; bend: number; pace: number; side: -1 | 1 }
  | { type: 'won' }
  | { type: 'lost' };
