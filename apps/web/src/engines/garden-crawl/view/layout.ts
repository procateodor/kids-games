import type { CrawlConfig } from '../schema';
import type { Cell, Direction } from '../logic/types';

type Box = { x: number; y: number; w: number; h: number };
/**
 * The garden's geometry in stage units (1600 × 900): the board on the left, the status plate and the D-pad on the right,
 * all below the instruction banner (y 196) and above y 868 (doc 05 §7). The endless garden (D-116) fills the stage: a
 * wider board, a narrower right column with a slightly smaller pad (112-unit buttons, still 16 apart) and the „Gata!”
 * slot between the plate and the pad.
 */
export interface CrawlLayout {
  cell: number; origin: { x: number; y: number }; cols: number; rows: number;
  hud: Box; pad: { x: number; y: number; step: number; btn: number }; finish: Box | null; toast: Box;
}
const FIXED = { area: { x: 72, y: 204, w: 980, h: 656 }, hud: { x: 1104, y: 204, w: 440, h: 184 }, pad: { x: 1324, y: 640, step: 152, btn: 128 } };
const ENDLESS = {
  area: { x: 36, y: 204, w: 1096, h: 660 }, hud: { x: 1160, y: 204, w: 416, h: 156 }, finish: { x: 1160, y: 372, w: 416, h: 84 },
  pad: { x: 1368, y: 680, step: 128, btn: 112 },
};
const even = (n: number) => Math.floor(n / 2) * 2;

export function layoutFor(config: CrawlConfig): CrawlLayout {
  const g = config.endless ? ENDLESS : FIXED;
  const cell = even(Math.min(120, Math.floor(g.area.w / config.cols), Math.floor(g.area.h / config.rows)));
  const origin = { x: g.area.x + (g.area.w - cell * config.cols) / 2, y: g.area.y + (g.area.h - cell * config.rows) / 2 };
  const toast = config.endless
    ? { x: origin.x + (cell * config.cols) / 2 - 260, y: origin.y + 16, w: 520, h: 64 }      // over the board's top edge
    : { x: g.hud.x, y: g.hud.y + g.hud.h + 12, w: g.hud.w, h: 64 };                          // under the plate
  return { cell, origin, cols: config.cols, rows: config.rows, hud: g.hud, pad: g.pad, finish: config.endless ? ENDLESS.finish : null, toast };
}
export const cellXY = (l: CrawlLayout, c: Cell) => ({ x: l.origin.x + c.col * l.cell, y: l.origin.y + c.row * l.cell });
export const padAt = (l: CrawlLayout, dir: Direction) => {
  const { x, y, step } = l.pad;
  return { up: { x, y: y - step }, down: { x, y: y + step }, left: { x: x - step, y }, right: { x: x + step, y } }[dir];
};
