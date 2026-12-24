import { TAU } from '../../kit/canvas';
import { CAST_INK, type FriendFace } from '../../kit/cast';
import type { HeroId } from '../engine/types';
import { blob, dot, oval, pair, type Ctx } from './art';

/**
 * The thirteen new woodland heroes (D-197), drawn the way the seven friends are (kit/cast.ts): a few flat round shapes
 * each in colours of their own, no outlines, the cast's eyes and mouth. Each stands about (0, 0), its body a unit `u`
 * to each side, and carries the thing it is known by. A file apart: it comes when the first of them joins.
 */
type F = Readonly<FriendFace>;

/** The eyes and the mouth of a new hero, the way the cast's are drawn: `x` half the gap between the eyes, `y` their height, `r` their size. */
function face(ctx: Ctx, u: number, f: Readonly<FriendFace>, x: number, y: number, r: number, mouthY: number, cheeks = true): void {
  const ex = f.lookX * r * 0.35 * u;
  const ey = f.lookY * r * 0.35 * u;
  const open = Math.max(0.12, 1 - f.blink);
  ctx.fillStyle = CAST_INK;
  ctx.beginPath();
  oval(ctx, -x * u + ex, y * u + ey, r * u, r * u * open);
  oval(ctx, x * u + ex, y * u + ey, r * u, r * u * open);
  ctx.fill();
  if (open > 0.6) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    dot(ctx, -x * u + ex + r * 0.3 * u, y * u + ey - r * 0.3 * u, r * 0.34 * u);
    dot(ctx, x * u + ex + r * 0.3 * u, y * u + ey - r * 0.3 * u, r * 0.34 * u);
    ctx.fill();
  }
  if (cheeks) pair(ctx, '#ff9fc4', (x + r * 1.7) * u, (y + r * 1.9) * u, r * 1.05 * u, r * 0.7 * u);
  const w = r * 1.5 * u;
  ctx.strokeStyle = CAST_INK;
  ctx.lineWidth = Math.max(1.5, r * 0.42 * u);
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (f.mood >= 1.5) { ctx.fillStyle = CAST_INK; oval(ctx, 0, mouthY * u, w * 0.42, w * 0.5); ctx.fill(); return; }
  const bend = (0.35 + 0.65 * Math.max(-1, Math.min(1, f.mood))) * w * 0.8;
  ctx.moveTo(-w, mouthY * u);
  ctx.quadraticCurveTo(0, mouthY * u + bend, w, mouthY * u);
  ctx.stroke();
}
const fill = (ctx: Ctx, color: string): void => { ctx.fillStyle = color; ctx.beginPath(); };
const body = (ctx: Ctx, color: string, u: number, w = 0.88, top = -1, h = 1.95, round = 0.86): void => { fill(ctx, color); ctx.roundRect(-w * u, top * u, 2 * w * u, h * u, round * u); ctx.fill(); };
const line = (ctx: Ctx, color: string, w: number): void => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); };

function zuzu(ctx: Ctx, u: number, f: F, now: number) {
  const flap = Math.sin(now / 90) * 0.12;
  pair(ctx, 'rgb(255 255 255 / 0.85)', 0.86 * u, -0.5 * u, 0.5 * u, 0.3 * u, -0.5 + flap);
  body(ctx, '#ffd23a', u, 0.84, -0.96, 1.9, 0.84);
  fill(ctx, '#5a3d1e');
  ctx.save(); ctx.beginPath(); ctx.roundRect(-0.84 * u, -0.96 * u, 1.68 * u, 1.9 * u, 0.84 * u); ctx.clip();
  ctx.fillRect(-u, 0.22 * u, 2 * u, 0.22 * u); ctx.fillRect(-u, 0.62 * u, 2 * u, 0.2 * u);
  ctx.restore();
  line(ctx, '#5a3d1e', Math.max(1.5, 0.07 * u));
  ctx.moveTo(-0.28 * u, -0.92 * u); ctx.quadraticCurveTo(-0.5 * u, -1.4 * u, -0.2 * u, -1.46 * u);
  ctx.moveTo(0.28 * u, -0.92 * u); ctx.quadraticCurveTo(0.5 * u, -1.4 * u, 0.2 * u, -1.46 * u);
  ctx.stroke();
  face(ctx, u, f, 0.32, -0.36, 0.11, 0);
  // the honey flute
  line(ctx, '#c98a1e', Math.max(2, 0.13 * u)); ctx.moveTo(0.3 * u, 0.02 * u); ctx.lineTo(1.12 * u, -0.22 * u); ctx.stroke();
}

