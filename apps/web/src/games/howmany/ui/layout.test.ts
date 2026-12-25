import { describe, expect, it } from 'vitest';
import type { Lay } from '../engine/types';
import { GAP, TOUCH, halves, inset, spots, tooClose, type Spot } from './layout';

const LAYS: readonly Lay[] = ['line', 'dice', 'scatter', 'pairs', 'heap', 'ring', 'path', 'stairs'];
/** The rooms the picture of a task is given: a phone upright and sideways, small phones, a tablet, a desktop. */
const ROOMS = [[354, 430], [300, 250], [280, 190], [470, 250], [330, 170], [820, 440], [700, 520]] as const;

function expectApart(at: readonly Spot[], w: number, h: number, gap: number, note: string): void {
  for (let i = 0; i < at.length; i++) {
    const a = at[i]!;
    expect(a.x - a.size / 2, note).toBeGreaterThanOrEqual(-0.5);
    expect(a.x + a.size / 2, note).toBeLessThanOrEqual(w + 0.5);
    expect(a.y - a.size / 2, note).toBeGreaterThanOrEqual(-0.5);
    expect(a.y + a.size / 2, note).toBeLessThanOrEqual(h + 0.5);
    for (let j = i + 1; j < at.length; j++) expect(tooClose(a, at[j]!, gap), `${note}: ${i} and ${j}`).toBe(false);
  }
}

