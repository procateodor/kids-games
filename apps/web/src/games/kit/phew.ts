import { TAU } from './canvas';

/**
 * A near miss, a friendly sign worth nothing: three short strokes where the danger was, at the angle `a` from the one who
 * passed it, and what is let go on the other side (`back`, −1 left, 1 right): a drop, or (`puff`) a breath where drops are what is gathered. `t` runs 0 to 1,
 * `half` is how far from the middle the strokes begin, `r` their size.
 */
export function drawPhew(g: CanvasRenderingContext2D, a: number, half: number, r: number, t: number, still: boolean, back: -1 | 1, line: string, fill: string, rim: string, puff = false) {
  const go = still ? 0.6 : 1 - (1 - t) * (1 - t);
  g.globalAlpha = Math.min(1, (1 - t) * 3);
  g.strokeStyle = line; g.lineCap = 'round'; g.lineWidth = Math.max(2.5, r * 0.2);
  g.beginPath();
  for (let i = -1; i <= 1; i++) { const b = a + i * 0.42; const d = half + r * (0.12 + go * 0.45); const l = r * (i ? 0.37 : 0.54); g.moveTo(Math.cos(b) * d, Math.sin(b) * d); g.lineTo(Math.cos(b) * (d + l), Math.sin(b) * (d + l)); }
  g.stroke();
  const s = back;
  const x = s * (half * 0.8 + go * r * 1.15);
  g.fillStyle = fill; g.strokeStyle = rim; g.lineWidth = Math.max(1.5, r * 0.11);
  g.beginPath();
  if (puff) {
    const y = -r * (0.35 + go * 0.7); const d = r * (0.2 + go * 0.12);
    g.arc(x, y, d * 1.15, 0, TAU); g.moveTo(x + s * d * 1.5, y + d * 0.3); g.arc(x + s * d * 2.3, y + d * 0.3, d * 0.8, 0, TAU); g.moveTo(x + s * d * 3.4, y - d * 0.2); g.arc(x + s * d * 3.9, y - d * 0.2, d * 0.5, 0, TAU);
  } else {
    const y = -r * 0.85 - Math.sin(Math.min(1, go * 1.15) * Math.PI * 0.8) * r * 0.75; const d = r * 0.3;
    g.moveTo(x, y - d * 1.9); g.quadraticCurveTo(x + d * 1.1, y - d * 0.5, x + d, y); g.arc(x, y, d, 0, Math.PI); g.quadraticCurveTo(x - d * 1.1, y - d * 0.5, x, y - d * 1.9);
  }
  g.stroke(); g.fill();
  g.globalAlpha = 1;
}
