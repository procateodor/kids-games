import { describe, expect, it } from 'vitest';
import { RESULT_DELAY_MS } from '../../kit/run';
import { HORN, shoved, thrown } from './shunt';

const PANEL = RESULT_DELAY_MS.lost / 1000;
const none = () => ({ press: 0, along: 0, across: 0, turn: 0, lift: 0 });

describe('two cars that have met', () => {
  it('part: the player’s is thrown back and never on through the other, which is shoved on no further than the road is free', () => {
    for (const side of [-1, 1] as const) for (const beside of [false, true]) for (const room of [0, 0.3, 5]) {
      for (let t = 0; t <= PANEL; t += 0.01) {
        const me = thrown(t, side, beside, none());
        const other = shoved(t, side, beside, room, none());
        expect(me.along).toBeLessThanOrEqual(0);
        expect(me.across * side).toBeLessThanOrEqual(0);
        expect(other.along).toBeGreaterThanOrEqual(0);
        expect(other.along).toBeLessThanOrEqual(room);
        expect(other.across * side).toBeGreaterThanOrEqual(0);
      }
      const me = thrown(PANEL, side, beside, none());
      // hit from behind it goes back, hit from the side it goes aside
      if (beside) expect(-me.across * side).toBeGreaterThan(0.35); else expect(-me.along).toBeGreaterThan(0.6);
      expect(shoved(PANEL, side, beside, 5, none()).along).toBeCloseTo(beside ? 0 : 0.8, 1);
    }
  });

  it('starts from where they touched, and has come to rest before the panel comes', () => {
    for (const side of [-1, 1] as const) for (const beside of [false, true]) {
      for (const f of [(t: number) => thrown(t, side, beside, none()), (t: number) => shoved(t, side, beside, 5, none())]) {
        const at0 = f(0);
        expect(Math.abs(at0.along) + Math.abs(at0.across) + Math.abs(at0.turn) + at0.lift).toBe(0);
        const [a, b] = [f(PANEL - 0.1), f(PANEL)];
        expect(Math.abs(a.along - b.along) + Math.abs(a.across - b.across)).toBeLessThan(0.02);
        expect(Math.abs(a.turn - b.turn)).toBeLessThan(0.03);
        expect(b.lift).toBe(0);
      }
    }
    expect(HORN[1] + 0.14).toBeLessThan(PANEL);
  });
});
