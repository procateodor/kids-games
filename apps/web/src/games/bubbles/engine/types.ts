import type { Difficulty, Mode, Text } from '../../kit/types';

export type { Difficulty, Locale, Mode, Text } from '../../kit/types';

/**
 * Bubbles („Bulele”, D-187): Oac the frog blows soap bubbles up at the cluster hanging over the pond. Everything is
 * measured in bubbles: the field is 10 wide, a bubble is 1 across, and the cluster hangs in rows packed like a
 * honeycomb (every other row holds 9 bubbles, half a bubble in). Pure data: nothing here knows a canvas or a clock.
 *
 * A place in the cluster holds a number: 0 nothing, 1 to 6 a colour (each with its own shape, so nobody needs to tell
 * the colours apart), 7 a rainbow bubble (any colour), 8 a stone (never pops), 9 a splash bubble (pops all round it),
 * 10 a clear bubble with a firefly in it and 11 a paint bubble (never hangs: it paints what it touches and pops with it).
 * 12 is the long breath (never hangs either): it goes through the cluster and takes along all it touches.
 */
export type Kind = number;

/** How much of the shot's way the dotted line shows: all of it, up to the first wall, or a short start. */
export type Preview = 'full' | 'bounce' | 'short';

export type Goal = { kind: 'clear' } | { kind: 'flies'; n: number } | { kind: 'score'; n: number };

/** Out of shots, or a bubble came down to the frog's line. */
export type LostCause = 'shots' | 'line';

export interface GameConfig {
  mode: Mode;
  levelId: string;
  difficulty?: Difficulty;
  seed: number;
  /** The cluster in signs (see `levels.ts`); null in endless, which builds its own from the seed. */
  layout: readonly string[] | null;
  goal: Goal;
  /** Shots for the level (0: as many as it takes, endless). */
  shots: number;
  preview: Preview;
  /** Adventure: the ceiling comes down a row every so many shots (0: it stays). */
  sinkEvery: number;
  /** Every so many bubbles the frog is handed a rainbow or a splash bubble (0: never). */
  rainbowEvery: number;
  splashEvery: number;
  /** The same for a paint bubble. In endless it is earned: five bubbles in a row that pop something bring one. */
  paintEvery: number;
  /** So many bubbles gone with one shot leave a long breath on Oac's leaf (0: never). */
  breathAt: number;
  /** Endless: the colours at the start and at most, the rows at the start, and the misses a new row waits for (at first, at least). */
  colors: number;
  maxColors: number;
  rows: number;
  /** Endless: a new row comes after `start` shots that pop nothing, one fewer after `every` shots, never fewer than `least`. */
  missLimit: readonly [start: number, least: number, every: number];
  /** Endless: stones may hang in the cluster. */
  stones: boolean;
  /** Adventure: the score the second star asks for and the shots that must be left for the third. */
  par: { score: number; shots: number };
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
  layout: readonly string[];
  goal: Goal;
  shots: number;
  /** Shots that must be left over for the third star. */
  spare: number;
  /** The score the second star asks for. */
  par: number;
  preview: Preview;
  sinkEvery?: number;
  rainbowEvery?: number;
  splashEvery?: number;
  paintEvery?: number;
  /** The bubbles that must go with one shot for a long breath (left out: there is none yet). */
  breath?: number;
}

/** A shot's way, worked out as it leaves: the corners of its path (x, y pairs), where it bounces and the place it lands in. */
export interface Trace {
  pts: number[];
  /** Points in `pts` (the first is the frog's, the last the middle of the place it lands in). */
  n: number;
  /** How many of the points after the first are bounces off a wall. */
  bounces: number;
  /** The row and column it lands in. */
  r: number;
  c: number;
}

/** A long breath's way (D-283): its corners as a trace's (it lands nowhere), and what it does on it. */
export interface Sweep {
  pts: number[];
  n: number;
  /** How far along its way it first touches a bubble (-1: none), and where it ends. */
  touch: number;
  len: number;
  /** The places it takes along, in the order it comes to them, and how far along its way each is. */
  cells: number[];
  when: number[];
  nc: number;
  /** The places that then hang from nothing, and fall. */
  loose: number[];
  nl: number;
}

/** The bubble in the air. One object for the whole run, `on` while it flies. */
export interface Shot extends Trace {
  on: boolean;
  kind: Kind;
  /** How far along its path each point is, and the whole length. */
  cum: number[];
  len: number;
  /** How far it has come, and where it was a step ago. */
  at: number;
  pat: number;
  /** The last point it passed. */
  seg: number;
  /** A long breath: how many went into it (0: a bubble), what it does, and how much of that is done. */
  big: number;
  sweep: Sweep;
  done: number;
  /** The fireflies it has set free on its way. */
  flies: number;
}

/** What a landed bubble did: the places that popped and the places that fell (with what was there), and the fireflies set free. */
export interface Result {
  pops: number[];
  popKinds: Kind[];
  np: number;
  drops: number[];
  dropKinds: Kind[];
  nd: number;
  flies: number;
  /** A paint bubble's colour (0: none landed) and the places it painted. */
  paint: Kind;
  painted: number[];
  nt: number;
}

