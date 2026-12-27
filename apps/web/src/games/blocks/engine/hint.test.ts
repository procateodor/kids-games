import { describe, expect, it } from 'vitest';
import { configFromLevel } from './config';
import { createGame, place } from './game';
import { canHint, hintNow, searchHint } from './hint';
import { LEVELS } from './levels';
import { N, fits } from './plot';
import { shapeAt } from './shapes';
import type { GameState } from './types';

/** Plants a patch of the tray anywhere it fits, by a little generator: a child who does not think of the plot. */
function anywhere(s: GameState, seed: { n: number }): boolean {
  const places: Array<[number, number, number]> = [];
  s.tray.forEach((p, slot) => {
    if (!p) return;
    const shape = shapeAt(p.shape);
    for (let y = 0; y + shape.h <= N; y++) for (let x = 0; x + shape.w <= N; x++) if (fits(s.rows, shape, x, y)) places.push([slot, x, y]);
  });
  if (!places.length) return false;
  seed.n = (Math.imul(seed.n, 1103515245) + 12345) >>> 0;
  const [slot, x, y] = places[(seed.n >>> 8) % places.length]!;
  place(s, slot, x, y);
  return true;
}

describe('the move that is shown', () => {
  it.each([1, 2, 3])('wins every level of unit %i when it is followed from the start', (unit) => {
    for (const level of LEVELS.filter((l) => l.unit === unit)) {
      const s = createGame(configFromLevel(level));
      // (followed as a child does: asked again before every patch, but without the look ahead, which is slow a whole level long)
      for (let i = 0; i < 200 && s.status === 'playing'; i++) {
        const hint = searchHint(s).next().value;
        expect(hint, `${level.id} after ${i}`).not.toBeNull();
        expect(place(s, hint!.slot, hint!.x, hint!.y).length).toBeGreaterThan(0);
      }
      expect(s.status, level.id).toBe('won');
    }
  });

  it('never leads into a dead end: on plots left by careless planting, whoever follows it gets the next three', () => {
    let asked = 0;
    for (const level of LEVELS.filter((l) => l.index % 2 === 0)) {
      for (let seed = 1; seed <= 6; seed++) {
        const s = createGame(configFromLevel(level));
        const dice = { n: seed * 7919 };
        for (let i = 0; i < 4 + seed * 2 && s.status === 'playing'; i++) anywhere(s, dice);
        if (s.status !== 'playing') continue;
        if (!canHint(s)) { expect(searchHint(s).next().value).toBeNull(); continue; }
        asked++;
        const { deals } = s;
        while (s.status === 'playing' && s.deals === deals) {
          const hint = searchHint(s).next().value;
          expect(hint).not.toBeNull();
          place(s, hint!.slot, hint!.x, hint!.y);
        }
        expect(s.cause).not.toBe('stuck');
      }
    }
    expect(asked).toBeGreaterThan(30);
  });

  it('keeps its word: a hint that says it wins leaves the board asked about as it was', () => {
    const s = createGame(configFromLevel(LEVELS[3]!));
    const was = JSON.stringify(s);
    const hint = hintNow(s);
    expect(hint?.won).toBe(true);
    expect(JSON.stringify(s)).toBe(was);
  });

  it('is silent where the three can no longer all be planted', () => {
    const s = createGame(configFromLevel(LEVELS[0]!));
    // every second cell taken: only single seedlings fit
    for (let y = 0; y < N; y++) { s.rows[y] = y % 2 ? 0b01010101 : 0b10101010; for (let x = 0; x < N; x++) s.cells[y * N + x] = (s.rows[y]! >> x) & 1; }
    const largest = s.tray.map((p) => p!.shape).sort((a, b) => shapeAt(b).size - shapeAt(a).size)[0]!;
    s.tray = [{ shape: largest, id: 1 }, null, null];
    expect(shapeAt(largest).size).toBeGreaterThan(1);
    expect(canHint(s)).toBe(false);
    expect(hintNow(s)).toBeNull();
  });
});
