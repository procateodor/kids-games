import type { HasRng } from '../../kit/rng';
import type { Difficulty, Mode, Text } from '../../kit/types';

export type { Difficulty, Locale, Text } from '../../kit/types';

/**
 * Heroes of the Meadow („Eroii Poienii”, D-197): the types of its engine. A stage is two parts in one run: the team is
 * placed on a three by three grid, then the match plays by itself in fixed steps while the player releases the
 * heroes' specials. Nobody is hurt: a Grump whose sulk is gone dances off, a hero whose pep is gone sits down to rest.
 */

/** The four families, in the circle of advantage: each cheers the next one a quarter better (the sky cheers the meadow). */
export type Family = 0 | 1 | 2 | 3;
export type Role = 'guard' | 'cheer' | 'toss' | 'help' | 'trick';

export type HeroId =
  | 'tup' | 'martinel' | 'ilinca' | 'zuzu' | 'oac' | 'ghimpi' | 'mimi' | 'roni' | 'tibi' | 'lulu'
  | 'ula' | 'nori' | 'sori' | 'libi' | 'testi' | 'cioc' | 'bubu' | 'rica' | 'pufi' | 'lici';

export type GrumpId =
  | 'mof' | 'plici' | 'puf' | 'iute' | 'ploaie' | 'oglinda' | 'ghem' | 'tuna' | 'ceata' | 'bocet'
  | 'gheata' | 'vartej' | 'umbra' | 'geaman' | 'ecou' | 'stea' | 'mini' | 'boss';

/** What a move does, as a row of a table: the deed, whom it reaches, how strongly, and for how long (seconds). */
export type OpName = 'hit' | 'heal' | 'shield' | 'slow' | 'daze' | 'gloom' | 'mark' | 'push' | 'pull' | 'haste' | 'boost' | 'clean' | 'spark' | 'wake' | 'call' | 'drain' | 'regain' | 'huff';
/**
 * Whom: of the other side `tgt` (the one it faces), `all`, `area` (round the one it faces), `far` (the furthest back),
 * `big` (the most sulk or pep left), `lane` (those in the faced one's row), `r3` (three, by the run's dice), `near3`,
 * `full` (the fullest spark), `weak` (the one with the least pep); of its own side `self`, `team`, `low` (the least pep), `low2`, `down` (one resting).
 */
export type Who = 'tgt' | 'all' | 'area' | 'far' | 'big' | 'lane' | 'r3' | 'near3' | 'full' | 'self' | 'team' | 'low' | 'low2' | 'down' | 'weak';
export type Op = readonly [op: OpName, who: Who, k: number, sec?: number];
/** What a special is, in a word: a mirror Grump copies it in kind. */
export type SpecialKind = 'cheer' | 'restore' | 'shield' | 'trick';

/** A cell of the three by three grid: its column (0 the back, 2 the front, next to the rivals) and its row. */
export interface Cell { col: number; lane: number }

/** A rival of a stage: its kind and its cell on the rivals' own grid (column 0 is their front). */
export interface RivalSpec { kind: GrumpId; col: number; lane: number }

/** The team as the camp hands it to a run: plain numbers, never the save itself. */
export interface TeamConfig {
  /** The one level all the heroes share. */
  level: number;
  /** The tier of each role's gear, in the roles' order. */
  gear: readonly number[];
  /** The twelve talents, bought or not. */
  talents: readonly boolean[];
  /** Everyone who has joined, with their stars of friendship. */
  roster: ReadonlyArray<{ id: HeroId; stars: number }>;
  /** Who stood where last time: nine cells, row by row from the back column, '' where nobody stands. */
  lineup: readonly (HeroId | '')[];
}

