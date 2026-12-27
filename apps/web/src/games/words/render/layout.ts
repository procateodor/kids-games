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
  key: number; keyLeft: number; keyRight: number;
  /** The crossing: its cell's side and the middle of its first cell; `flip` when its words that ran across run down. */
  tray: { x: number; y: number; cell: number; flip: boolean; w: number; h: number } | null;
  /** The word being made: its middle and the height of its letters; and how wide it may be. */
  word: { x: number; y: number; size: number; wide: number };
  /** The clearing: its middle, half its width and height, and a stone's radius. */
  field: { x: number; y: number; rx: number; ry: number; r: number } | null;
  /** The crate: its left wall, its floor, the pixels to one of the engine's units, its width and its rim in units. */
  crate: { x: number; floor: number; unit: number; w: number; rim: number } | null;
  /** The friend's line over the table (a sentence, a clue, what the crate asks for): its box. */
  note: { x: number; y: number; w: number; h: number; size: number } | null;
  /** Where any word will do: a wooden tag for each word asked for. */
  tags: { x: number; y: number; w: number; h: number; cols: number; n: number } | null;
  friends: Spot[];
  jar: Spot | null;
}

const isUpright = (w: number, h: number): boolean => h > w * 1.02;

/** A line over the table: how many letters it has at most, and how much larger than usual the reader has set the text. */
export interface Note { chars: number; scale: number }
/** The line's box in a stage `tall` high: enlarged text grows as far as the letters under it keep their room. */
function noteBox(note: Note | null, x: number, y: number, w: number, upright: boolean, tall: number): Layout['note'] {
  if (!note?.chars) return null;
  const wide = Math.min(w, 640); const usual = clamp(wide * 0.05, 16, 23);
  const box = (size: number) => ({ x: x + (w - wide) / 2, y, w: wide, h: Math.min(4, Math.ceil(note.chars / Math.floor((wide - 28) / (size * 0.53)))) * size * 1.24 + (upright ? 12 : 10), size });
  let size = usual * Math.min(1.7, note.scale);
  while (size > usual && box(size).h > tall * 0.17) size = Math.max(usual, size - 1);
  return box(size);
}

/** Where the `i`th of `n` stones lies: round the clearing, each a little off the ring, so that a straight line between any two passes no third. */
const seat = (f: { x: number; y: number; rx: number; ry: number }, i: number, n: number): Point => {
  if (n === 1) return { x: f.x, y: f.y };
  const a = -Math.PI / 2 + ((i + (((i * 7 + n * 3) % 5) / 5 - 0.4) * 0.16) / n) * Math.PI * 2;
  const k = 1 - ((i * 3 + n) % 4) * 0.022;
  // three lie in the middle of what there is, not round its rim
  const spread = n === 3 ? 0.86 : 1;
  return { x: f.x + Math.cos(a) * f.rx * k * spread, y: f.y + Math.sin(a) * f.ry * k * spread + (n === 3 ? f.ry * 0.12 : 0) };
};
/** How near the straight line between two of the points comes to a third at its nearest. */
function clearOf(at: readonly Point[]): number {
  let least = Infinity;
  for (const [i, p] of at.entries()) for (const q of at.slice(i + 1)) for (const m of at) {
    if (m === p || m === q) continue;
    const dx = q.x - p.x; const dy = q.y - p.y; const k = clamp(((m.x - p.x) * dx + (m.y - p.y) * dy) / (dx * dx + dy * dy), 0, 1);
    least = Math.min(least, Math.hypot(p.x + dx * k - m.x, p.y + dy * k - m.y));
  }
  return least;
}
export const seatAt = (l: Layout, i: number, n: number): Point => seat(l.field!, i, n);

/** Where a letter or a picture of the crossing stands. */
export const cellIn = (t: NonNullable<Layout['tray']>, x: number, y: number): Point => t.flip ? { x: t.x + y * t.cell, y: t.y + x * t.cell } : { x: t.x + x * t.cell, y: t.y + y * t.cell };
/** How tall the points of a word are written, and the room they take on their way up: half as wide to each side, up and down of where they start. */
export const pointsSize = (l: Layout): number => clamp(l.word.size * 0.72, 20, 34);
export const pointsRoom = (size: number) => ({ side: size * 1.1, up: size * 2, down: size * 0.5 });
/**
 * Where the points of word `n` rise: beside its last letter, or over or under one of its letters, wherever they hide the
 * least of the board on their way up; the picture of a word still to be found, least of all (that is what is read next).
 */
