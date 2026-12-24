import type { G } from './brush';
import { oval } from './homes';
import type { Palette, Tone } from './palette';

/** What the packs' places on the table are made of: a vessel, wickerwork, a flame and its light. */

/** A vessel's outline: half its width above and below, from `y0` down to `y1`, its bottom's corners round. */
export const vessel = (g: G, w0: number, w1: number, y0: number, y1: number, r: number): void => {
  g.beginPath(); g.moveTo(-w0, y0); g.lineTo(-w1, y1 - r); g.quadraticCurveTo(-w1, y1, -w1 + r, y1); g.lineTo(w1 - r, y1); g.quadraticCurveTo(w1, y1, w1, y1 - r); g.lineTo(w0, y0); g.closePath();
};
/** Light round a flame or a lantern: rings that thin out. */
export const glow = (g: G, x: number, y: number, r: number, color: string, k: number): void => {
  const a = g.globalAlpha;
  for (const [size, al] of [[1, 0.1], [0.72, 0.13], [0.46, 0.18]] as const) { g.globalAlpha = a * al * k; oval(g, x, y, r * size, r * size, color); }
  g.globalAlpha = a;
};
/** A flame, its foot at (x, y): three tongues one in the other, swaying. */
export function flame(g: G, x: number, y: number, h: number, p: Palette, now: number, still: boolean, key = 0): void {
  for (let i = 0; i < 3; i++) {
    const k = [1, 0.68, 0.36][i]!;
    const sway = still ? 0 : Math.sin(now / 130 + key * 2 + i) * h * 0.07;
    const top = h * k * (still ? 1 : 1 + Math.sin(now / 90 + key * 3 + i * 1.7) * 0.07);
    const w = h * 0.36 * k;
    g.fillStyle = p.flame[i]!;
    g.beginPath(); g.moveTo(x + sway, y - top); g.bezierCurveTo(x + w * 0.35, y - top * 0.62, x + w * 1.25, y - top * 0.42, x + w * 0.78, y - h * 0.06); g.quadraticCurveTo(x, y + h * 0.1, x - w * 0.78, y - h * 0.06); g.bezierCurveTo(x - w * 1.25, y - top * 0.42, x - w * 0.5, y - top * 0.5, x + sway, y - top); g.fill();
  }
}
/** Wickerwork between two heights: rows of short bows, every other row half a step on. */
export function wicker(g: G, u: number, w0: number, w1: number, y0: number, y1: number, rows: number, t: Tone): void {
  for (let r = 0; r < rows; r++) {
    const y = u * (y0 + ((r + 0.5) / rows) * (y1 - y0)); const w = u * (w0 + ((r + 0.5) / rows) * (w1 - w0)); const n = 8; const d = (w * 2) / n; const h = (u * (y1 - y0)) / rows;
    for (let i = 0; i < n; i++) { const x = -w + (i + 0.5) * d; const odd = (i + r) % 2; oval(g, x, y, d * 0.6, h * 0.52, odd ? t.shade : t.face); if (!odd) oval(g, x - d * 0.08, y - h * 0.16, d * 0.36, h * 0.14, t.light); }
  }
}
