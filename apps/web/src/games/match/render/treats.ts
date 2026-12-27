import { TAU } from '../../kit/canvas';
import { HAND } from '../../kit/firstKeys';
import type { Palette } from './palette';

/** What only endless brings: the golden fruit, its ladder, and harvest day's flags; and the finger that shows how a helper is set off. */
type Ctx = CanvasRenderingContext2D;
/** The crate they are drawn on. */
interface Crate { readonly pal: Palette; readonly unit: number; readonly cols: number; readonly x0: number; readonly y0: number; readonly reducedMotion: boolean }

/** The golden fruit's mark: a golden disc with a wavy rim, and in front of it a little ladder. */
export function goldMark(ctx: Ctx, on: Crate, x: number, y: number, now: number, i: number): void {
  const { pal, unit: u } = on;
  const beat = on.reducedMotion ? 0 : Math.sin(now / 300 + i) * 0.012;
  for (let pass = 0; pass < 2; pass++) {
    ctx.fillStyle = pass ? pal.gold : pal.burst.edge;
    ctx.beginPath(); ctx.arc(x, y + (pass ? 0 : u * 0.05), u * (0.435 + beat), 0, TAU); ctx.fill();
  }
  ctx.strokeStyle = pal.mark;
  ctx.lineWidth = Math.max(1, u * 0.03);
  ctx.setLineDash([u * 0.07, u * 0.07]);
  ctx.beginPath(); ctx.arc(x, y, u * 0.385, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
}

/** A ladder from one place to another, `w` wide, with a rung every so often. */
export function rungs(ctx: Ctx, pal: Palette, x0: number, y0: number, x1: number, y1: number, w: number, gap: number): void {
  const len = Math.max(1, Math.hypot(x1 - x0, y1 - y0));
  const ax = (x1 - x0) / len;
  const ay = (y1 - y0) / len;
  const n = Math.max(2, Math.round(len / gap));
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const side of [-1, 1]) { ctx.moveTo(x0 - ay * w * side, y0 + ax * w * side); ctx.lineTo(x1 - ay * w * side, y1 + ax * w * side); }
  for (let k = 0; k < n; k++) {
    const d = ((k + 0.5) / n) * len;
    ctx.moveTo(x0 + ax * d - ay * w, y0 + ay * d + ax * w); ctx.lineTo(x0 + ax * d + ay * w, y0 + ay * d - ax * w);
  }
  for (const pass of [0, 1]) { ctx.strokeStyle = pass ? pal.gold : pal.markEdge; ctx.lineWidth = w * (pass ? 0.42 : 0.9); ctx.stroke(); }
}

/** The ladder between the two pieces it has just joined; it is taken away as soon as they stand. */
export function ladder(ctx: Ctx, on: Crate, a: number, b: number, age: number): void {
  const { unit: u, cols } = on;
  const x = (i: number) => on.x0 + ((i % cols) + 0.5) * u;
  const y = (i: number) => on.y0 + (Math.floor(i / cols) + 0.5) * u;
  if (age < 0 || age >= 1) return;
  ctx.globalAlpha = age < 0.7 ? 1 : (1 - age) / 0.3;
  rungs(ctx, on.pal, x(a), y(a), x(b), y(b), u * 0.17, u * 0.32);
  ctx.globalAlpha = 1;
}

/** Harvest day: little flags strung along the crate's upper edge, for as long as it lasts. */
export function flags(ctx: Ctx, on: Crate, out: number, now: number): void {
  const { unit: u, pal } = on;
  const w = on.cols * u;
  const n = on.cols * 2;
  const at = (k: number): number => on.y0 - u * 0.3 + Math.sin((((k % 6) / 6)) * Math.PI) * u * 0.14;
  ctx.globalAlpha = out;
  ctx.strokeStyle = pal.markEdge;
  ctx.lineWidth = Math.max(1.5, u * 0.03);
  ctx.beginPath();
  for (let k = 0; k <= n; k++) { const x = on.x0 + (k / n) * w; if (k) ctx.lineTo(x, at(k)); else ctx.moveTo(x, at(k)); }
  ctx.stroke();
  for (let k = 0; k < n; k++) {
    const x = on.x0 + ((k + 0.5) / n) * w;
    const y = (at(k) + at(k + 1)) / 2;
    const sway = on.reducedMotion ? 0 : Math.sin(now / 260 + k) * u * 0.03;
    ctx.fillStyle = pal.kinds[k % 6]!.face;
    ctx.beginPath(); ctx.moveTo(x - u * 0.13, y); ctx.lineTo(x + u * 0.13, y); ctx.lineTo(x + sway, y + u * 0.27 * out); ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

let hand: Path2D | null = null;
/** The kit's hand taps twice on a helper at (x, y), its fingertip at its feet (the face stays free), a ring going out from each tap; then it waits a while. Without motion it only points, in two rings. */
export function tapTwice(ctx: Ctx, on: Crate, x: number, y: number, now: number): void {
  const { pal, unit: u } = on;
  const ms = now % TAP.round;
  // (in step with the helper, which gives under it: renderer.ts)
  const down = on.reducedMotion ? 1 : ms < TAP.each * 2 ? Math.abs(Math.sin((ms / TAP.each) * Math.PI)) : 0;
  const px = x - u * 0.06;
  const py = y + u * 0.33;
  for (let k = 0; k < 2; k++) {
    const t = on.reducedMotion ? 0.25 + k * 0.4 : (ms - TAP.each * (k + 0.5)) / 460;
    if (t <= 0 || t >= 1) continue;
    ctx.globalAlpha = 1 - t * t;
    ctx.beginPath(); ctx.arc(px, py, u * (0.16 + 0.5 * t), 0, TAU);
    for (let pass = 0; pass < 2; pass++) { ctx.strokeStyle = pass ? pal.gold : pal.markEdge; ctx.lineWidth = u * (pass ? 0.06 : 0.11) * (1 - 0.6 * t); ctx.stroke(); }
  }
  ctx.globalAlpha = 1;
  hand ??= new Path2D(HAND);
  const k = (u * 1.12) / 50;
  ctx.save();
  ctx.translate(px + (1 - down) * u * 0.16, py + (1 - down) * u * 0.24);
  ctx.rotate(-0.2 - 0.1 * (1 - down));
  ctx.scale(k, k); ctx.translate(-18, -4);
  ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = pal.white; ctx.stroke(hand);
  ctx.save(); ctx.translate(0, 2.5); ctx.fillStyle = pal.burst.edge; ctx.fill(hand); ctx.restore();
  ctx.fillStyle = pal.gold; ctx.fill(hand);
  ctx.restore();
}
/** A tap, and how long it is until the next two, in ms. */
export const TAP = { each: 340, round: 1700 } as const;
