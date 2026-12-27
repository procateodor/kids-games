import { describe, expect, it } from 'vitest';
import { N } from '../engine/plot';
import { CAN_SHAPE, shapeById } from '../engine/shapes';
import { fingerFor, heldOrigin, layoutFor, onPlot, slotAt, snap } from './layout';

const inside = (outer: { w: number; h: number }, b: { x: number; y: number; w: number; h: number }) =>
  b.x >= 0 && b.y >= 0 && b.x + b.w <= outer.w + 0.5 && b.y + b.h <= outer.h + 0.5;

describe('the layout', () => {
  it.each([
    [355, 620, true], [300, 330, true], [760, 900, true], [1280, 690, false], [480, 250, false], [2560, 1300, false],
  ] as const)('a board of %d × %d: everything on it, nothing overlapping, the tray where the hand is, its places large enough for a child', (w, h, under) => {
    const l = layoutFor(w, h);
    expect(l.under).toBe(under);
    expect(inside(l, { ...l.slab, h: l.slab.h + l.lip })).toBe(true);
    for (const s of l.slots) {
      expect(inside(l, s)).toBe(true);
      // a place of the tray is a child's target: 56 px at least
      expect(Math.min(s.w, s.h)).toBeGreaterThanOrEqual(56);
      // and lies clear of the plot
      if (under) expect(s.y).toBeGreaterThan(l.slab.y + l.slab.h);
      else expect(s.x).toBeGreaterThan(l.slab.x + l.slab.w);
    }
    expect(l.plotX + l.cell * N).toBeLessThanOrEqual(l.slab.x + l.slab.w);
  });

  it('the plot takes as much of the board as it can', () => {
    expect(layoutFor(375, 620).slab.w).toBeGreaterThan(330);
    expect(layoutFor(1280, 690).slab.h).toBeGreaterThan(600);
  });

  it('finds the place of the tray under a point, and the plot', () => {
    const l = layoutFor(375, 620);
    for (let i = 0; i < 3; i++) {
      const s = l.slots[i]!;
      expect(slotAt(l, s.x + s.w / 2, s.y + s.h / 2)).toBe(i);
    }
    expect(slotAt(l, l.slab.x + 10, l.slab.y + 10)).toBe(-1);
    expect(onPlot(l, l.slab.x + 10, l.slab.y + 10)).toBe(true);
  });

  it('a patch under the mouse is centred on it; under a finger it is drawn above it, less so near the board\'s foot', () => {
    const l = layoutFor(375, 620);
    const sq = shapeById('square-2');
    const out = { x: 0, y: 0 };
    const px = l.plotX + 4 * l.cell;
    const py = l.plotY + 4 * l.cell;
    heldOrigin(l, sq, px, py, false, out);
    expect(out).toEqual({ x: 3, y: 3 });
    // the lift: how far above the finger the patch's lower edge is, in cells
    const lift = (y: number) => { heldOrigin(l, sq, px, y, true, out); return (y - l.plotY) / l.cell - sq.h - out.y; };
    expect(lift(py)).toBeCloseTo(0.9, 5);
    expect(lift(l.h - 8)).toBeCloseTo(0, 5);
  });

  it.each([[355, 620], [300, 330], [844, 300], [1280, 690]] as const)('a finger that ends where the friend\'s hand does lets the patch go at the very place shown (%d × %d)', (w, h) => {
    const l = layoutFor(w, h);
    const out = { x: 0, y: 0 };
    for (const id of ['square-2', 'corner-4-a']) {
      const shape = shapeById(id);
      for (let y = 0; y + shape.h <= N; y++) {
        const at = fingerFor(l, shape, 3, y);
        heldOrigin(l, shape, at.x, at.y, true, out);
        expect(out.x).toBeCloseTo(3, 5);
        expect(out.y).toBeCloseTo(y, 5);
        expect(at.y).toBeLessThanOrEqual(h);
      }
    }
  });

  it('snaps to the nearest place that fits, close enough, and to none over taken ground', () => {
    const rows = new Array<number>(N).fill(0);
    const sq = shapeById('square-2');
    expect(snap(rows, sq, 2.3, 2.6)).toEqual({ x: 2, y: 3 });
    // half a cell over the plot's edge still finds the last place
    expect(snap(rows, sq, 6.6, 0)).toEqual({ x: 6, y: 0 });
    rows.fill(0xff);
    expect(snap(rows, sq, 2, 2)).toBeNull();
  });
});

describe('the watering can in hand', () => {
  it('finds a place anywhere on the plot, taken or not, kept inside it at the edges, and none away from it', () => {
    const full = new Array<number>(8).fill(255);
    expect(snap(full, CAN_SHAPE, 2.3, 4.4)).toEqual({ x: 2, y: 4 });
    // a tap on a corner's cell has the can's corner off the plot
    expect(snap(full, CAN_SHAPE, -1, -1)).toEqual({ x: 0, y: 0 });
    expect(snap(full, CAN_SHAPE, 6, 6)).toEqual({ x: 5, y: 5 });
    expect(snap(full, CAN_SHAPE, 3, 10)).toBeNull();
  });
});
