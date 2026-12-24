import { TAU } from '../../kit/canvas';
import { Watchers, drawFlags } from '../../kit/watchers';
import type { Palette } from './palette';
import type { View } from './scenery';

/**
 * What there is to enjoy before the first row, and who watches: a string of small flags over the start, the cast's
 * other friends on the grass (many at the start, one now and then after it), and dandelions on the path, whose seeds
 * fly up when they are run through. None of it counts: no points, nothing to miss, nothing in the way.
 */

type G = CanvasRenderingContext2D;
/** The friends beside the path, close together at the start; the row is told in metres. */
export const newFans = () => new Watchers(['mimi', 'martinel', 'oac', 'sori', 'ilinca', 'nori', 'tup'], { first: 1.5, dense: 7, many: 4, far: 34, shift: 0.5, size: 0.27 });

/** The dandelions: where along the path (metres) and in which lane each stands; two are never beside one another. */
export const DANDELIONS = 6;
export const clockAt = (i: number) => 5.5 + i * 3.1;
export const clockLane = (i: number) => [2, 0, 1, 2, 1, 0][i % 6]!;

/** A dandelion that is still whole, or its bare stem once it has been run through. */
export function drawClocks(g: G, pal: Palette, v: View, gone: readonly boolean[], now: number, still: boolean) {
  const { cell } = v;
  for (let i = 0; i < DANDELIONS; i++) {
    const y = v.run - (clockAt(i) - v.cam) * v.m;
    if (y > v.y1 + cell || y < v.y0 - cell) continue;
    const x = v.left + (clockLane(i) + 0.5) * cell;
    for (let k = -1; k <= 1; k++) {
      const tall = cell * (k ? 0.17 : 0.27); const fx = x + k * cell * 0.17; const lean = (still ? 0 : Math.sin(now / 700 + i + k) * 0.05) + k * 0.12;
      const hx = fx + lean * cell; const hy = y - tall; const r = cell * (k ? 0.075 : 0.105);
      g.strokeStyle = pal.shrub; g.lineWidth = Math.max(1.5, cell * 0.022); g.lineCap = 'round';
      g.beginPath(); g.moveTo(fx, y); g.quadraticCurveTo(fx, y - tall * 0.5, hx, hy); g.stroke();
      if (!gone[i]) {
        g.fillStyle = pal.dash;
        g.beginPath(); g.arc(hx, hy, r * 1.22, 0, TAU); g.fill();
        g.fillStyle = pal.mark;
        g.beginPath(); g.arc(hx, hy, r, 0, TAU); g.fill();
      }
      g.fillStyle = pal.shrubLip;
      g.beginPath(); g.arc(hx, hy, r * 0.3, 0, TAU); g.fill();
    }
  }
}

/** The string of flags over the start, from a post on each side: over the runner, as it hangs in the air. */
export function drawBunting(g: G, pal: Palette, v: View, now: number, still: boolean) {
  const { cell } = v;
  const y = v.run - (3.2 - v.cam) * v.m;
  if (y > v.y1 + cell) return;
  drawFlags(g, Math.max(v.x0, v.left - cell * 0.12), Math.min(v.x1, v.right + cell * 0.12), y, cell * 0.34, 10, cell * 0.25, cell, pal.post, [pal.flowers[0]!, pal.flowers[1]!, pal.waterLight], now, still);
}
