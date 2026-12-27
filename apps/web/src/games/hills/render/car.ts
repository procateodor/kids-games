import { TAU } from '../../kit/canvas';
import { rgb } from '../../kit/palette';
import { CAR } from '../engine/game';
import type { Palette } from './palette';

/** A closed shape through `pts`, each corner rounded by its own radius (x, y, r in cells). */
function roundPoly(ctx: CanvasRenderingContext2D, pts: ReadonlyArray<readonly [number, number, number]>, u: number) {
  const n = pts.length;
  const a = pts[n - 1]!;
  const b = pts[0]!;
  ctx.moveTo(((a[0] + b[0]) / 2) * u, ((a[1] + b[1]) / 2) * u);
  for (let i = 0; i < n; i++) {
    const p = pts[i]!;
    const q = pts[(i + 1) % n]!;
    ctx.arcTo(p[0] * u, p[1] * u, ((p[0] + q[0]) / 2) * u, ((p[1] + q[1]) / 2) * u, p[2] * u);
  }
  ctx.closePath();
}

/** The car's body and cabin as one shape, its light side, and its window, in cells about its middle. */
const BODY: ReadonlyArray<readonly [number, number, number]> = [
  [-0.95, 0.28, 0.12], [-0.95, -0.16, 0.16], [-0.68, -0.2, 0.06], [-0.52, -0.66, 0.18],
  [0.24, -0.66, 0.22], [0.58, -0.2, 0.08], [0.95, -0.1, 0.14], [0.95, 0.28, 0.12],
];
const GLASS: ReadonlyArray<readonly [number, number, number]> = [[-0.55, -0.17, 0.06], [-0.44, -0.58, 0.1], [0.19, -0.58, 0.12], [0.47, -0.17, 0.05]];

export interface CarLook {
  /** How far his ears stream back, and how far they are lifted by a fall (radians each). */
  lean: number;
  lift: number;
  mood: 'calm' | 'wow' | 'glad' | 'dizzy';
  /** 0 open, 1 shut. */
  blink: number;
  /** The brake lamps are lit. */
  braking: boolean;
}

/**
 * The car's body, level at the origin and facing right, `u` pixels to a cell: Țup's ears out of the roof (as they are
 * out of his car on the Highway), the body and cabin as one lime shape over dark wheel wells, the window with him at
 * the wheel in it, a bumper at each end and its lamps.
 */
