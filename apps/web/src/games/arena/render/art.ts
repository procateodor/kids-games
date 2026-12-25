import { TAU, starPath } from '../../kit/canvas';
import { blinkAt, drawFriend, newFace, type FriendId } from '../../kit/cast';
import type { Look } from '../engine/types';
import type { Coat, Palette, Tone } from './palette';
import type { Frame } from './scene';

/** How far through its showing a champion's own move lands (render/sig.ts). */
export const CONTACT = 0.5;

/**
 * The Tournament's contestants (D-199), drawn in code: twelve animals on one small rig seen from the side (a body, a
 * head, two feet, two hands on a pool noodle), each with its own ears, muzzle and tail, in its own coat or one of the
 * maker's five, with a pattern, and wearing what it has: the noodle, a helmet, a chest pad, gloves, boots and a lucky
 * charm, coloured by their tier. A champion has a hat of its own; three champions are friends of Poiana, drawn by the
 * kit. Flat shapes only. A pose is a handful of numbers written into a rig before drawing; nothing is made on the way.
 */
type Ctx = CanvasRenderingContext2D;

/** The finer drawing that comes in a file of its own just after the game (render/fine.ts): the plain one does until then. */
export interface Fine {
  place(ctx: Ctx, league: number, f: Frame, pal: Palette): void;
  live(ctx: Ctx, league: number, f: Frame, pal: Palette, now: number, still: boolean): void;
  worn(ctx: Ctx, slot: number, tier: number, x: number, y: number, u: number, t: Tone, pal: Palette): void;
  noodle(ctx: Ctx, tier: number, tx: number, ty: number, cx: number, cy: number, u: number, t: Tone, pal: Palette): void;
  shelf(ctx: Ctx, slot: number, tier: number, u: number, t: Tone, pal: Palette): void;
}
let fine: Fine | null = null;
let asked = false;
const waiting = new Set<() => void>();
export const theFine = (): Fine | null => fine;
/** Calls back when the finer drawing has come (the small pictures draw themselves again); returns the way to stop. */
export const onFine = (cb: () => void): (() => void) => { waiting.add(cb); return () => { waiting.delete(cb); }; };
export function wantFine(): void {
  if (fine || asked) return;
  asked = true;
  void import('./fine').then((m) => { fine = m.FINE; for (const cb of waiting) cb(); }, () => { asked = false; });
}

export const POSES = ['idle', 'step', 'hop', 'windup', 'tap', 'push', 'shove', 'brace', 'cheer', 'rest', 'wobble', 'dodge', 'stumble', 'fall', 'plop', 'sit', 'win'] as const;
export type PoseId = (typeof POSES)[number];

/** How a contestant holds itself at one moment. Lengths are in units (a contestant is about three tall). */
export interface Rig {
  dx: number; dy: number;
  /** Leaning forward (radians) about the feet, and the body squashed (under 1) or stretched. */
  lean: number; squash: number;
  /** The noodle's angle (0 level, negative its tip up), how far the hands reach forward, and how high they are lifted (1: overhead). */
  arm: number; reach: number; up: number;
  /** 0 open, 1 glad (shut and smiling), 2 wide, 3 very large. */
  eyes: number;
  /** 0 a smile, 1 a round "oh", 2 a laugh. */
  mouth: number;
  /** The feet's place in a step (0 to 1), sitting (0 to 1), holding the white flag, and in the pond up to the chest. */
  walk: number; sit: number; flag: number; wet: number;
  /** Turned the other way (0 or 1), rolled up into a ball (0 to 1), and how large it has made itself (1: as it is). */
  flip: number; ball: number; size: number;
}
/** The noodle at ease: held low across, pointing at the other's knees, so it hides nobody's face. */
const GUARD = 0.34;
export const newRig = (): Rig => ({ dx: 0, dy: 0, lean: 0, squash: 1, arm: GUARD, reach: 0, up: 0, eyes: 0, mouth: 0, walk: 0, sit: 0, flag: 0, wet: 0, flip: 0, ball: 0, size: 1 });

const sin = Math.sin;
const hump = (p: number): number => sin(Math.max(0, Math.min(1, p)) * Math.PI);

/** Writes a pose into the rig: `p` is how far through it is (0 to 1), `now` a clock in ms for what sways by itself. */
export function setPose(r: Rig, pose: PoseId, p: number, now: number): Rig {
  r.dx = 0; r.dy = 0; r.lean = 0; r.squash = 1 + 0.018 * sin(now / 420); r.arm = GUARD; r.reach = 0; r.up = 0; r.eyes = 0; r.mouth = 0; r.walk = 0; r.sit = 0; r.flag = 0; r.wet = 0; r.flip = 0; r.ball = 0; r.size = 1;
  switch (pose) {
    case 'step': r.walk = p; r.dy = -Math.abs(sin(p * TAU)) * 0.07; break;
    case 'hop': r.dy = -hump(p) * 0.95; r.squash = 1 + 0.1 * hump(p); r.lean = 0.14 * (1 - p); r.arm = -0.9; r.eyes = 1; break;
    case 'windup': r.lean = -0.18 * p; r.arm = GUARD * (1 - p); r.reach = -0.95 * p; r.squash = 1 - 0.07 * p; break;
    case 'tap': r.reach = -0.95 + 0.85 * hump(p); r.arm = 0.06; r.lean = 0.06 * hump(p); r.eyes = 1; break;
    case 'push': r.reach = -0.95 + 1.0 * hump(p); r.arm = 0; r.lean = 0.14 * hump(p); r.walk = p * 0.5; break;
    case 'shove': r.reach = -1 + 1.15 * hump(p); r.arm = -0.1; r.lean = -0.1 + 0.32 * hump(p); r.dx = 0.12 * hump(p); r.squash = 1 + 0.06 * hump(p); r.mouth = 1; break;
    case 'brace': r.squash = 1 - 0.13 * Math.min(1, p * 3); r.lean = -0.05; r.arm = -1.5; r.reach = 0.25; break;
    case 'cheer': r.up = Math.min(1, p * 4); r.arm = 0.1 * sin(now / 90); r.dy = -Math.abs(sin(p * 3 * Math.PI)) * 0.26; r.eyes = 1; r.mouth = 2; break;
    case 'rest': r.squash = 0.9 + 0.045 * sin(now / 260); r.lean = 0.16; r.arm = 1.15; r.reach = -0.1; r.mouth = 1; break;
    case 'wobble': r.lean = -0.36 * sin(p * 4 * Math.PI) * (1 - p * 0.6); r.squash = 1 - 0.16 * Math.max(0, 1 - p * 5); r.arm = -0.5 + 1.1 * sin(p * 6 * Math.PI); r.eyes = 2; r.mouth = 1; r.walk = p * 2; break;
    case 'dodge': r.lean = -0.3 * hump(p); r.dy = -0.16 * hump(p); r.eyes = 1; r.mouth = 2; break;
    case 'stumble': r.lean = 0.5 * hump(p); r.arm = GUARD + p * 4 * Math.PI; r.eyes = 2; r.mouth = 1; r.walk = p * 3; break;
    case 'fall': r.lean = -1.25 * p; r.arm = -1.05 - 2 * p; r.up = 0.5 * p; r.eyes = 2; r.mouth = 1; r.dy = p * p * 1.6; break;
    case 'plop': r.wet = 1; r.dy = 0.05 * sin(now / 300); r.eyes = 1; r.mouth = 2; r.up = 0.55; r.arm = -0.2 + 0.25 * sin(now / 200); break;
    case 'sit': r.sit = Math.min(1, p * 3); r.flag = 1; r.arm = 0.22 * sin(now / 170); r.eyes = 1; r.mouth = 0; r.squash = 0.95; break;
    case 'win': r.up = 1; r.arm = 0.14 * sin(now / 110); r.dy = -Math.abs(sin(now / 190)) * 0.3; r.eyes = 1; r.mouth = 2; break;
    default:
  }
  return r;
}

