/**
 * The Baskets (D-166): where everything stands on the board. Pure arithmetic: a box and a number of baskets in, places
 * in pixels out. Everything is a share of one length, the side of a thing (`cell`), which is as large as the box
 * allows: the baskets stand in one row when that gives the larger things, in two when it does not (a phone held
 * upright with six baskets or more).
 */

/** Things a basket holds. */
const SLOTS = 4;
/** Shares of a thing's side: a basket's width, the step from one thing to the one on it, the room over a basket (for a lifted thing or a friend), a basket's floor, and the gaps. */
const BASKET_W = 1.24;
const PITCH = 0.82;
const HEADROOM = 1.12;
const FLOOR = 0.2;
const TOP_FREE = 0.12;
const GAP_X = 0.3;
const GAP_Y = 0.16;
/** The step between the things of a lifted run: they hang close under the top one. */
const LIFT_PITCH = 0.46;
/**
 * A thing is never larger than this on a desktop, and the board keeps this much clear of its box. On a board more than
 * 1300 px on its short side (a screen of television size at one device pixel per CSS pixel) the cap grows in step with
 * it, so the baskets fill such a screen as they fill a desktop's instead of standing small in its middle (D-176).
 */
const MAX_CELL = 96;
const MARGIN = 10;

export interface Layout {
  /** The box the board fills. */
  width: number;
  height: number;
  /** The side of a thing. */
  cell: number;
  rows: number;
  /** A basket's width and height (without the room over it). */
  basketW: number;
  basketH: number;
  headroom: number;
  /** Each basket's left edge, the top of its rim, and the row it stands in. */
  baskets: ReadonlyArray<{ x: number; y: number; row: number }>;
  /** Half the gap between two baskets: how far a basket's key reaches past its sides. */
  reach: number;
}

const basketH = (cell: number) => cell * (1 + PITCH * (SLOTS - 1) + FLOOR + TOP_FREE);
const rowH = (cell: number) => cell * HEADROOM + basketH(cell);

/** The largest thing that fits `count` baskets in `rows` rows. */
function cellFor(width: number, height: number, count: number, rows: number): number {
  const perRow = Math.ceil(count / rows);
  const byWidth = (width - 2 * MARGIN) / (perRow * BASKET_W + (perRow - 1) * GAP_X);
  const byHeight = (height - 2 * MARGIN) / (rows * (HEADROOM + 1 + PITCH * (SLOTS - 1) + FLOOR + TOP_FREE) + (rows - 1) * GAP_Y);
  const max = MAX_CELL * Math.max(1, Math.min(width, height) / 1300);
  return Math.max(8, Math.min(max, byWidth, byHeight));
}

/** The board for `count` baskets in a box of `width` × `height`. Two rows are taken only when they make the things a tenth larger. */
export function layoutFor(width: number, height: number, count: number): Layout {
  const one = cellFor(width, height, count, 1);
  const two = count > 3 ? cellFor(width, height, count, 2) : 0;
  const rows = two > one * 1.1 ? 2 : 1;
  const cell = Math.floor(rows === 2 ? two : one);
  const w = cell * BASKET_W;
  const h = basketH(cell);
  const gapX = cell * GAP_X;
  const perRow = Math.ceil(count / rows);
  const blockH = rows * rowH(cell) + (rows - 1) * cell * GAP_Y;
  const top = Math.max(0, (height - blockH) / 2);
  const baskets: Array<{ x: number; y: number; row: number }> = [];
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / perRow);
    const inRow = row === rows - 1 ? count - perRow * (rows - 1) : perRow;
    const rowW = inRow * w + (inRow - 1) * gapX;
    const col = i - row * perRow;
    baskets.push({
      x: Math.round((width - rowW) / 2 + col * (w + gapX)),
      y: Math.round(top + row * (rowH(cell) + cell * GAP_Y) + cell * HEADROOM),
      row,
    });
  }
  return { width, height, cell, rows, basketW: Math.round(w), basketH: Math.round(h), headroom: Math.round(cell * HEADROOM), baskets, reach: gapX / 2 };
}

/** Where the thing in `slot` (0 = the lowest) of `basket` rests: its box's left and top. */
export function slotAt(l: Layout, basket: number, slot: number): { x: number; y: number } {
  const b = l.baskets[basket]!;
  return { x: b.x + (l.basketW - l.cell) / 2, y: b.y + l.basketH - l.cell * FLOOR - l.cell - slot * l.cell * PITCH };
}

/** Where the `nth` thing of a lifted run (0 = its top) hangs over `basket`. */
export function liftedAt(l: Layout, basket: number, nth: number): { x: number; y: number } {
  const b = l.baskets[basket]!;
  return { x: b.x + (l.basketW - l.cell) / 2, y: b.y - l.cell * 1.02 + nth * l.cell * LIFT_PITCH };
}

/** Where the `nth` thing of a run hangs while it is dragged with the pointer at (`px`, `py`): the top one just over the finger. */
export function draggedAt(l: Layout, px: number, py: number, nth: number): { x: number; y: number } {
  return { x: px - l.cell / 2, y: py - l.cell * 0.95 + nth * l.cell * LIFT_PITCH };
}

/** The basket whose column (its width, the gap round it and the room over it) holds the point, or -1. */
export function basketAt(l: Layout, px: number, py: number): number {
  for (let i = 0; i < l.baskets.length; i++) {
    const b = l.baskets[i]!;
    if (px >= b.x - l.reach && px <= b.x + l.basketW + l.reach && py >= b.y - l.headroom && py <= b.y + l.basketH + l.cell * GAP_Y) return i;
  }
  return -1;
}

/** The baskets a step away from `from` for the arrow keys: left and right along the row (and round its ends), up and down to the nearest basket of the other row. */
export function neighbour(l: Layout, from: number, dir: 'left' | 'right' | 'up' | 'down'): number {
  const n = l.baskets.length;
  if (dir === 'left') return (from - 1 + n) % n;
  if (dir === 'right') return (from + 1) % n;
  const here = l.baskets[from]!;
  const want = here.row + (dir === 'up' ? -1 : 1);
  let best = from;
  let near = Infinity;
  for (let i = 0; i < n; i++) {
    const b = l.baskets[i]!;
    if (b.row !== want) continue;
    const d = Math.abs(b.x - here.x);
    if (d < near) { near = d; best = i; }
  }
  return best;
}
