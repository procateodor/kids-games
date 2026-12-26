import { TAU, noise } from '../../kit/canvas';
import type { OwnSign } from '../../kit/token';

type G = CanvasRenderingContext2D;

/** The jelly's sign: a jelly turned out on its plate. */
export const jellySign: OwnSign = (ctx, r, _ink, face) => {
  ctx.beginPath();
  ctx.moveTo(-r * 0.46, r * 0.3); ctx.quadraticCurveTo(-r * 0.4, -r * 0.42, -r * 0.24, -r * 0.44);
  ctx.quadraticCurveTo(-r * 0.12, -r * 0.6, 0, -r * 0.46); ctx.quadraticCurveTo(r * 0.12, -r * 0.6, r * 0.24, -r * 0.44);
  ctx.quadraticCurveTo(r * 0.4, -r * 0.42, r * 0.46, r * 0.3); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-r * 0.62, r * 0.36, r * 1.24, r * 0.15, r * 0.07); ctx.fill();
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.ellipse(-r * 0.2, -r * 0.12, r * 0.07, r * 0.17, 0.15, 0, TAU); ctx.fill();
};

/** A barrier's arm of jelly at `x`, from `y0` for `len` (px) and `w` thick: soft edges that ripple, a gloss, bubbles in it. */
export function drawJellyBar(ctx: G, x: number, y0: number, len: number, w: number, color: string, light: string, t: number, key: number): void {
  if (len < w * 0.3) return;
  const n = Math.max(2, Math.round(len / (w * 0.9)));
  const edge = (i: number, side: number) => x + side * (w / 2) * (1 + 0.13 * Math.sin(t * 5 + i * 1.7 + side + key));
  const step = len / n;
  const r = Math.min(w * 0.4, len / 2);
  ctx.globalAlpha = 0.82;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 + r, y0);
  ctx.lineTo(x + w / 2 - r, y0);
  ctx.quadraticCurveTo(edge(0, 1), y0, edge(0, 1), y0 + r);
  for (let i = 1; i <= n; i++) ctx.quadraticCurveTo(edge(i, 1), y0 + step * (i - 0.5), i < n ? edge(i + 0.5, 1) : x + w / 2, i < n ? y0 + step * i : y0 + len - r);
  ctx.quadraticCurveTo(x + w / 2, y0 + len, x + w / 2 - r, y0 + len);
  ctx.lineTo(x - w / 2 + r, y0 + len);
  ctx.quadraticCurveTo(x - w / 2, y0 + len, x - w / 2, y0 + len - r);
  for (let i = n; i >= 1; i--) ctx.quadraticCurveTo(edge(i, -1), y0 + step * (i - 0.5), i > 1 ? edge(i - 0.5, -1) : edge(0, -1), i > 1 ? y0 + step * (i - 1) : y0 + r);
  ctx.quadraticCurveTo(edge(0, -1), y0, x - w / 2 + r, y0);
  ctx.fill();
  ctx.fillStyle = light;
  ctx.globalAlpha = 0.6;
  ctx.beginPath(); ctx.roundRect(x - w * 0.32, y0 + r * 0.7, w * 0.15, Math.max(0, len - r * 1.4), w * 0.08); ctx.fill();
  ctx.beginPath();
  for (let i = 0; i < n; i++) { const bx = x + (noise(key * 31 + i) - 0.3) * w * 0.45; const by = y0 + step * (i + 0.5); const br = w * (0.05 + noise(key * 17 + i) * 0.05); ctx.moveTo(bx + br, by); ctx.arc(bx, by, br, 0, TAU); }
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** A rock of jelly: a dome seen from above, breathing. */
export function drawJellyRock(ctx: G, x: number, y: number, r: number, color: string, light: string, t: number, key: number): void {
  const k = 1 + Math.sin(t * 5 + key) * 0.06;
  ctx.globalAlpha = 0.82;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, r * 1.05 * k, r * 1.05 / k, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = light;
  ctx.globalAlpha = 0.6;
  ctx.beginPath(); ctx.ellipse(x - r * 0.35, y - r * 0.35, r * 0.3, r * 0.16, -0.8, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(x + r * 0.3, y + r * 0.2, r * 0.1, 0, TAU); ctx.fill();
  ctx.globalAlpha = 1;
}
/** What is left where the car went through a rock of jelly: a few blobs, gone in a moment (`age` 0 to 1). */
export function drawBlobs(ctx: G, x: number, y: number, r: number, color: string, age: number, key: number): void {
  if (age >= 1) return;
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.8 * (1 - age);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + key; const d = r * (0.5 + age * 1.6) * (0.7 + noise(key + i) * 0.6); const q = r * 0.26 * (1 - age * 0.5); const px = x + Math.cos(a) * d; const py = y + Math.sin(a) * d; ctx.moveTo(px + q, py); ctx.arc(px, py, q, 0, TAU); }
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** The star road's glow under its stars: a pale ribbon along `line` (x, y pairs), `w` wide. */
export function drawRibbon(ctx: G, line: readonly number[], w: number, color: string, light: string): void {
  if (line.length < 4) return;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [k, c, a] of [[1, color, 0.22], [0.62, light, 0.2]] as const) {
    ctx.strokeStyle = c; ctx.globalAlpha = a; ctx.lineWidth = w * k;
    ctx.beginPath();
    for (let i = 0; i < line.length; i += 2) if (i) ctx.lineTo(line[i]!, line[i + 1]!); else ctx.moveTo(line[i]!, line[i + 1]!);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
