import type { NavConfig } from '../schema';
import { parseMap } from '../logic/parseMap';
import type { Cell, Direction } from '../logic/types';

export interface Box { x: number; y: number; w: number; h: number }
/**
 * Where the arrows of a direct level stand (games design P1 #6): `cross` is the D-pad beside the board (three or four
 * directions, or two that turn a corner); `beside` puts each arrow at the edge of the board on the side Țup travels
 * (one direction, or two opposite ones), so a level of one or two arrows shows no empty plate.
 */
export interface PadLayout { kind: 'cross' | 'beside'; buttons: Partial<Record<Direction, { x: number; y: number }>>; plates: Box[] }
/** Board geometry of doc 06 §5 (stage units). */
export interface NavLayout { cell: number; origin: { x: number; y: number }; cols: number; rows: number; mode: 'direct' | 'program'; pad: PadLayout | null }

const even = (n: number) => Math.floor(n / 2) * 2;
/** A pad button is 128 units; its hit area grows 12 on every side, so neighbours stay ≥ 24 apart (doc 05 §7). */
export const PAD_BTN = 128;
const GAP = 56;
const PLATE_PAD = 24;
/** Controls stay between the reach line (doc 05 §7) and the stage's safe bottom (phones' home bar, P1 #5). */
export const REACH_TOP = 380;
export const SAFE_BOTTOM = 868;
const clampY = (y: number) => Math.max(REACH_TOP + PAD_BTN / 2, Math.min(SAFE_BOTTOM - PLATE_PAD - PAD_BTN / 2, y));

/** The D-pad's centre and the offsets of its four buttons (152 apart: diagonal neighbours 24 apart on each axis). */
export const DPAD = { x: 1300, y: 620, step: 152 } as const;
const CROSS: Record<Direction, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

function directions(config: NavConfig): Direction[] {
  return [...new Set(config.control.palette.map((c) => c.dir))];
}
const isBeside = (dirs: Direction[]) => dirs.length === 1 || (dirs.length === 2 && (dirs.includes('left') === dirs.includes('right')));

export function layoutFor(config: NavConfig): NavLayout {
  const pm = parseMap(config.map);
  const mode = config.control.mode;
  const dirs = directions(config);
  const beside = mode === 'direct' && isBeside(dirs);
  const area = mode === 'program' ? { x: 80, y: 196, w: 1440, h: 360 } : beside ? { x: 80, y: 196, w: 1440, h: 664 } : { x: 80, y: 196, w: 960, h: 664 };
  const cell = even(Math.min(150, Math.floor(area.w / pm.cols), Math.floor(area.h / pm.rows)));
  const bw = cell * pm.cols;
  const bh = cell * pm.rows;
  const origin = { x: area.x + (area.w - bw) / 2, y: area.y + (area.h - bh) / 2 };
  if (beside) {
    // the board and its arrows are centred together
    const left = dirs.includes('left') ? GAP + PAD_BTN : 0;
    const right = dirs.some((d) => d !== 'left') ? GAP + PAD_BTN : 0;
    origin.x = area.x + (area.w - (left + bw + right)) / 2 + left;
  }
  const base = { cell, origin, cols: pm.cols, rows: pm.rows, mode };
  if (mode === 'program') return { ...base, pad: null };
  return { ...base, pad: beside ? besidePad(base, dirs, pm.start) : crossPad(dirs) };
}

function crossPad(dirs: Direction[]): PadLayout {
  const buttons: PadLayout['buttons'] = {};
  for (const d of dirs) buttons[d] = { x: DPAD.x + CROSS[d][0] * DPAD.step, y: DPAD.y + CROSS[d][1] * DPAD.step };
  // a plus-shaped plate: one bar per axis that has an arrow, and the centre stone
  const r = PAD_BTN / 2 + PLATE_PAD;
  const plates: Box[] = [];
  const h = dirs.filter((d) => d === 'left' || d === 'right');
  const v = dirs.filter((d) => d === 'up' || d === 'down');
  const span = (ds: Direction[], axis: 0 | 1) => {
    const vals = [0, ...ds.map((d) => CROSS[d][axis] * DPAD.step)];
    return [Math.min(...vals) - r, Math.max(...vals) + r] as const;
  };
  if (h.length) { const [a, b] = span(h, 0); plates.push({ x: DPAD.x + a, y: DPAD.y - r, w: b - a, h: 2 * r }); }
  if (v.length) { const [a, b] = span(v, 1); plates.push({ x: DPAD.x - r, y: DPAD.y + a, w: 2 * r, h: b - a }); }
  return { kind: 'cross', buttons, plates };
}

function besidePad(l: Omit<NavLayout, 'pad'>, dirs: Direction[], start: Cell): PadLayout {
  const c = l.cell;
  const top = l.origin.y;
  const bottom = l.origin.y + l.rows * c;
  const row = clampY(l.origin.y + (start.row + 0.5) * c);
  const xr = l.origin.x + l.cols * c + GAP + PAD_BTN / 2;
  const xl = l.origin.x - GAP - PAD_BTN / 2;
  const buttons: PadLayout['buttons'] = {};
  for (const d of dirs) {
    if (d === 'left') buttons.left = { x: xl, y: row };
    else if (d === 'right') buttons.right = { x: xr, y: row };
    else buttons[d] = { x: xr, y: clampY(d === 'up' ? top + PAD_BTN / 2 : bottom - PAD_BTN / 2) };
  }
  // two arrows on one side keep a full step between them
  if (buttons.up && buttons.down && buttons.down.y - buttons.up.y < DPAD.step) {
    const mid = clampY((buttons.up.y + buttons.down.y) / 2);
    buttons.up.y = Math.max(REACH_TOP + PAD_BTN / 2, mid - DPAD.step / 2);
    buttons.down.y = buttons.up.y + DPAD.step;
  }
  const r = PAD_BTN / 2 + PLATE_PAD;
  const plates = Object.values(buttons).map((b) => ({ x: b.x - r, y: b.y - r, w: 2 * r, h: 2 * r }));
  return { kind: 'beside', buttons, plates };
}

export const cellCentre = (l: NavLayout, c: Cell) => ({ x: l.origin.x + (c.col + 0.5) * l.cell, y: l.origin.y + (c.row + 0.5) * l.cell });
/** Țup's feet stand at the cell centre + 0.22c down (doc 06 §7). */
export const feetAt = (l: NavLayout, c: Cell) => { const p = cellCentre(l, c); return { x: p.x, y: p.y + 0.22 * l.cell }; };

export const SLOT = { x: 104, y: 578, size: 104, gap: 12 } as const;
export const slotRect = (i: number) => ({ x: SLOT.x + i * (SLOT.size + SLOT.gap), y: SLOT.y, w: SLOT.size, h: SLOT.size });
/** The program's dock sits 12 units higher than in doc 06 §5.2, inside the stage's safe bottom (P1 #5). */
export const PALETTE = { x: 104, y: 724, size: 128, gap: 24 } as const;
export const DOCK = { x: 80, y: 704, w: 1440, h: 164 } as const;
export const TRACK = { x: 80, y: 564, w: 1440, h: 132 } as const;
export const RUN = { x: 1356, y: 574, w: 144, h: 112 } as const;
export const PALETTE_ORDER = ['left', 'up', 'down', 'right'] as const;
