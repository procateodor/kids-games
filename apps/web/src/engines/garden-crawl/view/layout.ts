import type { CrawlConfig } from '../schema';
import type { Cell, Direction } from '../logic/types';

type Box = { x: number; y: number; w: number; h: number };
/**
 * The garden's geometry in stage units (1600 × 900): the board on the left, the status plate and the D-pad on the right,
 * all below the instruction banner and above y 868 (doc 05 §7). The endless garden (D-116) has the „Gata!” slot
 * between the plate and the pad.
 */
export interface CrawlLayout {
  cell: number; origin: { x: number; y: number }; cols: number; rows: number;
  hud: Box; pad: { x: number; y: number; step: number; btn: number }; finish: Box | null; toast: Box;
}
// D-121, D-122: the board takes the room, clear of the instruction banner (its frame starts under y 224); the pad is
// at the size floor of doc 05 §7 (112-unit arrows, 24 apart) laid out as keyboard arrows (up over down, left and right
// beside down), with no plate behind it, low in the right column where a hand rests; swiping or tapping the board
// steers too. `pad` is the centre of the down arrow.
// D-123: the right column is one 384-unit column: the plate on top and the arrows at its foot share its edges (x 1200 to
// 1584); in the endless garden the way to the sticker, then „Gata!”, sits between them.
const PAD = { x: 1392, y: 806, step: 136, btn: 112 };
const COL = { x: 1200, w: 384 };
const FIXED = { area: { x: 44, y: 246, w: 1104, h: 600 }, hud: { ...COL, y: 228, h: 362 }, pad: PAD };
const ENDLESS = {
  area: { x: 36, y: 246, w: 1112, h: 600 }, hud: { ...COL, y: 228, h: 272 }, finish: { ...COL, y: 516, h: 84 },
  pad: PAD,
};
const even = (n: number) => Math.floor(n / 2) * 2;

export function layoutFor(config: CrawlConfig): CrawlLayout {
  const g = config.endless ? ENDLESS : FIXED;
  const cell = even(Math.min(120, Math.floor(g.area.w / config.cols), Math.floor(g.area.h / config.rows)));
  const origin = { x: g.area.x + (g.area.w - cell * config.cols) / 2, y: g.area.y + (g.area.h - cell * config.rows) / 2 };
  const toast = { x: origin.x + (cell * config.cols) / 2 - 260, y: origin.y + 16, w: 520, h: 64 };   // over the board's top edge
  return { cell, origin, cols: config.cols, rows: config.rows, hud: g.hud, pad: g.pad, finish: config.endless ? ENDLESS.finish : null, toast };
}
export const cellXY = (l: CrawlLayout, c: Cell) => ({ x: l.origin.x + c.col * l.cell, y: l.origin.y + c.row * l.cell });
export const padAt = (l: CrawlLayout, dir: Direction) => {
  const { x, y, step } = l.pad;
  return { up: { x, y: y - step }, down: { x, y }, left: { x: x - step, y }, right: { x: x + step, y } }[dir];
};