function ghimpi(ctx: Ctx, u: number, f: F) {
  fill(ctx, '#7a5234');
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (1.02 + (i / 8) * 0.96);
    const c = Math.cos(a); const s = Math.sin(a);
    ctx.moveTo((c * 0.8 - s * 0.24) * u, (s * 0.8 + c * 0.24) * u); ctx.lineTo(c * 1.36 * u, s * 1.36 * u); ctx.lineTo((c * 0.8 + s * 0.24) * u, (s * 0.8 - c * 0.24) * u);
  }
  ctx.fill();
  blob(ctx, '#7a5234', 0, -0.05 * u, 1 * u, 0.98 * u);
  pair(ctx, '#e9c9a0', 0.42 * u, 0.98 * u, 0.26 * u, 0.14 * u);
  blob(ctx, '#f3dcbc', 0, 0.16 * u, 0.74 * u, 0.78 * u);
  face(ctx, u, f, 0.3, -0.12, 0.1, 0.34);
  blob(ctx, CAST_INK, 0, 0.12 * u, 0.1 * u, 0.08 * u);
}

function roni(ctx: Ctx, u: number, f: F) {
  // the big tail curls up behind
  fill(ctx, '#d9622b'); oval(ctx, 0.92 * u, -0.2 * u, 0.52 * u, 0.98 * u, 0.3); ctx.fill();
  blob(ctx, '#f0a070', 0.98 * u, -0.34 * u, 0.26 * u, 0.6 * u, 0.3);
  fill(ctx, '#e87a3c');
  ctx.moveTo(-0.62 * u, -0.8 * u); ctx.lineTo(-0.5 * u, -1.42 * u); ctx.lineTo(-0.14 * u, -0.94 * u);
  ctx.moveTo(0.62 * u, -0.8 * u); ctx.lineTo(0.5 * u, -1.42 * u); ctx.lineTo(0.14 * u, -0.94 * u);
  ctx.fill();
  pair(ctx, '#c9541f', 0.4 * u, 0.98 * u, 0.28 * u, 0.15 * u);
  body(ctx, '#e87a3c', u, 0.84);
  blob(ctx, '#fff1dc', 0, 0.42 * u, 0.5 * u, 0.44 * u);
  face(ctx, u, f, 0.31, -0.3, 0.11, 0.08);
  blob(ctx, CAST_INK, 0, -0.1 * u, 0.09 * u, 0.07 * u);
  // confetti
  for (const [x, y, c] of [[-1.1, -0.9, '#ff4b4b'], [-0.9, -1.4, '#1cb0f6'], [-1.3, -0.4, '#ffc800']] as const) { fill(ctx, c); ctx.rect(x * u, y * u, 0.16 * u, 0.16 * u); ctx.fill(); }
}

function tibi(ctx: Ctx, u: number, f: F) {
  // the kite on its string
  line(ctx, '#8d6e63', Math.max(1, 0.04 * u)); ctx.moveTo(0.7 * u, 0.2 * u); ctx.quadraticCurveTo(1.3 * u, -0.5 * u, 0.96 * u, -1.2 * u); ctx.stroke();
  fill(ctx, '#ff4b4b'); ctx.moveTo(0.96 * u, -1.72 * u); ctx.lineTo(1.28 * u, -1.3 * u); ctx.lineTo(0.96 * u, -0.9 * u); ctx.lineTo(0.64 * u, -1.3 * u); ctx.closePath(); ctx.fill();
  fill(ctx, '#ffc800'); ctx.moveTo(0.96 * u, -1.72 * u); ctx.lineTo(1.28 * u, -1.3 * u); ctx.lineTo(0.96 * u, -1.3 * u); ctx.closePath(); ctx.fill();
  pair(ctx, '#f2a7b5', 0.5 * u, 0.96 * u, 0.3 * u, 0.15 * u);
  body(ctx, '#5d5470', u, 0.9, -0.9, 1.85, 0.86);
  pair(ctx, '#f2a7b5', 0.86 * u, 0.3 * u, 0.2 * u, 0.26 * u, 0.3);
  blob(ctx, '#857a9c', 0, 0.1 * u, 0.46 * u, 0.36 * u);
  face(ctx, u, f, 0.3, -0.34, 0.08, 0.3, false);
  blob(ctx, '#ff8fa8', 0, 0, 0.16 * u, 0.12 * u);
}

