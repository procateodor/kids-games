import { randInt } from '../../kit/rng';
import type { Difficulty } from '../../kit/types';
import { WAVE } from './game';
import { LEVELS } from './levels';
import type { GameConfig, GameState, Table, ThingSpec } from './types';

/**
 * Endless: friends sit down at one table after another and every thing is an order. A slip spoils it (where it is calm,
 * the second one, for the first tables); three spoiled orders end the run. The tables go through the eight places in
 * their order (turbo in any, with two orders to choose from at once); with each every rule is a little less patient,
 * and there is more to choose from.
 */
const MODES: Record<Difficulty, Pick<GameConfig, 'ease' | 'mercy' | 'pick' | 'starsAt'> & { grow: readonly [number, number] }> = {
  calm: { ease: 1.35, grow: [0.05, 0.8], mercy: 2, pick: 1, starsAt: [1500, 4000, 9000] },
  classic: { ease: 1.15, grow: [0.05, 0.6], mercy: 1, pick: 1, starsAt: [1500, 4000, 9000] },
  turbo: { ease: 0.95, grow: [0.05, 0.5], mercy: 1, pick: 2, starsAt: [1500, 4000, 8000] },
};
/** Tables laid ahead: hours of them, so that only spoiled orders end a run. */
const TABLES = 500;

export function configForEndless(difficulty: Difficulty, seed: number): GameConfig {
  const { grow, ...mode } = MODES[difficulty];
  const dice = { rng: seed };
  const tables: Table[] = []; const things: ThingSpec[] = [];
  for (let i = 0; i < TABLES; i++) {
    // the first round goes through the places in the levels' order, each in its first half; then in any order
    const unit = i < 8 && difficulty !== 'turbo' ? i + 1 : randInt(dice, 8) + 1;
    const of = LEVELS.filter((l) => l.unit === unit && !l.boss && (i >= 8 || l.index < 6 || difficulty === 'turbo'));
    const pool = of.flatMap((l) => l.things);
    const from = of[randInt(dice, of.length)]!;
    tables.push({ unit, late: i % 2 === 1, who: from.who });
    let last = '';
    for (let n = 0; n < WAVE; n++) {
      let t = pool[randInt(dice, pool.length)]!;
      // (never the same twice running)
      for (let k = 0; k < 6 && JSON.stringify(t) === last; k++) t = pool[randInt(dice, pool.length)]!;
      last = JSON.stringify(t); things.push(t);
    }
  }
  return { mode: 'endless', levelId: `endless-${difficulty}`, difficulty, seed, things, tables, crumbs: 2, grow, par: { streak: 0, slips: 0 }, ...mode };
}

/** What gems buy for the next run: an order more that may be spoiled, and rules that are patient for the first ten orders. */
export const BOOSTS = ['chance', 'slow'] as const;
export function applyBoosts(s: GameState, kinds: readonly string[]): void {
  if (kinds.includes('chance')) s.spare++;
  if (kinds.includes('slow')) s.patient = 10;
}
