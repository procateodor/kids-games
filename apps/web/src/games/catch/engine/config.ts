import { hashString } from '../../kit/rng';
import { HANG_Y, POINTS, fallTime } from './game';
import type { Difficulty, GameConfig, Growth, LevelDef, Rules } from './types';

/** What `n` fruit are worth caught one after another with none missed and none golden: the multiplier grows by one every two, up to five. */
export function perfect(n: number): number {
  let sum = 0;
  for (let i = 1; i <= n; i++) sum += POINTS.fruit * Math.min(5, 1 + Math.floor(i / 2));
  return sum;
}

/**
 * About how many good fruit a level lets fall: its goal where the level ends at its goal, and where it runs by the
 * clock, a landing every `gap` seconds from the first fruit's fall on (rows come thicker, gifts and pairs thinner).
 */
export function expectedFruit(def: Pick<LevelDef, 'goal' | 'clockSec' | 'rules'>): number {
  if (def.clockSec <= 0) return def.goal.n;
  const lead = def.rules.hang + fallTime(HANG_Y, def.rules.fall);
  return Math.floor(((def.clockSec - lead) / def.rules.gap) * 0.9);
}

/**
 * The score the second star asks for: six tenths of what the goal's fruit are worth caught all in a row. A few fruit in
 * a row reach it; a basket that misses every other one does not. A harvest by the clock says its own (`par`, D-204):
 * its golden fruit, pairs and rows make what it is worth too uneven to count from the clock alone.
 */
export const parScore = (def: Pick<LevelDef, 'goal' | 'clockSec' | 'rules' | 'par'>): number =>
  def.par ?? Math.round((perfect(expectedFruit(def)) * 0.6) / 10) * 10;

/** Whether rotten fruit falls under these rules (the third star then speaks of it). */
export const hasRotten = (r: Rules): boolean => r.rotten > 0 || r.patterns.includes('trap');

/** A level's run. Its seed comes from its id, so the same fruit falls in the same places on every try. */
export function configFromLevel(def: LevelDef, seed = hashString(def.id)): GameConfig {
  return {
    mode: 'adventure',
    levelId: def.id,
    seed,
    goal: def.goal,
    clockSec: def.clockSec,
    rules: def.rules,
    par: { score: parScore(def), slips: def.slips },
  };
}

/**
 * Endless: wave after wave with a calm moment between, each wave faster and denser, with more rotten fruit. A good
 * fruit missed is a mistake here, as a rotten one caught is: three end the run (five where it is calm).
 */
export const ENDLESS: Record<Difficulty, { rules: Rules; grow: Growth; starsAt: readonly [number, number, number] }> = {
  calm: {
    rules: { basket: 2.6, fall: 2.8, gap: 1.5, hang: 0.6, kinds: ['apple', 'berry', 'acorn'], rotten: 0.22, golden: 0.1, gifts: ['wide', 'shield', 'magnet', 'slow', 'bounce'], giftEvery: 14, patterns: ['single', 'single', 'single', 'row', 'zigzag'], wind: 0, gusts: false, maxSlips: 5, strict: true },
    grow: { fall: 0.14, fallMax: 4.6, gapK: 0.95, gapMin: 0.85, rotten: 0.01, rottenMax: 0.3, every: 8 },
    starsAt: [400, 1500, 4000],
  },
  classic: {
    rules: { basket: 2.3, fall: 3.3, gap: 1.25, hang: 0.5, kinds: ['apple', 'berry', 'carrot', 'acorn'], rotten: 0.4, golden: 0.1, gifts: ['wide', 'shield', 'magnet', 'slow', 'bounce'], giftEvery: 15, patterns: ['single', 'single', 'single', 'row', 'zigzag', 'pair', 'rush'], wind: 0, gusts: false, maxSlips: 3, strict: true },
    grow: { fall: 0.2, fallMax: 5.8, gapK: 0.94, gapMin: 0.62, rotten: 0.015, rottenMax: 0.5, every: 8 },
    starsAt: [600, 2500, 6000],
  },
  turbo: {
    rules: { basket: 2.1, fall: 4, gap: 1, hang: 0.42, kinds: ['apple', 'berry', 'carrot', 'acorn'], rotten: 0.28, golden: 0.12, gifts: ['wide', 'shield', 'magnet', 'slow', 'bounce'], giftEvery: 16, patterns: ['single', 'single', 'row', 'zigzag', 'pair', 'trap', 'rush'], wind: 0.8, gusts: true, maxSlips: 3, strict: true },
    grow: { fall: 0.25, fallMax: 6.8, gapK: 0.93, gapMin: 0.5, rotten: 0.015, rottenMax: 0.38, every: 8 },
    starsAt: [800, 3500, 8000],
  },
};

export function configForEndless(difficulty: Difficulty, seed: number): GameConfig {
  return { mode: 'endless', levelId: `endless-${difficulty}`, difficulty, seed, goal: null, clockSec: 0, par: { score: 0, slips: 0 }, ...ENDLESS[difficulty] };
}