function lulu(ctx: Ctx, u: number, f: F, now: number) {
  // three balls in the air
  for (let i = 0; i < 3; i++) {
    const a = now / 420 + (i / 3) * TAU;
    blob(ctx, ['#ff4b4b', '#ffc800', '#1cb0f6'][i]!, Math.cos(a) * 0.62 * u, (-1.5 + Math.sin(a) * 0.16) * u, 0.15 * u, 0.15 * u);
  }
  pair(ctx, '#6b4a33', 0.62 * u, -0.86 * u, 0.2 * u, 0.2 * u);
  pair(ctx, '#6b4a33', 0.42 * u, 0.98 * u, 0.3 * u, 0.15 * u);
  body(ctx, '#8a5f40', u, 0.82, -1, 1.95, 0.8);
  blob(ctx, '#f0dcc0', 0, 0.5 * u, 0.48 * u, 0.4 * u);
  blob(ctx, '#f0dcc0', 0, -0.14 * u, 0.5 * u, 0.36 * u);
  face(ctx, u, f, 0.3, -0.42, 0.1, 0);
  blob(ctx, CAST_INK, 0, -0.2 * u, 0.12 * u, 0.08 * u);
  pair(ctx, '#8a5f40', 0.9 * u, -0.2 * u, 0.16 * u, 0.34 * u, -0.5);
}

function ula(ctx: Ctx, u: number, f: F) {
  fill(ctx, '#6f5a8f');
  ctx.moveTo(-0.8 * u, -0.6 * u); ctx.lineTo(-0.66 * u, -1.36 * u); ctx.lineTo(-0.2 * u, -0.92 * u);
  ctx.moveTo(0.8 * u, -0.6 * u); ctx.lineTo(0.66 * u, -1.36 * u); ctx.lineTo(0.2 * u, -0.92 * u);
  ctx.fill();
  pair(ctx, '#e8a33d', 0.34 * u, 0.98 * u, 0.22 * u, 0.12 * u);
  body(ctx, '#7d68a0', u, 0.9, -1, 1.95, 0.88);
  pair(ctx, '#5f4c7d', 0.84 * u, 0.2 * u, 0.2 * u, 0.56 * u, 0.12);
  blob(ctx, '#d9cdea', 0, 0.46 * u, 0.5 * u, 0.42 * u);
  pair(ctx, '#ffffff', 0.36 * u, -0.34 * u, 0.34 * u, 0.34 * u);
  const open = Math.max(0.12, 1 - f.blink);
  fill(ctx, CAST_INK);
  oval(ctx, (-0.36 + f.lookX * 0.08) * u, (-0.34 + f.lookY * 0.08) * u, 0.16 * u, 0.16 * u * open);
  oval(ctx, (0.36 + f.lookX * 0.08) * u, (-0.34 + f.lookY * 0.08) * u, 0.16 * u, 0.16 * u * open);
  ctx.fill();
  fill(ctx, '#e8a33d'); ctx.moveTo(-0.12 * u, -0.08 * u); ctx.lineTo(0.12 * u, -0.08 * u); ctx.lineTo(0, 0.14 * u); ctx.closePath(); ctx.fill();
  if (f.mood > 0.5) pair(ctx, '#ff9fc4', 0.6 * u, 0.06 * u, 0.12 * u, 0.08 * u);
}

