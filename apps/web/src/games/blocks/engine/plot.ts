import type { Shape } from './types';

/**
 * The plot as bits (D-164): eight numbers, one a row, bit `x` set where the row's cell `x` is taken. Whether a patch
 * fits is then a handful of ANDs, which is what lets the dealer prove a deal can be planted and the bot look three
 * patches ahead in a few milliseconds. Everything here is pure; nothing but `put` and `pick` changes its argument.
 */

/** The plot is `N` by `N`. */
export const N = 8;
export const FULL = (1 << N) - 1;

/** Whether `shape` can lie with its top left corner on (`x`, `y`): inside the plot and on free ground only. */
export function fits(rows: readonly number[], shape: Shape, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x + shape.w > N || y + shape.h > N) return false;
  for (let j = 0; j < shape.h; j++) if (rows[y + j]! & (shape.rows[j]! << x)) return false;
  return true;
}

/** Whether `shape` fits anywhere at all. */
export function fitsAnywhere(rows: readonly number[], shape: Shape): boolean {
  for (let y = 0; y + shape.h <= N; y++) for (let x = 0; x + shape.w <= N; x++) if (fits(rows, shape, x, y)) return true;
  return false;
}

/** Lays `shape` down (the caller has asked `fits`). */
export function put(rows: number[], shape: Shape, x: number, y: number): void {
  for (let j = 0; j < shape.h; j++) rows[y + j]! |= shape.rows[j]! << x;
}

/** The beds planted from end to end, as bits: the low eight are the rows, the next eight the columns. */
export function fullBeds(rows: readonly number[]): number {
  let mask = 0;
  let cols = FULL;
  for (let y = 0; y < N; y++) {
    const r = rows[y]!;
    if (r === FULL) mask |= 1 << y;
    cols &= r;
  }
  return mask | (cols << N);
}

/**
 * The sunflowers' turn, on a plot whose beds `mask` are full: a sunflower in one of them turns and sows its other bed,
 * the one that crosses there, wherever that has free ground. Sown ground is planted ground: the bed sown is full, and so
 * is every bed that lacked just the places it sowed; a sunflower standing in any of those turns too, and so on until none
 * is left to turn. Gives all the beds that are full at the end, and in `waves` what was full after each turn.
 */
export function sow(rows: readonly number[], suns: readonly number[], mask: number, waves?: number[]): number {
  waves?.push(mask);
  let any = 0;
  for (let y = 0; y < N; y++) any |= suns[y]!;
  if (!any || !mask) return mask;
  let ground = rows;
  for (let all = mask; ;) {
    let beds = all;
    for (let y = 0; y < N; y++) {
      const here = suns[y]!;
      if (!here) continue;
      if (all & (1 << y)) beds |= here << N;
      if (here & (all >> N)) beds |= 1 << y;
    }
    if (beds === all) return all;
    ground = ground.map((r, y) => (beds & (1 << y) ? FULL : r | (beds >> N)));
    all = fullBeds(ground);
    waves?.push(all);
  }
}

/** Where a sunflower grows as the patch `shape` on (`x`, `y`) completes the beds `mask` by itself: on the picked place nearest the patch's middle, one where two of them cross before any other. -1 where they are fewer than `needs`. */
export function sunAt(shape: Shape, x: number, y: number, mask: number, needs = 2): number {
  if (!mask || bits(mask) < needs) return -1;
  let best = -1;
  let least = Infinity;
  for (const [cx, cy] of shape.cells) {
    const row = mask & (1 << (y + cy));
    const col = (mask >> N) & (1 << (x + cx));
    if (!row && !col) continue;
    const far = Math.abs(cx - (shape.w - 1) / 2) + Math.abs(cy - (shape.h - 1) / 2) + (row && col ? 0 : 100);
    if (far < least) { least = far; best = (y + cy) * N + x + cx; }
  }
  return best;
}

/** Frees the beds `mask` names (as `fullBeds` gives them). */
export function pick(rows: number[], mask: number): void {
  const keep = FULL & ~(mask >> N);
  for (let y = 0; y < N; y++) rows[y] = mask & (1 << y) ? 0 : rows[y]! & keep;
}

/** How many bits are set in a number of sixteen bits at most. */
export function bits(n: number): number {
  let c = 0;
  for (let m = n; m; m &= m - 1) c++;
  return c;
}

/** How many cells of the plot are taken. */
export function taken(rows: readonly number[]): number {
  let c = 0;
  for (let y = 0; y < N; y++) c += bits(rows[y]!);
  return c;
}

/** The beds that laying `shape` on (`x`, `y`) would complete (as `fullBeds`), without changing the plot. */
export function wouldPick(rows: readonly number[], shape: Shape, x: number, y: number): number {
  let mask = 0;
  let cols = FULL;
  for (let r = 0; r < N; r++) {
    const j = r - y;
    const row = rows[r]! | (j >= 0 && j < shape.h ? shape.rows[j]! << x : 0);
    if (row === FULL) mask |= 1 << r;
    cols &= row;
  }
  return mask | (cols << N);
}
