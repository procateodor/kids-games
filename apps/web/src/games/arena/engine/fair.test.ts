import { describe, expect, it } from 'vitest';
import { LEVELS, UNITS } from './levels';
import { EMPTY_SAVE, type Save } from './save';
import { after, carelessPicker, playMatch } from './sim';

/** Careless children, each down the whole road from an empty save with its own coins: how a league's champion meets the crowd's support. */
describe('the champions', () => {
  const wins = UNITS.map(() => 0);
  const tries = UNITS.map(() => 0);
  it('are played by thirty careless children', () => {
    for (let c = 1; c <= 30; c++) {
      let save: Save = { ...EMPTY_SAVE, made: true };
      LEVELS.forEach((level, i) => {
        // the champion, with the clothes the child has by now and all the support of three lost tries
        if (level.boss) for (let k = 0; k < 2; k++) {
          tries[level.unit - 1]!++;
          if (playMatch(level, save, c * 6151 + i * 97 + k, carelessPicker(c * 37 + i + k * 13), 3).status === 'won') wins[level.unit - 1]!++;
        }
        for (let t = 1; t <= 15; t++) {
          const s = playMatch(level, save, c * 7919 + i * 131 + t * 17, carelessPicker(c * 31 + i * 7 + t));
          save = after(save, level, s);
          if (s.status === 'won') break;
        }
      });
    }
    expect(Math.min(...tries)).toBe(60);
  });
  it.each(UNITS.map((u) => u.unit))('league %i: with all the support its champion is no wall for them', (unit) => {
    expect(wins[unit - 1]! / tries[unit - 1]!).toBeGreaterThanOrEqual(0.55);
  });
});
