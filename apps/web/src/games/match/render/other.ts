import { TAU, clamp, clamp01 } from '../../kit/canvas';
import type { Ghost } from '../../kit/duel';
import type { Palette } from './palette';

/** Two at once: how many fruits the other child's twig has room for, and how much they pick before it is two thirds full (it is never quite full). */
const TWIG = 10;
const TWIG_FILLS = 90;
const twigOf = (picked: number): number => TWIG * (1 - Math.exp(-picked / TWIG_FILLS));
/** The other child's Mimi as she is seen faintly, `r` half her height: her heart and her bow, her eyes and her smile left open. */
function drawOtherMimi(ctx: CanvasRenderingContext2D, r: number, glad: boolean): void {
  ctx.fillStyle = ctx.strokeStyle = '#000';
  ctx.beginPath();
  ctx.moveTo(0, r);
  ctx.bezierCurveTo(-1.6 * r, 0.1 * r, -1.2 * r, -1.1 * r, -0.5 * r, -0.96 * r);
  ctx.bezierCurveTo(-0.2 * r, -0.92 * r, 0, -0.7 * r, 0, -0.6 * r);
  ctx.bezierCurveTo(0, -0.7 * r, 0.2 * r, -0.92 * r, 0.5 * r, -0.96 * r);
  ctx.bezierCurveTo(1.2 * r, -1.1 * r, 1.6 * r, 0.1 * r, 0, r);
  for (const side of [-1, 1]) { ctx.moveTo(0.55 * r, -0.98 * r); ctx.lineTo((0.55 + side * 0.42) * r, -1.3 * r); ctx.lineTo((0.55 + side * 0.42) * r, -0.72 * r); ctx.closePath(); }
  ctx.fill();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  for (const side of [-1, 1]) { ctx.moveTo((side * 0.4 + 0.15) * r, -0.3 * r); ctx.ellipse(side * 0.4 * r, -0.3 * r, 0.15 * r, 0.2 * r, 0, 0, TAU); }
  if (glad) { ctx.moveTo(0.3 * r, 0.12 * r); ctx.arc(0, 0.12 * r, 0.3 * r, 0, Math.PI); }
  ctx.fill();
  if (!glad) { ctx.lineWidth = 0.13 * r; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, -0.05 * r, 0.32 * r, 0.6, Math.PI - 0.6); ctx.stroke(); }
}

/** Where the crate stands in the picture: its frame's corner, a cell, the strip over or beside it. */
export interface Place { w: number; left: number; top: number; unit: number; wide: boolean; strip: number; pal: Palette; reducedMotion: boolean }

/**
 * Two at once: what the other child does. A twig over the crate (beside it on a wide screen) with the fruit they have
 * picked, and at its end their Mimi, who hops as they pick and moves on along it. Nothing of it is on the crate: theirs
 * holds other fruit after the first move, and a mark on one's own would read as the hint.
 */
export function drawOther(ctx: CanvasRenderingContext2D, g: Ghost, on: Place): void {
  const { unit: u, top } = on;
  const goal = clamp(u * 0.82, 30, 58);
  const left = on.wide ? on.left - 12 - Math.min(on.strip - 24, 170) : 10;
  // (short of the leaves' token, which stands in the middle of the strip, or over the twig on a wide screen)
  const wide = on.wide ? Math.min(on.strip - 24, 170) : on.w / 2 - Math.min(on.strip * 0.8, top - 8) * 1.25 - 14 - left;
  const r = Math.min(wide * 0.1, on.wide ? 20 : (top - 6) * 0.22);
  if (r < 5) return;
  const y = on.wide ? top + goal * 1.1 + 24 + r * 3 : Math.max(r * 2.6, top * 0.5 + r * 0.6);
  const [picked, hop] = [g.now[0]!, g.at(1)];
  const n = twigOf(picked);
  const step = (wide - r * 2.4) / TWIG;
  ctx.beginPath();
  ctx.roundRect(left, y - r * 0.14, wide, r * 0.28, r * 0.14);
  for (let k = 0; k < Math.floor(n); k++) ctx.rect(left + (k + 0.8) * step - 0.75, y + r * 0.14, 1.5, r * 0.3);
  g.shape(ctx);
  const white = on.pal.dark ? 0 : 0.5;
  const f = Math.min(r * 0.42, step * 0.4);
  for (let k = 0; k < Math.floor(n); k++) g.figure(ctx, left + (k + 0.8) * step, y + r * 0.44 + f, f * 1.2, 'fruit', (c) => { c.beginPath(); c.arc(0, 0, f, 0, TAU); c.fill(); }, 1, white);
  const up = on.reducedMotion ? 0 : Math.sin(clamp01(hop) * Math.PI);
  g.figure(ctx, left + Math.min(wide - r * 1.2, r * 1.2 + n * step), y - r * (1.15 + up * 0.5), r * 1.6, hop > 0 ? 'glad' : 'mimi', (c) => { drawOtherMimi(c, r, hop > 0); }, 1, white);
}