export interface GameState {
  cfg: GameConfig;
  rng: number;
  status: 'playing' | 'won' | 'lost';
  cause?: LostCause;
  step: number;
  timeMs: number;
  /** The cluster: 13 rows of 10 places, row by row from the ceiling (a short row leaves its last place empty). */
  grid: Kind[];
  /** Which rows are the short ones: row r is short when r + parity is odd. A row pushed in from the top turns it. */
  parity: number;
  /** Rows the ceiling has come down. */
  ceiling: number;
  /** Counts up whenever the cluster changes (the picture and the bot then look again). */
  rev: number;
  /** The aim: an angle from straight up, in radians (left is negative), and what it was a step ago. */
  aim: number;
  paim: number;
  /** What the player asks: a turn held (-1 to 1), a shot, a swap. */
  /** `hold`: so many long breaths are to be in his cheeks, whatever was before (a drag that began on the leaf); -1 is nothing asked. */
  input: { turn: number; fire: boolean; swap: boolean; load: boolean; hold: number };
  /** Steps the turn has been held (it starts fine and speeds up). */
  turnSteps: number;
  /** The bubble on the frog and the one that waits. */
  cur: Kind;
  next: Kind;
  /** Bubbles handed out so far (every so many is a special one). */
  dealt: number;
  /** Paint bubbles earned that still wait for a place in the frog's hand. */
  paints: number;
  /** Long breaths kept on the leaf (with those in his cheeks), and how many of them the next shot is made of (0: it is `cur`). */
  breaths: number;
  loaded: number;
  /** The step of the last long breath kept, of the last one taken up or put back, and of the last one let go. */
  keptAt: number;
  loadedAt: number;
  blownAt: number;
  shot: Shot;
  /** The step of the last shot, of the last swap and of the last time the ceiling moved (the picture eases them). */
  firedAt: number;
  swappedAt: number;
  sunkAt: number;
  shotsLeft: number;
  /** Whether a chance has filled the frog's bubbles up again (the star for bubbles spared is then not to be had). */
  refilled: boolean;
  fired: number;
  /** Shots since the ceiling last came down. */
  sinceSink: number;
  /** Endless: shots that popped nothing since the last new row, rows pushed in and clusters cleared. */
  misses: number;
  rowsIn: number;
  clears: number;
  score: number;
  /** Shots in a row that popped something; the multiplier is this, at most 5. */
  combo: number;
  maxCombo: number;
  /** Bubbles hanging that are not stones, and how many the level began with. */
  left: number;
  total: number;
  /** Fireflies set free, and how many the cluster held at the start. */
  flies: number;
  fliesTotal: number;
  popped: number;
  dropped: number;
  /**
   * The shop's boosts (D-174): the whole line shown, one crossing of the line forgiven (a level's chance also gives
   * more bubbles when they run out), shots at double points, shots with slower rows.
   */
  boost: { hints: boolean; chance: number; double: number; slow: number };
  powerUpsUsed: number;
}

export type GameEvent =
  | { type: 'shoot'; kind: Kind }
  | { type: 'bounce'; x: number; y: number }
  | { type: 'land'; x: number; y: number; kind: Kind }
  /** One bubble popped or fell: `i` is its turn in the burst (the picture staggers them). */
  | { type: 'pop'; x: number; y: number; kind: Kind; i: number }
  | { type: 'drop'; x: number; y: number; kind: Kind; i: number }
  | { type: 'fly'; x: number; y: number }
  /** A shot that popped something, as a whole. */
  | { type: 'burst'; x: number; y: number; popped: number; dropped: number; flies: number; points: number; combo: number }
  /** A paint bubble landed: one of these for each place that took its colour (`first`: the paint bubble's own). */
  | { type: 'paint'; x: number; y: number; kind: Kind; first: boolean }
  /** Endless: five in a row brought a paint bubble. */
  | { type: 'earned' }
  /** Endless: the fireflies set free come back and take the lowest bubbles with them (one of these a bubble; `n` on the last). */
  | { type: 'thanks'; x: number; y: number; kind: Kind; n: number }
  /** A shot that popped nothing; `left` the misses until a new row (endless), -1 otherwise. */
  | { type: 'miss'; left: number }
  | { type: 'swap' }
  /** A shot that took so many with it left a long breath on the leaf; `n` lie there now. */
  | { type: 'breath'; n: number }
  /** Taken from the leaf into his cheeks (`n` of them), or put back (0). */
  | { type: 'load'; n: number }
  | { type: 'breathe'; big: number }
  /** The long breath came to a bubble and has it inside now; `i` counts them. */
  | { type: 'gather'; x: number; y: number; kind: Kind; i: number }
  /** It is at its end and lets all of them go; what hung on them falls. With nothing `carried` it goes back to the leaf. */
  | { type: 'swept'; x: number; y: number; big: number; carried: number; dropped: number; flies: number; points: number }
  /** The next shot brings the ceiling down. */
  | { type: 'warn' }
  | { type: 'sink'; danger: boolean }
  | { type: 'cleared'; bonus: number }
  | { type: 'chance' }
  | { type: 'won'; bonus: number }
  | { type: 'lost'; cause: LostCause };
