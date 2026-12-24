import { describe, expect, it } from 'vitest';
import { edgeOf } from './field';
import { seats } from './life';

const box = (w: number, h: number, cell: number, sw: number, sh: number) => { const ox = (sw - w * cell) / 2; const oy = (sh - h * cell) / 2; return { cell, ox, oy, x0: 0, y0: 0, x1: sw, y1: sh }; };

describe('who watches beside the field', () => {
  it.each([[14, 10, 60, 1280, 800], [16, 10, 30, 844, 390], [14, 10, 90, 1920, 1080]] as const)('stands whole on the screen and clear of the field and its hedge (%i × %i at %i in %i × %i)', (w, h, cell, sw, sh) => {
    const b = box(w, h, cell, sw, sh);
    const list = seats(b, { w, h, wrap: false });
    expect(list.length).toBeGreaterThan(1);
    const edge = edgeOf({ wrap: false }, cell);
    for (const s of list) {
      expect(s.u).toBeGreaterThan(14);
      expect(s.x < b.ox ? s.x + s.u < b.ox - edge : s.x - s.u > b.ox + w * cell + edge).toBe(true);
      expect(s.x - s.u).toBeGreaterThan(0);
      expect(s.x + s.u).toBeLessThan(sw);
    }
  });

  it('is nobody on a phone held upright, where the field is as wide as the screen', () => {
    expect(seats(box(10, 14, 38, 390, 844), { w: 10, h: 14, wrap: false })).toEqual([]);
  });
});