function ell(ctx: Ctx, x: number, y: number, rx: number, ry: number, rot = 0): void {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); ctx.fill();
}
function tri(ctx: Ctx, ax: number, ay: number, bx: number, by: number, cx: number, cy: number): void {
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(cx, cy); ctx.closePath(); ctx.fill();
}
function line(ctx: Ctx, ax: number, ay: number, bx: number, by: number, w: number): void {
  ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
}

/** What an animal wears behind it. */
function tail(ctx: Ctx, a: number, u: number, c: Coat, pal: Palette, now: number): void {
  const wag = sin(now / 300) * 0.06;
  ctx.fillStyle = c.fur;
  switch (a) {
    case 0: ctx.fillStyle = c.belly; ell(ctx, -0.6 * u, -0.6 * u, 0.2 * u, 0.2 * u); break;
    case 1: ctx.fillStyle = c.mark; ell(ctx, -0.6 * u, -0.62 * u, 0.14 * u, 0.14 * u); break;
    case 3: ell(ctx, -0.86 * u, -0.78 * u, 0.5 * u, 0.23 * u, -0.6 + wag); ctx.fillStyle = c.belly; ell(ctx, -1.1 * u, -1.12 * u, 0.2 * u, 0.17 * u, -0.6 + wag); break;
    case 5: ctx.fillStyle = c.mark; ell(ctx, -0.9 * u, -0.34 * u, 0.56 * u, 0.15 * u, 0.22 + wag); break;
    case 6: ell(ctx, -0.72 * u, -0.86 * u, 0.22 * u, 0.5 * u, -0.2); ell(ctx, -0.86 * u, -1.5 * u, 0.44 * u, 0.44 * u); ctx.fillStyle = c.mark; ell(ctx, -0.8 * u, -1.46 * u, 0.2 * u, 0.2 * u); break;
    case 7: ctx.fillStyle = c.mark; tri(ctx, -0.4 * u, -0.5 * u, -0.86 * u, -0.26 * u, -0.5 * u, -0.86 * u); break;
    case 8: ctx.fillStyle = c.dark; ell(ctx, -0.92 * u, -0.26 * u, 0.46 * u, 0.16 * u, 0.1 + wag); break;
    case 9: tri(ctx, -0.42 * u, -0.7 * u, -0.98 * u, -1.3 * u, -0.5 * u, -1.12 * u); break;
    case 10: ctx.strokeStyle = pal.pink; ctx.lineWidth = 0.07 * u; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-0.5 * u, -0.45 * u); ctx.quadraticCurveTo(-1.0 * u, -0.3 * u, -1.15 * u, -0.95 * u + wag * u); ctx.stroke(); break;
    case 11: ctx.fillStyle = c.belly; ell(ctx, -0.6 * u, -0.78 * u, 0.13 * u, 0.18 * u, 0.4); break;
    default:
  }
}

