import { describe, expect, it } from 'vitest';
import { RESULT_DELAY_MS } from '../../kit/run';
import { crumple, dazed, recoil } from './crumple';

const PANEL = RESULT_DELAY_MS.lost / 1000;
/** The largest a thing gets between two times. */
const most = (f: (t: number) => number, from: number, to: number) => { let m = 0; for (let t = from; t <= to; t += 0.005) m = Math.max(m, Math.abs(f(t))); return m; };

describe('the snake after a bump', () => {
  it('its head is pressed on, thrown back, and stays inside its own cell and the one behind', () => {
    expect(recoil(0)).toBe(0);
    expect(most(recoil, 0, 0.07)).toBeGreaterThan(0.12);
    for (let t = 0; t <= PANEL; t += 0.005) { expect(recoil(t)).toBeLessThan(0.17); expect(recoil(t)).toBeGreaterThan(-0.62); }
    expect(recoil(0.25)).toBeLessThan(-0.3);
  });

  it('the push runs down the body from the head, each piece to the other side of the one before it', () => {
    const starts = (i: number) => { for (let t = 0; t < 3; t += 0.001) if (Math.abs(crumple(t, i)) > 0.05) return t; return 9; };
    for (let i = 1; i < 12; i++) {
      expect(starts(i + 1)).toBeGreaterThan(starts(i));
      expect(most((t) => crumple(t, i), 0, 2)).toBeGreaterThan(0.2);
      // (a cell is one wide: a piece never stands a whole half cell out)
      expect(most((t) => crumple(t, i), 0, 2)).toBeLessThan(0.4);
    }
    expect(Math.sign(crumple(0.12, 1))).toBe(-Math.sign(crumple(0.12, 2)));
  });

  it('a snake of a dozen pieces lies straight again before the panel comes', () => {
    for (let i = 1; i <= 12; i++) expect(most((t) => crumple(t, i), PANEL - 0.05, PANEL)).toBeLessThan(0.02);
    expect(most(dazed, PANEL - 0.05, PANEL)).toBeLessThan(0.03);
  });
});
