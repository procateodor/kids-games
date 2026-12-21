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