export function pointsAt(l: Layout, cells: readonly Cell[], slots: readonly Slot[], n: number): Point {
  const t = l.tray!; const u = t.cell; const own = slots[n]!;
  const room = pointsRoom(pointsSize(l)); const reach = u * 0.44;
  const at = own.cells.map((c) => cellIn(t, cells[c]!.x, cells[c]!.y)).reverse();
  const tries = [{ x: at[0]!.x + u * 0.5 + room.side, y: at[0]!.y }, ...at.map((p) => ({ x: p.x, y: p.y - u * 0.5 - room.down })), ...at.map((p) => ({ x: p.x, y: p.y + u * 0.5 + room.up }))];
  const things = [...cells.map((c) => ({ ...cellIn(t, c.x, c.y), weight: 1 })), ...slots.filter((q) => q.card !== 'none').map((q) => ({ ...cellIn(t, q.px, q.py), weight: q.got ? 1 : 12 }))];
  let best = tries[0]!; let least = Infinity;
  for (const p of tries) {
    // (the drawing keeps them on the screen the same way; and they start low enough to end under the bar, not behind its callout)
    p.x = clamp(p.x, room.side, l.w - room.side); p.y = Math.max(p.y, room.up);
    let hides = 0;
    for (const q of things) hides += q.weight * Math.max(0, Math.min(p.x + room.side, q.x + reach) - Math.max(p.x - room.side, q.x - reach)) * Math.max(0, Math.min(p.y + room.down, q.y + reach) - Math.max(p.y - room.up, q.y - reach));
    if (hides < least - 1) { least = hides; best = p; }
  }
  return best;
}

/** Where the points of a word out of the crate start, its letters `r` tall over and under `l.word`: over them, or under them where the line above leaves no room (they rose behind it). */
export function heldPointsAt(l: Layout, r: number): Point {
  const { up } = pointsRoom(pointsSize(l)); const over = l.word.y - r * 1.3;
  return { x: l.word.x, y: over - up >= (l.note ? l.note.y + l.note.h : 0) ? over : l.word.y + r * 1.1 + up };
}

/** Where the points of a word for the jar start: over it, or so far down on it that they are gone before they reach the row the word was made in (they went up through it). */
export const jarPointsAt = (l: Layout): Point => ({ x: l.jar!.x, y: Math.max(l.jar!.y - l.jar!.u * 1.5, l.word.y + l.word.size * 0.5 + pointsRoom(pointsSize(l)).up) });
/** Where the tag of word `i` of a list hangs. */
export function tagIn(l: Layout, i: number): { x: number; y: number; w: number; h: number } { const t = l.tags!; const k = Math.min(i, t.n - 1); return { x: t.x + (k % t.cols) * (t.w + 10), y: t.y + Math.floor(k / t.cols) * (t.h + 8), w: t.w, h: t.h }; }
/** Where the points of word `i` of a list rise: at the end of its tag, past its letters and those of the tag above (they went up through both). */
export function listPointsAt(l: Layout, i: number): Point { const t = tagIn(l, i); const { side, up } = pointsRoom(pointsSize(l)); return { x: Math.min(t.x + t.w, l.w - side), y: Math.max(t.y, up) }; }

/**
 * A picture that comes out of its card at `at`, `grow` times as large when it is all the way out (`k` 1): up a little, and away from
 * the word's first letter at `first`, which it leaves in sight; between the letter and the edge of the screen it grows only as far as there is room.
 */
