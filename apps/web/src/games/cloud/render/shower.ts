import { noise } from '../../kit/canvas';
import type { OwnSign } from '../../kit/token';
import type { Palette } from './palette';

type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

/** The rain's sign: a little cloud with three drops falling from it. */
export const rainSign: OwnSign = (ctx, r) => {
  ctx.beginPath();
  for (const [x, y, q] of [[-0.3, -0.12, 0.22], [0.02, -0.28, 0.3], [0.34, -0.12, 0.21]] as const) { ctx.moveTo((x + q) * r, y * r); ctx.arc(x * r, y * r, q * r, 0, TAU); }
  ctx.roundRect(-r * 0.5, -r * 0.2, r * 1.04, r * 0.3, r * 0.14);
  ctx.fill();
  ctx.lineWidth = r * 0.13; ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [x, y] of [[-0.28, 0.26], [0.02, 0.36], [0.32, 0.26]] as const) { ctx.moveTo((x + 0.04) * r, y * r); ctx.lineTo((x - 0.04) * r, (y + 0.2) * r); }
  ctx.stroke();
};

/** His own rain: soft strokes from under him at (`x`, `y`) down to the grass, slanting on ahead of him with the wind at his back, and rings where they land. */
export function drawShower(ctx: G, pal: Palette, x: number, y: number, ground: number, u: number, strength: number, t: number): void {
  const tall = ground - y;
  if (tall < 4) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = pal.power.shield;
  ctx.lineWidth = Math.max(1.5, u * 0.06);
  ctx.globalAlpha = 0.6 * strength;
  ctx.beginPath();
  const n = 26;
  for (let i = 0; i < n; i++) {
    const [a, b] = [noise(i * 7.3), noise(i * 3.1 + 40)];
    const fall = (t * 1.9 + a) % 1;
    const at = y + tall * fall;
    const end = Math.min(ground, at + u * 0.3);
    const from = x + (b - 0.5) * u * 0.9;
    const on = (p: number) => ((p - y) / tall) * u * 1.8;
    ctx.moveTo(from + on(at), at); ctx.lineTo(from + on(end), end);
  }
  ctx.stroke();
  ctx.restore();
}

/** What comes up at (`x`, `ground`): a flower, `size` 0 to 2, with a small one at each side of it; `open` (0 to 1) is how far up. */
export function drawBloom(ctx: G, pal: Palette, x: number, ground: number, u: number, size: number, id: number, open: number, sway: number): void {
  for (const [k, dx] of [[1, -0.5], [2, 0.46]] as const) flower(ctx, pal, x + dx * u, ground, u * 0.62, Math.max(0, size - 1), id + k, open, sway);
  flower(ctx, pal, x, ground, u, size, id, open, sway);
}

function flower(ctx: G, pal: Palette, x: number, ground: number, u: number, size: number, id: number, open: number, sway: number): void {
  const tall = u * [0.6, 0.95, 1.35][size]! * open;
  const r = u * [0.15, 0.21, 0.29][size]! * open;
  const hx = x + sway * tall * 0.12; const hy = ground - tall;
  ctx.strokeStyle = pal.leafShade; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.5, u * 0.06);
  ctx.beginPath(); ctx.moveTo(x, ground + 1); ctx.quadraticCurveTo(x, ground - tall * 0.5, hx, hy); ctx.stroke();
  if (size) {
    ctx.fillStyle = pal.leafShade;
    ctx.beginPath(); ctx.ellipse(x + r * 0.7, ground - tall * 0.3, r * 0.75, r * 0.32, -0.6, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = [pal.power.rain, pal.power.slow, pal.berry][id % 3]!;
  const petals = size === 2 ? 7 : 5;
  ctx.beginPath();
  for (let i = 0; i < petals; i++) { const a = (i / petals) * TAU + id; const px = hx + Math.cos(a) * r * 0.85; const py = hy + Math.sin(a) * r * 0.85; ctx.moveTo(px + r * 0.6, py); ctx.arc(px, py, r * 0.6, 0, TAU); }
  ctx.fill();
  ctx.fillStyle = pal.gold;
  ctx.beginPath(); ctx.arc(hx, hy, r * 0.55, 0, TAU); ctx.fill();
}

/** One swallow at (`x`, `y`), flying to the right, `flap` between -1 (wings down) and 1 (up). */
export function drawSwallow(ctx: G, pal: Palette, x: number, y: number, u: number, flap: number): void {
  const s = u * 0.42;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = pal.swallow;
  // the forked tail, the far wing, the body
  ctx.beginPath(); ctx.moveTo(-s * 0.5, -s * 0.05); ctx.lineTo(-s * 1.55, -s * 0.34); ctx.lineTo(-s * 0.95, 0); ctx.lineTo(-s * 1.5, s * 0.3); ctx.lineTo(-s * 0.45, s * 0.16); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.78, s * 0.3, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(s * 0.66, -s * 0.12, s * 0.28, 0, TAU); ctx.fill();
  // its pale front and red chin
  ctx.fillStyle = pal.swallowFront;
  ctx.beginPath(); ctx.ellipse(s * 0.1, s * 0.12, s * 0.58, s * 0.17, 0.06, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.berry;
  ctx.beginPath(); ctx.arc(s * 0.72, s * 0.03, s * 0.13, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.gold;
  ctx.beginPath(); ctx.moveTo(s * 0.9, -s * 0.2); ctx.lineTo(s * 1.18, -s * 0.08); ctx.lineTo(s * 0.9, -s * 0.02); ctx.closePath(); ctx.fill();
  ctx.fillStyle = pal.white;
  ctx.beginPath(); ctx.arc(s * 0.74, -s * 0.2, s * 0.08, 0, TAU); ctx.fill();
  // the near wing, long and swept back
  ctx.fillStyle = pal.swallowWing;
  const w = -flap * s;
  ctx.beginPath(); ctx.moveTo(s * 0.32, -s * 0.1); ctx.quadraticCurveTo(0, w * 0.8 - s * 0.1, -s * 1.05, w * 1.15); ctx.quadraticCurveTo(-s * 0.55, w * 0.35, -s * 0.3, s * 0.02); ctx.closePath(); ctx.fill();
  ctx.restore();
}
