import { TAU, noise } from '../../kit/canvas';
import { rgb } from '../../kit/palette';
import type { Rock } from '../engine/types';
import type { Palette } from './palette';

/** What is played with, flat: the rocks, the burr and the rocket itself. Each keeps to the box or the round the engine knocks against. */

type G = CanvasRenderingContext2D;

/** One rock on the canvas: its box in pixels (a rooted one runs on past the screen or into the ground) and where it is rooted. */
export interface RockBox { id: number; x: number; y: number; w: number; h: number; root: Rock['rooted'] }

/** The rocks' faces, light and shaded sides, courses, stones and moss; every pass is one path over all of them. */
export function drawRocks(ctx: G, cell: number, pal: Palette, boxes: readonly RockBox[], n: number, round: number, extra: () => void) {
  const R = round * cell;
  const corners = (b: RockBox): [number, number, number, number] => (b.root === 'floor' ? [R, R, 0, 0] : b.root === 'roof' ? [0, 0, R, R] : [R, R, R, R]);
  // all in one shape, so none shows a seam (D-142)
  ctx.fillStyle = pal.rock;
  ctx.beginPath();
  for (let i = 0; i < n; i++) { const b = boxes[i]!; ctx.roundRect(b.x, b.y, b.w, b.h, corners(b)); }
  extra();
  ctx.fill();

  // the side towards the sun, and the one away from it: a strip whose inner edge steps in and out like broken stone
  for (let side = 0; side < 2; side++) {
    ctx.fillStyle = side ? pal.rockShade : pal.rockLight;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const b = boxes[i]!;
      const s = side ? -1 : 1; const edge = side ? b.x + b.w : b.x;
      const top = b.y + (b.root === 'roof' ? 0 : R * 0.95); const foot = b.y + b.h - (b.root === 'floor' ? 0 : R * 0.95);
      if (foot - top < 2) continue;
      const wide = Math.min(b.w * 0.26, cell * (side ? 0.36 : 0.2));
      ctx.moveTo(edge, top);
      const step = cell * 0.62;
      // counted from the end that stays put, so the steps never crawl while the picture scrolls
      let j = 0;
      for (let y = top; y < foot; y += step, j++) {
        const inset = wide * (0.55 + noise(b.id * 31 + j * 3 + side) * 0.6);
        ctx.lineTo(edge + s * inset, y);
        ctx.lineTo(edge + s * inset, Math.min(foot, y + step * 0.86));
      }
      ctx.lineTo(edge, foot);
      ctx.closePath();
    }
    ctx.fill();
  }

  // cracks between the courses, and a few stones that stand out
  ctx.strokeStyle = pal.rockCrack;
  ctx.lineWidth = Math.max(1.2, cell * 0.045);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const b = boxes[i]!;
    for (let j = 0; ; j++) {
      const d = cell * (0.85 + j * 1.05 + noise(b.id * 13 + j) * 0.35);
      if (d > b.h - cell * 0.4) break;
      const y = b.root === 'roof' ? b.y + b.h - d : b.y + d;
      const from = b.x + b.w * (noise(b.id * 7 + j) < 0.5 ? 0.06 : 0.44); const long = b.w * (0.3 + noise(b.id * 5 + j) * 0.2);
      ctx.moveTo(from, y); ctx.lineTo(from + long * 0.45, y + cell * 0.06); ctx.lineTo(from + long * 0.62, y - cell * 0.05); ctx.lineTo(from + long, y);
    }
  }
  ctx.stroke();
  ctx.fillStyle = pal.rockSpot;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const b = boxes[i]!;
    for (let j = 0; ; j++) {
      const d = cell * (0.55 + j * 1.05 + noise(b.id * 17 + j) * 0.3);
      if (d > b.h - cell * 0.35) break;
      if (noise(b.id * 23 + j) < 0.3) continue;
      const y = b.root === 'roof' ? b.y + b.h - d : b.y + d;
      const w = cell * (0.17 + noise(b.id * 3 + j) * 0.16);
      ctx.roundRect(b.x + b.w * (0.26 + noise(b.id * 11 + j) * 0.3), y, w, cell * 0.11, cell * 0.055);
    }
  }
  ctx.fill();

  // moss: a cushion on what has a top, its foot hanging in rounds; threads under what hangs from the roof
  const lip = cell * 0.07;
  ctx.strokeStyle = pal.mossShade;
  ctx.lineWidth = Math.max(1.5, cell * 0.06);
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const b = boxes[i]!;
    if (b.root === 'floor') continue;
    const y = b.y + b.h;
    for (let j = 0; j < 3; j++) {
      const x = b.x + b.w * (0.24 + j * 0.26 + noise(b.id * 19 + j) * 0.08);
      ctx.moveTo(x, y - 1); ctx.lineTo(x, y + cell * (0.07 + noise(b.id * 29 + j) * 0.12));
    }
  }
  ctx.stroke();
  for (let pass = 0; pass < 2; pass++) {
    ctx.fillStyle = pass ? pal.moss : pal.mossShade;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const b = boxes[i]!;
      if (b.root === 'roof') continue;
      const x0 = b.x - lip; const w = b.w + lip * 2; const y = b.y - cell * 0.05;
      const teeth = Math.max(3, Math.round(w / (cell * 0.3)));
      const deep = pass ? 0 : cell * 0.07;
      ctx.moveTo(x0, y + cell * 0.24 + deep);
      ctx.lineTo(x0, y + R * 0.8);
      ctx.quadraticCurveTo(x0, y, x0 + R, y);
      ctx.lineTo(x0 + w - R, y);
      ctx.quadraticCurveTo(x0 + w, y, x0 + w, y + R * 0.8);
      ctx.lineTo(x0 + w, y + cell * 0.24 + deep);
      for (let j = teeth; j > 0; j--) {
        const a = x0 + (w * j) / teeth; const c = x0 + (w * (j - 1)) / teeth;
        const hang = y + deep + cell * (0.3 + noise(b.id * 37 + j) * 0.26);
        ctx.bezierCurveTo(a, hang, c, hang, c, y + cell * 0.24 + deep);
      }
      ctx.closePath();
    }
    ctx.fill();
  }
  // light along the cushion's top
  ctx.strokeStyle = pal.mossLight;
  ctx.lineWidth = Math.max(1.5, cell * 0.06);
  ctx.beginPath();
  for (let i = 0; i < n; i++) { const b = boxes[i]!; if (b.root !== 'roof') { ctx.moveTo(b.x + R * 0.9, b.y + cell * 0.02); ctx.lineTo(b.x + b.w * 0.62, b.y + cell * 0.02); } }
  ctx.stroke();
}