function libi(ctx: Ctx, u: number, f: F, now: number) {
  const flap = Math.sin(now / 70) * 0.1;
  pair(ctx, 'rgb(190 240 255 / 0.85)', 0.9 * u, -0.36 * u, 0.62 * u, 0.2 * u, -0.3 + flap);
  pair(ctx, 'rgb(190 240 255 / 0.7)', 0.86 * u, 0.1 * u, 0.5 * u, 0.17 * u, 0.25 - flap);
  // the long tail in rings
  for (let i = 0; i < 4; i++) blob(ctx, i % 2 ? '#1fa8a0' : '#27c4b8', 0, (0.34 + i * 0.22) * u, (0.26 - i * 0.03) * u, 0.16 * u);
  blob(ctx, '#27c4b8', 0, -0.2 * u, 0.46 * u, 0.5 * u);
  blob(ctx, '#27c4b8', 0, -0.72 * u, 0.56 * u, 0.46 * u);
  pair(ctx, '#ffffff', 0.34 * u, -0.78 * u, 0.26 * u, 0.26 * u);
  const open = Math.max(0.12, 1 - f.blink);
  fill(ctx, CAST_INK);
  oval(ctx, (-0.34 + f.lookX * 0.06) * u, -0.78 * u, 0.13 * u, 0.13 * u * open); oval(ctx, (0.34 + f.lookX * 0.06) * u, -0.78 * u, 0.13 * u, 0.13 * u * open);
  ctx.fill();
  line(ctx, CAST_INK, Math.max(1.5, 0.05 * u));
  const bend = (0.35 + 0.65 * Math.max(-1, Math.min(1, f.mood))) * 0.14 * u;
  ctx.moveTo(-0.14 * u, -0.46 * u); ctx.quadraticCurveTo(0, -0.46 * u + bend, 0.14 * u, -0.46 * u); ctx.stroke();
}

function testi(ctx: Ctx, u: number, f: F) {
  pair(ctx, '#7fc24a', 0.62 * u, 0.94 * u, 0.28 * u, 0.16 * u);
  // the head above the shell
  blob(ctx, '#9bd65a', 0, -0.72 * u, 0.56 * u, 0.5 * u);
  // (a warm brown shell: a green one was lost on the grass)
  fill(ctx, '#8f5a2c'); ctx.roundRect(-1 * u, -0.34 * u, 2 * u, 1.3 * u, 0.62 * u); ctx.fill();
  fill(ctx, '#d29a56'); ctx.roundRect(-0.84 * u, -0.22 * u, 1.68 * u, 1.02 * u, 0.5 * u); ctx.fill();
  fill(ctx, '#a96f38');
  for (const [x, y] of [[0, 0.3], [-0.5, 0.06], [0.5, 0.06], [-0.44, 0.56], [0.44, 0.56]] as const) dot(ctx, x * u, y * u, 0.15 * u);
  ctx.fill();
  face(ctx, u, f, 0.26, -0.8, 0.09, -0.56);
}

function cioc(ctx: Ctx, u: number, f: F) {
  // the red crest and the long beak
  fill(ctx, '#ea2b2b'); ctx.moveTo(-0.5 * u, -0.8 * u); ctx.quadraticCurveTo(-0.2 * u, -1.7 * u, 0.5 * u, -1.1 * u); ctx.lineTo(0.3 * u, -0.7 * u); ctx.closePath(); ctx.fill();
  fill(ctx, '#f0b429'); ctx.moveTo(0.5 * u, -0.34 * u); ctx.lineTo(1.4 * u, -0.16 * u); ctx.lineTo(0.5 * u, 0.02 * u); ctx.closePath(); ctx.fill();
  pair(ctx, '#f0b429', 0.3 * u, 0.98 * u, 0.2 * u, 0.1 * u);
  body(ctx, '#2f2f3a', u, 0.8, -1, 1.95, 0.8);
  blob(ctx, '#ffffff', 0.06 * u, 0.4 * u, 0.5 * u, 0.5 * u);
  pair(ctx, '#ffffff', 0.34 * u, -0.38 * u, 0.24 * u, 0.24 * u);
  const open = Math.max(0.12, 1 - f.blink);
  fill(ctx, CAST_INK);
  oval(ctx, (-0.34 + f.lookX * 0.06) * u, -0.38 * u, 0.12 * u, 0.12 * u * open); oval(ctx, (0.34 + f.lookX * 0.06) * u, -0.38 * u, 0.12 * u, 0.12 * u * open);
  ctx.fill();
  fill(ctx, '#2f2f3a'); for (const [x, y] of [[-0.14, 0.3], [0.2, 0.46], [-0.06, 0.66]] as const) dot(ctx, x * u, y * u, 0.07 * u); ctx.fill();
  if (f.mood > 0.5) pair(ctx, '#ff9fc4', 0.6 * u, -0.06 * u, 0.12 * u, 0.08 * u);
}

