import type { NavConfig } from '../schema';
import { parseMap } from '../logic/parseMap';
import type { Cell } from '../logic/types';

/** Board geometry of doc 06 §5 (stage units). */
export interface NavLayout { cell: number; origin: { x: number; y: number }; cols: number; rows: number; mode: 'direct' | 'program' }

const even = (n: number) => Math.floor(n / 2) * 2;

export function layoutFor(config: NavConfig): NavLayout {
  const pm = parseMap(config.map);
  const mode = config.control.mode;
  const area = mode === 'direct' ? { x: 80, y: 196, w: 960, h: 664 } : { x: 80, y: 196, w: 1440, h: 360 };
  const cell = even(Math.min(150, Math.floor(area.w / pm.cols), Math.floor(area.h / pm.rows)));
  const origin = { x: area.x + (area.w - cell * pm.cols) / 2, y: area.y + (area.h - cell * pm.rows) / 2 };
  return { cell, origin, cols: pm.cols, rows: pm.rows, mode };
}
export const cellCentre = (l: NavLayout, c: Cell) => ({ x: l.origin.x + (c.col + 0.5) * l.cell, y: l.origin.y + (c.row + 0.5) * l.cell });
/** Țup's feet stand at the cell centre + 0.22c down (doc 06 §7). */
export const feetAt = (l: NavLayout, c: Cell) => { const p = cellCentre(l, c); return { x: p.x, y: p.y + 0.22 * l.cell }; };

export const DPAD = { up: { x: 1300, y: 500 }, left: { x: 1148, y: 652 }, right: { x: 1452, y: 652 }, down: { x: 1300, y: 804 } } as const;
export const SLOT = { x: 104, y: 578, size: 104, gap: 12 } as const;
export const slotRect = (i: number) => ({ x: SLOT.x + i * (SLOT.size + SLOT.gap), y: SLOT.y, w: SLOT.size, h: SLOT.size });
export const PALETTE = { x: 104, y: 732, size: 128, gap: 24 } as const;
export const RUN = { x: 1356, y: 574, w: 144, h: 112 } as const;
export const PALETTE_ORDER = ['left', 'up', 'down', 'right'] as const;