/** A thistle burr of radius `u` at the origin: two rings of spikes that turn against each other, a round face and eyes that follow (`lx`, `ly`: −1 to 1). */
export function drawBurr(ctx: G, u: number, pal: Palette, turn: number, lx: number, ly: number, blink: number, pleased: boolean) {
  for (let ring = 0; ring < 2; ring++) {
    ctx.fillStyle = ring ? pal.burrSpike : pal.burrDeep;
    ctx.beginPath();
    const spikes = 11;
    for (let i = 0; i < spikes; i++) {
      const a = (ring ? turn : -turn * 0.7 + 0.3) + (i / spikes) * TAU;
      const out = u * (ring ? 1.08 : 1.17); const half = 0.2;
      // each spike hooks a little to one side, as a burr's do
      ctx.moveTo(Math.cos(a - half) * u * 0.7, Math.sin(a - half) * u * 0.7);
      ctx.quadraticCurveTo(Math.cos(a - 0.05) * u * 0.95, Math.sin(a - 0.05) * u * 0.95, Math.cos(a + 0.07) * out, Math.sin(a + 0.07) * out);
      ctx.quadraticCurveTo(Math.cos(a + 0.1) * u * 0.9, Math.sin(a + 0.1) * u * 0.9, Math.cos(a + half) * u * 0.7, Math.sin(a + half) * u * 0.7);
      ctx.closePath();
    }
    ctx.fill();
  }
  ctx.fillStyle = pal.burr;
  ctx.beginPath(); ctx.arc(0, 0, u * 0.78, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.burrLight;
  ctx.beginPath(); ctx.ellipse(-u * 0.24, -u * 0.5, u * 0.27, u * 0.12, -0.45, 0, TAU); ctx.fill();
  const open = Math.max(0.1, 1 - blink);
  ctx.fillStyle = pal.eyeWhite;
  ctx.beginPath();
  for (let side = -1; side <= 1; side += 2) { ctx.moveTo(side * u * 0.27 + u * 0.21, u * 0.02); ctx.ellipse(side * u * 0.27, u * 0.02, u * 0.21, u * 0.23 * open, 0, 0, TAU); }
  ctx.fill();
  if (blink < 0.5) {
    ctx.fillStyle = pal.pupil;
    ctx.beginPath();
    for (let side = -1; side <= 1; side += 2) { const x = side * u * 0.27 + lx * u * 0.08; const y = u * 0.03 + ly * u * 0.08; ctx.moveTo(x + u * 0.11, y); ctx.arc(x, y, u * 0.11, 0, TAU); }
    ctx.fill();
  }
  ctx.strokeStyle = pal.burrDeep;
  ctx.lineWidth = Math.max(1.5, u * 0.13);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-u * 0.5, -u * 0.34); ctx.lineTo(-u * 0.12, -u * 0.18);
  ctx.moveTo(u * 0.5, -u * 0.34); ctx.lineTo(u * 0.12, -u * 0.18);
  ctx.stroke();
  ctx.lineWidth = Math.max(1.2, u * 0.09);
  ctx.beginPath();
  if (pleased) { ctx.moveTo(-u * 0.2, u * 0.38); ctx.quadraticCurveTo(0, u * 0.58, u * 0.2, u * 0.38); } else { ctx.moveTo(-u * 0.18, u * 0.48); ctx.quadraticCurveTo(0, u * 0.33, u * 0.18, u * 0.48); }
  ctx.stroke();
}