/** The ears (or what stands where ears would), drawn before the head. */
function ears(ctx: Ctx, a: number, hx: number, hy: number, u: number, c: Coat, pal: Palette): void {
  ctx.fillStyle = c.fur;
  switch (a) {
    case 0:
      ell(ctx, hx - 0.2 * u, hy - 0.86 * u, 0.15 * u, 0.5 * u, -0.26); ell(ctx, hx + 0.14 * u, hy - 0.92 * u, 0.15 * u, 0.5 * u, 0.06);
      ctx.fillStyle = pal.pink; ell(ctx, hx + 0.14 * u, hy - 0.9 * u, 0.07 * u, 0.36 * u, 0.06);
      break;
    case 1: case 5: case 8: {
      const r = a === 1 ? 0.2 : 0.14;
      ell(ctx, hx - 0.38 * u, hy - 0.42 * u, r * u, r * u); ell(ctx, hx + 0.26 * u, hy - 0.5 * u, r * u, r * u);
      ctx.fillStyle = c.belly; ell(ctx, hx + 0.26 * u, hy - 0.5 * u, r * 0.5 * u, r * 0.5 * u);
      break;
    }
    case 2: ell(ctx, hx - 0.06 * u, hy - 0.46 * u, 0.2 * u, 0.2 * u); ell(ctx, hx + 0.32 * u, hy - 0.46 * u, 0.2 * u, 0.2 * u); break;
    case 3: case 6:
      tri(ctx, hx - 0.46 * u, hy - 0.26 * u, hx - 0.3 * u, hy - 0.98 * u, hx - 0.02 * u, hy - 0.48 * u); tri(ctx, hx + 0.1 * u, hy - 0.5 * u, hx + 0.36 * u, hy - 1.0 * u, hx + 0.5 * u, hy - 0.3 * u);
      ctx.fillStyle = c.dark; tri(ctx, hx - 0.36 * u, hy - 0.74 * u, hx - 0.3 * u, hy - 0.98 * u, hx - 0.2 * u, hy - 0.8 * u); tri(ctx, hx + 0.26 * u, hy - 0.8 * u, hx + 0.36 * u, hy - 1.0 * u, hx + 0.42 * u, hy - 0.72 * u);
      break;
    case 4:
      ctx.fillStyle = c.dark;
      for (let i = 0; i < 5; i++) { const t = -2.5 + i * 0.42; tri(ctx, hx + Math.cos(t) * 0.42 * u, hy + sin(t) * 0.42 * u, hx + Math.cos(t + 0.2) * 0.82 * u, hy + sin(t + 0.2) * 0.82 * u, hx + Math.cos(t + 0.42) * 0.42 * u, hy + sin(t + 0.42) * 0.42 * u); }
      ctx.fillStyle = c.fur; ell(ctx, hx + 0.2 * u, hy - 0.5 * u, 0.12 * u, 0.12 * u);
      break;
    case 7: tri(ctx, hx - 0.42 * u, hy - 0.36 * u, hx - 0.54 * u, hy - 0.9 * u, hx - 0.1 * u, hy - 0.5 * u); tri(ctx, hx + 0.2 * u, hy - 0.52 * u, hx + 0.6 * u, hy - 0.9 * u, hx + 0.5 * u, hy - 0.3 * u); break;
    case 9: ell(ctx, hx - 0.14 * u, hy - 0.62 * u, 0.1 * u, 0.2 * u, -0.5); ell(ctx, hx - 0.02 * u, hy - 0.64 * u, 0.08 * u, 0.16 * u, -0.1); break;
    case 10:
      ell(ctx, hx - 0.4 * u, hy - 0.42 * u, 0.32 * u, 0.32 * u); ell(ctx, hx + 0.26 * u, hy - 0.52 * u, 0.32 * u, 0.32 * u);
      ctx.fillStyle = pal.pink; ell(ctx, hx + 0.26 * u, hy - 0.52 * u, 0.2 * u, 0.2 * u);
      break;
    case 11:
      ctx.strokeStyle = c.dark;
      line(ctx, hx - 0.14 * u, hy - 0.48 * u, hx - 0.3 * u, hy - 1.12 * u, 0.08 * u); line(ctx, hx - 0.24 * u, hy - 0.86 * u, hx - 0.5 * u, hy - 1.0 * u, 0.07 * u);
      line(ctx, hx + 0.22 * u, hy - 0.5 * u, hx + 0.34 * u, hy - 1.16 * u, 0.08 * u); line(ctx, hx + 0.3 * u, hy - 0.9 * u, hx + 0.56 * u, hy - 1.06 * u, 0.07 * u);
      ell(ctx, hx - 0.5 * u, hy - 0.3 * u, 0.22 * u, 0.11 * u, 0.5);
      break;
    default:
  }
}

/** The muzzle, the nose and what else an animal has on its face (under the eyes). */
function muzzle(ctx: Ctx, a: number, hx: number, hy: number, u: number, c: Coat, pal: Palette): void {
  ctx.fillStyle = c.belly;
  switch (a) {
    case 0: ell(ctx, hx + 0.32 * u, hy + 0.14 * u, 0.22 * u, 0.17 * u); ctx.fillStyle = pal.pink; ell(ctx, hx + 0.48 * u, hy + 0.05 * u, 0.06 * u, 0.05 * u); break;
    case 1: case 5: case 8: case 11:
      ell(ctx, hx + (a === 11 ? 0.4 : 0.32) * u, hy + 0.14 * u, (a === 11 ? 0.32 : 0.28) * u, 0.21 * u); ctx.fillStyle = c.dark; ell(ctx, hx + (a === 11 ? 0.64 : 0.52) * u, hy + 0.05 * u, 0.09 * u, 0.07 * u);
      if (a === 8) { ctx.fillStyle = pal.white; ctx.fillRect(hx + 0.3 * u, hy + 0.27 * u, 0.15 * u, 0.14 * u); }
      break;
    case 2: ctx.fillStyle = pal.pink; ell(ctx, hx + 0.02 * u, hy + 0.16 * u, 0.08 * u, 0.06 * u); break;
    case 3: case 4: case 10: {
      const tip = a === 3 ? 0.84 : 0.72;
      tri(ctx, hx + 0.16 * u, hy - 0.06 * u, hx + tip * u, hy + 0.14 * u, hx + 0.16 * u, hy + 0.4 * u);
      ctx.fillStyle = a === 10 ? pal.pink : c.dark; ell(ctx, hx + tip * u, hy + 0.13 * u, 0.075 * u, 0.065 * u);
      break;
    }
    case 6: ell(ctx, hx + 0.3 * u, hy + 0.16 * u, 0.22 * u, 0.17 * u); ctx.fillStyle = c.dark; ell(ctx, hx + 0.46 * u, hy + 0.07 * u, 0.06 * u, 0.05 * u); break;
    case 7: ell(ctx, hx + 0.02 * u, hy - 0.08 * u, 0.22 * u, 0.22 * u); ell(ctx, hx + 0.36 * u, hy - 0.08 * u, 0.2 * u, 0.2 * u); ctx.fillStyle = pal.beak; tri(ctx, hx + 0.12 * u, hy + 0.08 * u, hx + 0.3 * u, hy + 0.08 * u, hx + 0.24 * u, hy + 0.3 * u); break;
    case 9: ctx.fillStyle = pal.beak; ctx.beginPath(); ctx.roundRect(hx + 0.28 * u, hy + 0.02 * u, 0.56 * u, 0.22 * u, 0.1 * u); ctx.fill(); break;
    default:
  }
}

