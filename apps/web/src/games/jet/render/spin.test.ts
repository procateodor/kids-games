import { describe, expect, it } from 'vitest';
import { RESULT_DELAY_MS } from '../../kit/run';
import { CONE_DOWN, loseCone, loseWheel, spin } from './spin';

const PANEL = RESULT_DELAY_MS.lost / 1000;
const car = (t: number, side: -1 | 1) => spin(t, side, { press: 0, back: 0, across: 0, turn: 0, lift: 0 });
const cone = (t: number, side: -1 | 1) => loseCone(t, side, { along: 0, across: 0, turn: 0, lift: 0, flat: 0 });
const wheel = (t: number, side: -1 | 1) => loseWheel(t, side, { along: 0, across: 0, turn: 0, lift: 0, flat: 0 });

describe('the Jet Car after a crash', () => {
  it('starts where it was hit, is thrown back off its wheels and swings towards the side it was hit on', () => {
    for (const side of [-1, 1] as const) {
      expect(car(0, side)).toEqual({ press: 0, back: 0, across: -0, turn: side * 0, lift: 0 });
      expect(car(0.05, side).press).toBeGreaterThan(0.9);
      let high = 0;
      for (let t = 0; t <= PANEL; t += 0.01) {
        const s = car(t, side);
        // never on through what it hit
        expect(s.back).toBeGreaterThanOrEqual(0);
        expect(s.turn * side).toBeGreaterThanOrEqual(0);
        high = Math.max(high, s.lift);
      }
      expect(high).toBeGreaterThan(0.95);
      expect(car(0.3, side).turn * side).toBeGreaterThan(1);
    }
  });

  it('all of it has come to rest before the panel comes', () => {
    for (const side of [-1, 1] as const) {
      const [a, b] = [car(PANEL - 0.1, side), car(PANEL, side)];
      expect(Math.abs(a.turn - b.turn)).toBeLessThan(0.03);
      expect(a.lift).toBe(0);
      expect(wheel(PANEL, side).flat).toBe(1);
      expect(cone(PANEL, side).lift).toBe(0);
    }
  });

  it('the cone is heard as it comes down, and the wheel falls over on its own behind the car', () => {
    for (const t of CONE_DOWN) { expect(cone(t - 0.03, 1).lift).toBeGreaterThan(0.05); expect(cone(t + 0.001, 1).lift).toBeLessThan(0.05); }
    // down the road, and to the free side
    expect(cone(0.6, 1).along).toBeGreaterThan(1.5);
    expect(cone(0.6, 1).across).toBeLessThan(-0.5);
    expect(wheel(0.5, 1).flat).toBe(0);
    expect(wheel(PANEL, 1).along).toBeLessThan(-1.5);
    expect(wheel(PANEL, 1).across).toBeGreaterThan(0);
  });
});
