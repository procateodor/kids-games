import { boxOf } from '../engine/shapes';
import type { Picture, Piece } from '../engine/types';

/**
 * Where everything stands (D-203), for any box: a pure function of the board's room, the picture and its pieces, so
 * both ways of holding a phone are laid out by the same rule and a test can ask it anything. Upright: the friend's
 * line on top, the picture under it, the tray below. Sideways (a box clearly wider than tall): the picture on the
 * left, and on the right the line with the tray under it. The picture is as large as its room allows; the tray's
 * pieces are drawn as large as the picture's where there is room, a little smaller where there is not, and every
 * one of them lies in a cell of its own that is never smaller than a finger needs and never touches another.
 */
export interface Box { x: number; y: number; w: number; h: number }

/** The smallest thing to touch, and what it may fall to in a very small box (in that order). */
export const TOUCH = 64;
const TOUCH_STEPS = [64, 56, 48] as const;
/** The room between two cells of the tray: pieces are never close together. */
export const GAP = 10;
/** The room between the parts, and inside the picture's card and the tray. */
const PART = 8;
const INSET = 8;
/** The friend's line: its height upright and sideways. */
const LINE = { tall: 60, wide: 52 } as const;
/** The largest a unit of the picture is drawn (a piece two units wide is then 120 px): past that a picture only gets farther from its tray. */
const K_MAX = 60;

export interface Layout {
  wide: boolean;
  line: Box;
  /** The picture's card, the picture in it (its own box at scale `k`), and the scale: pixels to one unit of the picture. */
  card: Box;
  picture: Box;
  k: number;
  /** The tray, the scale its pieces are drawn at, and a cell for each piece by its place in the tray. */
  tray: Box;
  kt: number;
  cells: Box[];
  /** The smallest a cell may be here (64 wherever the box allows). */
  touch: number;
  /** Whether every cell found its place inside the tray. */
  fits: boolean;
}

/** A cell's size for a piece at a scale: its box as it lies (a square where pieces turn, so a turn never moves its neighbours), at least `touch`. */
function cellOf(p: Pick<Piece, 'w' | 'h' | 'rot'>, k: number, turning: boolean, touch: number): { w: number; h: number } {
  const b = boxOf(p);
  const side = Math.max(p.w, p.h);
  return { w: Math.max(touch, (turning ? side : b.w) * k + 6), h: Math.max(touch, (turning ? side : b.h) * k + 6) };
}

/**
 * The tray's cells: the tallest first, each at the highest and then leftmost free place (beside a large piece the
 * small ones stack up), the whole centred in the tray. `null` when they do not all fit. The cells are given back in
 * the pieces' own order.
 */
function pack(sizes: ReadonlyArray<{ w: number; h: number }>, tray: Box): Box[] | null {
  const w = tray.w - 2 * INSET;
  const h = tray.h - 2 * INSET;
  const order = sizes.map((_, i) => i).sort((a, b) => sizes[b]!.h - sizes[a]!.h || sizes[b]!.w - sizes[a]!.w || a - b);
  const placed: Box[] = [];
  const cells: Box[] = [];
  const near = (a: Box, b: Box): boolean => a.x < b.x + b.w + GAP - 0.01 && b.x < a.x + a.w + GAP - 0.01 && a.y < b.y + b.h + GAP - 0.01 && b.y < a.y + a.h + GAP - 0.01;
  for (const i of order) {
    const c = sizes[i]!;
    let best: Box | null = null;
    for (const y of [0, ...placed.map((b) => b.y + b.h + GAP)]) {
      for (const x of [0, ...placed.map((b) => b.x + b.w + GAP)]) {
        const at = { x, y, w: c.w, h: c.h };
        if (x + c.w > w + 0.01 || y + c.h > h + 0.01 || placed.some((b) => near(at, b))) continue;
        if (!best || y < best.y - 0.01 || (y < best.y + 0.01 && x < best.x)) best = at;
      }
    }
    if (!best) return null;
    placed.push(best);
    cells[i] = best;
  }
  const wide = Math.max(...placed.map((b) => b.x + b.w));
  const tall = Math.max(...placed.map((b) => b.y + b.h));
  if (placed.every((b) => b.y === 0)) {
    // one row: the pieces share the room left over, so they lie well apart, each at the row's middle
    const between = Math.min(GAP * 3, GAP + (w - wide) / (placed.length + 1));
    let x = tray.x + INSET + (w - wide - (between - GAP) * (placed.length - 1)) / 2;
    for (const b of placed) { b.x = x; b.y = tray.y + INSET + (h - b.h) / 2; x += b.w + between; }
    return cells;
  }
  for (const b of placed) { b.x += tray.x + INSET + (w - wide) / 2; b.y += tray.y + INSET + (h - tall) / 2; }
  return cells;
}

/** The largest scale up to `cap` at which the pieces fit the tray, with their cells; the smallest tried when none does. */
function fill(pieces: ReadonlyArray<Pick<Piece, 'w' | 'h' | 'rot'>>, tray: Box, cap: number, turning: boolean): { kt: number; cells: Box[]; touch: number; fits: boolean } {
  for (const touch of TOUCH_STEPS) {
    for (let f = 1; f >= 0.4; f -= 0.04) {
      const kt = cap * f;
      const cells = pack(pieces.map((p) => cellOf(p, kt, turning, touch)), tray);
      if (cells) return { kt, cells, touch, fits: true };
    }
  }
  // (a box smaller than any phone: the cells are laid in rows as they come, and may run past the tray)
  const touch = TOUCH_STEPS[2];
  const kt = cap * 0.4;
  const sizes = pieces.map((p) => cellOf(p, kt, turning, touch));
  const cells = pack(sizes, { ...tray, w: Math.max(tray.w, ...sizes.map((c) => c.w + 2 * INSET)), h: 1e6 }) ?? [];
  const top = Math.min(...cells.map((c) => c.y));
  return { kt, cells: cells.map((c) => ({ ...c, y: c.y - top + tray.y + INSET })), touch, fits: false };
}