/** A hat on the head's top: a champion's own, or one the child's champion has got from the shop. */
function hat(ctx: Ctx, kind: number, hx: number, hy: number, u: number, pal: Palette): void {
  const top = hy - 0.5 * u;
  switch (kind) {
    case 1: // a sailor's cap
      ctx.fillStyle = pal.white; ctx.beginPath(); ctx.roundRect(hx - 0.42 * u, top - 0.2 * u, 0.84 * u, 0.3 * u, 0.12 * u); ctx.fill();
      ctx.fillStyle = pal.tier[2]!.face; ctx.fillRect(hx - 0.42 * u, top - 0.02 * u, 0.84 * u, 0.1 * u);
      break;
    case 2: // a baker's hat
      ctx.fillStyle = pal.white; ell(ctx, hx - 0.22 * u, top - 0.3 * u, 0.24 * u, 0.24 * u); ell(ctx, hx + 0.2 * u, top - 0.3 * u, 0.24 * u, 0.24 * u); ell(ctx, hx, top - 0.42 * u, 0.26 * u, 0.26 * u);
      ctx.fillRect(hx - 0.34 * u, top - 0.24 * u, 0.68 * u, 0.3 * u);
      break;
    case 3: // a leaf
      ctx.fillStyle = pal.lily.face; ell(ctx, hx - 0.04 * u, top - 0.08 * u, 0.42 * u, 0.16 * u, -0.25); ctx.strokeStyle = pal.lily.edge; line(ctx, hx - 0.36 * u, top + 0.02 * u, hx + 0.3 * u, top - 0.18 * u, 0.04 * u);
      break;
    case 4: // a builder's hat
      ctx.fillStyle = pal.gold.face; ctx.beginPath(); ctx.arc(hx, top + 0.12 * u, 0.48 * u, Math.PI, 0); ctx.fill();
      ctx.fillStyle = pal.gold.edge; ctx.beginPath(); ctx.roundRect(hx - 0.56 * u, top + 0.06 * u, 1.24 * u, 0.12 * u, 0.06 * u); ctx.fill();
      break;
    case 5: // an acorn's cap
      ctx.fillStyle = pal.bark; ctx.beginPath(); ctx.arc(hx, top + 0.14 * u, 0.5 * u, Math.PI, 0); ctx.fill(); ctx.strokeStyle = pal.bark; line(ctx, hx, top - 0.34 * u, hx + 0.06 * u, top - 0.52 * u, 0.08 * u);
      break;
    case 6: // a star on a band round the head
      ctx.strokeStyle = pal.tier[3]!.edge; ctx.lineWidth = 0.15 * u; ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(hx, top + 0.02 * u, 0.5 * u, 0.13 * u, 0, 0.1, Math.PI - 0.1); ctx.stroke();
      ctx.fillStyle = pal.gold.edge; ctx.beginPath(); starPath(ctx, hx + 0.06 * u, top - 0.1 * u, 0.38 * u); ctx.fill();
      ctx.fillStyle = pal.star; ctx.beginPath(); starPath(ctx, hx + 0.06 * u, top - 0.15 * u, 0.36 * u); ctx.fill();
      ctx.fillStyle = pal.gold.light; ell(ctx, hx + 0.02 * u, top - 0.2 * u, 0.08 * u, 0.07 * u);
      break;
    case 7: // a scholar's cap
      ctx.fillStyle = pal.tier[3]!.edge; ctx.beginPath(); ctx.moveTo(hx - 0.6 * u, top - 0.08 * u); ctx.lineTo(hx, top - 0.3 * u); ctx.lineTo(hx + 0.6 * u, top - 0.08 * u); ctx.lineTo(hx, top + 0.12 * u); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = pal.star; line(ctx, hx + 0.44 * u, top - 0.06 * u, hx + 0.48 * u, top + 0.28 * u, 0.05 * u);
      break;
    case 8: // a night cap with a moon on it
      ctx.fillStyle = pal.tier[3]!.edge; ctx.beginPath(); ctx.moveTo(hx - 0.5 * u, top + 0.12 * u); ctx.quadraticCurveTo(hx - 0.46 * u, top - 0.56 * u, hx + 0.1 * u, top - 0.5 * u); ctx.quadraticCurveTo(hx + 0.5 * u, top - 0.4 * u, hx + 0.5 * u, top + 0.12 * u); ctx.closePath(); ctx.fill();
      ctx.fillStyle = pal.tier[7]!.light; ctx.beginPath(); ctx.roundRect(hx - 0.54 * u, top + 0.02 * u, 1.08 * u, 0.15 * u, 0.07 * u); ctx.fill();
      ctx.fillStyle = pal.star; ctx.beginPath(); ctx.arc(hx, top - 0.2 * u, 0.2 * u, 0.8, TAU - 0.8); ctx.quadraticCurveTo(hx - 0.1 * u, top - 0.2 * u, hx + 0.14 * u, top - 0.056 * u); ctx.fill();
      break;
    case 9: // a golden crown
      ctx.fillStyle = pal.gold.face; ctx.beginPath(); ctx.moveTo(hx - 0.4 * u, top + 0.12 * u); ctx.lineTo(hx - 0.46 * u, top - 0.36 * u); ctx.lineTo(hx - 0.2 * u, top - 0.12 * u); ctx.lineTo(hx, top - 0.44 * u); ctx.lineTo(hx + 0.2 * u, top - 0.12 * u); ctx.lineTo(hx + 0.46 * u, top - 0.36 * u); ctx.lineTo(hx + 0.4 * u, top + 0.12 * u); ctx.closePath(); ctx.fill();
      ctx.fillStyle = pal.tier[5]!.face; ell(ctx, hx, top - 0.04 * u, 0.07 * u, 0.07 * u);
      break;
    case 10: // a straw hat with a ribbon
      ctx.fillStyle = pal.gold.edge; ell(ctx, hx, top + 0.1 * u, 0.74 * u, 0.15 * u);
      ctx.fillStyle = pal.star; ell(ctx, hx, top + 0.06 * u, 0.74 * u, 0.14 * u); ctx.beginPath(); ctx.roundRect(hx - 0.38 * u, top - 0.34 * u, 0.76 * u, 0.42 * u, 0.18 * u); ctx.fill();
      ctx.fillStyle = pal.tier[5]!.face; ctx.fillRect(hx - 0.38 * u, top - 0.06 * u, 0.76 * u, 0.12 * u);
      break;
    case 11: lily(ctx, hx, top - 0.02 * u, u, pal); break;
    case 12: // a honey pot, a little of it running over
      ctx.fillStyle = pal.tier[4]!.edge; ctx.beginPath(); ctx.roundRect(hx - 0.36 * u, top - 0.5 * u, 0.72 * u, 0.64 * u, 0.2 * u); ctx.fill();
      ctx.fillStyle = pal.gold.face; ctx.beginPath(); ctx.roundRect(hx - 0.42 * u, top - 0.6 * u, 0.84 * u, 0.18 * u, 0.09 * u); ctx.fill(); ctx.beginPath(); ctx.roundRect(hx + 0.08 * u, top - 0.5 * u, 0.16 * u, 0.36 * u, 0.08 * u); ctx.fill();
      break;
    case 13: // a little cloud with a drop
      ctx.fillStyle = pal.tier[7]!.light; ell(ctx, hx - 0.3 * u, top - 0.14 * u, 0.26 * u, 0.2 * u); ell(ctx, hx + 0.3 * u, top - 0.14 * u, 0.24 * u, 0.18 * u);
      ctx.fillStyle = pal.white; ell(ctx, hx, top - 0.24 * u, 0.34 * u, 0.28 * u); ctx.beginPath(); ctx.roundRect(hx - 0.48 * u, top - 0.2 * u, 0.96 * u, 0.24 * u, 0.12 * u); ctx.fill();
      ctx.fillStyle = pal.tier[2]!.face; ell(ctx, hx + 0.5 * u, top + 0.2 * u, 0.07 * u, 0.11 * u);
      break;
    default:
  }
}
/** A hat by itself about (0, 0) in a square of `s` pixels, for the shop's shelf. */
export function drawHat(ctx: Ctx, kind: number, s: number, pal: Palette): void {
  const u = s / 1.7;
  hat(ctx, kind, 0, (kind === 4 || kind === 5 ? 0.62 : kind === 7 || kind === 11 ? 0.54 : 0.7) * u, u, pal);
}