function bubu(ctx: Ctx, u: number, f: F) {
  // the spiral shell on its back
  blob(ctx, '#e8843c', 0.2 * u, -0.1 * u, 0.86 * u, 0.82 * u);
  line(ctx, '#b85f22', Math.max(2, 0.1 * u));
  ctx.arc(0.2 * u, -0.1 * u, 0.52 * u, 0.4, TAU * 0.92); ctx.stroke();
  line(ctx, '#b85f22', Math.max(2, 0.1 * u)); ctx.arc(0.26 * u, -0.06 * u, 0.2 * u, 0, TAU * 0.8); ctx.stroke();
  fill(ctx, '#f3d9a4'); ctx.roundRect(-1.05 * u, 0.4 * u, 2.1 * u, 0.56 * u, 0.28 * u); ctx.fill();
  blob(ctx, '#f3d9a4', -0.62 * u, 0.02 * u, 0.42 * u, 0.56 * u);
  line(ctx, '#f3d9a4', Math.max(2, 0.12 * u));
  ctx.moveTo(-0.8 * u, -0.4 * u); ctx.lineTo(-0.92 * u, -0.96 * u); ctx.moveTo(-0.46 * u, -0.4 * u); ctx.lineTo(-0.36 * u, -0.96 * u); ctx.stroke();
  const open = Math.max(0.15, 1 - f.blink);
  fill(ctx, '#ffffff'); dot(ctx, -0.92 * u, -1 * u, 0.16 * u); dot(ctx, -0.36 * u, -1 * u, 0.16 * u); ctx.fill();
  fill(ctx, CAST_INK); oval(ctx, -0.92 * u, -1 * u, 0.08 * u, 0.08 * u * open); oval(ctx, -0.36 * u, -1 * u, 0.08 * u, 0.08 * u * open); ctx.fill();
  line(ctx, CAST_INK, Math.max(1.5, 0.05 * u));
  const bend = (0.35 + 0.65 * Math.max(-1, Math.min(1, f.mood))) * 0.14 * u;
  ctx.moveTo(-0.78 * u, 0.12 * u); ctx.quadraticCurveTo(-0.62 * u, 0.12 * u + bend, -0.46 * u, 0.12 * u); ctx.stroke();
  // the little drum
  fill(ctx, '#ea2b2b'); ctx.roundRect(0.5 * u, 0.44 * u, 0.56 * u, 0.42 * u, 0.08 * u); ctx.fill();
  blob(ctx, '#fff6e8', 0.78 * u, 0.44 * u, 0.28 * u, 0.1 * u);
}

function rica(ctx: Ctx, u: number, f: F) {
  // the forked tail and the swept wings
  fill(ctx, '#27348b');
  ctx.moveTo(-0.3 * u, 0.6 * u); ctx.lineTo(-0.7 * u, 1.3 * u); ctx.lineTo(0, 0.8 * u); ctx.lineTo(0.7 * u, 1.3 * u); ctx.lineTo(0.3 * u, 0.6 * u); ctx.closePath();
  ctx.moveTo(-0.7 * u, -0.3 * u); ctx.quadraticCurveTo(-1.6 * u, -0.5 * u, -1.5 * u, 0.5 * u); ctx.lineTo(-0.7 * u, 0.4 * u); ctx.closePath();
  ctx.moveTo(0.7 * u, -0.3 * u); ctx.quadraticCurveTo(1.6 * u, -0.5 * u, 1.5 * u, 0.5 * u); ctx.lineTo(0.7 * u, 0.4 * u); ctx.closePath();
  ctx.fill();
  body(ctx, '#2f3fa8', u, 0.8, -1, 1.9, 0.8);
  blob(ctx, '#ffffff', 0, 0.46 * u, 0.5 * u, 0.42 * u);
  blob(ctx, '#e8632b', 0, -0.04 * u, 0.36 * u, 0.2 * u);
  face(ctx, u, f, 0.3, -0.46, 0.1, 0.3, false);
  fill(ctx, '#f0b429'); ctx.moveTo(-0.1 * u, -0.26 * u); ctx.lineTo(0.1 * u, -0.26 * u); ctx.lineTo(0, -0.1 * u); ctx.closePath(); ctx.fill();
}

