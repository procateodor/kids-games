import { describe, expect, it } from 'vitest';
import { FIELD, GRID, PADDLE } from '../engine/game';
import { Air, footOf } from './air';
import { readPalette } from './palette';

/** A context that notes how often it was asked to draw. */
function fakeCtx() {
  const calls: string[] = [];
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get: (t, k) => (k in t ? t[k] : () => { calls.push(String(k)); }),
    set: (t, k, v) => { t[k] = v; return true; },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, calls };
}
const FOOT = footOf(6);
/** A ball flies straight up the field at every `x`, so that whatever floats there is met. */
function sweep(air: Air, place: 1 | 2 | 3, now: number): void {
  for (let x = 0; x <= FIELD.w; x += 0.2) for (let y = PADDLE.y; y > FOOT; y -= 0.25) air.pass(place, x, y, x, y - 0.25, now);
}

describe('what floats between the wall and the paddle', () => {
  it('keeps to the open air: under the wall, over the paddle, inside the field, for minutes', () => {
    expect(FOOT).toBe(GRID.top + 7 * GRID.bh);
    for (const place of [1, 2, 3] as const) {
      const air = new Air();
      const at: number[][] = [];
      air.onMet = (x, y) => { at.push([x, y]); };
      let now = 1000;
      for (let i = 0; i < 60 * 60; i++) {
        now += 1000 / 60;
        air.step(place, FOOT, now, 1 / 60, false);
        if (i % 240 === 0) sweep(air, place, now);
      }
      expect(at.length).toBeGreaterThan(20);
      for (const [x, y] of at) {
        expect(x).toBeGreaterThanOrEqual(0.5); expect(x).toBeLessThanOrEqual(FIELD.w - 0.5);
        expect(y).toBeGreaterThanOrEqual(FOOT); expect(y).toBeLessThan(PADDLE.y - 0.5);
      }
    }
  });

  it('a ball that goes by meets one once: a bubble bursts and another comes, a firefly goes on singing its own note', () => {
    for (const place of [1, 3] as const) {
      const air = new Air();
      const met: number[] = [];
      air.onMet = (_x, _y, i) => { met.push(i); };
      air.step(place, FOOT, 1000, 0, false);
      sweep(air, place, 1000);
      const all = [...met].sort();
      expect(all).toEqual([0, 1, 2, 3, 4, 5]);
      sweep(air, place, 1100);
      expect(met).toHaveLength(6);
      // later: the fireflies are there again at once; of the bubbles, new ones have come up
      met.length = 0;
      air.step(place, FOOT, 1800, 0.016, false);
      sweep(air, place, 1800);
      expect(met).toHaveLength(place === 3 ? 6 : 0);
      for (const t of [3000, 3500, 4000]) air.step(place, FOOT, t, 0.016, false);
      met.length = 0;
      sweep(air, place, 4000);
      expect(met).toHaveLength(6);
    }
  });

  it('hangs still with reduced motion, and is drawn in every place', () => {
    const pal = readPalette(document.body);
    for (const place of [1, 2, 3] as const) {
      const air = new Air();
      const seen: number[][] = [];
      air.onMet = (x, y) => { seen.push([x, y]); };
      air.step(place, FOOT, 1000, 0.016, true);
      sweep(air, place, 1000);
      const first = seen.splice(0);
      const other = new Air();
      other.onMet = air.onMet;
      for (let t = 0; t < 200; t++) other.step(place, FOOT, 1000 + t * 16, 0.016, true);
      sweep(other, place, 4500);
      expect(seen).toEqual(first);
      for (const still of [true, false]) {
        const { ctx, calls } = fakeCtx();
        const hung = new Air();
        hung.step(place, FOOT, 1000, 0.016, still);
        hung.draw(ctx, place, pal, 30, 30, 1010, still);
        expect(calls.length).toBeGreaterThan(30);
      }
    }
  });
});