export interface RocketLook {
  left: boolean;
  right: boolean;
  /** The flames' length (about 1). */
  flick: number;
  /** How far the ears lean (radians). */
  lean: number;
  mood: 'calm' | 'wow' | 'glad' | 'dizzy';
  blink: number;
  /** Where he looks: −1 to 1. */
  lx: number;
}

/**
 * The rocket, upright at the origin, `u` pixels to a cell: two thruster pods on fins with their flames, the body with
 * a light side, a band and a round window Țup looks out of, and his ears out of the nose, as they are out of his
 * car's roof.
 */
export function drawRocket(ctx: G, u: number, pal: Palette, look: Readonly<RocketLook>, stripe?: string) {
  // flames: orange, gold and a white heart, each shorter than the one before
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i === 0 ? pal.flame : i === 1 ? pal.flameCore : pal.white;
    ctx.beginPath();
    const w = u * (i === 0 ? 0.115 : i === 1 ? 0.075 : 0.036);
    const len = u * look.flick * (i === 0 ? 0.56 : i === 1 ? 0.36 : 0.17);
    for (let side = -1; side <= 1; side += 2) {
      if (side < 0 ? !look.left : !look.right) continue;
      const x = side * 0.34 * u; const y = 0.41 * u;
      ctx.moveTo(x - w * 0.8, y);
      ctx.bezierCurveTo(x - w * 1.35, y + len * 0.4, x - w * 0.5, y + len * 0.65, x, y + len);
      ctx.bezierCurveTo(x + w * 0.5, y + len * 0.65, x + w * 1.35, y + len * 0.4, x + w * 0.8, y);
      ctx.closePath();
    }
    ctx.fill();
  }

  // the ears, behind the body
  for (let side = -1; side <= 1; side += 2) {
    ctx.save();
    ctx.translate(side * 0.095 * u, -0.42 * u);
    ctx.rotate(side * 0.2 + look.lean * (side < 0 ? 1.1 : 1));
    ctx.fillStyle = pal.ear;
    ctx.beginPath(); ctx.ellipse(0, -0.21 * u, 0.08 * u, 0.27 * u, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.earInner;
    ctx.beginPath(); ctx.ellipse(0, -0.21 * u, 0.038 * u, 0.175 * u, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }

  // the nozzles, the fins that hold the pods, the pods, and a light on each
  ctx.fillStyle = pal.nozzle;
  ctx.beginPath();
  for (let side = -1; side <= 1; side += 2) { const x = side * 0.34 * u; ctx.moveTo(x - 0.075 * u, 0.32 * u); ctx.lineTo(x + 0.075 * u, 0.32 * u); ctx.lineTo(x + 0.115 * u, 0.45 * u); ctx.lineTo(x - 0.115 * u, 0.45 * u); ctx.closePath(); }
  ctx.roundRect(-0.13 * u, 0.36 * u, 0.26 * u, 0.12 * u, 0.04 * u);
  ctx.fill();
  ctx.fillStyle = pal.pod;
  ctx.beginPath();
  for (let side = -1; side <= 1; side += 2) {
    ctx.moveTo(side * 0.2 * u, -0.12 * u); ctx.quadraticCurveTo(side * 0.34 * u, -0.1 * u, side * 0.42 * u, 0.1 * u); ctx.lineTo(side * 0.2 * u, 0.32 * u); ctx.closePath();
    ctx.roundRect(side * 0.34 * u - 0.13 * u, 0.02 * u, 0.26 * u, 0.35 * u, [0.13 * u, 0.13 * u, 0.06 * u, 0.06 * u]);
  }
  ctx.fill();
  ctx.fillStyle = pal.podLight;
  ctx.beginPath();
  for (let side = -1; side <= 1; side += 2) ctx.roundRect(side * 0.34 * u - 0.085 * u, 0.1 * u, 0.05 * u, 0.16 * u, 0.025 * u);
  ctx.fill();

  // the body: a rounded nose, straight sides, a rounded base; its far side darker, a light down the near one
  const body = () => {
    ctx.moveTo(-0.27 * u, 0.28 * u);
    ctx.lineTo(-0.27 * u, -0.13 * u);
    ctx.bezierCurveTo(-0.27 * u, -0.4 * u, -0.12 * u, -0.55 * u, 0, -0.55 * u);
    ctx.bezierCurveTo(0.12 * u, -0.55 * u, 0.27 * u, -0.4 * u, 0.27 * u, -0.13 * u);
    ctx.lineTo(0.27 * u, 0.28 * u);
    ctx.quadraticCurveTo(0.27 * u, 0.42 * u, 0.13 * u, 0.42 * u);
    ctx.lineTo(-0.13 * u, 0.42 * u);
    ctx.quadraticCurveTo(-0.27 * u, 0.42 * u, -0.27 * u, 0.28 * u);
    ctx.closePath();
  };
  ctx.fillStyle = rgb(pal.rocket);
  ctx.beginPath(); body(); ctx.fill();
  ctx.fillStyle = pal.rocketShade;
  ctx.beginPath();
  ctx.moveTo(0.27 * u, -0.13 * u); ctx.lineTo(0.27 * u, 0.28 * u); ctx.quadraticCurveTo(0.27 * u, 0.42 * u, 0.13 * u, 0.42 * u); ctx.lineTo(0.08 * u, 0.42 * u);
  ctx.quadraticCurveTo(0.2 * u, 0.3 * u, 0.19 * u, 0); ctx.quadraticCurveTo(0.19 * u, -0.32 * u, 0.06 * u, -0.54 * u); ctx.bezierCurveTo(0.17 * u, -0.5 * u, 0.27 * u, -0.36 * u, 0.27 * u, -0.13 * u);
  ctx.closePath(); ctx.fill();
  // the band under the window; where two play, a broad one of the child's own colour
  ctx.fillStyle = pal.white;
  ctx.beginPath(); ctx.roundRect(-0.27 * u, (stripe ? 0.14 : 0.2) * u, 0.54 * u, (stripe ? 0.2 : 0.075) * u, 0.01 * u); ctx.fill();
  if (stripe) { ctx.fillStyle = stripe; ctx.beginPath(); ctx.rect(-0.27 * u, 0.17 * u, 0.54 * u, 0.14 * u); ctx.fill(); }
  ctx.strokeStyle = pal.rocketLight;
  ctx.lineCap = 'round';
  ctx.lineWidth = 0.05 * u;
  ctx.beginPath(); ctx.moveTo(-0.15 * u, -0.4 * u); ctx.quadraticCurveTo(-0.21 * u, -0.3 * u, -0.215 * u, -0.17 * u); ctx.stroke();

  // the window in its rim, and who looks out of it
  ctx.fillStyle = pal.pod;
  ctx.beginPath(); ctx.arc(0, -0.09 * u, 0.215 * u, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.glass;
  ctx.beginPath(); ctx.arc(0, -0.09 * u, 0.175 * u, 0, TAU); ctx.fill();
  const fx = look.lx * 0.02 * u; const fy = -0.07 * u;
  ctx.fillStyle = pal.ear;
  ctx.beginPath(); ctx.ellipse(fx, fy, 0.14 * u, 0.13 * u, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.cheek;
  ctx.beginPath();
  for (let side = -1; side <= 1; side += 2) { ctx.moveTo(fx + side * 0.09 * u + 0.026 * u, fy + 0.04 * u); ctx.ellipse(fx + side * 0.09 * u, fy + 0.04 * u, 0.026 * u, 0.018 * u, 0, 0, TAU); }
  ctx.fill();
  ctx.fillStyle = ctx.strokeStyle = pal.pupil;
  ctx.lineWidth = Math.max(1, 0.024 * u);
  ctx.beginPath();
  for (let side = -1; side <= 1; side += 2) {
    const x = fx + side * 0.055 * u + look.lx * 0.015 * u; const y = fy - 0.02 * u; const e = 0.026 * u;
    if (look.mood === 'glad') { ctx.moveTo(x - e, y + e * 0.4); ctx.quadraticCurveTo(x, y - e * 1.4, x + e, y + e * 0.4); }
    else if (look.mood === 'dizzy') { ctx.moveTo(x - e, y - e); ctx.lineTo(x + e, y + e); ctx.moveTo(x + e, y - e); ctx.lineTo(x - e, y + e); }
    else { const tall = e * Math.max(0.12, 1 - look.blink) * (look.mood === 'wow' ? 1.3 : 1); ctx.moveTo(x + e * 0.85, y); ctx.ellipse(x, y, e * 0.85, tall, 0, 0, TAU); }
  }
  if (look.mood === 'glad' || look.mood === 'dizzy') ctx.stroke(); else ctx.fill();
  ctx.beginPath();
  if (look.mood === 'wow') { ctx.ellipse(fx, fy + 0.055 * u, 0.02 * u, 0.028 * u, 0, 0, TAU); ctx.fill(); }
  else { ctx.moveTo(fx - 0.032 * u, fy + 0.04 * u); ctx.quadraticCurveTo(fx, fy + (look.mood === 'dizzy' ? 0.02 : 0.085) * u, fx + 0.032 * u, fy + 0.04 * u); ctx.stroke(); }
  // a glint on the glass
  ctx.strokeStyle = pal.white;
  ctx.globalAlpha *= 0.75;
  ctx.lineWidth = 0.028 * u;
  ctx.beginPath(); ctx.arc(0, -0.09 * u, 0.145 * u, Math.PI * 1.08, Math.PI * 1.36); ctx.stroke();
}

/**
 * Another child's rocket as it is seen faintly, upright at the origin: ears, pods and body, with Țup in the open window; no
 * flames, light or glass, so it is a drawing in the sky.
 */
export function drawOtherRocket(ctx: G, u: number) {
  const body = (m: number) => {
    const [w, a, b] = [(0.27 + m) * u, (-0.55 - m) * u, (0.42 + m) * u];
    ctx.moveTo(-w, 0.28 * u); ctx.lineTo(-w, -0.13 * u); ctx.bezierCurveTo(-w, -0.4 * u, -0.12 * u, a, 0, a); ctx.bezierCurveTo(0.12 * u, a, w, -0.4 * u, w, -0.13 * u);
    ctx.lineTo(w, 0.28 * u); ctx.quadraticCurveTo(w, b, 0.13 * u, b); ctx.lineTo(-0.13 * u, b); ctx.quadraticCurveTo(-w, b, -w, 0.28 * u); ctx.closePath();
  };
  ctx.beginPath();
  for (let side = -1; side <= 1; side += 2) {
    ctx.save(); ctx.translate(side * 0.095 * u, -0.42 * u); ctx.rotate(side * 0.2); ctx.moveTo(0.08 * u, -0.21 * u); ctx.ellipse(0, -0.21 * u, 0.08 * u, 0.27 * u, 0, 0, TAU); ctx.restore();
    ctx.roundRect(side * 0.36 * u - 0.13 * u, 0.02 * u, 0.26 * u, 0.4 * u, [0.13 * u, 0.13 * u, 0.06 * u, 0.06 * u]);
  }
  ctx.fill();
  // (a clear line between those and the body, so each is seen for itself)
  ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); body(0.045); ctx.fill(); ctx.restore();
  ctx.beginPath(); body(0); ctx.moveTo(0.2 * u, -0.09 * u); ctx.arc(0, -0.09 * u, 0.2 * u, 0, TAU); ctx.fill('evenodd');
  ctx.beginPath(); ctx.arc(0, -0.07 * u, 0.12 * u, 0, TAU); ctx.fill();
}
