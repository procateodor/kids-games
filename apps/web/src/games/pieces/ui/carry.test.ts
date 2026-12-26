import { describe, expect, it } from 'vitest';
import { Carry } from './carry';

const FRAME = 1 / 60;
/** Taken at (100, 400) by a finger that touched it 20 px off its middle; it hangs 70 px over the finger, half as large again as it lay. */
function taken(still = false): Carry {
  const c = new Carry();
  c.still = still;
  c.take(120, 410, 100, 400, 70, 0.7, 1.05);
  return c;
}
const steps = (c: Carry, n: number, each?: () => void) => { for (let i = 0; i < n; i++) { c.step(FRAME); each?.(); } };

describe('a piece in the hand', () => {
  it('begins where it lay and rises over the finger without a jump', () => {
    const c = taken();
    expect(c.at).toMatchObject({ x: 100, y: 400, scale: 0.7, lean: 0 });
    let { x, y } = c.at;
    let most = 0;
    steps(c, 30, () => { most = Math.max(most, Math.hypot(c.at.x - x, c.at.y - y)); x = c.at.x; y = c.at.y; });
    // (it used to be over the finger, 90 px away, on the very next frame)
    expect(most).toBeLessThan(26);
    expect(c.at.x).toBeCloseTo(120, 3);
    expect(c.at.y).toBeCloseTo(340, 3);
    expect(c.at.scale).toBeCloseTo(1.05, 3);
    // most of the way in a tenth of a second: it never feels slow
    const d = taken();
    steps(d, 6);
    expect(d.at.y).toBeLessThan(360);
  });

  it('stays under the board’s top, where it was cut in two, and comes down with the finger from there', () => {
    const c = taken();
    c.hh = 45;
    c.hw = 60;
    steps(c, 60);
    c.move(120, 60);
    expect(c.at.y).toBeCloseTo(45, 6);
    // leaning, its corner stays under it as well
    c.at.lean = 0.2;
    c.move(120, 60);
    expect(c.at.y).toBeCloseTo(45 * Math.cos(0.2) + 60 * Math.sin(0.2), 6);
    c.at.lean = 0;
    c.move(120, 200);
    expect(c.at.y).toBeCloseTo(130, 6);
  });

  it('goes with the finger to the pixel, leans the way it is carried and hangs upright again at rest', () => {
    const c = taken();
    steps(c, 60);
    expect(c.rests).toBe(true);
    const x = c.at.x;
    c.move(133, 402);
    expect(c.at.x - x).toBeCloseTo(13, 6);
    expect(c.at.y).toBeCloseTo(402 - 70, 6);
    let fx = 133;
    let lean = 0;
    steps(c, 24, () => { fx += 12; c.move(fx, 402); lean = Math.max(lean, c.at.lean); });
    expect(lean).toBeGreaterThan(0.1);
    expect(lean).toBeLessThan(0.35);
    steps(c, 90);
    expect(Math.abs(c.at.lean)).toBeLessThan(0.002);
    expect(c.rests).toBe(true);
    // the other way it leans the other way
    steps(c, 10, () => { fx -= 12; c.move(fx, 402); });
    expect(c.at.lean).toBeLessThan(-0.05);
  });

  it('is thrown nowhere by a slow frame', () => {
    const c = taken();
    for (let i = 0; i < 40; i++) { c.move(120 + (i % 2) * 300, 410); c.step(0.4); expect(Math.abs(c.at.lean)).toBeLessThan(0.5); }
  });

  it('under reduced motion it is over the finger at once and never leans', () => {
    const c = taken(true);
    expect(c.at).toEqual({ x: 120, y: 340, lean: 0, scale: 1.05 });
    c.move(300, 200);
    c.step(FRAME);
    expect(c.at).toEqual({ x: 300, y: 130, lean: 0, scale: 1.05 });
    expect(c.rests).toBe(true);
  });
});
