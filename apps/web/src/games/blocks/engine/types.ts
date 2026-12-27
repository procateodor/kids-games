/**
 * Patches („Peticele”, game id `peticele`; D-164): the engine's vocabulary. Pure data, no DOM.
 *
 * Ilinca the caterpillar plants a garden plot of eight beds by eight. Three patches of seedlings are offered at a time;
 * each is set down whole on free ground, as it is (a patch is never turned), and when all three are down three more
 * come. A row or a column planted from end to end is a bed in bloom: it is picked, and its ground is free again. The
 * run is over when none of the offered patches fits anywhere. Where to put each patch is the whole game.
 *
 * A place on the plot is a column `x` (0 at the left) and a row `y` (0 at the top).
 */

import type { Difficulty, Mode, Text } from '../../kit/types';

export type { Difficulty, Locale, Mode, Text } from '../../kit/types';

/** How many patches are offered at a time. */
export const TRAY = 3;

/** What a cell of the plot holds: 0 is free ground, 1 to 7 a seedling of that kind (its colour), 8 a weed, 9 a sunflower. */
export type Cell = number;
export const FREE = 0;
export const WEED = 8;
export const SUN = 9;

/** How large a patch is: the dealer mixes patches by these. */
export type Tier = 'tiny' | 'small' | 'mid' | 'big';
export const TIERS: readonly Tier[] = ['tiny', 'small', 'mid', 'big'];

/** The families of patches: each has its own colour, and its own name for a screen reader. */
export type Family = 'dot' | 'line' | 'corner' | 'square' | 'tee' | 'step' | 'block' | 'can';

/** A patch's outline: which cells of its own little grid it covers. */
export interface Shape {
  /** Its place in `SHAPES`. */
  index: number;
  id: string;
  family: Family;
  tier: Tier;
  /** The seedling it plants (1 to 7). */
  kind: number;
  w: number;
  h: number;
  /** How many cells it covers. */
  size: number;
  /** Its cells as [x, y] pairs from its top left corner. */
  cells: ReadonlyArray<readonly [number, number]>;
  /** The same as bits: one number a row, bit `x` set where the row's cell `x` is covered. */
  rows: readonly number[];
}

/** A patch waiting in the tray. `id` is its number in the run's deal, so the picture can tell a new patch from the last one in the same slot. */
export interface Patch { shape: number; id: number }

export type Goal =
  /** Pick this many beds. */
  | { kind: 'beds'; count: number }
  /** Pull out every weed the plot starts with. */
  | { kind: 'weeds' }
  /** Reach this score. */
  | { kind: 'score'; score: number };

/** Why a run was lost: nothing offered fits any more, or the patches ran out before the goal. */
export type LostCause = 'stuck' | 'budget';

/** How often the dealer picks from each tier (any positive numbers; a tier left out is never dealt). */
export type Mix = Partial<Record<Tier, number>>;

/** The stars' measures: ★ finish, ★ with at most `patches` patches, ★ with `score` points (or, on a level whose goal is a score, a chain of `chain`). */
export interface Par { patches: number; score?: number; chain?: number }

/** A level: the plot it starts with, the patches it deals and the goal. */
export interface LevelDef {
  id: string;
  unit: 1 | 2 | 3;
  /** 1..8 within the unit; 8 is the boss. */
  index: number;
  boss?: boolean;
  title: Text;
  /** A line about what is new here, shown before the start. */
  tip?: Text;
  goal: Goal;
  /** How many patches are offered in all; none when the level has no limit. */
  budget?: number;
  /** The plot at the start: eight lines of eight, `#` a weed, `s` a sunflower, a digit a seedling already planted, `.` free ground. */
  plot?: readonly string[];
  /** Two beds with one patch grow a sunflower here (the levels before the one that teaches it leave this out). */
  sun?: boolean;
  /** Where a dewdrop lies at the start (column, row): the bed picked through it brings the watering can. */
  dew?: readonly [number, number];
  mix: Mix;
  par: Par;
  /** The seed of the level's deal, where the one its id gives deals far luckier or unluckier than most (its pars are set from the bot's median over many deals). */
  seed?: number;
}

