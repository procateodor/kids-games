import type { Item } from './types';

const WIDTH = { pumpkin: 196, mystery: 124, block: 96, unit: 74 } as const;

/**
 * Whether a set of items can stand on one pan (doc 07 §4.1): apples only, at most 10; otherwise one row no wider
 * than 404 units (pumpkin 196, sack 124, block 96, apple 74, gaps of 8). A rule, so it lives in the logic, not the view.
 */
export function fits(items: Pick<Item, 'kind'>[]): boolean {
  if (items.length === 0) return true;
  if (items.every((i) => i.kind === 'unit')) return items.length <= 10;
  const w = items.reduce((a, i) => a + WIDTH[i.kind], 0) + 8 * (items.length - 1);
  return w <= 404;
}
