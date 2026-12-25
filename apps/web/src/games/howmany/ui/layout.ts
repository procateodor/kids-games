import type { Lay } from '../engine/types';

/**
 * Where a group's things stand in a box of any size (pure numbers, no DOM): in rows of five, as the dots of a die,
 * or scattered; two by two, in a heap, in a ring or along a path. Whatever the arrangement, no two things ever touch: each has a square of its own with a gap round
 * it, so a small finger meets one thing at a time. The places come back in reading order (left to right, top to
 * bottom), which is the order the game counts aloud in.
 */

export interface Spot { x: number; y: number; size: number }
export interface Box { x: number; y: number; w: number; h: number }

/** The room kept between two things that can be touched. */
export const GAP = 8;
/** What a child's finger needs on a phone. */
export const TOUCH = 64;

/** A die's faces up to six, as places of a three by three square (reading order). */
const DIE: readonly (readonly number[])[] = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];

/** A small seeded sequence in [0, 1): the scattered places come from the group's own seed, never from the clock. */
function sequence(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let r = Math.imul(a ^ (a >>> 15), 1 | a);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** A thing to touch is given this much where the box has it: larger than the least a finger needs. */
const COMFORT = 88;

/**
 * Rows of five, the last row starting at the left like the others. Things only looked at keep their rows of five
 * (five and two is how seven is seen at a glance) unless the box is too low for them. Things to touch (`min` is a
 * finger's `TOUCH` or more) come first as targets: where five in a row would leave them small (a phone held
 * upright), they stand in rows of fewer, each then comfortably large.
 */
function rows(n: number, w: number, h: number, min: number, max: number, gap: number): Spot[] {
  const sizeOf = (p: number): number => { const c = Math.ceil(n / p); return Math.min(max, (w - gap * (p - 1)) / p, (h - gap * (c - 1)) / c); };
  let per = Math.min(5, n);
  if (min >= TOUCH) {
    const want = Math.min(max, COMFORT);
    let best = per;
    for (let p = per; p >= 1 && sizeOf(best) < want; p--) if (sizeOf(p) > sizeOf(best)) best = p;
    per = best;
  }
  // a wide, low box: where the rows leave the things too small, more in a row
  while (sizeOf(per) < min && per < n && sizeOf(per + 1) > sizeOf(per)) per++;
  const count = Math.ceil(n / per);
  const size = Math.max(4, Math.floor(sizeOf(per)));
  const x0 = (w - (per * size + (per - 1) * gap)) / 2;
  const y0 = (h - (count * size + (count - 1) * gap)) / 2;
  return Array.from({ length: n }, (_, i) => ({ x: x0 + (i % per) * (size + gap) + size / 2, y: y0 + Math.floor(i / per) * (size + gap) + size / 2, size }));
}

/** Two by two: half a thing's room between one pair and the next, as many pairs in a row as makes them largest. */
function pairs(n: number, w: number, h: number, min: number, max: number, gap: number): Spot[] | null {
  const all = Math.ceil(n / 2);
  let best = { size: 0, per: 1 };
  for (let per = 1; per <= all; per++) {
    const down = Math.ceil(all / per);
    const size = Math.floor(Math.min(max, (w - (2 * per - 1) * gap) / (2 * per + (per - 1) / 2), (h - (down - 1) * gap) / (down + (down - 1) / 2)));
    if (size > best.size) best = { size, per };
  }
  const { size, per } = best;
  if (size < min) return null;
  const down = Math.ceil(all / per);
  const apart = size / 2 + gap;
  const x0 = (w - per * (2 * size + gap) - (per - 1) * apart) / 2;
  const y0 = (h - down * size - (down - 1) * apart) / 2;
  return Array.from({ length: n }, (_, i) => {
    const k = Math.floor(i / 2);
    return { x: x0 + (k % per) * (2 * size + gap + apart) + (i % 2) * (size + gap) + size / 2, y: y0 + Math.floor(k / per) * (size + apart) + size / 2, size };
  });
}

/** A heap: each row one fewer than the row under it, what is left over on the top. */
function heap(n: number, w: number, h: number, min: number, max: number, gap: number): Spot[] | null {
  let foot = 1;
  while ((foot * (foot + 1)) / 2 < n) foot++;
  const tiers: number[] = [];
  for (let left = n, k = foot; left > 0; k--) { tiers.unshift(Math.min(k, left)); left -= k; }
  const size = Math.floor(Math.min(max, (w - gap * (foot - 1)) / foot, (h - gap * (tiers.length - 1)) / tiers.length));
  if (size < min) return null;
  const y0 = (h - (tiers.length * size + (tiers.length - 1) * gap)) / 2;
  return tiers.flatMap((c, row) => Array.from({ length: c }, (_, i) => ({ x: w / 2 + (i - (c - 1) / 2) * (size + gap), y: y0 + row * (size + gap) + size / 2, size })));
}

/** A ring, from the top round the way a clock goes; as large as leaves no two touching. */
function ring(n: number, w: number, h: number, min: number, max: number, gap: number): Spot[] | null {
  if (n < 3) return null;
  for (let size = Math.floor(max); size >= min; size -= 2) {
    const rx = Math.min((w - size) / 2, h * 0.8);
    const ry = Math.min((h - size) / 2, w * 0.8);
    if (rx <= 0 || ry <= 0) continue;
    const at = Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI; return { x: w / 2 + Math.sin(a) * rx, y: h / 2 - Math.cos(a) * ry, size }; });
    if (at.every((a, i) => at.every((b, j) => j <= i || !tooClose(a, b, gap)))) return at;
  }
  return null;
}

