import { TAU, noise } from '../../kit/canvas';
import type { Ctx } from './art';
import type { LandTones, Palette } from './palette';

/**
 * The lands behind the match (D-197): two bands of sky, something far off, the ground the two teams stand on, and each
 * land's own things. The meadow is here; the other eleven are in render/artFar.ts and come with the second land
 * (until then a land is its colours and plain hills).
 */
export interface Box { l: number; t: number; r: number; b: number }
/** A land's own things: `horizon` is where the ground begins, `u` the size of a hero in pixels. */
export type Motif = (ctx: Ctx, land: LandTones, box: Box, horizon: number, u: number, pal: Palette) => void;

/** A row of soft hills along the horizon. */
export function hills(ctx: Ctx, color: string, box: Box, y: number, height: number, bumps: number, seed: number): void {
  const w = box.r - box.l;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(box.l, y + 2);
  for (let i = 0; i <= bumps; i++) {
    const x0 = box.l + ((i - 0.5) / bumps) * w;
    const x1 = box.l + ((i + 0.5) / bumps) * w;
    ctx.quadraticCurveTo((x0 + x1) / 2, y - height * (0.5 + noise(seed + i) * 0.9), x1, y + 2);
  }
  ctx.lineTo(box.r, y + 2);
  ctx.closePath();
  ctx.fill();
}

/** Small round things scattered on the ground (flowers, pebbles), never in the rows where the teams stand out. */
export function scatter(ctx: Ctx, color: string, box: Box, top: number, n: number, r: number, seed: number): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const x = box.l + noise(seed + i * 3) * (box.r - box.l);
    const y = top + noise(seed + i * 3 + 1) * (box.b - top);
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r * (0.6 + noise(seed + i * 3 + 2) * 0.6), 0, TAU);
  }
  ctx.fill();
}

const meadow: Motif = (ctx, land, box, horizon, u, pal) => {
  // the sun, low in the morning
  ctx.fillStyle = pal.gold.light;
  ctx.beginPath(); ctx.arc(box.l + (box.r - box.l) * 0.8, box.t + (horizon - box.t) * 0.42, u * 0.55, 0, TAU); ctx.fill();
  hills(ctx, land.far, box, horizon, u * 1.5, 3, 11);
  hills(ctx, land.mid, box, horizon, u * 0.7, 5, 23);
};
const flowers: Motif = (ctx, land, box, horizon, u, pal) => {
  scatter(ctx, land.accent, box, horizon + u * 0.2, 14, u * 0.07, 5);
  scatter(ctx, pal.white, box, horizon + u * 0.2, 12, u * 0.06, 71);
};

const MOTIFS: Array<readonly [far: Motif, near: Motif | null] | undefined> = [[meadow, flowers]];
/** The later lands' things, from render/artFar.ts. */
export function registerMotifs(more: ReadonlyArray<readonly [Motif, Motif | null]>): void { more.forEach((m, i) => { MOTIFS[i + 1] = m; }); }

/** Paints a land over the whole box: the sky down to `horizon`, the ground under it. */
export function drawBackdrop(ctx: Ctx, index: number, box: Box, horizon: number, u: number, pal: Palette): void {
  const land = pal.lands[index] ?? pal.lands[0]!;
  const w = box.r - box.l;
  ctx.fillStyle = land.top;
  ctx.fillRect(box.l, box.t, w, horizon - box.t);
  // the lower band of the sky, soft at its top edge
  const band = (horizon - box.t) * 0.45;
  ctx.fillStyle = land.low;
  ctx.globalAlpha = 0.5;
  ctx.fillRect(box.l, horizon - band * 1.5, w, band * 1.5);
  ctx.globalAlpha = 1;
  ctx.fillRect(box.l, horizon - band, w, band);
  const motif = MOTIFS[index];
  if (motif) motif[0](ctx, land, box, horizon, u, pal);
  else { hills(ctx, land.far, box, horizon, u * 1.4, 3, 11 + index); hills(ctx, land.mid, box, horizon, u * 0.6, 5, 23 + index); }
  ctx.fillStyle = land.ground;
  ctx.fillRect(box.l, horizon, w, box.b - horizon);
  // long soft stripes across the ground
  ctx.fillStyle = land.ground2;
  ctx.globalAlpha = 0.35;
  for (let i = 0; i < 4; i++) {
    const y = horizon + (box.b - horizon) * (0.14 + i * 0.25);
    ctx.beginPath(); ctx.ellipse(box.l + w * (0.2 + noise(index * 7 + i) * 0.6), y, w * 0.34, u * 0.1, 0, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (motif?.[1]) motif[1](ctx, land, box, horizon, u, pal);
}
