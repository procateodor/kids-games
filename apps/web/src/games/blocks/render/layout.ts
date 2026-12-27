import { N, fits } from '../engine/plot';
import type { Shape } from '../engine/types';

/**
 * Where everything stands on the board (D-164), from the board's size alone: the plot as large as the board allows,
 * and the tray of three patches under it (a board taller than wide: a phone held upright) or beside it (a wide board:
 * a phone on its side, a tablet, a desktop). Pure numbers in CSS pixels: the picture draws by them and the pointer is
 * read by them, so what is seen and what is touched cannot part.
 */

export interface Box { x: number; y: number; w: number; h: number }

export interface Layout {
  w: number;
  h: number;
  /** The tray lies under the plot (otherwise beside it, on the right). */
  under: boolean;
  /** The plot's slab (the soil with its rim), and its lip under it. */
  slab: Box;
  lip: number;
  /** The ground itself: `N` cells of `cell` pixels from (`plotX`, `plotY`). */
  plotX: number;
  plotY: number;
  cell: number;
  /** The three places of the tray, and the largest a cell of a patch lying in one is drawn (`trayCellFor`). */
  slots: readonly [Box, Box, Box];
  trayCell: number;
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/** A patch in the tray is drawn at this share of the plot's cells, unless it is too long or too tall for its place. */
const TRAY_SCALE = 0.66;
/** How much of its place's width and height a patch in the tray may take. */
const TRAY_ROOM = 0.8;

/** The tray's depth as a share of the plot's side: under the plot, and beside it. */
const TRAY_UNDER = 0.36;
const TRAY_BESIDE = 0.34;
/** How far a patch is drawn above a finger, in cells (to its lower edge), and over how many cells from the board's foot that shrinks to nothing. */
const LIFT = 0.9;
const LIFT_FADE = 2.5;

export function layoutFor(w: number, h: number): Layout {
  w = Math.max(1, w);
  h = Math.max(1, h);
  const pad = clamp(Math.min(w, h) * 0.025, 6, 18);
  const gap = pad;
  // the slab's side each way round, lip included (the lip is a fiftieth of the side)
  const under = Math.min(w - pad * 2, (h - pad * 2 - gap) / (1.02 + TRAY_UNDER));
  const beside = Math.min((h - pad * 2) / 1.02, (w - pad * 2 - gap) / (1 + TRAY_BESIDE));
  const isUnder = under >= beside;
  const side = Math.max(40, isUnder ? under : beside);
  const lip = side * 0.02;
  const rim = side * 0.022;
  const cell = (side - rim * 2) / N;
  let slab: Box;
  let slots: [Box, Box, Box];
  if (isUnder) {
    // what height is left goes to the tray, up to half the plot's side: larger patches to take hold of
    const depth = clamp(h - pad * 2 - gap - side - lip, side * TRAY_UNDER, side * 0.5);
    const top = Math.max(pad, (h - (side + lip + gap + depth)) / 2);
    slab = { x: (w - side) / 2, y: top, w: side, h: side };
    const sw = (side - gap * 2) / 3;
    const sy = top + side + lip + gap;
    slots = [0, 1, 2].map((i) => ({ x: slab.x + i * (sw + gap), y: sy, w: sw, h: depth })) as [Box, Box, Box];
  } else {
    const depth = clamp(w - pad * 2 - gap - side, side * TRAY_BESIDE, side * 0.42);
    const left = Math.max(pad, (w - (side + gap + depth)) / 2);
    const top = Math.max(pad, (h - side - lip) / 2);
    slab = { x: left, y: top, w: side, h: side };
    const sh = (side + lip - gap * 2) / 3;
    slots = [0, 1, 2].map((i) => ({ x: left + side + gap, y: top + i * (sh + gap), w: depth, h: sh })) as [Box, Box, Box];
  }
  const trayCell = cell * TRAY_SCALE;
  return { w, h, under: isUnder, slab, lip, plotX: slab.x + rim, plotY: slab.y + rim, cell, slots, trayCell };
}

/**
 * The size of a cell of `shape` lying in the tray. Every patch is drawn at one scale, two thirds of the plot's, so the
 * patches compare as they will on the plot; only a patch too long or too tall for its place is drawn smaller (D-164:
 * scaling every patch for the longest one there is made the single seedling a speck on a phone).
 */
export function trayCellFor(l: Layout, shape: Shape): number {
  const s = l.slots[0];
  return Math.min(l.trayCell, (s.w * TRAY_ROOM) / shape.w, (s.h * TRAY_ROOM) / shape.h);
}

/** Which place of the tray holds the point, or -1. A place is taken hold of anywhere in its box, and a little round it. */
export function slotAt(l: Layout, px: number, py: number): number {
  const m = Math.min(l.slots[0].w, l.slots[0].h) * 0.06;
  for (let i = 0; i < l.slots.length; i++) {
    const b = l.slots[i]!;
    if (px >= b.x - m && px <= b.x + b.w + m && py >= b.y - m && py <= b.y + b.h + m) return i;
  }
  return -1;
}

/** Whether the point is on the plot (its rim included). */
export function onPlot(l: Layout, px: number, py: number): boolean {
  return px >= l.slab.x && px <= l.slab.x + l.slab.w && py >= l.slab.y && py <= l.slab.y + l.slab.h;
}

/**
 * Where a patch held at the point lies, as the plot's cells (fractions and all) of its top left corner. Under the
 * mouse its middle is on the pointer. Under a finger it is drawn above the finger, so the finger does not hide it;
 * near the board's foot that lift shrinks, so the plot's last row can still be reached where the plot fills the
 * board's height (a wide board). The answer is written into `out` (nothing is built: the picture asks every frame).
 */
export function heldOrigin(l: Layout, shape: Shape, px: number, py: number, lifted: boolean, out: { x: number; y: number }): { x: number; y: number } {
  const lift = lifted ? LIFT * clamp((l.h - 8 - py) / (l.cell * LIFT_FADE), 0, 1) : 0;
  out.x = (px - l.plotX) / l.cell - shape.w / 2;
  out.y = (py - l.plotY) / l.cell - (lifted ? shape.h + lift : shape.h / 2);
  return out;
}

/** Where a finger must stand for the patch it carries to lie at (`x`, `y`) of the plot: `heldOrigin` the other way round. */
export function fingerFor(l: Layout, shape: Shape, x: number, y: number): { x: number; y: number } {
  const foot = y + shape.h;
  const end = (l.h - 8 - l.plotY) / l.cell;
  const down = Math.min(foot + LIFT, Math.max(foot, (foot * LIFT_FADE + LIFT * end) / (LIFT_FADE + LIFT)));
  return { x: l.plotX + (x + shape.w / 2) * l.cell, y: l.plotY + down * l.cell };
}

/** How far (in cells) a held patch may be from a place it fits and still be taken to it. */
const SNAP = 0.8;

/**
 * The place a patch held at (`ox`, `oy`) (as `heldOrigin` gives it) would be planted: the nearest cells if it fits
 * there, else a neighbouring place it fits that is close enough, else none. So a patch held a little off, or half a
 * cell over the plot's edge, still finds its place, and one held over taken ground shows no place at all.
 */
export function snap(rows: readonly number[], shape: Shape, ox: number, oy: number): { x: number; y: number } | null {
  const rx = Math.round(ox);
  const ry = Math.round(oy);
  if (shape.family === 'can') {
    // (it fits everywhere: over the plot's edge it is kept on the plot, so a tap on a corner waters the corner)
    if (rx < -2 || ry < -2 || rx > N - 1 || ry > N - 1) return null;
    return { x: clamp(rx, 0, N - shape.w), y: clamp(ry, 0, N - shape.h) };
  }
  if (fits(rows, shape, rx, ry)) return { x: rx, y: ry };
  let best: { x: number; y: number } | null = null;
  let bestD = SNAP;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    if (!dx && !dy) continue;
    const x = rx + dx;
    const y = ry + dy;
    if (!fits(rows, shape, x, y)) continue;
    const d = Math.hypot(x - ox, y - oy);
    if (d < bestD) { bestD = d; best = { x, y }; }
  }
  return best;
}
