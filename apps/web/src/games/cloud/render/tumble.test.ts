import { describe, expect, it } from 'vitest';
import { RESULT_DELAY_MS } from '../../kit/run';
import { NORI_R, SKY } from '../engine/game';
import { ASKEW, landings, tumble, type Tumble } from './tumble';

const blank = (): Tumble => ({ back: 0, down: 0, flat: 0, turn: 0, hat: 0, hatTurn: 0, landed: false });
const HEIGHTS = [0, 0.2, 0.8, 1.5, 3, 5, SKY - NORI_R * 2];

describe('Nori after a knock', () => {
  it.each(HEIGHTS)('from %s cells up he comes down on the grass, his beanie after him, and sits before the panel comes', (h) => {
    const [he, hat] = landings(h);
    expect(he).toBeGreaterThan(0.3);
    expect(hat).toBeGreaterThan(he);
    expect(hat * 1000).toBeLessThan(RESULT_DELAY_MS.lost - 100);
    const f = tumble(RESULT_DELAY_MS.lost / 1000, h, blank());
    expect(f.landed).toBe(true);
    expect(f.down).toBeCloseTo(h, 2);
    expect([f.turn, f.hat, f.hatTurn]).toEqual([0, 0, ASKEW]);
    expect(Math.abs(f.flat)).toBeLessThan(0.1);
  });

  it.each(HEIGHTS)('from %s cells up nothing jumps from one frame to the next, and he never goes into the ground', (h) => {
    const STEP = 1 / 60;
    let was = tumble(0, h, blank());
    expect([was.back, was.down, was.turn, was.hat]).toEqual([0, 0, 0, 0]);
    for (let t = STEP; t < 1.2; t += STEP) {
      const f = tumble(t, h, blank());
      // (he falls at 27 cells a second at the most: under half a cell a frame)
      expect(Math.abs(f.down - was.down), `down at ${t}`).toBeLessThan(0.48);
      expect(Math.abs(f.hat - was.hat), `beanie at ${t}`).toBeLessThan(0.48);
      expect(Math.abs(f.back - was.back)).toBeLessThan(0.05);
      const turned = Math.abs(f.turn - was.turn) % (Math.PI * 2);
      expect(Math.min(turned, Math.PI * 2 - turned), `turn at ${t}`).toBeLessThan(0.5);
      expect(f.down).toBeLessThanOrEqual(h + 1e-9);
      expect(f.down).toBeGreaterThan(-0.4);
      was = f;
    }
  });
});
