import { clamp } from '../../kit/canvas';
import { extent } from '../engine/board';
import { rimOf } from '../engine/game';
import type { Cell, Slot } from '../engine/types';

export interface Point { x: number; y: number }
export interface Spot extends Point { u: number }
/** Where everything stands, from the board's box alone (the bar is above it: y 0 is just under it). */
export interface Layout {
  w: number; h: number; upright: boolean;
  /** A key's side in the two lower corners, and how far in from the left the first one stands. */
  key: number; keyLeft: number;
  /** The crossing: its cell's side and the middle of its first cell; `flip` when its words that ran across run down. */
  tray: { x: number; y: number; cell: number; flip: boolean; w: number; h: number } | null;
  /** The word being made: its middle and the height of its letters; and how wide it may be. */
  word: { x: number; y: number; size: number; wide: number };
  /** The clearing: its middle, half its width and height, and a stone's radius. */
  field: { x: number; y: number; rx: number; ry: number; r: number } | null;
  /** The crate: its left wall, its floor, the pixels to one of the engine's units, its width and its rim in units. */
  crate: { x: number; floor: number; unit: number; w: number; rim: number } | null;
  friends: Spot[];
  jar: Spot | null;
}

const isUpright = (w: number, h: number): boolean => h > w * 1.02;

/** A level: the crossing over the clearing, or beside it on a screen held sideways. */
export function layoutLevel(w: number, h: number, cells: readonly Cell[], slots: readonly Slot[], letters: number): Layout {
  const upright = isUpright(w, h);
  const small = Math.min(w, h) < 520; const tight = upright && h < 560;
  const key = w >= 768 && h >= 500 ? 72 : 64;
  const e = extent(cells, slots);
  // the crossing's room, the word's row and the clearing's room
  const size = clamp(Math.min(w, h) * 0.078, 24, 46);
  const row = size * (tight ? 1.6 : 1.75);
  const top = tight ? 0 : small ? 12 : 26;
  const zone = upright ? { x: 10, y: top, w: w - 20, h: Math.min(h * (tight ? 0.47 : 0.44), h - row - 190) } : { x: 14, y: top, w: w * 0.5 - 20, h: h - top - 14 };
  const pad = tight ? 7 : 10;
  const fit = (cw: number, ch: number) => Math.min((zone.w - pad * 2) / cw, (zone.h - pad * 2) / ch, upright ? 76 : 84);
  const flip = fit(e.h, e.w) > fit(e.w, e.h) * 1.08;
  const [cw, ch] = flip ? [e.h, e.w] : [e.w, e.h];
  const cell = Math.floor(fit(cw, ch));
  const tw = cell * cw; const th = cell * ch;
  // (where the crossing is small the rest closes up to it: nothing stands alone in the sky)
  const spare = upright ? zone.h - th - pad * 2 : 0;
  const ty = upright ? zone.y + pad + spare * 0.42 : zone.y + (zone.h - th) / 2;
  const tray = { x: zone.x + (zone.w - tw) / 2 + cell / 2 - (flip ? e.y : e.x) * cell, y: ty + cell / 2 - (flip ? e.x : e.y) * cell, cell, flip, w: tw, h: th };
  const land = upright ? { x: 0, y: ty + th + pad + 6, w, h: h - (ty + th + pad + 6) } : { x: w * 0.5, y: 4, w: w * 0.5, h: h - 4 };
  const word = { x: land.x + land.w / 2, y: land.y + row / 2 - 3, size, wide: Math.min(land.w - 24, 560) };
  const fy = land.y + row; const fh = Math.max(120, h - fy - 8);
  const sin = Math.sin(Math.PI / Math.max(3, letters));
  // (on a large screen the ring stays as wide as its stones ask: a word is a short way for a finger)
  const half = Math.min(fh / 2, land.w / 2 - 6, 66 * Math.max(1 + 1 / sin, 2.9) * 1.08);
  // two neighbours keep a gap between them; three stones do not grow into boulders
  const r = Math.min((half * sin - 5) / (1 + sin), half * 0.34, 66);
  const ry = half - r - 4;
  const rx = Math.min(land.w / 2 - r - (upright ? 14 : key * 0.6), ry * 1.22);
  const field = { x: land.x + land.w / 2, y: fy + fh / 2, rx, ry, r };
  const u = clamp(Math.min(land.w * 0.066, fh * 0.1), 16, 44);
  const side = Math.min(land.w / 2 - u * 1.35, rx + r + u * 1.5);
  return {
    w, h, upright, key, keyLeft: upright ? 8 : land.x + 8, tray, word, field, crate: null,
    friends: [{ x: field.x - side, y: fy + u * 1.5, u }], jar: { x: field.x + side, y: fy + u * 1.2, u },
  };
}

/** Where the `i`th of `n` stones lies: round the clearing, each a little off the ring, so that a straight line between any two passes no third. */
export function seatAt(l: Layout, i: number, n: number): Point {
  const f = l.field!;
  const a = -Math.PI / 2 + ((i + (((i * 7 + n * 3) % 5) / 5 - 0.4) * 0.16) / n) * Math.PI * 2;
  const k = 1 - ((i * 3 + n) % 4) * 0.022;
  // three lie in the middle of what there is, not round its rim
  const spread = n === 3 ? 0.86 : 1;
  return { x: f.x + Math.cos(a) * f.rx * k * spread, y: f.y + Math.sin(a) * f.ry * k * spread + (n === 3 ? f.ry * 0.12 : 0) };
}

/** Endless: a crate of stones, as wide as it must be for all of them to have their room under its rim. */
export function layoutCrate(w: number, h: number, stones: number): Layout {
  const upright = isUpright(w, h);
  const key = w >= 768 && h >= 500 ? 72 : 64;
  const size = clamp(Math.min(w, h) * 0.085, 28, 50);
  const beside = !upright && w - h * 1.25 > key * 2 + 40;
  const foot = beside ? 16 : key + 26;
  const room = Math.min(w - 24, 860) - (beside ? key * 2 + 40 : 0);
  const over = size * 2.3 + (upright ? 14 : 4);
  let unit = 0; let wide = 4.2;
  for (let q = 4.2; q <= 9; q += 0.2) {
    const s = Math.min(room / q, (h - foot - over) / rimOf(stones, q), 92);
    if (s > unit + 0.3) { unit = s; wide = q; }
  }
  const rim = rimOf(stones, wide);
  const free = h - foot - over - rim * unit;
  const floor = h - foot - Math.max(0, free) * 0.45;
  const x = (w - wide * unit) / 2;
  const u = clamp(size * 0.62, 17, 34);
  const top = floor - rim * unit;
  return {
    w, h, upright, key, keyLeft: 8, tray: null, field: null, jar: null,
    word: { x: w / 2, y: Math.max(top - size * 1.15, Math.min(top, size * 1.5)), size, wide: wide * unit - u * 5 },
    crate: { x, floor, unit, w: Math.round(wide * 100) / 100, rim },
    friends: [{ x: x + u * 1.3, y: top - u * 1.02, u }, { x: x + wide * unit - u * 1.3, y: top - u * 1.02, u }],
  };
}