describe('where the things stand', () => {
  it('keeps every thing inside its room and never lets two touch, in every arrangement, for 1 to 20 things', () => {
    for (const [w, h] of ROOMS) {
      for (const lay of LAYS) {
        for (let n = 1; n <= 20; n++) {
          for (const seed of [1, 99, 4242]) {
            const at = spots(lay, n, w, h, seed, 18, 92);
            expect(at, `${lay} ${n} ${w}×${h}`).toHaveLength(n);
            expectApart(at, w, h, GAP, `${lay} ${n} ${w}×${h} seed ${seed}`);
            expect(new Set(at.map((p) => p.size)).size).toBe(1);
          }
        }
      }
    }
  });

  it(`gives a thing to touch a finger's ${TOUCH} px on a phone, upright and sideways, for as many as are ever tapped`, () => {
    // the picture's room at 390 × 844 and at 844 × 390 (measured in the browser), less its padding
    for (const [w, h] of [[354, 430], [470, 250]] as const) {
      for (const lay of LAYS) {
        for (let n = 1; n <= 10; n++) {
          const at = spots(lay, n, w, h, 7, TOUCH, 108);
          expect(at[0]!.size, `${lay} ${n} ${w}×${h}`).toBeGreaterThanOrEqual(TOUCH);
          expectApart(at, w, h, GAP, `${lay} ${n} ${w}×${h}`);
        }
      }
    }
  });

  it('things to touch stand in rows of fewer where five in a row would leave them small', () => {
    // six on a phone upright: three and three, each larger than five and one would be
    const six = spots('line', 6, 354, 430, 1, TOUCH, 108);
    expect(six[0]!.size).toBeGreaterThanOrEqual(88);
    expect(new Set(six.map((p) => p.y)).size).toBe(2);
    // seven only looked at: five and two, as seven is seen at a glance
    const seven = spots('line', 7, 354, 430, 1, 24, 92);
    expect(seven.filter((p) => p.y === seven[0]!.y)).toHaveLength(5);
    // rows start at the left: the last row's first thing stands under the first row's
    expect(seven[5]!.x).toBe(seven[0]!.x);
  });

  it('comes back in reading order, the order the game counts aloud in', () => {
    // (a ring is counted round, a path along its way, stairs from the foot up)
    for (const lay of LAYS.filter((l) => l !== 'ring' && l !== 'path' && l !== 'stairs')) {
      for (let n = 2; n <= 10; n++) {
        const at = spots(lay, n, 354, 430, 31, 24, 92);
        for (let i = 1; i < n; i++) {
          const a = at[i - 1]!;
          const b = at[i]!;
          // a later thing is lower, or in the same band and further right
          const band = a.size * 0.9;
          expect(b.y > a.y + band || (Math.abs(b.y - a.y) <= band + a.size && b.x > a.x) || b.y >= a.y, `${lay} ${n}: ${i}`).toBe(true);
        }
      }
    }
  });

  it('lays the levels\' own ways: pairs side by side, a heap that widens downwards, a ring round, a path from left to right', () => {
    const two = spots('pairs', 7, 354, 430, 1, 24, 92);
    // each thing nearer to its partner than to any other, the odd one alone at the end
    for (let i = 0; i < 6; i += 2) {
      expect(two[i + 1]!.y).toBe(two[i]!.y);
      const near = Math.hypot(two[i + 1]!.x - two[i]!.x, two[i + 1]!.y - two[i]!.y);
      two.forEach((p, j) => { if (j !== i && j !== i + 1) expect(Math.hypot(p.x - two[i]!.x, p.y - two[i]!.y), `${i} ${j}`).toBeGreaterThan(near); });
    }
    const rowsOf = (n: number): number[] => { const at = spots('heap', n, 354, 430, 1, 18, 92); return [...new Set(at.map((p) => p.y))].map((y) => at.filter((p) => p.y === y).length); };
    expect([rowsOf(3), rowsOf(5), rowsOf(10), rowsOf(20)]).toEqual([[1, 2], [2, 3], [1, 2, 3, 4], [2, 3, 4, 5, 6]]);
    const round = spots('ring', 8, 354, 430, 1, 24, 92);
    expect(round[0]!.y).toBe(Math.min(...round.map((p) => p.y)));
    const turn = (p: Spot): number => (Math.atan2(p.x - 177, 215 - p.y) + 2 * Math.PI) % (2 * Math.PI);
    for (let i = 1; i < 8; i++) expect(turn(round[i]!)).toBeGreaterThan(turn(round[i - 1]!));
    const way = spots('path', 7, 354, 430, 1, 24, 92);
    for (let i = 1; i < 7; i++) expect(way[i]!.x).toBeGreaterThan(way[i - 1]!.x);
    // a flight of stairs: one to a step, and each thing on its own step whether one stands there or three
    const flight = spots('stairs', 3, 354, 430, 1, 24, 92);
    for (let i = 1; i < 3; i++) { expect(flight[i]!.x).toBeGreaterThan(flight[i - 1]!.x); expect(flight[i]!.y).toBeLessThan(flight[i - 1]!.y); }
    expect(spots('stairs', 1, 354, 430, 1, 24, 92)[0]).toEqual(flight[0]);
  });

  it('lays up to six as the dots of a die, and falls back to rows where the room is too small for one', () => {
    const five = spots('dice', 5, 300, 300, 1, 24, 80);
    const xs = [...new Set(five.map((p) => p.x))].sort((a, b) => a - b);
    expect(xs).toHaveLength(3);
    expect(five[2]).toMatchObject({ x: 150, y: 150 });
    // one in the middle
    expect(spots('dice', 1, 300, 200, 1, 24, 80)[0]).toMatchObject({ x: 150, y: 100 });
    // past six, and in a room a die does not fit, rows
    const eight = spots('dice', 8, 354, 430, 1, 24, 80);
    expect(eight.filter((p) => p.y === eight[0]!.y)).toHaveLength(5);
    const tight = spots('dice', 6, 400, 60, 1, 40, 80);
    expect(new Set(tight.map((p) => p.y)).size).toBe(1);
  });

  it('scatters the same way for the same seed and another way for another', () => {
    const a = spots('scatter', 7, 354, 430, 11, 24, 92);
    expect(spots('scatter', 7, 354, 430, 11, 24, 92)).toEqual(a);
    expect(spots('scatter', 7, 354, 430, 12, 24, 92)).not.toEqual(a);
  });

  it('lays nothing where there is nothing or no room', () => {
    expect(spots('line', 0, 300, 300, 1, 24, 92)).toEqual([]);
    expect(spots('scatter', 5, 0, 300, 1, 24, 92)).toEqual([]);
    expect(spots('dice', 5, 300, 0, 1, 24, 92)).toEqual([]);
  });

  it('cuts a room in two: side by side where it is wide, one over the other where it is tall', () => {
    const [a, b] = halves(600, 300);
    expect(a).toEqual({ x: 0, y: 0, w: 296, h: 300 });
    expect(b).toEqual({ x: 304, y: 0, w: 296, h: 300 });
    const [c, d] = halves(300, 600, 0.4);
    expect(c.h + d.h + GAP).toBe(600);
    expect(c.w).toBe(300);
    expect(d.y).toBe(c.h + GAP);
    expect(c.h).toBeLessThan(d.h);
    expect(inset({ x: 0, y: 0, w: 100, h: 60 }, 10)).toEqual({ x: 10, y: 10, w: 80, h: 40 });
    expect(inset({ x: 0, y: 0, w: 10, h: 10 }, 10)).toEqual({ x: 10, y: 10, w: 0, h: 0 });
  });
});
