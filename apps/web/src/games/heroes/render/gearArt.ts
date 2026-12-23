import { TAU, starPath } from '../../kit/canvas';
import type { Ctx } from './art';
import type { Palette } from './palette';

/**
 * The camp's gear (D-197): one thing for each role (a cushion for the guards, jingle bells for the cheerers, a pouch
 * for the tossers, a basket for the helpers, a hat for the tricksters), and each of its five tiers its own picture:
 * dots, stripes, stars, gold, rainbow. Tier 0 is the thing's pale outline: not bought yet. A file apart, with the camp.
 */
type Shape = (ctx: Ctx, r: number) => void;

const cushion: Shape = (ctx, r) => { ctx.roundRect(-0.82 * r, -0.56 * r, 1.64 * r, 1.12 * r, 0.34 * r); };
const bells: Shape = (ctx, r) => { ctx.moveTo(0.04 * r, 0.16 * r); ctx.arc(-0.38 * r, 0.16 * r, 0.42 * r, 0, TAU); ctx.moveTo(0.8 * r, 0.16 * r); ctx.arc(0.38 * r, 0.16 * r, 0.42 * r, 0, TAU); };
const pouch: Shape = (ctx, r) => {
  ctx.moveTo(-0.3 * r, -0.74 * r); ctx.lineTo(0.3 * r, -0.74 * r); ctx.lineTo(0.2 * r, -0.36 * r);
  ctx.bezierCurveTo(0.95 * r, -0.1 * r, 0.9 * r, 0.8 * r, 0, 0.8 * r);
  ctx.bezierCurveTo(-0.9 * r, 0.8 * r, -0.95 * r, -0.1 * r, -0.2 * r, -0.36 * r);
  ctx.closePath();
};
const basket: Shape = (ctx, r) => { ctx.moveTo(-0.8 * r, -0.05 * r); ctx.lineTo(0.8 * r, -0.05 * r); ctx.bezierCurveTo(0.74 * r, 0.9 * r, -0.74 * r, 0.9 * r, -0.8 * r, -0.05 * r); ctx.closePath(); };
const hat: Shape = (ctx, r) => {
  ctx.moveTo(-0.46 * r, 0.42 * r); ctx.lineTo(-0.4 * r, -0.5 * r); ctx.quadraticCurveTo(0, -0.86 * r, 0.4 * r, -0.5 * r); ctx.lineTo(0.46 * r, 0.42 * r); ctx.closePath();
  ctx.moveTo(0.92 * r, 0.46 * r); ctx.ellipse(0, 0.46 * r, 0.92 * r, 0.2 * r, 0, 0, TAU);
};
const SHAPES: readonly Shape[] = [cushion, bells, pouch, basket, hat];

/** A tier's pattern over the thing's face (the thing's own outline clips it). */
function pattern(ctx: Ctx, tier: number, r: number, pal: Palette): void {
  if (tier === 1) {
    ctx.fillStyle = pal.white;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) { const x = ((i % 4) - 1.5) * 0.46 * r + (Math.floor(i / 4) % 2) * 0.23 * r; const y = (Math.floor(i / 4) - 1) * 0.46 * r + 0.1 * r; ctx.moveTo(x + 0.1 * r, y); ctx.arc(x, y, 0.1 * r, 0, TAU); }
    ctx.fill();
  } else if (tier === 2) {
    ctx.fillStyle = pal.fam[0]!.light;
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo((i * 0.4 - 0.1) * r, -r); ctx.lineTo((i * 0.4 + 0.1) * r, -r); ctx.lineTo((i * 0.4 + 0.5) * r, r); ctx.lineTo((i * 0.4 + 0.3) * r, r); ctx.closePath(); ctx.fill(); }
  } else if (tier === 3) {
    ctx.fillStyle = pal.gold.face;
    ctx.beginPath();
    for (const [x, y, k] of [[-0.36, -0.12, 0.2], [0.34, 0.2, 0.22], [0.1, -0.44, 0.14], [-0.3, 0.46, 0.14], [0.5, -0.24, 0.1]] as const) starPath(ctx, x * r, y * r, k * r);
    ctx.fill();
  } else if (tier === 4) {
    ctx.fillStyle = pal.gold.light;
    ctx.beginPath(); ctx.moveTo(-0.7 * r, -r); ctx.lineTo(-0.3 * r, -r); ctx.lineTo(-0.9 * r, r); ctx.lineTo(-1.3 * r, r); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(0.14 * r, -r); ctx.lineTo(-0.46 * r, r); ctx.lineTo(-0.6 * r, r); ctx.closePath(); ctx.fill();
  } else if (tier >= 5) {
    pal.rainbow.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(-r, (-1 + (i * 2) / 6) * r, 2 * r, r / 3 + 1); });
  }
}

