import { TAU, noise } from '../../kit/canvas';
import { Watchers, drawFlags } from '../../kit/watchers';
import type { Palette } from './palette';
import type { View } from './scenery';

/**
 * Who waves the car off, and what is there to enjoy before the first traffic comes: the cast's friends along the road
 * (many at the start, one now and then after it; none by the motorway, where nobody should stand), a string of small
 * flags over the start, and daisies chalked on the road whose petals fly when they are driven over. None of it counts:
 * no points, nothing to miss, nothing in the way. Drawn in the box's own frame, the right way up.
 */

type G = CanvasRenderingContext2D;
/** The friends beside the road, close together at the start (told in cells); not Țup, who drives. */
export const newFans = () => new Watchers(['ilinca', 'martinel', 'mimi', 'oac', 'sori', 'nori'], { first: 0.4, dense: 3.1, many: 6, far: 11, shift: 0.5, size: 0.36 });

/** The chalk daisies of the start: how many, and where along the road (cells) and in which lane each lies. */
export const DAISIES = 4;
export const daisyAt = (i: number) => 3.6 + i * 2.7;
export const daisyLane = (i: number, lanes: number) => (i % 2 ? 0 : 1 + Math.floor(noise(i + 31) * (lanes - 1))) % lanes;

/** The daisies: paint on the road, so flat, faint and still; one that has been driven over keeps its heart only. */
export function drawDaisies(g: G, pal: Palette, v: View, lanes: number, gone: readonly number[]) {
  const { cell } = v;
  const lane = (v.right - v.left) / lanes;
  for (let i = 0; i < DAISIES; i++) {
    const y = v.zero - daisyAt(i) * cell;
    if (y > v.y1 + cell || y < v.y0 - cell) continue;
    const x = v.left + (daisyLane(i, lanes) + 0.5) * lane;
    const r = cell * 0.17;
    g.globalAlpha = 0.72;
    if (gone[i] === undefined) {
      g.fillStyle = pal.mark;
      g.beginPath();
      for (let p = 0; p < 7; p++) { const a = (p / 7) * TAU + i; const px = x + Math.cos(a) * r * 1.35; const py = y + Math.sin(a) * r * 1.35; g.moveTo(px + r * 0.62, py); g.arc(px, py, r * 0.62, 0, TAU); }
      g.fill();
    }
    g.fillStyle = pal.flowers[1]!;
    g.beginPath(); g.arc(x, y, r * 0.72, 0, TAU); g.fill();
    g.globalAlpha = 1;
  }
}

/** The string of flags over the start, from a post on each verge: over the car, as it hangs in the air. */
export function drawBunting(g: G, pal: Palette, v: View, now: number, still: boolean) {
  const { cell } = v;
  const y = v.zero - 2.1 * cell;
  if (y > v.y1 + cell * 2) return;
  const a = Math.max(v.x0, v.left - cell * 0.18); const b = Math.min(v.x1, v.right + cell * 0.18);
  drawFlags(g, a, b, y, cell * 0.55, Math.max(6, Math.round((b - a) / (cell * 0.42))), cell * 0.36, cell, pal.wood, [pal.paints[0]!.roof, pal.paints[1]!.roof, pal.paints[4]!.roof], now, still);
}
