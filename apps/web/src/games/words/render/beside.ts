import type { Point } from './layout';

/**
 * The letter next to `id` in a direction, for the arrows and a pad's cross: the nearest of those that lie rather that way
 * than across it; where there is none, the nearest that lies that way at all; at the edge the ring stays where it is.
 */
export function beside(stones: readonly (Point & { id: number })[], id: number, dx: number, dy: number): number {
  const a = stones.find((q) => q.id === id)!;
  let best = id; let least = Infinity;
  for (const b of stones) {
    const along = (b.x - a.x) * dx + (b.y - a.y) * dy; const off = Math.abs((b.x - a.x) * dy) + Math.abs((b.y - a.y) * dx);
    if (b === a || along < 1e-3) continue;
    const far = (along + off * 0.9) * (off <= along ? 1 : 3);
    if (far < least) { least = far; best = b.id; }
  }
  return best;
}