export function outOfCard(l: Layout, at: Point, first: Point, grow: number, k: number): Point & { size: number } {
  const u = l.tray!.cell; const down = Math.abs(first.y - at.y) > Math.abs(first.x - at.x);
  // (half of the picture on its card is 0.4 of a cell, and it sways)
  const half = u * 0.43; const edge = 3; const near = (down ? first.y : first.x) - u * 0.47;
  const before = near > (down ? at.y : at.x);
  const size = 1 + k * (before ? Math.max(1, Math.min(1 + grow, (near - edge) / (half * 2))) - 1 : grow);
  const wide = half * size; const up = (size - 1) * u * 0.4;
  const x = clamp(at.x, wide + edge, l.w - wide - edge); const y = Math.max(at.y - up, wide + 2);
  return !before ? { x, y, size } : down ? { x, y: Math.min(y, near - wide), size } : { x: Math.min(x, near - wide), y, size };
}

/** A level's round on a board: the crossing (or the tags) over the clearing, or beside it on a screen held sideways. */
export function layoutLevel(w: number, h: number, cells: readonly Cell[], slots: readonly Slot[], letters: number, o: { note?: Note | null; tags?: number } = {}): Layout {
  const upright = isUpright(w, h);
  const small = Math.min(w, h) < 520; const tight = upright && h < 560;
  const key = w >= 768 && h >= 500 ? 72 : 64;
  // (a stage both narrow and low, as when the text is twice as large on a small phone: the two buttons stand under the board, not on the letters, and the line runs over both)
  const cramped = !upright && w < 480;
  // the crossing's room, the word's row and the clearing's room
  const size = clamp(Math.min(w, h) * 0.078, 24, 46);
  const row = size * (tight ? 1.6 : 1.75);
  const top = tight ? 0 : small ? (upright ? 12 : 4) : 26;
  const room = upright ? { x: 10, w: w - 20 } : { x: 14, w: w * 0.5 - 20 };
  const note = noteBox(o.note ?? null, room.x, top, cramped ? w - 28 : room.w, upright, h);
  const over = note ? note.h + 6 : 0;
  const zone = { ...room, y: top + over, h: (upright ? Math.min(h * (tight ? (letters > 7 ? 0.46 : 0.52) : 0.47), h - row - Math.min(186, h * 0.42)) : h - (cramped ? key + 18 : 14)) - top - over };
  const pad = tight ? 6 : 10;
  let tray: Layout['tray'] = null; let tags: Layout['tags'] = null; let th = 0;
  if (o.tags) {
    const cols = !upright || w < 700 ? 2 : 3; const rows = Math.ceil(o.tags / cols);
    const tw = Math.min((zone.w - 10 * (cols - 1)) / cols, 210); const tall = clamp((zone.h - pad * 2) / rows - 8, 28, 52);
    th = rows * (tall + 8) - 8;
    const y = upright ? zone.y + pad : zone.y + (zone.h - th) / 2;
    tags = { x: zone.x + (zone.w - (tw * cols + 10 * (cols - 1))) / 2, y, w: tw, h: tall, cols, n: o.tags };
  } else {
    const e = extent(cells, slots);
    const fit = (cw: number, ch: number) => Math.min((zone.w - pad * 2) / cw, (zone.h - pad * 2) / ch, upright ? 76 : 84);
    const flip = slots.some((s) => s.down) && fit(e.h, e.w) > fit(e.w, e.h) * 1.08;
    const [cw, ch] = flip ? [e.h, e.w] : [e.w, e.h];
    const cell = Math.floor(fit(cw, ch));
    const tw = cell * cw; th = cell * ch;
    // (where the crossing is small the rest closes up to it: nothing stands alone in the sky)
    const y = upright ? zone.y + pad + Math.max(0, zone.h - th - pad * 2) * 0.36 : zone.y + (zone.h - th) / 2;
    tray = { x: zone.x + (zone.w - tw) / 2 + cell / 2 - (flip ? e.y : e.x) * cell, y: y + cell / 2 - (flip ? e.x : e.y) * cell, cell, flip, w: tw, h: th };
  }
  const end = tags ? tags.y + th : tray!.y + (tray!.flip ? extent(cells, slots).x : extent(cells, slots).y) * tray!.cell - tray!.cell / 2 + th;
  const land = upright ? { x: 0, y: end + pad + 6, w, h: h - (end + pad + 6) } : { x: w * 0.5, y: cramped ? top + over : 4, w: w * 0.5, h: h - 4 };
  const word = { x: land.x + land.w / 2, y: land.y + row / 2 - 3, size, wide: Math.min(land.w - 24, 560) };
  const fy = land.y + row; const fh = Math.max(120, h - fy - 8);
  const mid = { x: land.x + land.w / 2, y: fy + fh / 2 };
  // the largest stones that keep a gap between them; few of them do not grow into boulders, and on a large screen a word stays a short way for a finger
  let r = Math.min(66, fh * 0.19); let field = { ...mid, rx: 0, ry: 0, r };
  for (; r > 12; r -= 0.5) {
    const ry = Math.min(fh / 2 - r - 4, r * Math.max(2.1, letters * 0.52)); const rx = Math.min(land.w / 2 - r - (upright ? 14 : cramped ? 6 : key * 0.6), ry * 1.26);
    field = { ...mid, rx, ry, r };
    const at = Array.from({ length: letters }, (_, i) => seat(field, i, letters));
    if (at.every((p, i) => at.slice(i + 1).every((q) => Math.hypot(p.x - q.x, p.y - q.y) >= r * 2 + 5)) && (letters < 7 || clearOf(at) > r * 0.78)) break;
  }
  const u = clamp(Math.min(land.w * 0.066, fh * 0.1), 16, 44);
  const side = Math.min(land.w / 2 - u * 1.35, field.rx + r + u * 1.5);
  return {
    w, h, upright, key, keyLeft: upright || cramped ? 8 : land.x + 8, keyRight: cramped ? w - key * 2 - 14 : 8, tray, tags, note, word, field, crate: null,
    friends: [{ x: field.x - side, y: fy + u * 1.5, u }], jar: { x: field.x + side, y: fy + u * 1.2, u },
  };
}