export interface GameConfig {
  mode: Mode;
  levelId: string;
  seed: number;
  difficulty?: Difficulty;
  /** Which land's backdrop (0 to 11). */
  land: number;
  team: TeamConfig;
  /** Adventure: the rivals of the stage. Endless: null (each floor is dealt from the seed). */
  rivals: readonly RivalSpec[] | null;
  /** How strong the rivals are, as a multiple of their table's numbers; and how much stronger than that their sulks are. */
  rivalK: number;
  sulkK: number;
  /** Fewer Grumps than usual are each this much heavier (their sulk and what they do), more are lighter; 1 when not given. */
  heft?: number;
  /** The boss of the stage (0 to 11), or -1. */
  boss: number;
  /** The clock of a stage (or of each floor), and the time the third star asks. */
  clockSec: number;
  parSec: number;
  /** Whether the big move one of the stage's ordinary Grumps tells is a great one. */
  great?: boolean;
  /** The spark a cheerer begins with (the others half of it): in the very first stages (`LevelDef.lead`). */
  lead?: number;
  /** Endless: how much stronger each floor is than the one before, and the share of pep a rest gives back. */
  climb?: number;
  rest?: number;
  starsAt?: readonly [number, number, number];
}

export interface LevelDef {
  id: string;
  unit: number;
  index: number;
  boss?: boolean;
  title: Text;
  tip?: Text;
  rivals: readonly RivalSpec[];
  rivalK: number;
  sulkK: number;
  /** How heavy each Grump is beside the usual (`LevelDef.heft`). */
  heft?: number;
  bossId: number;
  clockSec: number;
  parSec: number;
  /** Whether the big move one of its ordinary Grumps tells is a great one (it asks for a well-caught moment). */
  great?: boolean;
  /** The first four stages: some spark to begin with, so the first special is there in seconds. It is what a child does in this game. */
  lead?: number;
  /** The hero whose badge a first win gives, and the hero who joins after it (a land's last stage). */
  badge: HeroId;
  joins?: HeroId;
  /** The coins a first win gives. */
  coins: number;
  /** The team's power the stage is made for. */
  power: number;
}

/** Someone on the field: a hero (side 0) or a Grump (side 1). */
export interface Unit {
  id: number;
  side: 0 | 1;
  hero: HeroId | '';
  grump: GrumpId | '';
  /** A boss's number, or -1. */
  boss: number;
  fam: Family;
  role: Role;
  /** A hero's place among the portraits (0 to 4), or -1. */
  slot: number;
  x: number; y: number;
  /** Where it was a step ago (the picture draws between the two). */
  px: number; py: number;
  /** Where it stands at the start, and its row. */
  hx: number; hy: number;
  /** Pep (a hero) or sulk (a Grump) left, and at most. */
  hp: number; max: number;
  /** How strong its moves are, the steps between two of them, its reach and its pace across the field. */
  pow: number; pace: number; range: number; speed: number;
  /** Steps until it may move again, and steps until the move it has begun lands (0: none). */
  cd: number; act: number;
  /** Whom it faces (an id), or -1. */
  target: number;
  /** A hero's spark, 0 to 100. */
  spark: number;
  /** A shield (pep it soaks up) and the steps it lasts; then the steps left of each cloud or gift on it. */
  shield: number; shieldT: number;
  slowT: number; dazeT: number; gloomT: number; markT: number; boostT: number; hasteT: number; hideT: number;
  /** Up and playing. A hero that is not is resting; a Grump that is not is dancing off (`goneT` steps more). */
  alive: boolean;
  goneT: number;
  /** Moves made so far, a count of its own for its trait, and its pattern's clock (a boss: steps to the next tell, the tell's steps left, which pattern). */
  moves: number; stack: number;
  timer: number; tell: number; pattern: number;
  /** The step its telling began, and how strong the move it tells will be (1; a half once a guard's shield went up in time). */
  tellAt: number; soft: number;
  /** An ordinary Grump: whether the move it tells is a great one. How many times it has taken heart. */
  great: boolean;
  heart: number;
  /** Its trait is open (a hero). */
  trait: boolean;
  /** The step it was last cheered, sulked at or restored (the picture's squash). */
  hitAt: number;
}

export type LostCause = 'rest' | 'clock';
/** A special at a good moment: a shield that halves a told move, a dazzle that stops it, a restore right after it. */
export type Caught = 'soft' | 'stop' | 'after';
export type Stage = 'place' | 'match';