/**
 * How good a way of sharing the room is: first, cells a finger can hold; then a picture whose smallest piece (two
 * units) is a comfortable 72 px; then the picture as large as can be while the tray's pieces stay at least four
 * fifths of its scale.
 */
const worth = (k: number, kt: number, touch: number, fits: boolean): number =>
  (fits ? touch * 1000 + 3 * Math.min(k, 36) + Math.min(k, kt * 1.25) + k * 0.01 : -1 / k);

/**
 * The layout for a box. `pieces` are the picture's pieces in the order of their cells (`cell`), as they lie (a piece
 * that lies turned takes the room it needs turned).
 */
export function layout(box: { w: number; h: number }, picture: Pick<Picture, 'w' | 'h'>, pieces: ReadonlyArray<Pick<Piece, 'w' | 'h' | 'rot'>>, turning: boolean): Layout {
  const w = Math.max(120, box.w);
  const h = Math.max(120, box.h);
  const wide = w > h * 1.15;
  let best: Layout | null = null;
  let bestWorth = -Infinity;
  const tryOne = (line: Box, card: Box, tray: Box): void => {
    const k = Math.max(4, Math.min(K_MAX, (card.w - 2 * INSET) / picture.w, (card.h - 2 * INSET) / picture.h));
    const t = fill(pieces, tray, k, turning);
    const score = worth(k, t.kt, t.touch, t.fits);
    if (score <= bestWorth) return;
    bestWorth = score;
    const pw = picture.w * k;
    const ph = picture.h * k;
    best = { wide, line, card, picture: { x: card.x + (card.w - pw) / 2, y: card.y + (card.h - ph) / 2, w: pw, h: ph }, k, tray, ...t };
  };
  if (wide) {
    // the picture on the left; the line and the tray share a column on the right, tried at several widths
    for (let share = 0.3; share <= 0.6; share += 0.03) {
      const side = Math.round(Math.max(150, w * share));
      const left = w - side - PART;
      if (left < 100) continue;
      tryOne({ x: left + PART, y: 0, w: side, h: LINE.wide }, { x: 0, y: 0, w: left, h }, { x: left + PART, y: LINE.wide + PART, w: side, h: h - LINE.wide - PART });
    }
  } else {
    const lineH = h < 430 ? LINE.wide : LINE.tall;
    const room = h - lineH - 2 * PART;
    // the picture under the line, the tray below, tried at several heights
    for (let share = 0.25; share <= 0.62; share += 0.02) {
      const trayH = Math.round(room * share);
      tryOne({ x: 0, y: 0, w, h: lineH }, { x: 0, y: lineH + PART, w, h: room - trayH }, { x: 0, y: h - trayH, w, h: trayH });
    }
  }
  return best!;
}

/**
 * Where a whole picture goes: its place opens over the card and the empty tray (sideways over the friend's line as
 * well, which then lies on it), and the picture draws back into it, small enough to leave air on every side. `scene`
 * is the place on the board; the rest is in the place's own pixels.
 */
export interface Opened { scene: Box; view: { x: number; y: number; w: number; h: number; k: number } }
export function opened(l: Layout, picture: Pick<Picture, 'w' | 'h'>, free: boolean): Opened {
  const { card, tray } = l;
  const scene: Box = { x: card.x, y: card.y, w: tray.x + tray.w - card.x, h: tray.y + tray.h - card.y };
  const k = Math.min(l.k * 1.15, (l.wide ? Math.min(card.w * 0.84, scene.w * 0.5) : scene.w * 0.74) / picture.w, (scene.h * (l.wide ? 0.64 : 0.5)) / picture.h);
  const w = picture.w * k;
  const h = picture.h * k;
  // (sideways it stays where the child put it together: the friend's line is on the right)
  const x = (l.wide ? card.w : scene.w) / 2 - w / 2;
  const y = free ? scene.h * (l.wide ? 0.52 : 0.46) - h / 2 : scene.h * (l.wide ? 0.88 : 0.8) - h;
  return { scene, view: { x, y, w, h, k } };
}

/** A point of the board in the picture's own units. */
export const toPicture = (l: Layout, x: number, y: number): { x: number; y: number } => ({ x: (x - l.picture.x) / l.k, y: (y - l.picture.y) / l.k });
/** A point of the picture on the board. */
export const toBoard = (l: Layout, x: number, y: number): { x: number; y: number } => ({ x: l.picture.x + x * l.k, y: l.picture.y + y * l.k });
/** The middle of a box. */
export const mid = (b: Box): { x: number; y: number } => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

/** An outline's place to touch on the board: its own box, never smaller than a finger needs. */
export function slotBox(l: Layout, slot: { x: number; y: number; w: number; h: number; rot: number }): Box {
  const b = boxOf(slot);
  const c = toBoard(l, slot.x, slot.y);
  const bw = Math.max(TOUCH, b.w * l.k);
  const bh = Math.max(TOUCH, b.h * l.k);
  return { x: c.x - bw / 2, y: c.y - bh / 2, w: bw, h: bh };
}
