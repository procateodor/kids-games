import { describe, expect, it } from 'vitest';
import { createFrameClock } from './run';

/** The steady clock's time for each of the browser's `stamps`. */
function run(stamps: number[]): number[] {
  const c = createFrameClock();
  return stamps.map((t) => c.tick(t));
}
const gaps = (a: number[]): number[] => a.slice(1).map((t, i) => t - a[i]!);
/** The largest change from one gap to the next: what the eye sees as a shimmer. */
const unevenness = (g: number[]): number => Math.max(...g.slice(1).map((x, i) => Math.abs(x - g[i]!)));

describe('the steady frame clock (D-158)', () => {
  it('evens the whole-millisecond times of Safari on a 60 Hz and on a 120 Hz screen', () => {
    for (const hz of [60, 120]) {
      const real = Array.from({ length: 600 }, (_, i) => 1000.3 + (i * 1000) / hz);
      const told = real.map(Math.round);
      // as the browser tells it, one frame is a whole millisecond longer than the next
      expect(unevenness(gaps(told))).toBe(1);
      const out = run(told);
      const settled = gaps(out).slice(120);
      expect(unevenness(settled)).toBeLessThan(0.06);
      for (const g of settled) expect(g).toBeCloseTo(1000 / hz, 1);
      // and it never parts from the real time
      for (let i = 0; i < out.length; i++) expect(Math.abs(out[i]! - real[i]!)).toBeLessThan(2.5);
    }
  });

  it('evens times that are two milliseconds off as well (Safari on a Mac was measured from 15 to 19 ms)', () => {
    const real = Array.from({ length: 600 }, (_, i) => 700.1 + i * 16.6667);
    // a whole-millisecond time that is also up to 0.9 ms early or late, by turns
    const told = real.map((t, i) => Math.round(t + [0, 0.9, -0.8, 0.4, -0.9, 0.6][i % 6]!));
    expect(Math.max(...gaps(told))).toBeGreaterThanOrEqual(18);
    expect(Math.min(...gaps(told))).toBeLessThanOrEqual(15);
    const settled = gaps(run(told)).slice(120);
    expect(unevenness(settled)).toBeLessThan(0.2);
  });

  it('leaves a fine clock (Chrome) as it is', () => {
    const real = Array.from({ length: 300 }, (_, i) => 500 + i * 16.6667);
    const out = run(real);
    for (let i = 0; i < out.length; i++) expect(out[i]!).toBeCloseTo(real[i]!, 3);
  });

  it('counts a dropped frame as two intervals', () => {
    const real: number[] = [];
    let t = 2000.4;
    for (let i = 0; i < 400; i++) { t += i % 25 === 24 ? 33.3333 : 16.6667; real.push(t); }
    const g = gaps(run(real.map(Math.round))).slice(120);
    for (const x of g) expect(Math.min(Math.abs(x - 16.667), Math.abs(x - 33.333))).toBeLessThan(0.15);
    expect(g.filter((x) => x > 25).length).toBeGreaterThan(8);
  });

  it('jumps to the browser\'s time after a pause, and never runs backwards', () => {
    const stamps: number[] = [];
    let t = 100;
    for (let i = 0; i < 300; i++) { t += i === 150 ? 4000 : 16 + ((i * 7) % 3); stamps.push(t); }
    const out = run(stamps);
    for (let i = 1; i < out.length; i++) expect(out[i]!).toBeGreaterThan(out[i - 1]!);
    expect(out[150]! - out[149]!).toBeGreaterThan(3990);
    expect(Math.abs(out[299]! - stamps[299]!)).toBeLessThan(3);
  });

  it('learns the interval again when the screen changes its rate', () => {
    const real: number[] = [];
    let t = 50.2;
    for (let i = 0; i < 900; i++) { t += i < 300 ? 16.6667 : i < 600 ? 8.3333 : 16.6667; real.push(t); }
    const g = gaps(run(real.map(Math.round)));
    for (const x of g.slice(450, 599)) expect(x).toBeCloseTo(8.333, 1);
    for (const x of g.slice(750)) expect(x).toBeCloseTo(16.667, 1);
  });
});