export interface GameState extends HasRng {
  cfg: GameConfig;
  status: 'playing' | 'won' | 'lost';
  cause?: LostCause;
  stage: Stage;
  step: number;
  timeMs: number;
  /** The grid as it is being filled: nine cells, row by row from the back column. */
  grid: (HeroId | '')[];
  units: Unit[];
  nextId: number;
  /** The heroes of the match in the portraits' order (ids of `units`). */
  team: number[];
  /** Steps left on the clock. */
  clock: number;
  /** Steps left of the feast after the last Grump of a stage is cheered up: nothing is played any more, everyone is glad. The stage is won when it ends. */
  feast: number;
  score: number;
  /** Grumps cheered up, and how many the stage has (endless: this floor); and all those cheered up in the run. */
  cheered: number;
  total: number;
  all: number;
  /** Heroes that sat down at any time, specials released. */
  rested: number;
  specials: number;
  /** Specials released at a good moment (a told move softened or stopped, a restore right after one), and into nothing. */
  caught: number;
  wasted: number;
  /** The steps at which one of the stage's ordinary Grumps begins to tell its big move (the next first). */
  bigs: number[];
  greatDone: boolean;
  /** The step the last told move landed (a restore right after it gives more), or -1. */
  afterAt: number;
  /** Specials release themselves; the pace (1 or 2). */
  auto: boolean;
  speed: 1 | 2;
  /** The last special released: its kind and the step (a mirror copies it a moment later); -1 once copied. */
  lastKind: SpecialKind;
  lastAt: number;
  /** The second wind (a talent) is still to come. */
  wind: boolean;
  /** Endless: the floor (from 1), and the steps of the walk to the next one (0: a floor is being played). */
  floor: number;
  walk: number;
  /** The team's bonuses, worked out when the match starts. */
  bonus: { trio: boolean; full: boolean; rainbow: boolean };
  /** The advantage a hero has over the family it cheers best (1.25, or more with a talent). */
  edge: number;
  /** What a special released between two steps did: told with the next step's events. */
  pending: GameEvent[];
}

export type GameEvent =
  | { type: 'go' }
  | { type: 'move'; from: number; to: number; x: number; y: number; tx: number; ty: number; fam: Family; role: Role | 'grump' }
  | { type: 'cheer'; to: number; x: number; y: number; amount: number; fam: Family; edge: boolean }
  | { type: 'sulk'; to: number; x: number; y: number; amount: number; soaked: boolean }
  | { type: 'restore'; to: number; x: number; y: number; amount: number }
  | { type: 'cloud'; to: number; x: number; y: number; what: 'slow' | 'daze' | 'gloom' | 'shield' | 'boost' | 'haste' | 'clean' | 'mark' | 'push' }
  | { type: 'ready'; slot: number; hero: HeroId }
  | { type: 'special'; slot: number; hero: HeroId; x: number; y: number; fam: Family; weak: boolean }
  | { type: 'mirror'; x: number; y: number; kind: SpecialKind }
  | { type: 'tell'; boss: number; grump: GrumpId; id: number; pattern: number; great: boolean; x: number; y: number }
  | { type: 'pattern'; boss: number; grump: GrumpId; pattern: number; soft: boolean; heart: boolean; x: number; y: number }
  | { type: 'hush'; boss: number; grump: GrumpId; x: number; y: number }
  | { type: 'caught'; slot: number; hero: HeroId; how: Caught; x: number; y: number }
  | { type: 'weak'; slot: number; hero: HeroId; x: number; y: number }
  | { type: 'gone'; id: number; x: number; y: number; grump: GrumpId; boss: number; fam: Family; points: number }
  | { type: 'rest'; slot: number; hero: HeroId; x: number; y: number }
  | { type: 'wake'; slot: number; hero: HeroId; x: number; y: number }
  | { type: 'floor'; floor: number; rest: boolean }
  | { type: 'clear' }
  | { type: 'won' }
  | { type: 'lost'; cause: LostCause };