function pufi(ctx: Ctx, u: number, f: F) {
  pair(ctx, '#b79a80', 0.7 * u, -0.86 * u, 0.36 * u, 0.36 * u);
  pair(ctx, '#f6c7cf', 0.7 * u, -0.86 * u, 0.2 * u, 0.2 * u);
  pair(ctx, '#a48669', 0.4 * u, 0.98 * u, 0.28 * u, 0.14 * u);
  body(ctx, '#c9ad90', u, 0.9, -1, 1.95, 0.88);
  blob(ctx, '#f6ead8', 0, 0.44 * u, 0.52 * u, 0.44 * u);
  // sleepy eyes: he is a dormouse
  face(ctx, u, { ...f, blink: Math.max(f.blink, f.mood > 0.5 ? 0 : 0.45) }, 0.32, -0.3, 0.11, 0.1);
  blob(ctx, '#e88aa0', 0, -0.1 * u, 0.09 * u, 0.07 * u);
  // the teapot
  blob(ctx, '#63c9f9', 0.96 * u, 0.5 * u, 0.34 * u, 0.3 * u);
  line(ctx, '#63c9f9', Math.max(2, 0.1 * u)); ctx.moveTo(1.24 * u, 0.46 * u); ctx.lineTo(1.5 * u, 0.24 * u); ctx.stroke();
  blob(ctx, '#1cb0f6', 0.96 * u, 0.2 * u, 0.12 * u, 0.07 * u);
}

function lici(ctx: Ctx, u: number, f: F, now: number) {
  const glow = 0.75 + 0.25 * Math.sin(now / 300);
  pair(ctx, 'rgb(255 255 255 / 0.8)', 0.8 * u, -0.5 * u, 0.44 * u, 0.26 * u, -0.5);
  // the tail that glows
  ctx.globalAlpha *= 0.35 * glow; blob(ctx, '#fff27a', 0, 0.56 * u, 0.9 * u, 0.7 * u); ctx.globalAlpha /= 0.35 * glow;
  blob(ctx, '#ffe94d', 0, 0.5 * u, 0.6 * u, 0.5 * u);
  body(ctx, '#3b3558', u, 0.74, -1, 1.5, 0.74);
  line(ctx, '#3b3558', Math.max(1.5, 0.07 * u));
  ctx.moveTo(-0.26 * u, -0.94 * u); ctx.quadraticCurveTo(-0.46 * u, -1.36 * u, -0.2 * u, -1.44 * u);
  ctx.moveTo(0.26 * u, -0.94 * u); ctx.quadraticCurveTo(0.46 * u, -1.36 * u, 0.2 * u, -1.44 * u);
  ctx.stroke();
  pair(ctx, '#ffffff', 0.3 * u, -0.4 * u, 0.2 * u, 0.2 * u);
  const open = Math.max(0.12, 1 - f.blink);
  fill(ctx, CAST_INK);
  oval(ctx, (-0.3 + f.lookX * 0.05) * u, -0.4 * u, 0.11 * u, 0.11 * u * open); oval(ctx, (0.3 + f.lookX * 0.05) * u, -0.4 * u, 0.11 * u, 0.11 * u * open);
  ctx.fill();
  line(ctx, '#ffffff', Math.max(1.5, 0.05 * u));
  const bend = (0.35 + 0.65 * Math.max(-1, Math.min(1, f.mood))) * 0.14 * u;
  ctx.moveTo(-0.14 * u, -0.08 * u); ctx.quadraticCurveTo(0, -0.08 * u + bend, 0.14 * u, -0.08 * u); ctx.stroke();
  // the lantern
  line(ctx, '#8d6e63', Math.max(1, 0.05 * u)); ctx.moveTo(-0.7 * u, -0.1 * u); ctx.lineTo(-1.1 * u, -0.3 * u); ctx.lineTo(-1.1 * u, 0); ctx.stroke();
  fill(ctx, '#ffc800'); ctx.roundRect(-1.3 * u, 0, 0.4 * u, 0.5 * u, 0.1 * u); ctx.fill();
  blob(ctx, '#fff6c2', -1.1 * u, 0.25 * u, 0.1 * u, 0.14 * u);
}

type P = (ctx: Ctx, u: number, f: F, now: number) => void;
const PAINT: Partial<Record<HeroId, P>> = { zuzu, ghimpi, roni, tibi, lulu, ula, libi, testi, cioc, bubu, rica, pufi, lici };

export function paintHero(ctx: Ctx, id: HeroId, u: number, f: F, now: number): void { PAINT[id]?.(ctx, u, f, now); }