/** A role's gear at a tier, about (0, 0) in a square of `size`. */
export function drawGear(ctx: Ctx, slot: number, tier: number, size: number, pal: Palette): void {
  const r = size * 0.44;
  const shape = SHAPES[slot] ?? cushion;
  const none = tier <= 0;
  const tone = none ? pal.sulk.grey : tier === 1 ? pal.fam[1]! : tier === 2 ? pal.fam[0]! : tier === 3 ? pal.fam[3]! : pal.gold;
  ctx.save();
  if (none) ctx.globalAlpha = 0.45;
  // the things that stand behind the face
  if (slot === 3) { ctx.strokeStyle = none ? tone.edge : pal.wood.face; ctx.lineWidth = Math.max(2, 0.12 * r); ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, -0.05 * r, 0.62 * r, Math.PI, TAU); ctx.stroke(); }
  if (slot === 1) { ctx.strokeStyle = none ? tone.edge : pal.wood.face; ctx.lineWidth = Math.max(2, 0.1 * r); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-0.38 * r, -0.2 * r); ctx.lineTo(0, -0.66 * r); ctx.lineTo(0.38 * r, -0.2 * r); ctx.stroke(); }
  // its lip, then its face with the tier's pattern
  ctx.fillStyle = tone.edge;
  ctx.beginPath(); ctx.save(); ctx.translate(0, 0.08 * r); shape(ctx, r); ctx.restore(); ctx.fill();
  ctx.save();
  ctx.beginPath(); shape(ctx, r); ctx.clip();
  ctx.fillStyle = none ? tone.light : tone.face;
  ctx.fillRect(-r, -r, 2 * r, 2 * r);
  if (!none) pattern(ctx, tier, r, pal);
  ctx.restore();
  // what is its own whatever the tier
  const trim = none ? tone.edge : pal.wood.face;
  if (slot === 0) { ctx.fillStyle = trim; ctx.beginPath(); ctx.arc(0, 0, 0.1 * r, 0, TAU); ctx.fill(); }
  if (slot === 1) {
    ctx.fillStyle = trim;
    ctx.beginPath(); ctx.arc(-0.38 * r, 0.3 * r, 0.09 * r, 0, TAU); ctx.arc(0.38 * r, 0.3 * r, 0.09 * r, 0, TAU); ctx.fill();
    ctx.fillStyle = none ? tone.edge : pal.fam[0]!.face;
    ctx.beginPath(); ctx.moveTo(0, -0.66 * r); ctx.lineTo(-0.34 * r, -0.92 * r); ctx.lineTo(-0.3 * r, -0.46 * r); ctx.closePath(); ctx.moveTo(0, -0.66 * r); ctx.lineTo(0.34 * r, -0.92 * r); ctx.lineTo(0.3 * r, -0.46 * r); ctx.closePath(); ctx.fill();
  }
  if (slot === 2) { ctx.strokeStyle = trim; ctx.lineWidth = Math.max(2, 0.12 * r); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-0.3 * r, -0.4 * r); ctx.lineTo(0.3 * r, -0.4 * r); ctx.stroke(); }
  if (slot === 3) { ctx.strokeStyle = trim; ctx.lineWidth = Math.max(1.5, 0.07 * r); ctx.beginPath(); ctx.moveTo(-0.76 * r, 0.12 * r); ctx.lineTo(0.76 * r, 0.12 * r); ctx.moveTo(-0.62 * r, 0.36 * r); ctx.lineTo(0.62 * r, 0.36 * r); ctx.stroke(); }
  if (slot === 4) { ctx.fillStyle = trim; ctx.fillRect(-0.45 * r, 0.12 * r, 0.9 * r, 0.16 * r); }
  ctx.restore();
}