/** Everything a run needs, built from a level or from an endless difficulty. */
export interface GameConfig {
  mode: Mode;
  levelId: string;
  difficulty?: Difficulty;
  seed: number;
  /** Null in endless: the run lasts until nothing fits. */
  goal: Goal | null;
  /** 0 = no limit. */
  budget: number;
  /** The plot at the start, 64 cells row by row; empty when the run starts on bare ground. */
  plot: readonly Cell[];
  /** Weeds scattered on the plot at the start, by the seed (endless). */
  weeds: number;
  /** Two beds with one patch grow a sunflower; and how many stand at the start, by the seed (endless). */
  sun: boolean;
  stands?: number;
  /** Where no sunflower stands and so many beds have been picked since, the next one picked grows one too (calm endless). */
  sunAfter?: number;
  /** The dewdrop at the start, or null; in endless they come as beds are picked. */
  dew: readonly [number, number] | null;
  mix: Mix;
  /** Endless: the mix the dealer has moved to after `rampDeals` deals. */
  mixLate?: Mix;
  rampDeals: number;
  par: Par;
  /** Endless: the scores for 1, 2 and 3 stars. */
  starsAt?: readonly [number, number, number];
}

export type Status = 'playing' | 'won' | 'lost';

export interface GameState {
  cfg: GameConfig;
  status: Status;
  cause: LostCause | null;
  rng: number;
  tick: number;
  timeMs: number;
  /** The plot, 64 cells row by row. */
  cells: Cell[];
  /** The same plot as bits, a number a row (kept in step with `cells`): what the fitting and the bot read. */
  rows: number[];
  /** The sunflowers on it, as bits (they stand on taken ground, so `rows` has them too). */
  suns: number[];
  /** The three places of the tray; null where the patch has been planted. */
  tray: Array<Patch | null>;
  /** Patches handed out so far, and deals made. */
  dealt: number;
  deals: number;
  /** Patches planted so far. */
  placed: number;
  score: number;
  /** Beds picked so far. */
  beds: number;
  /** Weeds the plot started with, and how many are left. */
  weedsAtStart: number;
  weedsLeft: number;
  /** The chain: how many picks have followed one another with fewer than `CHAIN_GAP` patches between them (0 = none running). */
  chain: number;
  /** Patches planted since the last pick. */
  idle: number;
  maxChain: number;
  /** The most beds picked with one patch. */
  bestPick: number;
  /** Sunflowers grown, and those that have turned and sown. */
  grown: number;
  turned: number;
  /** Beds picked since the last sunflower stood. */
  bare: number;
  /** Times the whole plot was left bare by a pick. */
  sweeps: number;
  /** Boosts (D-174): the rescues still held for the first time nothing fits (a seedling offered, a row cleared). */
  rescues: { seedling: number; clearing: number };
  /** The dewdrop's cell (-1: none), the beds until the next one (endless), cans earned that come with the next deal, and cans used. */
  dew: number;
  dewIn: number;
  cans: number;
  watered: number;
}

/** A cell that a pick emptied, and what stood on it (`FREE`: free ground that a sunflower sowed in this same move). */
export interface Picked { x: number; y: number; cell: Cell }

export type BlocksEvent =
  | { type: 'plant'; slot: number; shape: number; x: number; y: number; points: number }
  /**
   * `rows` and `cols` are bit masks of the beds picked; `cells` what stood on them. `waves` are the beds (as `fullBeds`)
   * in bloom after each turn of the sunflowers: the first is what the patch itself completed (0 where a sunflower began
   * by itself: watered, or come to help), the last all of them.
   */
  | { type: 'pick'; rows: number; cols: number; beds: number; cells: Picked[]; points: number; chain: number; weeds: number; waves: number[] }
  /** Two beds with one patch: a sunflower grew where it lay. */
  | { type: 'sun'; x: number; y: number }
  | { type: 'sweep'; points: number }
  /** A dewdrop has settled on a cell; the bed through it was picked, so the watering can comes; and it was poured on the nine cells from (`x`, `y`). */
  | { type: 'dew'; x: number; y: number }
  | { type: 'dewPicked'; x: number; y: number }
  | { type: 'water'; x: number; y: number; cells: Picked[]; points: number; weeds: number }
  | { type: 'chainEnd' }
  | { type: 'deal' }
  /**
   * Nothing offered fitted, and a boost came to the rescue (D-174): a seedling put in tray place `slot`, or row `row`
   * cleared of what stood on it (`cells`), for no points.
   */
  | { type: 'rescue'; kind: 'seedling'; slot: number }
  /** The sunflower on (`x`, `y`) helped by itself (D-283): the pick that follows is what it sowed. */
  | { type: 'rescue'; kind: 'sun'; x: number; y: number }
  | { type: 'rescue'; kind: 'clearing'; row: number; cells: Picked[]; weeds: number }
  | { type: 'win' }
  | { type: 'lose'; cause: LostCause };
