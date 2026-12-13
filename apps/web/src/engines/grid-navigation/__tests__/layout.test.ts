import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { configSchema, type NavConfig } from '../schema';
import { DOCK, layoutFor, PAD_BTN, PALETTE, REACH_TOP, SAFE_BOTTOM, TRACK } from '../view/layout';

const dir = join(import.meta.dirname, '../../../../../../content/levels/drumul-lui-tup');
const ids = Array.from({ length: 15 }, (_, i) => `nav-${String(i + 1).padStart(2, '0')}`);
const cfgOf = (id: string): NavConfig => configSchema.parse(JSON.parse(readFileSync(join(dir, `${id}.json`), 'utf8')).config);
type Box = { x: number; y: number; w: number; h: number };
const overlap = (a: Box, b: Box) => Math.min(a.x + a.w, b.x + b.w) > Math.max(a.x, b.x) && Math.min(a.y + a.h, b.y + b.h) > Math.max(a.y, b.y);
const hit = (c: { x: number; y: number }): Box => ({ x: c.x - PAD_BTN / 2 - 12, y: c.y - PAD_BTN / 2 - 12, w: PAD_BTN + 24, h: PAD_BTN + 24 });

describe('the arrows of direct levels (games design P1 #5, #6)', () => {
  const direct = ids.filter((id) => cfgOf(id).control.mode === 'direct');
  it.each(direct)('%s: one button per palette arrow, between the reach line and the safe bottom, hit areas apart', (id) => {
    const cfg = cfgOf(id);
    const l = layoutFor(cfg);
    const pad = l.pad!;
    const buttons = Object.entries(pad.buttons);
    expect(buttons.map(([d]) => d).sort()).toEqual([...new Set(cfg.control.palette.map((c) => c.dir))].sort());
    const board = { x: l.origin.x, y: l.origin.y, w: l.cols * l.cell, h: l.rows * l.cell };
    for (const [, c] of buttons) {
      expect(c.y - PAD_BTN / 2).toBeGreaterThanOrEqual(REACH_TOP);
      expect(c.y + PAD_BTN / 2).toBeLessThanOrEqual(SAFE_BOTTOM);
      expect(c.x - PAD_BTN / 2).toBeGreaterThanOrEqual(0);
      expect(c.x + PAD_BTN / 2).toBeLessThanOrEqual(1600);
      expect(overlap(hit(c), board)).toBe(false);
    }
    for (let i = 0; i < buttons.length; i++) for (let j = i + 1; j < buttons.length; j++) expect(overlap(hit(buttons[i]![1]), hit(buttons[j]![1]))).toBe(false);
    for (const p of pad.plates) expect(p.y + p.h).toBeLessThanOrEqual(SAFE_BOTTOM);
    // each button stands on a plate
    for (const [, c] of buttons) expect(pad.plates.some((p) => c.x - 64 >= p.x && c.x + 64 <= p.x + p.w && c.y - 64 >= p.y && c.y + 64 <= p.y + p.h)).toBe(true);
  });

  it('one or two opposite arrows stand beside the board, on the side Țup travels', () => {
    const one = layoutFor(cfgOf('nav-01'));                        // right
    expect(one.pad!.kind).toBe('beside');
    expect(one.pad!.buttons.right!.x).toBeGreaterThan(one.origin.x + one.cols * one.cell);
    const two = layoutFor(cfgOf('nav-02'));                        // left
    expect(two.pad!.buttons.left!.x).toBeLessThan(two.origin.x);
    const lr = layoutFor(cfgOf('nav-03'));                         // left and right, on Țup's row
    expect(lr.pad!.buttons.left!.x).toBeLessThan(lr.origin.x);
    expect(lr.pad!.buttons.right!.x).toBeGreaterThan(lr.origin.x + lr.cols * lr.cell);
    expect(lr.pad!.buttons.left!.y).toBe(lr.pad!.buttons.right!.y);
    const ud = layoutFor(cfgOf('nav-05'));                         // up above down
    expect(ud.pad!.buttons.up!.y).toBeLessThan(ud.pad!.buttons.down!.y);
    expect(layoutFor(cfgOf('nav-06')).pad!.kind).toBe('cross');
  });

  it('the D-pad is a plus: one bar per axis', () => {
    const p = layoutFor(cfgOf('nav-08')).pad!;
    expect(p.plates).toHaveLength(2);
    expect(Math.max(...p.plates.map((b) => b.y + b.h))).toBeLessThanOrEqual(SAFE_BOTTOM);
  });
});

describe('the plan of program levels stays inside the safe bottom', () => {
  it('track, dock and palette', () => {
    expect(TRACK.y + TRACK.h).toBeLessThan(DOCK.y);
    expect(DOCK.y + DOCK.h).toBeLessThanOrEqual(SAFE_BOTTOM);
    expect(PALETTE.y + PALETTE.size).toBeLessThanOrEqual(DOCK.y + DOCK.h);
    expect(PALETTE.y).toBeGreaterThanOrEqual(REACH_TOP);
  });
});
