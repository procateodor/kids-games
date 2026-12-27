import type { Palette } from './palette';
import { TAU, clamp01 } from '../../kit/canvas';

/*
 * The springs of the car (D-285). Wound, they lift its body off the wheels, a notch for each turn, on two gold coils;
 * let go, the body shoots up while the wheels still stand on the land, the coils stretch between them, and the wheels
 * snap up after it.
 */

/** How high a turn lifts the body (cells). */
const NOTCH = 0.2;
/** The leap: the body crouches first within the frame it goes, then the wheels hang this far under it (cells), and swing home. */
const HANG = 0.8;
const LEAP_MS = 620;

/** How far the body stands off its wheels, `now` being so long after the last turn (`wind`) and the last leap (`leap`), in ms. */
export function bodyLift(turns: number, wind: number, leap: number, from: number, still: boolean): number {
  const rest = turns * NOTCH;
  if (still) return rest;
  if (leap >= 0 && leap < LEAP_MS && !turns) {
    // out in 90 ms, held for a breath, then home past its place and back
    const out = leap < 90 ? leap / 90 : 1;
    if (leap < 90) return from * NOTCH + (HANG - from * NOTCH) * (1 - (1 - out) * (1 - out));
    const t = (leap - 90) / (LEAP_MS - 90);
    return HANG * Math.cos(t * Math.PI * 2.5) * (1 - t) * (1 - t);
  }
  // a notch: up past its place, and to rest
  if (wind >= 0 && wind < 420) { const t = wind / 420; return rest - NOTCH * Math.cos(t * Math.PI * 3) * (1 - t) * (1 - t) * (t < 0.001 ? 0 : 1); }
  return rest;
}

/** A coil from (0, 0) down to (0, `long`), `wide` across, of `rings` rings, in pixels: the half behind darker, the half in front light, with a line round it. */
export function drawCoil(ctx: CanvasRenderingContext2D, long: number, wide: number, rings: number, pal: Palette) {
  const w = wide / 2;
  const step = long / rings;
  const wire = Math.max(1.6, wide * 0.19);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const line = (front: boolean) => {
    ctx.beginPath();
    for (let i = 0; i < rings; i++) {
      const y = i * step;
      if (front) { ctx.moveTo(-w, y + step * 0.1); ctx.quadraticCurveTo(0, y + step * 0.62, w, y + step * 0.6); }
      else { ctx.moveTo(w, y + step * 0.6); ctx.quadraticCurveTo(0, y + step * 0.72, -w, y + step * 1.1); }
    }
  };
  line(false); ctx.lineWidth = wire; ctx.strokeStyle = pal.goldShade; ctx.stroke();
  line(true); ctx.lineWidth = wire * 1.75; ctx.strokeStyle = pal.goldShade; ctx.stroke();
  ctx.lineWidth = wire; ctx.strokeStyle = pal.boost; ctx.stroke();
}

/** The puff of a leap: a ring of dust that opens along the land under it, and three strokes that point up; `t` 0 to 1. */
export function drawPuff(ctx: CanvasRenderingContext2D, u: number, t: number, pal: Palette) {
  const go = 1 - (1 - t) * (1 - t);
  ctx.globalAlpha = 0.75 * clamp01((1 - t) * 1.6);
  ctx.fillStyle = pal.dust;
  ctx.beginPath();
  for (let i = -3; i <= 3; i++) {
    const x = i * (0.22 + 0.3 * go) * u;
    const r = (0.2 - Math.abs(i) * 0.03) * u * (0.5 + go * 0.7) * (1 - t * 0.5);
    ctx.moveTo(x + r, -r * 0.6); ctx.arc(x, -r * 0.6, r, 0, TAU);
  }
  ctx.fill();
  ctx.globalAlpha = 1;
}
