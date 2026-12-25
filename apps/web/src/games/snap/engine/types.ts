import type { FriendId } from '../../kit/cast';
import type { Difficulty, Mode, Text } from '../../kit/types';

export type { Difficulty, Locale, Mode, Text } from '../../kit/types';

/**
 * Snap! („Trosc!”): the friends get a picnic ready, and long things are bent until they give and are shared. One thing
 * at a time lies on the table; it is taken by its ends and bent. How far it is bent is one number, the bend: 0 is
 * straight, 1 is where a plain thing gives, below 0 it is bent the other way. Each material has one rule of its own.
 * Pure data: nothing here knows a canvas, a clock or the DOM.
 */

/**
 * plain: bent far enough, it gives · brisk: in one go, or it only frays · gentle: slowly, or it crumbles · hold: to
 * the mark, and stay there · order: several lines, one after another · beat: a push while the light is over the
 * crease · fro: to and fro until it is worn · spring: pushed right through, or it swings back · pile: a bundle, that
 * gives stick by stick in one long pull · heave: a friend pulls at the other end, „hei-rup!”, and it gives to both.
 */
export type Rule = 'plain' | 'brisk' | 'gentle' | 'hold' | 'order' | 'beat' | 'fro' | 'spring' | 'pile' | 'heave';
export const RULES: readonly Rule[] = ['plain', 'brisk', 'gentle', 'hold', 'order', 'beat', 'fro', 'spring', 'pile', 'heave'];
/** A turn of a rule. hold: 1, the mark wanders. beat: 1, the light flies to and fro; 2, it hops from place to place. */
export type Way = 0 | 1 | 2;
/** What a line asks: a rule and its turn. */
export interface Ask { rule: Rule; way: Way }

/**
 * What is snapped. For the picnic: a breadstick, chocolate, a biscuit, a salty pretzel stick. For the fire: a dry twig,
 * birch bark. From the garden: a pea pod, a carrot, celery. In the snow: an icicle, thin ice, a candy cane,
 * gingerbread. For the nest: a green twig, a willow switch. By night: a light stick, that shines once it is snapped. In
 * the workshop: chalk, dried clay. For the feast: spaghetti, a hazelnut.
 */
export type ThingKind = 'grisina' | 'ciocolata' | 'biscuit' | 'covrig' | 'creanga' | 'scoarta' | 'pastaie' | 'morcov' | 'telina'
  | 'turture' | 'gheata' | 'baston' | 'turta' | 'verde' | 'nuia' | 'lumina' | 'creta' | 'lut' | 'paste' | 'aluna';
export const KINDS: readonly ThingKind[] = ['grisina', 'ciocolata', 'biscuit', 'covrig', 'creanga', 'scoarta', 'pastaie', 'morcov', 'telina', 'turture', 'gheata', 'baston', 'turta', 'verde', 'nuia', 'lumina', 'creta', 'lut', 'paste', 'aluna'];
/** What is eaten once it is snapped; the rest is used. */
export const FOOD: ReadonlySet<ThingKind> = new Set(['grisina', 'ciocolata', 'biscuit', 'covrig', 'pastaie', 'morcov', 'telina', 'baston', 'turta', 'paste', 'aluna']);

export interface ThingSpec {
  kind: ThingKind;
  rule: Rule;
  way?: Way;
  /** `order`: the lines from left to right, each with its place in the order (1 first; the same place: whichever the child likes), and what each asks where they are not all plain. */
  lines?: readonly number[];
  each?: readonly Ask[];
  /** How long its pieces are, from left to right, where they are not alike: no dots then, a friend shows how long a piece it wants. */
  sizes?: readonly number[];
  /** Its dots are for remembering: they are gone while it is bent, and come back when it is let be. */
  veil?: boolean;
  /** A giant of its kind: thicker, longer, and there is some for everybody. */
  big?: boolean;
}

/** One line a thing gives along: where it is, -1 (the left end) to 1, its place in the order, and whether it has given. */
export interface Line extends Ask { at: number; order: number; done: boolean }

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
  /** Several things to choose from: the one that was touched (-1: none). */
  take: number;
}

