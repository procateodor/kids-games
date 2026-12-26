import { TAU, starPath } from '../../kit/canvas';
import type { OwnSign } from '../../kit/token';
import type { Palette } from './palette';

type G = CanvasRenderingContext2D;

/** The lantern's sign: its ring to hang by, its cap, its glass with a flame. */
export const lanternSign: OwnSign = (ctx, r, _ink, face) => {
  ctx.lineWidth = r * 0.11;
  ctx.beginPath(); ctx.arc(0, -r * 0.5, r * 0.15, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(-r * 0.3, -r * 0.38, r * 0.6, r * 0.15, r * 0.05); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-r * 0.36, -r * 0.2, r * 0.72, r * 0.62, r * 0.2); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-r * 0.3, r * 0.46, r * 0.6, r * 0.13, r * 0.05); ctx.fill();
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.moveTo(0, -r * 0.1); ctx.quadraticCurveTo(r * 0.28, r * 0.17, 0, r * 0.34); ctx.quadraticCurveTo(-r * 0.28, r * 0.17, 0, -r * 0.1); ctx.fill();
};

/** The light about the rocket at (0, 0), three soft rounds of `r`, and the lantern that hangs under it, leaning by `swing`. */
export function drawLight(ctx: G, pal: Palette, r: number, breath: number, on: number): void {
  ctx.fillStyle = pal.firefly;
  for (const [k, a] of [[1, 0.13], [0.72, 0.1], [0.45, 0.1]] as const) { ctx.globalAlpha = a * on; ctx.beginPath(); ctx.arc(0, 0, r * k * breath, 0, TAU); ctx.fill(); }
  ctx.globalAlpha = 0.5 * on;
  ctx.strokeStyle = pal.power.lantern; ctx.lineWidth = Math.max(1.5, r * 0.018); ctx.setLineDash([r * 0.05, r * 0.09]);
  ctx.beginPath(); ctx.arc(0, 0, r * breath, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}
export function drawLantern(ctx: G, pal: Palette, u: number, swing: number): void {
  ctx.save();
  ctx.translate(0, u * 0.5);
  ctx.rotate(swing);
  ctx.strokeStyle = pal.burrDeep; ctx.lineWidth = Math.max(1.5, u * 0.05);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, u * 0.3); ctx.stroke();
  ctx.fillStyle = pal.power.lantern;
  ctx.beginPath(); ctx.roundRect(-u * 0.15, u * 0.27, u * 0.3, u * 0.08, u * 0.03); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-u * 0.15, u * 0.66, u * 0.3, u * 0.08, u * 0.03); ctx.fill();
  ctx.fillStyle = pal.firefly;
  ctx.beginPath(); ctx.roundRect(-u * 0.18, u * 0.34, u * 0.36, u * 0.33, u * 0.1); ctx.fill();
  ctx.fillStyle = pal.white;
  ctx.beginPath(); ctx.ellipse(0, u * 0.52, u * 0.07, u * 0.11, 0, 0, TAU); ctx.fill();
  ctx.restore();
}

/** A bud (`open` 0) on its two small leaves, or the flower it opens into (to 1), at (0, 0), `u` its radius. */
export function drawBloom(ctx: G, pal: Palette, u: number, open: number, id: number): void {
  ctx.fillStyle = pal.leaf;
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(side * u * 0.5, u * 0.75, u * 0.48, u * 0.2, side * 0.5, 0, TAU); ctx.fill(); }
  const color = pal.petals[id % pal.petals.length]!;
  if (open < 0.05) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(0, -u * 0.95); ctx.bezierCurveTo(u * 0.95, -u * 0.2, u * 0.6, u * 0.85, 0, u * 0.85); ctx.bezierCurveTo(-u * 0.6, u * 0.85, -u * 0.95, -u * 0.2, 0, -u * 0.95); ctx.fill();
    ctx.fillStyle = pal.leaf;
    ctx.beginPath(); ctx.moveTo(-u * 0.58, u * 0.25); ctx.quadraticCurveTo(-u * 0.2, u * 0.2, 0, -u * 0.12); ctx.quadraticCurveTo(u * 0.2, u * 0.2, u * 0.58, u * 0.25); ctx.quadraticCurveTo(u * 0.4, u * 0.88, 0, u * 0.88); ctx.quadraticCurveTo(-u * 0.4, u * 0.88, -u * 0.58, u * 0.25); ctx.fill();
    return;
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + id; const d = u * 0.82 * open;
    const x = Math.cos(a) * d; const y = Math.sin(a) * d;
    ctx.moveTo(x + u * 0.46 * open, y); ctx.arc(x, y, u * 0.46 * open, 0, TAU);
  }
  ctx.fill();
  ctx.fillStyle = pal.firefly;
  ctx.beginPath(); ctx.arc(0, 0, u * 0.46 * open, 0, TAU); ctx.fill();
}

/** A star on its way down, its tail behind it. */
export function drawFalling(ctx: G, pal: Palette, u: number, turn: number): void {
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = pal.firefly;
  ctx.beginPath(); ctx.moveTo(-u * 0.5, -u * 0.2); ctx.lineTo(u * 0.62, -u * 2.7); ctx.lineTo(u * 0.6, u * 0.1); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.lineJoin = 'round';
  ctx.beginPath(); starPath(ctx, 0, 0, u, turn);
  ctx.strokeStyle = pal.white; ctx.lineWidth = u * 0.3; ctx.stroke();
  ctx.fillStyle = pal.firefly; ctx.fill();
}