export function drawBody(ctx: CanvasRenderingContext2D, u: number, pal: Palette, look: Readonly<CarLook>) {
  // the ears, behind the roof
  for (let side = 0; side < 2; side++) {
    ctx.save();
    ctx.translate((-0.24 + side * 0.17) * u, -0.58 * u);
    ctx.rotate(-0.14 + side * 0.26 + look.lean * (side ? 1 : 1.15) - look.lift * (side ? -0.25 : 0.4));
    ctx.fillStyle = pal.ear;
    ctx.beginPath(); ctx.ellipse(0, -0.25 * u, 0.088 * u, 0.31 * u, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.earInner;
    ctx.beginPath(); ctx.ellipse(0, -0.25 * u, 0.042 * u, 0.2 * u, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // bumpers
  ctx.fillStyle = pal.wheel;
  ctx.beginPath(); ctx.roundRect(-1.01 * u, 0.1 * u, 0.2 * u, 0.13 * u, 0.06 * u); ctx.roundRect(0.81 * u, 0.1 * u, 0.2 * u, 0.13 * u, 0.06 * u); ctx.fill();
  ctx.fillStyle = rgb(pal.car);
  ctx.beginPath(); roundPoly(ctx, BODY, u); ctx.fill();
  // light along the roof and the bonnet
  ctx.strokeStyle = pal.carLight;
  ctx.lineCap = 'round';
  ctx.lineWidth = 0.055 * u;
  ctx.beginPath(); ctx.moveTo(-0.32 * u, -0.61 * u); ctx.lineTo(0.08 * u, -0.61 * u); ctx.moveTo(0.66 * u, -0.12 * u); ctx.lineTo(0.8 * u, -0.09 * u); ctx.stroke();
  // the sill: a darker band along the foot of the body, the wells the wheels sit in, and the door's line
  ctx.fillStyle = pal.carShade;
  ctx.beginPath();
  ctx.roundRect(-0.95 * u, 0.14 * u, 1.9 * u, 0.14 * u, [0, 0, 0.12 * u, 0.12 * u]);
  for (let side = -1; side <= 1; side += 2) { ctx.moveTo((side * CAR.wheelX + 0.42) * u, 0.28 * u); ctx.arc(side * CAR.wheelX * u, 0.28 * u, 0.42 * u, 0, Math.PI, true); ctx.closePath(); }
  ctx.roundRect(-0.06 * u, -0.02 * u, 0.17 * u, 0.045 * u, 0.022 * u);
  ctx.fill();
  ctx.fillStyle = pal.glass;
  ctx.beginPath(); roundPoly(ctx, GLASS, u); ctx.fill();
  ctx.save();
  ctx.clip();
  // who drives: his face, looking ahead, and his paw on the wheel
  const fx = -0.13 * u; const fy = -0.31 * u;
  ctx.fillStyle = pal.ear;
  ctx.beginPath(); ctx.ellipse(fx, fy, 0.21 * u, 0.2 * u, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.cheek;
  ctx.beginPath(); ctx.ellipse(fx - 0.01 * u, fy + 0.075 * u, 0.045 * u, 0.032 * u, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#e8739a';
  ctx.beginPath(); ctx.arc(fx + 0.195 * u, fy - 0.005 * u, 0.028 * u, 0, TAU); ctx.fill();
  ctx.strokeStyle = pal.pupil;
  ctx.fillStyle = pal.pupil;
  ctx.lineWidth = Math.max(1, 0.032 * u);
  const ex = fx + 0.075 * u; const ey = fy - 0.045 * u;
  ctx.beginPath();
  if (look.mood === 'glad') { ctx.moveTo(ex - 0.04 * u, ey + 0.015 * u); ctx.quadraticCurveTo(ex, ey - 0.055 * u, ex + 0.04 * u, ey + 0.015 * u); ctx.stroke(); }
  else if (look.mood === 'dizzy') { ctx.moveTo(ex - 0.035 * u, ey - 0.035 * u); ctx.lineTo(ex + 0.035 * u, ey + 0.035 * u); ctx.moveTo(ex + 0.035 * u, ey - 0.035 * u); ctx.lineTo(ex - 0.035 * u, ey + 0.035 * u); ctx.stroke(); }
  else { ctx.ellipse(ex, ey, 0.032 * u, 0.042 * u * Math.max(0.15, 1 - look.blink) * (look.mood === 'wow' ? 1.25 : 1), 0, 0, TAU); ctx.fill(); }
  ctx.beginPath();
  if (look.mood === 'wow') { ctx.ellipse(fx + 0.11 * u, fy + 0.09 * u, 0.034 * u, 0.046 * u, 0, 0, TAU); ctx.fill(); }
  else { ctx.moveTo(fx + 0.06 * u, fy + 0.075 * u); ctx.quadraticCurveTo(fx + 0.11 * u, fy + (look.mood === 'dizzy' ? 0.05 : 0.125) * u, fx + 0.165 * u, fy + 0.06 * u); ctx.stroke(); }
  ctx.strokeStyle = pal.hub;
  ctx.lineWidth = 0.045 * u;
  ctx.beginPath(); ctx.moveTo(0.19 * u, -0.33 * u); ctx.lineTo(0.27 * u, -0.16 * u); ctx.stroke();
  ctx.fillStyle = pal.ear;
  ctx.beginPath(); ctx.arc(0.19 * u, -0.24 * u, 0.055 * u, 0, TAU); ctx.fill();
  ctx.restore();
  // lamps
  ctx.fillStyle = pal.lamp;
  ctx.beginPath(); ctx.roundRect(0.82 * u, -0.06 * u, 0.13 * u, 0.14 * u, [0.04 * u, 0.06 * u, 0.06 * u, 0.04 * u]); ctx.fill();
  ctx.fillStyle = pal.tail;
  const lit = look.braking ? 0.025 : 0;
  ctx.beginPath(); ctx.roundRect((-0.95 - lit) * u, (-0.08 - lit) * u, (0.08 + lit) * u, (0.15 + lit * 2) * u, [0.05 * u, 0.03 * u, 0.03 * u, 0.05 * u]); ctx.fill();
}

/** Where two play at once: a stripe of the child's own colour along the car's side, for both cars are alike. */
export function drawStripe(ctx: CanvasRenderingContext2D, u: number, ink: { face: string; edge: string }) {
  ctx.beginPath(); ctx.roundRect(-0.86 * u, -0.05 * u, 1.62 * u, 0.15 * u, 0.06 * u);
  ctx.fillStyle = ink.face; ctx.fill();
  ctx.lineWidth = Math.max(1, 0.025 * u); ctx.strokeStyle = ink.edge; ctx.stroke();
}

/** The other child's car as it is seen faintly (kit/duel.ts): the body with its ears, its window and its hubs left open; `floats`: under its balloons. */
export function drawOtherCar(ctx: CanvasRenderingContext2D, u: number, tilt: number, floats: boolean) {
  ctx.fillStyle = ctx.strokeStyle = '#000';
  if (floats) {
    ctx.lineWidth = 0.05 * u;
    for (const [x, y] of [[-0.62, -1.75], [0.62, -1.75], [0, -2.15]] as const) {
      ctx.beginPath(); ctx.moveTo(0, -0.5 * u); ctx.lineTo(x * u, (y + 0.5) * u); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x * u, y * u, 0.46 * u, 0.55 * u, 0, 0, TAU); ctx.fill();
    }
  }
  ctx.rotate(tilt);
  const wheels = (r: number) => { ctx.beginPath(); for (const x of [-CAR.wheelX, CAR.wheelX]) { ctx.moveTo((x + r) * u, 0.43 * u); ctx.arc(x * u, 0.43 * u, r * u, 0, TAU); } ctx.fill(); };
  for (const [x, turn] of [[-0.24, -0.4], [-0.07, -0.1]] as const) {
    ctx.beginPath(); ctx.ellipse((x + Math.sin(turn) * 0.25) * u, (-0.58 - Math.cos(turn) * 0.25) * u, 0.09 * u, 0.31 * u, turn, 0, TAU); ctx.fill();
  }
  ctx.beginPath(); roundPoly(ctx, BODY, u); ctx.fill();
  wheels(CAR.wheelR);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath(); roundPoly(ctx, GLASS, u); ctx.fill();
  wheels(CAR.wheelR * 0.45);
}

/** A wheel: a dark tyre with a tread, a pale hub, and three marks that show it turning. */
export function drawWheel(ctx: CanvasRenderingContext2D, x: number, y: number, u: number, pal: Palette, spin: number) {
  const r = CAR.wheelR * u;
  ctx.fillStyle = pal.wheel;
  ctx.beginPath();
  for (let i = 0; i < 22; i++) {
    const a = spin + (i / 22) * TAU; const rr = i % 2 ? r * 0.94 : r * 1.03;
    if (i) ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = pal.hub;
  ctx.beginPath(); ctx.arc(x, y, r * 0.56, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.wheel;
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = spin + (i / 5) * TAU;
    const mx = x + Math.cos(a) * r * 0.35;
    const my = y + Math.sin(a) * r * 0.35;
    ctx.moveTo(mx + r * 0.085, my); ctx.arc(mx, my, r * 0.085, 0, TAU);
  }
  ctx.fill();
  ctx.fillStyle = pal.carShade;
  ctx.beginPath(); ctx.arc(x, y, r * 0.16, 0, TAU); ctx.fill();
}