/** A crate of stones, as wide as it must be for all of them to have their room under its rim. */
export function layoutCrate(w: number, h: number, stones: number, note: Note | null = null): Layout {
  const upright = isUpright(w, h);
  const key = w >= 768 && h >= 500 ? 72 : 64;
  const size = clamp(Math.min(w, h) * 0.085, 28, 50);
  const line = noteBox(note, 10, upright ? 8 : 4, w - 20, upright, h);
  // (what lies over the crate: the line, the friend and the word being made; in a very low stage the word lies over the friend)
  const over = size * (h < 330 ? 1.3 : 2.3) + (upright ? 14 : 4) + (line ? line.h : 0);
  // the two buttons stand beside the crate where there is width for them, or no height
  const flat = !upright && w - h * 1.25 > key * 2 + 40;
  let unit = 0; let wide = 4.2; let foot = 16;
  for (const beside of flat ? [true] : h < 330 ? [false, true] : [false]) {
    const under = beside ? 16 : key + 26; const room = Math.min(w - 24, 1160) - (beside ? key * 2 + 40 : 0);
    for (let q = 4.2; q <= 9; q += 0.2) {
      const s = Math.min(room / q, (h - under - over) / rimOf(stones, q), 122);
      if (s > unit + 0.3) { unit = s; wide = q; foot = under; }
    }
  }
  const rim = rimOf(stones, wide);
  const free = h - foot - over - rim * unit;
  const floor = h - foot - Math.max(0, free) * 0.45;
  const x = (w - wide * unit) / 2;
  const u = clamp(Math.min(size * 0.7, unit * 0.4), 17, 40);
  const top = floor - rim * unit; const under = line ? line.y + line.h : 0;
  return {
    w, h, upright, key, keyLeft: 8, keyRight: 8, tray: null, tags: null, field: null, jar: null, note: line,
    word: { x: w / 2, y: Math.max(top - size * 1.15, Math.min(top, under + size * 1.5)), size, wide: wide * unit - u * 5 },
    crate: { x, floor, unit, w: Math.round(wide * 100) / 100, rim },
    friends: [{ x: x + u * 1.3, y: top - u * 1.02, u }, { x: x + wide * unit - u * 1.3, y: top - u * 1.02, u }],
  };
}
