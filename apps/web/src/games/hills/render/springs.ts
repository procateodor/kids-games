import type { Palette } from './palette';
import { TAU, clamp01, easeOutBack } from '../../kit/canvas';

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

/**
 * The cloud that holds acorns for a leap of two turns, `u` a cell, its top at (0, 0): asleep, until the car is up there
 * and takes some (`awake` 0 to 1).
 */
export function drawHoldCloud(ctx: CanvasRenderingContext2D, u: number, awake: number, pal: Palette) {
  const puff = (dy: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const [x, y, r] of [[-1.75, 0.5, 0.36], [-1, 0.42, 0.46], [0, 0.46, 0.5], [1, 0.42, 0.46], [1.75, 0.5, 0.36]] as const) { ctx.moveTo((x + r) * u, (y + dy) * u); ctx.arc(x * u, (y + dy) * u, r * u, 0, TAU); }
    ctx.rect(-1.75 * u, (0.5 + dy) * u, 3.5 * u, 0.36 * u);
    ctx.fill();
  };
  puff(0.1, pal.goldShade); puff(0, pal.perch);
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.strokeStyle = ctx.fillStyle = pal.perchFace;
  ctx.lineWidth = Math.max(1.2, u * 0.05);
  // the eyes: shut in sleep, then open; the smile grows
  ctx.beginPath();
  if (awake < 0.5) for (const x of [-0.24, 0.24]) { ctx.moveTo((x - 0.09) * u, 0.4 * u); ctx.quadraticCurveTo(x * u, 0.49 * u, (x + 0.09) * u, 0.4 * u); }
  const w = 0.07 + 0.06 * awake;
  ctx.moveTo(-w * u, 0.56 * u); ctx.quadraticCurveTo(0, (0.6 + 0.12 * awake) * u, w * u, 0.56 * u);
  ctx.stroke();
  if (awake >= 0.5) { ctx.beginPath(); for (const x of [-0.24, 0.24]) { ctx.moveTo((x + 0.065) * u, 0.42 * u); ctx.arc(x * u, 0.42 * u, 0.065 * u, 0, TAU); } ctx.fill(); }
}

/** Under the small cloud that waits at the edge: two lamps, gold for each turn that is wound now. */
export function drawLamps(ctx: CanvasRenderingContext2D, u: number, turns: number, pal: Palette) {
  for (const i of [0, 1]) {
    ctx.fillStyle = i < turns ? pal.goldShade : pal.perchFace; ctx.beginPath(); ctx.arc((i - 0.5) * 0.7 * u, 1.35 * u, 0.26 * u, 0, TAU); ctx.fill();
    ctx.fillStyle = i < turns ? pal.boost : pal.perch; ctx.beginPath(); ctx.arc((i - 0.5) * 0.7 * u, 1.35 * u, 0.16 * u, 0, TAU); ctx.fill();
  }
}

/**
 * Where to leap for a cloud: two arrows at (0, 0), one over the other, gold for each turn that is wound now, and a few
 * dots that rise from them to its foot at (`dx`, `dy`).
 */
export function drawLeapMark(ctx: CanvasRenderingContext2D, u: number, dx: number, dy: number, turns: number, pal: Palette) {
  const dots = (r: number, color: string) => {
    ctx.fillStyle = color; ctx.beginPath();
    for (let k = 1; k <= 4; k++) { const t = k / 5; const x = dx * t; const y = -0.5 * u + (dy + 0.5 * u) * (1 - (1 - t) * (1 - t)); ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
    ctx.fill();
  };
  const all = turns > 1;
  dots(0.11 * u, all ? pal.goldShade : pal.perchFace); dots(0.065 * u, all ? pal.boost : pal.perch);
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const i of [0, 1]) {
    const y = -i * 0.42 * u; const r = 0.34 * u;
    const arrow = () => { ctx.beginPath(); ctx.moveTo(-r, y + r * 0.45); ctx.lineTo(0, y - r * 0.45); ctx.lineTo(r, y + r * 0.45); ctx.stroke(); };
    ctx.lineWidth = u * 0.26; ctx.strokeStyle = i < turns ? pal.goldShade : pal.perchFace; arrow();
    ctx.lineWidth = u * 0.16; ctx.strokeStyle = i < turns ? pal.boost : pal.perch; arrow();
  }
}

/** How a cloud wakes, `ms` after the first acorn left it: a hop, and it is awake. */
export const wakes = (ms: number, still: boolean) => (still ? 1 : easeOutBack(clamp01(ms / 320)));