/** The face: two eyes and a mouth, by the rig. */
function faceOf(ctx: Ctx, a: number, r: Rig, hx: number, hy: number, u: number, pal: Palette, now: number, seed: number): void {
  // (a frog's eyes sit on its two bumps, an owl's are big and round)
  const ey = a === 2 ? hy - 0.46 * u : hy - 0.08 * u;
  const x1 = a === 2 ? hx - 0.06 * u : hx + 0.02 * u;
  const x2 = a === 2 ? hx + 0.32 * u : hx + 0.36 * u;
  const big = (a === 7 ? 1.25 : 1) * (r.eyes === 3 ? 1.45 : 1);
  const blink = r.eyes === 0 ? blinkAt(now, seed) : 0;
  if (r.eyes === 1) {
    ctx.strokeStyle = pal.eye; ctx.lineWidth = 0.055 * u; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x1, ey + 0.03 * u, 0.08 * u, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(x2, ey + 0.03 * u, 0.08 * u, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  } else {
    if (r.eyes >= 2) { ctx.fillStyle = pal.white; ell(ctx, x1, ey, 0.13 * u * big, 0.14 * u * big); ell(ctx, x2, ey, 0.13 * u * big, 0.14 * u * big); }
    ctx.fillStyle = pal.eye;
    const ry = (r.eyes >= 2 ? 0.07 : 0.1) * u * big * (1 - 0.9 * blink);
    const rx = (r.eyes >= 2 ? 0.06 : 0.075) * u * big;
    ell(ctx, x1, ey, rx, ry); ell(ctx, x2, ey, rx, ry);
    if (r.eyes === 0 && blink < 0.3) { ctx.fillStyle = pal.white; ell(ctx, x1 + 0.025 * u, ey - 0.035 * u, 0.025 * u, 0.025 * u); ell(ctx, x2 + 0.025 * u, ey - 0.035 * u, 0.025 * u, 0.025 * u); }
  }
  // the mouth (a duck's and an owl's beak say it all, but a laugh still opens)
  const beaked = a === 7 || a === 9;
  const mx = hx + (a === 2 ? 0.16 : a === 3 || a === 4 || a === 10 ? 0.34 : 0.3) * u;
  const my = hy + (a === 2 ? 0.2 : a === 9 ? 0.3 : 0.3) * u;
  const w = (a === 2 ? 0.26 : 0.13) * u;
  if (r.mouth === 2) {
    ctx.fillStyle = pal.eye; ctx.beginPath(); ctx.arc(mx, my - 0.02 * u, w, 0, Math.PI); ctx.closePath(); ctx.fill();
    ctx.fillStyle = pal.pink; ell(ctx, mx, my + w * 0.55, w * 0.5, w * 0.3);
  } else if (r.mouth === 1) { ctx.fillStyle = pal.eye; ell(ctx, mx, my + 0.02 * u, 0.07 * u, 0.09 * u); }
  else if (!beaked) { ctx.strokeStyle = pal.eye; ctx.lineWidth = 0.05 * u; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(mx, my - 0.06 * u, w, 0.25, Math.PI - 0.25); ctx.stroke(); }
}

/** The noodle (or the white flag) and the two hands on it. */
function hands(ctx: Ctx, r: Rig, u: number, sit: number, c: Coat, tier: number, glove: string, pal: Palette, lift = 1.66): void {
  const noodle = tier >= 0 ? pal.tier[tier]! : pal.plain;
  const sx = 0.16 * u;
  const sy = -1.42 * u + sit;
  const hxp = (0.5 + r.reach * 0.55 + r.up * 0.32) * u;
  const hyp = (-1.3 - r.up * lift) * u + sit;
  const cx = Math.cos(r.arm);
  const cy = Math.sin(r.arm);
  // (lifted, the hands go apart on it, one to each side of the head)
  const grip = 0.36 + r.up * 1.04;
  const back = 0.4 + r.up * 1.25;
  const fore = 1.25 - r.up * 1;
  // the arms: the far one to the back hand, the near one to the fore hand
  ctx.strokeStyle = c.fur;
  line(ctx, sx - (0.1 + r.up * 0.4) * u, sy, hxp - cx * grip * u, hyp - cy * grip * u, 0.2 * u);
  if (r.flag > 0) {
    // the white flag on its stick, waved
    ctx.strokeStyle = pal.pole; line(ctx, hxp, hyp + 0.2 * u, hxp + cy * 0.3 * u, hyp - 1.35 * u, 0.07 * u);
    ctx.fillStyle = pal.flag;
    ctx.beginPath(); ctx.moveTo(hxp + cy * 0.3 * u, hyp - 1.35 * u); ctx.lineTo(hxp + (0.78 + cy * 0.3) * u, hyp - (1.22 - cy * 0.3) * u); ctx.lineTo(hxp + (0.72 + cy * 0.2) * u, hyp - 0.86 * u); ctx.lineTo(hxp + cy * 0.2 * u, hyp - 0.9 * u); ctx.closePath(); ctx.fill();
  } else {
    const ax = hxp - cx * back * u;
    const ay = hyp - cy * back * u;
    const bx = hxp + cx * fore * u;
    const by = hyp + cy * fore * u;
    ctx.strokeStyle = noodle.edge; line(ctx, ax, ay + 0.05 * u, bx, by + 0.05 * u, 0.25 * u);
    ctx.strokeStyle = noodle.face; line(ctx, ax, ay, bx, by, 0.24 * u);
    ctx.strokeStyle = noodle.light; line(ctx, ax + cx * 0.1 * u + cy * 0.05 * u, ay + cy * 0.1 * u - cx * 0.05 * u, bx - cx * 0.1 * u + cy * 0.05 * u, by - cy * 0.1 * u - cx * 0.05 * u, 0.05 * u);
    if (tier % 2 === 1) {
      ctx.strokeStyle = noodle.edge;
      for (let i = 0; i < 2; i++) { const k = fore - 0.22 - i * 0.26; ctx.lineCap = 'butt'; ctx.lineWidth = 0.09 * u; ctx.beginPath(); ctx.moveTo(hxp + cx * k * u + cy * 0.12 * u, hyp + cy * k * u - cx * 0.12 * u); ctx.lineTo(hxp + cx * k * u - cy * 0.12 * u, hyp + cy * k * u + cx * 0.12 * u); ctx.stroke(); }
    }
    if (tier >= 0) fine?.noodle(ctx, tier, bx, by, cx, cy, u, noodle, pal);
  }
  ctx.strokeStyle = c.fur;
  line(ctx, sx + (0.12 + r.up * 0.2) * u, sy + 0.04 * u, hxp, hyp, 0.2 * u);
  ctx.fillStyle = glove;
  ell(ctx, hxp - cx * grip * u, hyp - cy * grip * u, 0.13 * u, 0.13 * u);
  ell(ctx, hxp, hyp, 0.15 * u, 0.15 * u);
}

/** Rolled up: a ball of spines on the log, its own rolling (`rig.walk`) turning it. */
function ball(ctx: Ctx, r: Rig, u: number, c: Coat): void {
  const R = 0.8 * u;
  ctx.translate(0, -R);
  ctx.rotate(r.walk * 1.4);
  ctx.fillStyle = c.dark;
  for (let i = 0; i < 14; i++) { const t = (i / 14) * TAU; tri(ctx, Math.cos(t - 0.22) * R * 0.9, sin(t - 0.22) * R * 0.9, Math.cos(t) * R * 1.32, sin(t) * R * 1.32, Math.cos(t + 0.22) * R * 0.9, sin(t + 0.22) * R * 0.9); }
  ell(ctx, 0, 0, R, R);
  ctx.fillStyle = c.fur; ell(ctx, R * 0.24, R * 0.12, R * 0.52, R * 0.5);
  ctx.fillStyle = c.belly; ell(ctx, R * 0.36, R * 0.2, R * 0.3, R * 0.26);
}

const FRIEND_FACE = newFace();

/** A champion who is one of Poiana's friends: the kit's drawing, posed by the same rig, with its noodle. */
function friend(ctx: Ctx, look: Look, r: Rig, u: number, pal: Palette, now: number): void {
  const fu = 0.74 * u;
  const f = FRIEND_FACE;
  f.blink = r.eyes === 1 ? 0.85 : blinkAt(now, 3);
  f.mood = r.mouth === 1 ? 2 : r.mouth === 2 || r.eyes === 1 ? 1 : 0;
  f.lookX = 0.5; f.lookY = 0; f.stretch = r.squash;
  const sit = r.sit * 0.2 * u;
  const armed = (): void => hands(ctx, r, u, sit + 0.2 * u, pal.natural[look.animal]!, look.gear[0] ?? -1, pal.white, pal, 1);
  if (r.up > 0.5) armed();
  drawFriend(ctx, look.friend as FriendId, 0, -fu * 1.02 + sit, fu, f, now);
  if (r.up <= 0.5) armed();
}

/**
 * One contestant standing with its feet at (x, y), `u` pixels to a unit, facing right (`dir` 1) or left (-1), as the
 * rig says. In the pond (`rig.wet`) only its head and shoulders show above (x, y), with a lily pad for a hat.
 */
export function drawContestant(ctx: Ctx, look: Look, r: Rig, x: number, y: number, u: number, dir: number, pal: Palette, now: number, seed = 0): void {
  const a = look.animal;
  const c = look.palette > 0 ? pal.coats[look.palette - 1] ?? pal.natural[a]! : pal.natural[a] ?? pal.natural[0]!;
  ctx.save();
  ctx.translate(x + r.dx * u * dir, y + r.dy * u);
  ctx.scale(r.flip ? -dir : dir, 1);
  if (r.size !== 1) ctx.scale(r.size, r.size);
  if (r.ball > 0) { ball(ctx, r, u, c); ctx.restore(); return; }
  if (r.wet > 0) {
    // (cut by the water in a soft curve, as a round thing floating is)
    ctx.beginPath(); ctx.moveTo(-3 * u, -5 * u); ctx.lineTo(3 * u, -5 * u); ctx.lineTo(3 * u, 0); ctx.lineTo(0.95 * u, 0); ctx.ellipse(0, 0, 0.95 * u, 0.2 * u, 0, 0, Math.PI); ctx.lineTo(-3 * u, 0); ctx.closePath(); ctx.clip();
    ctx.translate(0, 1.3 * u);
  }
  ctx.rotate(r.lean);
  const hx = 0.1 * u;
  if (look.friend) {
    friend(ctx, look, r, u, pal, now);
    if (r.wet > 0) lily(ctx, 0, -2.25 * u, u, pal);
    ctx.restore();
    return;
  }
  const sit = r.sit * 0.42 * u;
  const hy = -2.0 * u * (0.5 + 0.5 * r.squash) + sit;
  const g = look.gear;
  const bt = g[4] ?? -1;
  const boots = bt >= 0 ? pal.tier[bt]!.face : c.dark;
  const swing = sin(r.walk * TAU) * 0.18 * u;
  tail(ctx, a, u, c, pal, now);
  if (a === 4) {
    // a hedgehog's spines down its back
    ctx.fillStyle = c.dark;
    for (let i = 0; i < 6; i++) { const t = 2.2 + i * 0.34; tri(ctx, Math.cos(t) * 0.5 * u, -1.02 * u + sit + sin(t) * 0.62 * u, Math.cos(t + 0.17) * 0.9 * u, -1.02 * u + sit + sin(t + 0.17) * 1.0 * u, Math.cos(t + 0.34) * 0.5 * u, -1.02 * u + sit + sin(t + 0.34) * 0.62 * u); }
  }
  // the far foot
  ctx.fillStyle = boots;
  if (r.sit > 0.5) ell(ctx, 0.5 * u, -0.1 * u, 0.26 * u, 0.13 * u);
  else ell(ctx, -0.22 * u - swing, -0.1 * u - Math.max(0, -swing) * 0.3, 0.26 * u, 0.13 * u);
  // the body and its belly
  const ry = 0.74 * u * r.squash;
  const rx = (a === 2 || a === 1 ? 0.66 : 0.6) * u / Math.sqrt(r.squash);
  const by = -0.3 * u - ry + sit;
  ctx.fillStyle = c.fur; ell(ctx, 0, by, rx, ry);
  ctx.fillStyle = c.belly; ell(ctx, 0.14 * u, by + 0.1 * u, rx * 0.63, ry * 0.68);
  ctx.fillStyle = c.mark;
  if (look.pattern === 1) { ell(ctx, -0.34 * u, by - 0.3 * u, 0.09 * u, 0.09 * u); ell(ctx, -0.42 * u, by, 0.08 * u, 0.08 * u); ell(ctx, -0.3 * u, by + 0.28 * u, 0.09 * u, 0.09 * u); }
  else if (look.pattern === 2) { ell(ctx, -0.36 * u, by - 0.28 * u, 0.17 * u, 0.05 * u, 0.3); ell(ctx, -0.42 * u, by, 0.16 * u, 0.05 * u); ell(ctx, -0.36 * u, by + 0.28 * u, 0.17 * u, 0.05 * u, -0.3); }
  else if (look.pattern === 3) { ctx.beginPath(); starPath(ctx, 0.16 * u, by + 0.12 * u, 0.2 * u); ctx.fill(); }
  // the chest pad
  if ((g[2] ?? -1) >= 0) {
    const t = pal.tier[g[2]!]!;
    ctx.fillStyle = t.edge; ctx.beginPath(); ctx.roundRect(-rx * 0.98, by - 0.2 * u, rx * 1.96, 0.5 * u, 0.2 * u); ctx.fill();
    ctx.fillStyle = t.face; ctx.beginPath(); ctx.roundRect(-rx * 0.98, by - 0.24 * u, rx * 1.96, 0.46 * u, 0.2 * u); ctx.fill();
    if (fine) fine.worn(ctx, 2, g[2]!, 0, by, u, t, pal);
    else { ctx.fillStyle = t.light; ell(ctx, 0.2 * u, by - 0.02 * u, 0.1 * u, 0.1 * u); }
  }
  const armed = (): void => hands(ctx, r, u, sit, c, g[0] ?? -1, (g[3] ?? -1) >= 0 ? pal.tier[g[3]!]!.face : c.dark, pal);
  // (arms lifted overhead pass behind the head: the face, glad just then, stays in sight)
  if (r.up > 0.5) armed();
  // the head
  ears(ctx, a, hx, hy, u, c, pal);
  ctx.fillStyle = c.fur; ell(ctx, hx, hy, 0.56 * u, 0.54 * u);
  muzzle(ctx, a, hx, hy, u, c, pal);
  faceOf(ctx, a, r, hx, hy, u, pal, now, seed);
  if (look.hat > 0) hat(ctx, look.hat, hx, hy, u, pal);
  else if ((g[1] ?? -1) >= 0) {
    const t = pal.tier[g[1]!]!;
    ctx.fillStyle = t.face; ctx.beginPath(); ctx.arc(hx - 0.02 * u, hy - 0.06 * u, 0.6 * u, Math.PI * 1.04, Math.PI * 1.9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = t.edge; ctx.beginPath(); ctx.roundRect(hx - 0.6 * u, hy - 0.2 * u, 0.3 * u, 0.34 * u, 0.1 * u); ctx.fill();
    if (fine) fine.worn(ctx, 1, g[1]!, hx, hy, u, t, pal);
    else { ctx.fillStyle = t.light; ell(ctx, hx + 0.02 * u, hy - 0.6 * u, 0.09 * u, 0.06 * u); }
  }
  // the lucky charm at the neck
  if ((g[5] ?? -1) >= 0) { ctx.fillStyle = pal.tier[g[5]!]!.face; ctx.beginPath(); starPath(ctx, 0.3 * u, hy + 0.62 * u, 0.13 * u); ctx.fill(); }
  // the near foot
  ctx.fillStyle = boots;
  if (r.sit > 0.5) ell(ctx, 0.74 * u, -0.1 * u, 0.26 * u, 0.13 * u);
  else ell(ctx, 0.24 * u + swing, -0.1 * u - Math.max(0, swing) * 0.3, 0.27 * u, 0.13 * u);
  if (bt >= 0) fine?.worn(ctx, 4, bt, r.sit > 0.5 ? 0.74 * u : 0.24 * u + swing, -0.1 * u - (r.sit > 0.5 ? 0 : Math.max(0, swing) * 0.3), u, pal.tier[bt]!, pal);
  if (r.up <= 0.5) armed();
  if (r.wet > 0) lily(ctx, hx, hy - 0.5 * u, u, pal);
  ctx.restore();
}

/** A lily pad with its flower: on the pond, or on the head of one who has just come up out of it. */
export function lily(ctx: Ctx, x: number, y: number, u: number, pal: Palette): void {
  ctx.fillStyle = pal.lily.edge; ell(ctx, x, y + 0.04 * u, 0.5 * u, 0.15 * u);
  ctx.fillStyle = pal.lily.face; ell(ctx, x, y, 0.5 * u, 0.15 * u);
  ctx.fillStyle = pal.flower; ell(ctx, x + 0.16 * u, y - 0.08 * u, 0.12 * u, 0.1 * u);
  ctx.fillStyle = pal.star; ell(ctx, x + 0.16 * u, y - 0.08 * u, 0.045 * u, 0.04 * u);
}

/** A thing from the shop's shelf, about (0, 0) in a square of `s` pixels: the slot's shape in its tier's colour. */
export function drawGear(ctx: Ctx, slot: number, tier: number, s: number, pal: Palette): void {
  const t = pal.tier[Math.max(0, Math.min(7, tier))]!;
  const u = s / 2.6;
  const lip = 0.08 * u;
  switch (slot) {
    case 0: // the noodle
      ctx.strokeStyle = t.edge; line(ctx, -0.8 * u, 0.7 * u + lip, 0.8 * u, -0.7 * u + lip, 0.42 * u);
      ctx.strokeStyle = t.face; line(ctx, -0.8 * u, 0.7 * u, 0.8 * u, -0.7 * u, 0.42 * u);
      ctx.strokeStyle = t.light; line(ctx, -0.74 * u, 0.5 * u, 0.6 * u, -0.68 * u, 0.08 * u);
      if (tier % 2 === 1) { ctx.strokeStyle = t.edge; ctx.lineCap = 'butt'; ctx.lineWidth = 0.14 * u; ctx.beginPath(); ctx.moveTo(0.36 * u, -0.58 * u); ctx.lineTo(0.64 * u, -0.26 * u); ctx.moveTo(0.08 * u, -0.34 * u); ctx.lineTo(0.36 * u, -0.02 * u); ctx.stroke(); }
      break;
    case 1: // the helmet
      ctx.fillStyle = t.edge; ctx.beginPath(); ctx.arc(0, 0.2 * u + lip, 0.9 * u, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = t.face; ctx.beginPath(); ctx.arc(0, 0.2 * u, 0.9 * u, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = t.edge; ctx.beginPath(); ctx.roundRect(-1.0 * u, 0.14 * u, 2.0 * u, 0.22 * u, 0.1 * u); ctx.fill();
      ctx.fillStyle = t.light; ell(ctx, -0.3 * u, -0.34 * u, 0.2 * u, 0.12 * u, -0.5);
      break;
    case 2: // the chest pad
      ctx.fillStyle = t.edge; ctx.beginPath(); ctx.roundRect(-0.85 * u, -0.7 * u + lip, 1.7 * u, 1.5 * u, 0.4 * u); ctx.fill();
      ctx.fillStyle = t.face; ctx.beginPath(); ctx.roundRect(-0.85 * u, -0.7 * u, 1.7 * u, 1.5 * u, 0.4 * u); ctx.fill();
      ctx.fillStyle = t.light; ctx.beginPath(); ctx.roundRect(-0.5 * u, -0.36 * u, 1.0 * u, 0.3 * u, 0.14 * u); ctx.fill(); ctx.beginPath(); ctx.roundRect(-0.5 * u, 0.12 * u, 1.0 * u, 0.3 * u, 0.14 * u); ctx.fill();
      break;
    case 3: // the gloves
      ctx.fillStyle = t.edge; ell(ctx, 0, lip, 0.74 * u, 0.74 * u); ell(ctx, -0.7 * u, 0.1 * u + lip, 0.3 * u, 0.3 * u);
      ctx.fillStyle = t.face; ell(ctx, 0, 0, 0.74 * u, 0.74 * u); ell(ctx, -0.7 * u, 0.1 * u, 0.3 * u, 0.3 * u);
      ctx.fillStyle = t.light; ctx.beginPath(); ctx.roundRect(-0.5 * u, 0.62 * u, 1.0 * u, 0.3 * u, 0.12 * u); ctx.fill();
      break;
    case 4: // the boots
      ctx.fillStyle = t.edge; ctx.beginPath(); ctx.roundRect(-0.6 * u, -0.9 * u + lip, 0.8 * u, 1.6 * u, 0.22 * u); ctx.fill(); ctx.beginPath(); ctx.roundRect(-0.6 * u, 0.1 * u + lip, 1.5 * u, 0.6 * u, 0.28 * u); ctx.fill();
      ctx.fillStyle = t.face; ctx.beginPath(); ctx.roundRect(-0.6 * u, -0.9 * u, 0.8 * u, 1.6 * u, 0.22 * u); ctx.fill(); ctx.beginPath(); ctx.roundRect(-0.6 * u, 0.1 * u, 1.5 * u, 0.6 * u, 0.28 * u); ctx.fill();
      ctx.fillStyle = t.light; ctx.fillRect(-0.6 * u, -0.64 * u, 0.8 * u, 0.16 * u);
      break;
    default: // the lucky charm
      ctx.strokeStyle = t.edge; ctx.lineWidth = 0.08 * u; ctx.beginPath(); ctx.arc(0, -0.5 * u, 0.6 * u, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
      ctx.fillStyle = t.edge; ctx.beginPath(); starPath(ctx, 0, 0.2 * u + lip, 0.72 * u); ctx.fill();
      ctx.fillStyle = t.face; ctx.beginPath(); starPath(ctx, 0, 0.2 * u, 0.72 * u); ctx.fill();
      ctx.fillStyle = t.light; ell(ctx, 0, 0.2 * u, 0.2 * u, 0.2 * u);
  }
  fine?.shelf(ctx, slot, Math.max(0, Math.min(7, tier)), u, t, pal);
}

const PORTRAIT = newRig();
/** A contestant standing still in a square of `s` pixels about (0, 0): the start panel's and the camp's small pictures. */
export function drawPortrait(ctx: Ctx, look: Look, s: number, pal: Palette, pose: PoseId = 'idle'): void {
  const u = s / 3.9;
  drawContestant(ctx, look, setPose(PORTRAIT, pose, 0.5, 0), -u * 0.2, s * 0.45, u, 1, pal, 0);
}