/** Along a path: one behind another from the left, up a little and down a little, more so the closer they come. */
function path(n: number, w: number, h: number, min: number, max: number, gap: number): Spot[] | null {
  for (let size = Math.floor(max); size >= min; size -= 2) {
    const step = n > 1 ? Math.min(size * 1.35, (w - size) / (n - 1)) : 0;
    const sway = step >= size + gap ? size * 0.25 : (size + gap) / 2;
    if (step < 0 || sway > (h - size) / 2) continue;
    const at = Array.from({ length: n }, (_, i) => ({ x: w / 2 + (i - (n - 1) / 2) * step, y: h / 2 + (i % 2 ? sway : -sway), size }));
    if (at.every((a, i) => at.every((b, j) => j <= i || !tooClose(a, b, gap)))) return at;
  }
  return null;
}

/** How many steps the stairs have at the least: a child sees where the next one would go. */
export const STAIRS = 3;
/** A step's rise, in things. */
export const RISE = 0.42;

/** Up a flight of stairs from the left, one on each step; the steps not reached stay empty. */
function stairs(n: number, w: number, h: number, min: number, max: number, gap: number): Spot[] | null {
  const k = Math.max(STAIRS, n);
  const size = Math.floor(Math.min(max, (w - gap * (k - 1)) / k, h / (1 + k * RISE)));
  if (size < min) return null;
  const x0 = (w - k * size - (k - 1) * gap) / 2;
  const foot = (h + size * (1 + k * RISE)) / 2;
  return Array.from({ length: n }, (_, i) => ({ x: x0 + i * (size + gap) + size / 2, y: foot - size * ((i + 1) * RISE + 0.5), size }));
}

/**
 * The places of `n` things in a box `w` by `h`. `min` and `max` bound a thing's square (a thing to touch asks for
 * `TOUCH` at least; one only looked at may be smaller); where even `min` does not fit, the things are as large as
 * the box allows.
 */
export function spots(lay: Lay, n: number, w: number, h: number, seed: number, min: number, max: number, gap = GAP): Spot[] {
  if (n <= 0 || w <= 0 || h <= 0) return [];
  if (lay === 'dice' && n <= 6) {
    const size = Math.floor(Math.min(max, (Math.min(w, h) - 2 * gap) / 3));
    if (size >= min) {
      const pitch = size + gap;
      return DIE[n]!.map((at) => ({ x: w / 2 + ((at % 3) - 1) * pitch, y: h / 2 + (Math.floor(at / 3) - 1) * pitch, size }));
    }
  }
  if (lay === 'scatter') {
    // the largest square that leaves spare places (so the things look strewn, not ranked), then any that fits them all
    const cells = (s: number): number => Math.floor((w + gap) / (s + gap)) * Math.floor((h + gap) / (s + gap));
    // (spare places are a nicety: they are not bought by making the things small)
    let size = Math.floor(max);
    while (size > Math.max(min, 44) && cells(size) < Math.ceil(n * 1.35)) size -= 2;
    while (size > 8 && cells(size) < n) size -= 2;
    const cols = Math.floor((w + gap) / (size + gap));
    const count = Math.floor((h + gap) / (size + gap));
    if (cols * count >= n) {
      const next = sequence(seed);
      const order = Array.from({ length: cols * count }, (_, i) => i);
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        const t = order[i]!; order[i] = order[j]!; order[j] = t;
      }
      // each cell is a thing and its gap at least, so two neighbours never come closer than the gap however they are nudged
      const cw = (w + gap) / cols;
      const ch = (h + gap) / count;
      return order.slice(0, n).sort((a, b) => a - b).map((at) => ({
        x: (at % cols + 0.5) * cw - gap / 2 + (next() - 0.5) * (cw - size - gap),
        y: (Math.floor(at / cols) + 0.5) * ch - gap / 2 + (next() - 0.5) * (ch - size - gap),
        size,
      }));
    }
  }
  // (where a level's own way of lying would make them too small, they stand in rows like the others)
  const own = lay === 'pairs' ? pairs : lay === 'heap' ? heap : lay === 'ring' ? ring : lay === 'path' ? path : lay === 'stairs' ? stairs : null;
  return own?.(n, w, h, min, max, gap) ?? rows(n, w, h, min, max, gap);
}

/** Whether two places overlap or stand closer than `gap` (the tests hold every arrangement to it). */
export function tooClose(a: Spot, b: Spot, gap: number): boolean {
  const reach = (a.size + b.size) / 2 + gap;
  return Math.abs(a.x - b.x) < reach - 0.01 && Math.abs(a.y - b.y) < reach - 0.01;
}

/**
 * A box cut in two, `share` of it to the first: side by side where it is wide and one over the other where it is
 * tall, unless `beside` says which.
 */
export function halves(w: number, h: number, share = 0.5, gap = GAP, beside = w >= h * 1.15): [Box, Box] {
  if (beside) {
    const a = Math.round((w - gap) * share);
    return [{ x: 0, y: 0, w: a, h }, { x: a + gap, y: 0, w: w - gap - a, h }];
  }
  const a = Math.round((h - gap) * share);
  return [{ x: 0, y: 0, w, h: a }, { x: 0, y: a + gap, w, h: h - gap - a }];
}

/** A box, smaller by `pad` on every side. */
export const inset = (b: Box, pad: number): Box => ({ x: b.x + pad, y: b.y + pad, w: Math.max(0, b.w - 2 * pad), h: Math.max(0, b.h - 2 * pad) });