/** The thing on the table. */
export interface Thing {
  spec: ThingSpec;
  lines: Line[];
  /** The line that bends now (an index into `lines`), and what is asked there. */
  at: number;
  rule: Rule;
  way: Way;
  /** Steps it has been worked at (the light and the mark move by it), and `hold`: where the mark is now, in bends. */
  clock: number;
  mark: number;
  /** How hard it is pushed, in bends, and the bend it answers with, now and a step ago (the picture draws between). */
  drive: number;
  bend: number;
  was: number;
  /** The bend's pace, smoothed, in bends a second. */
  pace: number;
  /** The finger's reading that counts as straight. */
  base: number;
  /** After a slip the hold is lost until the player lets go or turns back (from the farthest it went, `lockAt`). */
  lock: boolean;
  lockAt: number;
  /** After a slip or a line: steps the finger's pull does not count yet, where it was a step ago, and whether its way back to where it took hold is no pull either. */
  rest: number;
  hand: number;
  back: boolean;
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
  /** fro: bends made, and the side of the last. pile: sticks that gave. heave: pulls that counted. */
  wear: number;
  last: -1 | 0 | 1;
  /** beat: where the light is, -1 to 1 along the thing (and a little past both ends), whether it is over the crease, and the push as it came. */
  light: number;
  lit: boolean;
  litAt: number;
  /** spring: seconds under strain. pile: the bend at which the next stick gives. */
  strain: number;
  /** heave: how hard the friend pulls now, 0 to 1, and whether this pull of its has counted. */
  wind: number;
  met: boolean;
  /** Dots to remember: whether they are gone, and steps they are shown all the same. */
  veiled: boolean;
  peek: number;
  /** Whether this line is still at its first go (it was not let go or turned back half way, slipped, or its moment missed), and how far it has been bent (below 0: only by the stroke that took the last line). */
  first: boolean;
  peak: number;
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
  /** How many of what is left lie there to choose from (1: they come in their order). Endless: a level's worth more as it goes on. */
  pick: number;
  /** Whose tables they are, one after another (a level has one). */
  tables: readonly Table[];
  /** Slips the table bears; one more and there are too many crumbs. Endless: spoiled orders. */
  crumbs: number;
  /** Slips on one thing after which it gives anyway; endless: after which its order is spoiled. */
  mercy: number;
  /** 1 as designed; above 1 every rule is more patient. Endless: how much less with each table, and the least. */
  ease: number;
  grow?: readonly [less: number, least: number];
  /** The second star: lines in a row that gave at the first go. The third: at most so many slips. */
  par: { streak: number; slips: number };
  difficulty?: Difficulty;
  /** Endless: the score each star asks for. */
  starsAt?: readonly [number, number, number];
}
/** A table: its unit (the place, its goods), whether it is the unit's second half (the place is an hour on), and who sits at it. */
export interface Table { unit: number; late: boolean; who: readonly [FriendId, FriendId] }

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
  pick: number;
  crumbs: number;
  ease: number;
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
  /** One is chosen of several; it comes to the table; it is there to be bent; it has just given. */
  phase: 'pick' | 'enter' | 'work' | 'after';
  wait: number;
  /** How many came before it, and the thing. */
  index: number;
  thing: Thing;
  /** What is still to come (places in `cfg.things`), and while one is chosen: which is marked for the keys, whether they were let go since, which one a friend wishes for (-1: none) and which friend. */
  left: number[];
  eye: number;
  armed: boolean;
  wish: number;
  asks: 0 | 1;
  /** Things snapped, those without a slip, and slips in all. */
  done: number;
  clean: number;
  /** Of what was snapped, what was shared out and eaten. */
  eaten: number;
  slips: number;
  /** Lines in a row that gave at the first go. */
  streak: number;
  maxStreak: number;
  score: number;
  rng: number;
  /** Endless: the table's number, from 1; how many things were done before it; an order more that may be spoiled (bought); and things for which every rule is patient (bought). */
  wave: number;
  from: number;
  spare: number;
  patient: number;
}

export type GameEvent =
  /** `n` things to choose from. */
  | { type: 'pick'; n: number }
  | { type: 'eye'; at: number }
  | { type: 'picked'; at: number; wished: boolean }
  | { type: 'enter'; index: number }
  | { type: 'ready'; index: number }
  /** The thing was taken hold of. */
  | { type: 'grab' }
  /** A little more bent: the creak (`level` 0 to 1, how near it is to giving). */
  | { type: 'creak'; level: number }
  /** brisk: too slow, it begins to fray. gentle: too quick, it begins to crumble. */
  | { type: 'warn'; rule: Rule }
  /** hold: it is at the mark. beat: the light is over the crease. heave: the friend begins to pull. */
  | { type: 'mark' }
  | { type: 'light' }
  /** fro: worn a little more. pile: a stick of the bundle gave. heave: both pulled, and it cracked. */
  | { type: 'wear'; n: number; of: number; side: -1 | 1 }
  /** order: the other line is first. */
  | { type: 'notyet' }
  /** order: a line has given and the piece beyond it is free (`side` its end), `left` more to go. */
  | { type: 'line'; at: number; side: -1 | 1; left: number; points: number; bend: number; first: boolean }
  /** `spoiled`: endless, the order is lost with it (`spare`: forgiven). */
  | { type: 'slip'; kind: SlipKind; left: number; spoiled: boolean; spare: boolean }
  /** It gave: `clean` without a slip, `first` at the first go. */
  | { type: 'snap'; at: number; clean: boolean; streak: number; points: number; bend: number; pace: number; side: -1 | 1; first: boolean }
  /** Endless: the table is full, and the next is laid. */
  | { type: 'wave'; wave: number }
  | { type: 'won' }
  | { type: 'lost' };
