import { TAU, clamp01, easeInOut, easeOutBack, easeOutCubic, lerp, noise, starPath } from '../../kit/canvas';
import { HEROES } from '../engine/data';
import { GONE_STEPS, STEP_MS } from '../engine/game';
import type { GameEvent, GameState, HeroId, Unit } from '../engine/types';
import { blob, dot, heart, oval, type Ctx, type Field, type Pose } from './art';
import type { Palette } from './palette';

/**
 * A special is seen (D-220): its hero does what its name says. The rabbit goes head over heels to a Grump, the
 * woodpecker knocks three times, the bear hugs, the kite fetches the furthest one, leaves let their dew fall on tired
 * friends. Each act is the same length for everyone's eye: a wind-up on the very frame of the press, the moment it
 * lands about a third of a second later, a soft end. What the special did (numbers, sparks, a Grump that leaves, a
 * shield) is told to the picture as it lands, not before (`Acts.start` holds those reports back). With reduced motion
 * nobody travels: what the special brings stands where it lands for a moment and fades.
 */

/** Whom a special reaches, as the picture has them just now: the middle of the body, its ground, half its height. */
interface Mark { id: number; side: 0 | 1; x: number; y: number; ground: number; r: number; dome: boolean }
interface Scene {
  ctx: Ctx; pal: Palette; S: number; font: string;
  /** When it lands and when it is over (its look's own), and how strongly all of it is painted (calm: it comes and goes softly). */
  hit: number; end: number; all: number;
  /** How much later each further one is reached (ms). */
  every: number;
  /** Since the press (ms); the way to the moment it lands (0 to 1); since that moment (ms, below 0 before it); from there to the end (0 to 1). */
  t: number; k: number; a: number; e: number;
  /** The hero's own place: the middle of its body and its ground. */
  x: number; y: number; ground: number;
  /** Everyone it reaches; the Grump it goes to (or a place before the hero); the middle of the Grumps, and how far they stand to each side of it. */
  to: readonly Mark[]; one: Mark; mid: Mark; wide: number;
}
type Draw = (c: Scene) => void;
interface Look {
  /** When it lands, when it is over (ms), and how much later each further one is reached. */
  hit: number; end: number; every?: number;
  /** Whether it lands with weight (the ground shakes a little). */
  heavy?: boolean;
  pose?(p: Pose, c: Scene): void; under?: Draw; air?: Draw;
}

const PINK = '#ff6fb5';
const FUR = '#c07c40';
const SPIKE = '#7a5230';
const SHELL = '#8a5a30';
const SHELL2 = '#d39a56';

/* ---------------- how a hero goes ---------------- */

/**
 * A leap to the one it reaches: a crouch, an arc `high` bodies tall with `turns` over on the way, a landing that
 * squashes, `stay` ms there, and a hop home.
 */
function leap(p: Pose, c: Scene, high: number, turns: number, stay = 0, over = 0.5): void {
  const { S, one } = c;
  const tx = one.x - S * over - c.x;
  const ty = c.ground - one.ground;
  if (c.a < 0) {
    const f = clamp01((c.k - 0.26) / 0.74);
    if (f <= 0) { p.k = 1 - 0.26 * Math.sin((c.k / 0.26) * Math.PI * 0.5); return; }
    p.dx = tx * f; p.row = -ty * f; p.dy = Math.sin(f * Math.PI) * high * S;
    p.turn = turns * TAU * easeInOut(f);
    p.k = 1.14 - 0.1 * f;
    return;
  }
  const f = easeInOut(clamp01((c.a - 90 - stay) / 260));
  p.dx = tx * (1 - f); p.row = -ty * (1 - f); p.dy = Math.sin(f * Math.PI) * 0.5 * S;
  p.k = c.a < 90 + stay ? 1 - 0.28 * Math.cos((c.a / 90) * Math.PI * 0.5) * (c.a < 90 ? 1 : 0) : 1 + 0.08 * Math.sin(f * Math.PI);
}
/** It stays, and swells with what it does: a breath in, then out as it lands. */
function swell(p: Pose, c: Scene, by = 0.2, up = 0.3): void {
  p.k = c.a < 0 ? 1 - 0.18 * Math.sin(clamp01(c.k / 0.5) * Math.PI) + by * c.k * c.k : 1 + by * (1 - easeOutCubic(c.e));
  p.dy = (c.a < 0 ? c.k * c.k : 1 - easeOutCubic(c.e)) * c.S * up;
}

/* ---------------- what is in the air ---------------- */

let px = 0;
let py = 0;
/** A place on the arc from one to the other, `k` of the way (into `px`, `py`). */
const arc = (k: number, x0: number, y0: number, x1: number, y1: number, high: number): void => { px = lerp(x0, x1, k); py = lerp(y0, y1, k) - Math.sin(k * Math.PI) * high; };
const alpha = (c: Scene, a: number): void => { c.ctx.globalAlpha = Math.max(0, a) * c.all; };
const stroke = (c: Scene, color: string, w: number, a = 1): void => { c.ctx.strokeStyle = color; c.ctx.lineWidth = Math.max(1.5, w * c.S); c.ctx.lineCap = 'round'; c.ctx.lineJoin = 'round'; alpha(c, a); c.ctx.beginPath(); };
const fill = (c: Scene, color: string, a = 1): void => { c.ctx.fillStyle = color; alpha(c, a); c.ctx.beginPath(); };

/** Rays that open where something lands. */
function rays(c: Scene, x: number, y: number, r: number, color: string, a: number, ms = 300): void {
  const k = a / ms;
  if (k < 0 || k >= 1) return;
  const g = easeOutCubic(k);
  stroke(c, color, 0.11 * (1 - k * 0.6), 1 - k * k);
  for (let i = 0; i < 9; i++) { const n = (i / 9) * TAU + 0.35; const q = i % 2 ? 0.86 : 1; c.ctx.moveTo(x + Math.cos(n) * r * (0.5 + 0.45 * g), y + Math.sin(n) * r * (0.5 + 0.45 * g)); c.ctx.lineTo(x + Math.cos(n) * r * q * (0.7 + 0.6 * g), y + Math.sin(n) * r * q * (0.7 + 0.6 * g)); }
  c.ctx.stroke();
}
/** A ring that runs out over the ground. */
function ripple(c: Scene, x: number, ground: number, r: number, color: string, a: number, ms = 480, w = 0.14): void {
  const k = a / ms;
  if (k < 0 || k >= 1) return;
  const g = easeOutCubic(k);
  stroke(c, color, w * (1 - k), 0.9 * (1 - k));
  oval(c.ctx, x, ground, r * (0.25 + 0.75 * g), r * (0.25 + 0.75 * g) * 0.36);
  c.ctx.stroke();
}
/** A shield that closes over whoever got one: a dome that springs up, with a light on it. */
function domes(c: Scene): void {
  const k = clamp01(c.a / 260);
  if (c.a < 0) return;
  for (const m of c.to) {
    if (!m.dome) continue;
    const r = m.r * 1.36 * easeOutBack(k);
    fill(c, c.pal.shield, 0.4 * (1 - c.e)); dot(c.ctx, m.x, m.y, r); c.ctx.fill();
    stroke(c, c.pal.white, 0.07, 1 - c.e); c.ctx.arc(m.x, m.y, r * 0.86, Math.PI * 1.08, Math.PI * 1.42); c.ctx.stroke();
    stroke(c, c.pal.shield, 0.06, 1 - c.e); c.ctx.arc(m.x, m.y, r, 0, TAU); c.ctx.stroke();
  }
}
/** The bow of light behind one that leaps. */
function swoosh(c: Scene, high: number, over = 0.5): void {
  const f = clamp01((c.k - 0.26) / 0.74);
  const gone = c.a > 0 ? clamp01(c.a / 160) : 0;
  if (f <= 0 || gone >= 1) return;
  for (let i = 0; i < 7; i++) {
    const at = f - (i + 1) * 0.07 + gone * 0.4;
    if (at < 0 || at > 1) continue;
    arc(at, c.x, c.y, c.one.x - c.S * over, c.one.y, high * c.S);
    fill(c, c.pal.white, 0.42 * (1 - i / 7) * (1 - gone)); dot(c.ctx, px, py, c.S * (0.4 - i * 0.045)); c.ctx.fill();
  }
}
const note = (c: Scene, x: number, y: number, s: number, color: string, lean: number, a = 1): void => {
  const { ctx } = c;
  ctx.save(); ctx.translate(x, y); ctx.rotate(lean); alpha(c, a);
  ctx.fillStyle = color; ctx.beginPath(); oval(ctx, -s * 0.18, s * 0.34, s * 0.26, s * 0.2, -0.4); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = s * 0.13; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(s * 0.05, s * 0.3); ctx.lineTo(s * 0.05, -s * 0.5); ctx.quadraticCurveTo(s * 0.4, -s * 0.36, s * 0.36, -s * 0.02); ctx.stroke();
  ctx.restore();
};
const drop = (ctx: Ctx, x: number, y: number, r: number): void => { ctx.moveTo(x, y - r * 1.5); ctx.bezierCurveTo(x + r * 1.3, y, x + r * 0.9, y + r, x, y + r); ctx.bezierCurveTo(x - r * 0.9, y + r, x - r * 1.3, y, x, y - r * 1.5); };
const twinkle = (ctx: Ctx, x: number, y: number, r: number): void => { ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); };
const puff = (ctx: Ctx, x: number, y: number, r: number): void => { ctx.roundRect(x - r, y - r * 0.18, r * 2, r * 0.56, r * 0.28); dot(ctx, x - r * 0.42, y - r * 0.12, r * 0.42); dot(ctx, x + r * 0.36, y - r * 0.2, r * 0.48); };
/** A disc of light on the ground and round it: one for the whole act, soft at its edge in three steps. */
function glow(c: Scene, x: number, y: number, r: number, color: string, a: number, flat = 1): void {
  for (let i = 0; i < 3; i++) { fill(c, color, a * 0.4); oval(c.ctx, x, y, r * (1 - i * 0.26), r * (1 - i * 0.26) * flat); c.ctx.fill(); }
}
/** Up to the landing and away after it: 0, 1 as it lands, 0 at the end. */
const swellOf = (c: Scene): number => (c.a < 0 ? easeOutCubic(c.k) : 1 - c.e * c.e);

const friends = (c: Scene, f: (m: Mark, i: number) => void): void => { let i = 0; for (const m of c.to) if (m.side === 0) f(m, i++); };
const grumps = (c: Scene, f: (m: Mark, i: number) => void): void => { let i = 0; for (const m of c.to) if (m.side === 1) f(m, i++); };

/** Where the rolling ball is beside its own place (into `px`, up into `py`): a little back, over the ground to the one it reaches, and home. */
function roll(c: Scene): void {
  const tx = c.one.x - c.S * 0.75 - c.x;
  const ty = c.ground - c.one.ground;
  if (c.a >= 0) { const f = 1 - easeInOut(clamp01(c.a / (c.end - c.hit - 140))); px = tx * f; py = ty * f; return; }
  const f = clamp01((c.k - 0.3) / 0.7);
  px = lerp(-c.S * 0.28 * Math.sin(clamp01(c.k / 0.3) * Math.PI * 0.5), tx, f * (0.5 + f * 0.5)); py = ty * f;
}
/** Where the swallow is (into `px`, up into `py`): a little back, past them all in one go, and home over the top. */
function dash(c: Scene): void {
  const { S } = c;
  const far = c.one.x + S * 1.6 - c.x;
  const f = clamp01((c.t - 90) / (c.hit - 50));
  if (f < 1) { const w = clamp01(c.t / 90); px = lerp(-S * 0.3 * w, far, f); py = S * 0.16 * w * (1 - f); return; }
  const g = clamp01((c.a - 40) / (c.end - c.hit - 60));
  px = far * (1 - easeInOut(g)); py = Math.sin(g * Math.PI) * S * 1.9;
}

/** The kite and its tail. */
function kite(c: Scene, x: number, y: number, s: number, lean: number): void {
  const { ctx } = c;
  ctx.save(); ctx.translate(x, y); ctx.rotate(lean); alpha(c, 1);
  ctx.fillStyle = '#ff4b4b'; ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.72, 0); ctx.lineTo(0, s * 1.05); ctx.lineTo(-s * 0.72, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffc800'; ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.72, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.moveTo(0, s * 1.05); ctx.lineTo(-s * 0.72, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = c.pal.white; ctx.lineWidth = Math.max(1.5, s * 0.1); ctx.beginPath(); ctx.moveTo(0, s * 1.05); ctx.quadraticCurveTo(s * 0.5, s * 1.5, 0, s * 1.9); ctx.quadraticCurveTo(-s * 0.4, s * 2.2, s * 0.1, s * 2.6); ctx.stroke();
  ctx.restore();
}

/** What each hero's special looks like. */
export const ACTS: Record<HeroId, Look> = {
  // head over heels to the one it faces
  tup: {
    hit: 330, end: 760, heavy: true, pose: (p, c) => leap(p, c, 1.5, 1),
    under: (c) => ripple(c, c.one.x, c.one.ground, c.S * 2.4, c.pal.white, c.a),
    air: (c) => { swoosh(c, 1.5); rays(c, c.one.x, c.one.y, c.one.r * 1.7, c.pal.gold.face, c.a, 360); },
  },
  // a great hug: long arms round the Grump, hearts, and a shield for every friend
  martinel: {
    hit: 300, end: 980, pose: (p, c) => { leap(p, c, 0.6, 0, 380, 0.9); if (c.a > 90 && c.a < 470) p.k = 1 + 0.09 * Math.sin((c.a - 90) / 48); },
    air: (c) => {
      const close = c.a < 0 ? clamp01((c.k - 0.5) * 2) * 0.35 : c.a < 470 ? 0.35 + 0.65 * easeOutBack(clamp01(c.a / 170)) : 1 - clamp01((c.a - 470) / 120);
      if (close > 0.02) {
        const { one, ctx } = c;
        const reach = Math.PI * 0.86 * close;
        for (const way of [1, -1]) { stroke(c, FUR, 0.26); ctx.ellipse(one.x, one.y + one.r * 0.25, one.r * 1.12, one.r * 0.66, 0, Math.PI, Math.PI + way * reach, way < 0); ctx.stroke(); }
      }
      for (let i = 0; i < 4; i++) {
        const k = (c.a - i * 90) / 520;
        if (k <= 0 || k >= 1) continue;
        fill(c, PINK, 1 - k * k); heart(c.ctx, c.one.x + Math.sin(k * 5 + i * 2) * c.S * 0.2 + (i - 1.5) * c.S * 0.34, c.one.y - c.one.r - k * c.S * 0.9, c.S * 0.17); c.ctx.fill();
      }
      domes(c);
    },
  },
  // a leaf over every friend lets its dew fall
  ilinca: {
    hit: 380, end: 960, pose: (p, c) => swell(p, c, 0.12, 0.2),
    air: (c) => friends(c, (m, i) => {
      const { ctx, S } = c;
      const up = easeOutBack(clamp01((c.t - i * 36) / 200));
      const tip = clamp01((c.k - 0.45) / 0.3) * 0.5 * (1 - c.e);
      const y = m.y - S * 1.12 - (c.a > 0 ? c.e * S * 0.5 : 0);
      ctx.save(); ctx.translate(m.x, y); ctx.rotate(-0.22 + tip); ctx.scale(up, up); alpha(c, 1 - c.e * c.e);
      ctx.fillStyle = c.pal.fam[0]!.edge; ctx.beginPath(); ctx.moveTo(-S * 0.62, S * 0.06); ctx.quadraticCurveTo(0, -S * 0.42, S * 0.66, S * 0.04); ctx.quadraticCurveTo(0, S * 0.4, -S * 0.62, S * 0.06); ctx.fill();
      ctx.fillStyle = c.pal.fam[0]!.face; ctx.beginPath(); ctx.moveTo(-S * 0.62, S * 0.02); ctx.quadraticCurveTo(0, -S * 0.44, S * 0.66, 0); ctx.quadraticCurveTo(0, S * 0.3, -S * 0.62, S * 0.02); ctx.fill();
      ctx.strokeStyle = c.pal.fam[0]!.light; ctx.lineWidth = Math.max(1.5, S * 0.05); ctx.beginPath(); ctx.moveTo(-S * 0.5, S * 0.01); ctx.quadraticCurveTo(0, -S * 0.1, S * 0.54, 0); ctx.stroke();
      ctx.restore();
      if (c.a < 0) { const f = clamp01((c.k - 0.6) / 0.4); fill(c, c.pal.fam[1]!.face); drop(ctx, m.x + S * 0.3 * (1 - f), y + S * 0.12 + f * f * S * 0.5, S * 0.15 * clamp01(c.k * 2)); ctx.fill(); fill(c, c.pal.white, 0.8); dot(ctx, m.x + S * 0.3 * (1 - f) - S * 0.04, y + S * 0.12 + f * f * S * 0.5, S * 0.04 * clamp01(c.k * 2)); ctx.fill(); }
      else { rays(c, m.x, m.y - S * 0.42, S * 0.5, c.pal.fam[1]!.light, c.a, 280); rise(c, m, c.pal.fam[0]!.light, i); }
    }),
  },
  // a song: notes in honey's colour find every Grump, and the honey runs slowly down
  zuzu: {
    hit: 360, end: 980, pose: (p, c) => { p.dy = c.S * 0.34 * swellOf(c); p.turn = Math.sin(c.t / 70) * 0.2 * swellOf(c); },
    air: (c) => {
      const { S, pal } = c;
      grumps(c, (m, i) => {
        for (let n = 0; n < 2; n++) { const k = clamp01((c.k * 1.25 - n * 0.25) / 1); if (c.a >= 0 || k <= 0) continue; arc(k, c.x + S * 0.5, c.y - S * 0.3, m.x, m.y - m.r * 0.6, S * 0.7); note(c, px, py + Math.sin(k * 9 + i + n * 2) * S * 0.22, S * 0.42, n ? pal.fam[2]!.face : pal.gold.face, Math.sin(k * 7 + i) * 0.4); }
        if (c.a < 0) return;
        const run = easeOutCubic(clamp01(c.a / 420));
        fill(c, pal.gold.face, 1 - c.e * c.e); oval(c.ctx, m.x, m.y - m.r * 0.84, m.r * 0.72, m.r * 0.26);
        for (let j = -1; j <= 1; j++) c.ctx.roundRect(m.x + j * m.r * 0.42 - m.r * 0.13, m.y - m.r * 0.9, m.r * 0.26, m.r * (0.2 + (0.62 + noise(i * 3 + j + 5) * 0.4) * run), m.r * 0.13);
        c.ctx.fill();
        fill(c, pal.gold.light, 0.9 * (1 - c.e)); oval(c.ctx, m.x - m.r * 0.24, m.y - m.r * 0.9, m.r * 0.22, m.r * 0.07); c.ctx.fill();
      });
      for (let i = 0; i < 3; i++) { const k = clamp01((c.t - i * 130) / 620); if (k > 0 && k < 1) note(c, c.x + (i - 1) * S * 0.5 + Math.sin(k * 6 + i) * S * 0.1, c.y - S * (0.7 + k * 0.9), S * 0.34, i % 2 ? pal.gold.edge : pal.gold.face, 0.2, 1 - k * k); }
    },
  },
  // from high up into the middle of them: a crown of water
  oac: {
    hit: 390, end: 900, heavy: true, pose: (p, c) => { leap(p, c, 2.2, 0, 60, 0.35); if (c.a >= 0 && c.a < 150) p.k = 0.62; },
    under: (c) => { if (c.a > 0) { fill(c, c.pal.fam[1]!.face, 0.5 * (1 - c.e)); const g = easeOutCubic(clamp01(c.a / 260)); oval(c.ctx, c.one.x, c.one.ground, c.S * 2 * g, c.S * 0.62 * g); c.ctx.fill(); } ripple(c, c.one.x, c.one.ground, c.S * 3.2, c.pal.white, c.a, 560); ripple(c, c.one.x, c.one.ground, c.S * 2.4, c.pal.white, c.a - 90, 480); },
    air: (c) => {
      swoosh(c, 2.2, 0.35);
      const k = c.a / 480;
      if (k <= 0 || k >= 1) return;
      const { ctx, S, one, pal } = c;
      // the crown: a wall of water that rises and falls, then its drops
      const up = Math.sin(Math.min(1, k * 1.35) * Math.PI);
      for (let i = 0; i < 9; i++) { const n = Math.PI + (i / 8) * Math.PI; const x = one.x + Math.cos(n) * S * (0.7 + k * 0.8); const y = one.ground + Math.sin(n) * S * 0.1; fill(c, i % 2 ? pal.fam[1]!.face : pal.fam[1]!.light, 0.92); drop(ctx, x, y - up * S * (0.8 + 0.5 * Math.sin((i / 8) * Math.PI)), S * 0.17); ctx.fill(); }
      fill(c, pal.fam[1]!.face, 0.72); ctx.moveTo(one.x - S * (0.6 + k * 0.6), one.ground);
      for (let i = 0; i <= 8; i++) ctx.lineTo(one.x + (i / 4 - 1) * S * (0.6 + k * 0.6), one.ground - up * S * (i % 2 ? 0.92 : 0.46) * (0.6 + 0.4 * Math.sin((i / 8) * Math.PI)));
      ctx.closePath(); ctx.fill();
    },
  },
  // it curls up and rolls into them, and back
  ghimpi: {
    hit: 320, end: 900, heavy: true,
    pose: (p, c) => { roll(c); p.dx = px; p.row = -py; p.dy = Math.abs(Math.sin(c.t / 60)) * c.S * 0.1; p.k = 0.9; },
    air: (c) => {
      const { ctx, S } = c;
      const curl = Math.min(clamp01(c.t / 80), clamp01((c.end - c.t) / 160));
      roll(c);
      const x = c.x + px; const y = c.y - py + S * 0.04; const r = S * 0.62 * curl;
      if (r > 1) {
        const turn = (px / (S * 0.6)) * 1.6;
        fill(c, SPIKE); for (let i = 0; i < 14; i++) { const n = turn + (i / 14) * TAU; ctx.moveTo(x + Math.cos(n - 0.24) * r * 0.86, y + Math.sin(n - 0.24) * r * 0.86); ctx.lineTo(x + Math.cos(n) * r * 1.24, y + Math.sin(n) * r * 1.24); ctx.lineTo(x + Math.cos(n + 0.24) * r * 0.86, y + Math.sin(n + 0.24) * r * 0.86); } dot(ctx, x, y, r * 0.95); ctx.fill();
        stroke(c, '#a5774c', 0.09); ctx.arc(x, y, r * 0.5, turn, turn + 4.4); ctx.stroke();
      }
      for (let i = 0; i < 4; i++) { const k = ((c.t / 260 + i / 4) % 1); if (c.a < 260) { fill(c, c.pal.white, 0.5 * (1 - k)); dot(ctx, x - S * (0.5 + k * 0.7), c.ground - py - k * S * 0.24, S * (0.08 + k * 0.12)); ctx.fill(); } }
      rays(c, c.one.x, c.one.y, c.one.r * 1.6, c.pal.gold.face, c.a);
      domes(c);
    },
  },
  // a big heart for every friend, that opens into small ones
  mimi: {
    hit: 360, end: 920, pose: (p, c) => { p.k = 1 + 0.16 * Math.abs(Math.sin(c.t / 105)) * (1 - c.e); },
    air: (c) => friends(c, (m, i) => {
      const { ctx, S } = c;
      if (c.a < 0) {
        const k = easeInOut(clamp01((c.t - i * 30) / (c.hit - i * 30)));
        arc(k, c.x, c.y - S * 0.4, m.x, m.y - S * 0.35, S * (m.x === c.x ? 1.3 : 0.9));
        for (let j = 2; j > 0; j--) { const x = px; const y = py; arc(Math.max(0, k - j * 0.1), c.x, c.y - S * 0.4, m.x, m.y - S * 0.35, S * 0.9); fill(c, PINK, 0.4 / j); heart(ctx, px, py, S * 0.15); ctx.fill(); px = x; py = y; }
        fill(c, c.pal.white); heart(ctx, px, py, S * 0.34); ctx.fill(); fill(c, PINK); heart(ctx, px, py, S * 0.27); ctx.fill();
        return;
      }
      const g = easeOutCubic(clamp01(c.a / 520));
      for (let j = 0; j < 6; j++) { const n = (j / 6) * TAU - 0.5; fill(c, j % 2 ? PINK : '#ff9fce', 1 - c.e * c.e); heart(ctx, m.x + Math.cos(n) * S * 0.86 * g, m.y - S * 0.1 + Math.sin(n) * S * 0.7 * g - g * S * 0.2, S * 0.15); ctx.fill(); }
    }),
  },
  // one ball up, and it rains confetti on them all
  roni: {
    hit: 400, end: 1150, pose: (p, c) => { p.turn = c.a < 0 ? -0.35 * Math.sin(c.k * Math.PI) : 0; p.dy = c.S * 0.3 * Math.sin(clamp01(c.t / 260) * Math.PI); },
    air: (c) => {
      const { ctx, S, mid, pal } = c;
      const top = mid.y - S * 1.9;
      const f = clamp01(c.k / 0.62);
      if (f < 1) { arc(f, c.x + S * 0.3, c.y - S * 0.4, mid.x, top, S * 0.5); fill(c, pal.white); dot(ctx, px, py, S * 0.27); ctx.fill(); fill(c, pal.fam[2]!.face); dot(ctx, px, py, S * 0.22); ctx.fill(); fill(c, pal.gold.face); starPath(ctx, px, py, S * 0.15, c.t / 90); ctx.fill(); return; }
      const since = c.t - c.hit * 0.62;
      rays(c, mid.x, top, S * 1.2, pal.gold.face, since, 260);
      const wide = Math.max(S * 1.6, c.wide + S * 0.6);
      for (let i = 0; i < 34; i++) {
        const k = since / (520 + noise(i) * 380);
        if (k >= 1) continue;
        const out = easeOutCubic(clamp01(k * 2.4));
        const x = mid.x + (noise(i + 50) * 2 - 1) * wide * out + Math.sin(k * 8 + i) * S * 0.1;
        const y = top - Math.sin(clamp01(k * 1.6) * Math.PI) * S * 0.4 * noise(i + 9) + k * k * S * (2.2 + noise(i + 80) * 1.2);
        const turn = k * 9 + i; const r = S * 0.11;
        fill(c, pal.rainbow[i % 6]!, Math.min(1, (1 - k) * 3)); ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.fillRect(-r, -r * 0.6 * Math.abs(Math.cos(turn)) - 0.5, r * 2, r * 1.2 * Math.abs(Math.cos(turn)) + 1); ctx.restore();
      }
    },
  },
  // the kite flies to the one furthest away and brings it along
  tibi: {
    hit: 360, end: 1050, pose: (p, c) => { p.turn = -0.16 * swellOf(c); p.dy = c.S * 0.12 * swellOf(c); },
    air: (c) => {
      const { S, one } = c;
      const over = one.y - one.r - S * 1.1;
      if (c.a < 0) arc(easeInOut(c.k), c.x + S * 0.5, c.y - S * 0.9, one.x, over, S * 0.8);
      else { const f = easeInOut(clamp01((c.a - 380) / 300)); arc(f, one.x, over, c.x + S * 0.6, c.y - S * 1.2, S * 0.7); }
      stroke(c, c.pal.white, 0.035, 0.9); c.ctx.moveTo(c.x + S * 0.34, c.y); c.ctx.quadraticCurveTo((c.x + px) / 2, Math.max(c.y, py) + S * 0.2, px, py); c.ctx.stroke();
      if (c.a >= 0 && c.a < 420) { stroke(c, c.pal.white, 0.05, 0.9); c.ctx.moveTo(px, py + S * 0.4); c.ctx.lineTo(one.x, one.y - one.r * 0.7); c.ctx.stroke(); }
      kite(c, px, py, S * 0.42, c.a < 0 ? 0.7 - c.k * 0.5 : Math.sin(c.a / 90) * 0.16);
    },
  },
  // three balls go round over its head, then off they go, one by one
  lulu: {
    hit: 330, end: 900, every: 85, pose: (p, c) => { p.dy = Math.abs(Math.sin(c.t / 75)) * c.S * 0.12 * (1 - c.e); },
    air: (c) => {
      const { ctx, S, pal } = c;
      const n = Math.max(1, c.to.length);
      for (let i = 0; i < n; i++) {
        const m = c.to[i] ?? c.one;
        const land = c.hit + i * c.every; const go = land - 200;
        if (c.t >= land) { rays(c, m.x, m.y, m.r * 1.3, pal.gold.face, c.t - land, 240); continue; }
        if (c.t < go) { const a = c.t / 95 + (i / n) * TAU; px = c.x + Math.cos(a) * S * 0.5; py = c.y - S * 1.05 + Math.sin(a) * S * 0.32; } else arc((c.t - go) / 200, c.x + S * 0.2, c.y - S, m.x, m.y, S * 0.9);
        fill(c, pal.white); dot(ctx, px, py, S * 0.21); ctx.fill(); fill(c, pal.rainbow[(i * 2 + 1) % 6]!); dot(ctx, px, py, S * 0.165); ctx.fill();
      }
    },
  },
  // a question that goes round and round over the biggest one
  ula: {
    hit: 360, end: 1200, pose: (p, c) => { p.turn = 0.26 * Math.sin(clamp01(c.t / 340) * Math.PI); p.k = 1 + 0.06 * swellOf(c); },
    air: (c) => {
      const { ctx, S, one, pal } = c;
      const top = one.y - one.r - S * 0.7;
      const k = easeInOut(c.k);
      if (c.a < 0) arc(k, c.x + S * 0.3, c.y - S * 0.6, one.x, top, S * 0.6); else { px = one.x; py = top + Math.sin(c.a / 130) * S * 0.07; }
      const r = S * (c.a < 0 ? 0.28 + 0.3 * k : 0.58 + 0.16 * Math.sin(clamp01(c.a / 200) * Math.PI));
      const a = c.a > 0 ? 1 - c.e ** 4 : 1;
      if (c.a > 0) for (let i = 0; i < 3; i++) { const n = c.a / 210 + (i / 3) * TAU; text(c, '?', px + Math.cos(n) * S * 1.05, py + S * 0.5 + Math.sin(n) * S * 0.34, S * 0.42, i % 2 ? pal.gold.face : pal.white, a); }
      fill(c, pal.fam[3]!.edge, a); dot(ctx, px, py + S * 0.05, r); ctx.fill(); fill(c, pal.white, a); dot(ctx, px, py, r); ctx.fill();
      text(c, '?', px, py + r * 0.06, r * 1.6, pal.fam[3]!.face, a);
    },
  },
  // a pillow of cloud under every friend
  nori: {
    hit: 330, end: 950, pose: (p, c) => swell(p, c, 0.18, 0.4),
    air: (c) => {
      domes(c);
      friends(c, (m, i) => {
        const { ctx, S } = c;
        const f = clamp01((c.t - i * 24) / (c.hit - i * 24));
        const y = m.ground - S * 0.02 - (1 - f * f) * S * 1.7;
        const sit = c.a > 0 ? 1 + 0.24 * Math.sin(clamp01(c.a / 200) * Math.PI) : 1;
        const a = Math.min(1, f * 3) * (1 - c.e * c.e);
        fill(c, c.pal.shield, a); puff(ctx, m.x, y + S * 0.05, S * 0.62 * sit); ctx.fill();
        fill(c, c.pal.white, a); puff(ctx, m.x, y, S * 0.6 * sit); ctx.fill();
      });
    },
  },
  // it takes a deep breath of light, and one great ray goes over them all
  sori: {
    hit: 360, end: 960, pose: (p, c) => { p.k = 1 + 0.3 * swellOf(c); p.turn = c.t / 500; p.dy = c.S * 0.24 * swellOf(c); },
    under: (c) => glow(c, c.x, c.y, c.S * 2.6 * swellOf(c), c.pal.gold.light, 0.9 * swellOf(c)),
    air: (c) => {
      const { ctx, S, pal } = c;
      if (c.a < 0) { for (let i = 0; i < 8; i++) { const n = (i / 8) * TAU + c.t / 300; const d = S * (0.8 + 1.3 * (1 - c.k)); fill(c, pal.gold.light, c.k); dot(ctx, c.x + Math.cos(n) * d, c.y + Math.sin(n) * d, S * 0.08); ctx.fill(); } return; }
      const open = easeOutCubic(clamp01(c.a / 130));
      const a = 0.62 * (1 - c.e * c.e);
      grumps(c, (m, i) => {
        const x = lerp(c.x, m.x, open); const y = lerp(c.y, m.y, open); const d = Math.hypot(m.x - c.x, m.y - c.y) || 1;
        const nx = -(m.y - c.y) / d; const ny = (m.x - c.x) / d; const w = m.r * 1.05 * open;
        fill(c, i % 2 ? pal.gold.face : pal.gold.light, a); ctx.moveTo(c.x + nx * S * 0.2, c.y + ny * S * 0.2); ctx.lineTo(x + nx * w, y + ny * w); ctx.arc(x, y, w, Math.atan2(ny, nx), Math.atan2(-ny, -nx), true); ctx.lineTo(c.x - nx * S * 0.2, c.y - ny * S * 0.2); ctx.closePath(); ctx.fill();
        for (let j = 0; j < 3; j++) { const k = clamp01((c.a - j * 80) / 380); if (k <= 0 || k >= 1) continue; fill(c, pal.white, 1 - k); twinkle(ctx, m.x + (noise(i * 7 + j) - 0.5) * m.r * 2, m.y - k * S * 0.5 + (noise(i * 5 + j + 30) - 0.5) * m.r, S * 0.24 * Math.sin(k * Math.PI)); ctx.fill(); }
      });
    },
  },
  // a round over their heads, and glitter comes down
  libi: {
    hit: 380, end: 1150,
    pose: (p, c) => { const k = clamp01(c.t / 760); const f = Math.sin(k * Math.PI); p.dx = (c.mid.x - c.x) * f * f * 1.1; p.row = -(c.ground - c.mid.ground) * f; p.dy = c.S * 1.7 * f; p.turn = 0.3 * Math.cos(k * Math.PI); },
    air: (c) => {
      const { ctx, S } = c;
      const wide = Math.max(S * 1.2, c.wide + S * 0.5);
      for (let i = 0; i < 26; i++) {
        const born = 150 + noise(i) * 330;
        const k = (c.t - born) / (460 + noise(i + 7) * 260);
        if (k <= 0 || k >= 1) continue;
        const x = c.mid.x + (noise(i + 20) * 2 - 1) * wide + Math.sin(k * 5 + i) * S * 0.08;
        const y = c.mid.y - S * 1.7 + k * S * (1.8 + noise(i + 40) * 0.9);
        fill(c, i % 3 ? c.pal.white : c.pal.gold.light, 1 - k * k); twinkle(ctx, x, y, S * (0.13 + noise(i + 60) * 0.15) * (0.6 + 0.4 * Math.sin(c.t / 60 + i))); ctx.fill();
      }
    },
  },
  // a shell comes down before each one it guards
  testi: {
    hit: 280, end: 900, heavy: true, pose: (p, c) => swell(p, c, 0.1, 0.14),
    under: (c) => friends(c, (m) => ripple(c, m.x + c.S * 0.42, m.ground, c.S * 1.1, c.pal.white, c.a, 380)),
    air: (c) => {
      const { ctx, S } = c;
      friends(c, (m) => {
        const y = m.ground + S * 0.06 - (1 - c.k ** 3) * S * 2.4;
        const sq = c.a > 0 ? 1 - 0.2 * Math.cos(clamp01(c.a / 150) * Math.PI * 0.5) : 1.06;
        ctx.save(); ctx.translate(m.x + S * 0.46, y); ctx.scale(1 / Math.sqrt(sq), sq); alpha(c, Math.min(1, c.k * 3) * (1 - c.e ** 3));
        ctx.fillStyle = SHELL; ctx.beginPath(); ctx.ellipse(0, -S * 0.04, S * 0.5, S * 0.98, 0, Math.PI, TAU); ctx.closePath(); ctx.fill();
        ctx.fillStyle = SHELL2; ctx.beginPath(); ctx.ellipse(0, -S * 0.12, S * 0.4, S * 0.82, 0, Math.PI, TAU); ctx.closePath(); ctx.fill();
        ctx.fillStyle = SHELL; ctx.beginPath(); dot(ctx, 0, -S * 0.68, S * 0.11); dot(ctx, -S * 0.2, -S * 0.42, S * 0.1); dot(ctx, S * 0.2, -S * 0.42, S * 0.1); dot(ctx, 0, -S * 0.25, S * 0.09); ctx.fill();
        ctx.restore();
      });
      domes(c);
    },
  },
  // it flies up to the biggest one: knock, knock, knock
  cioc: {
    hit: 440, end: 860, heavy: true,
    pose: (p, c) => {
      const to = c.one.x - c.one.r - c.S * 0.5 - c.x; const row = c.ground - c.one.ground;
      const f = easeOutCubic(clamp01((c.t - 40) / 160)); const back = easeInOut(clamp01((c.a - 100) / 260));
      const knock = c.t > 200 && c.a < 90 ? Math.max(0, Math.sin(((c.t - 200) / 120) * TAU - Math.PI * 0.5)) : 0;
      p.dx = to * f * (1 - back) + knock * c.S * 0.34; p.row = -row * f * (1 - back); p.dy = c.S * (0.5 * Math.sin(f * Math.PI) + 0.4 * Math.sin(back * Math.PI)); p.turn = 0.24 * knock;
      if (c.t < 40) p.k = 0.84;
    },
    air: (c) => { for (let i = 0; i < 3; i++) rays(c, c.one.x - c.one.r * 0.8, c.one.y - c.S * 0.05, c.S * (0.5 + i * 0.3), i < 2 ? c.pal.white : c.pal.gold.face, c.t - 200 - i * 120, i < 2 ? 170 : 340); },
  },
  // three beats of the drum: rings run out under the team
  bubu: {
    hit: 200, end: 980, pose: (p, c) => { p.k = 1 - 0.18 * Math.max(0, Math.sin((c.t / 200) * Math.PI)) * (c.t < 640 ? 1 : 0); },
    under: (c) => { for (let i = 0; i < 3; i++) ripple(c, c.x + c.S * 0.5, c.ground, c.S * 4.6, i % 2 ? c.pal.gold.face : c.pal.white, c.t - 100 - i * 200, 520, 0.2); },
    air: (c) => {
      const { ctx, S, pal } = c;
      const up = easeOutBack(clamp01(c.t / 140)) * (1 - clamp01((c.e - 0.75) * 4)); const beat = c.t < 640 ? Math.abs(Math.sin((c.t / 200) * Math.PI)) : 0;
      ctx.save(); ctx.translate(c.x + S * 0.62, c.ground - S * 0.02); ctx.scale(up * (1 + 0.1 * beat), up * (1 - 0.14 * beat)); alpha(c, 1);
      ctx.fillStyle = '#d63b3b'; ctx.beginPath(); ctx.roundRect(-S * 0.36, -S * 0.52, S * 0.72, S * 0.54, S * 0.12); ctx.fill();
      ctx.strokeStyle = pal.gold.face; ctx.lineWidth = S * 0.06; ctx.beginPath(); ctx.moveTo(-S * 0.33, -S * 0.42); ctx.lineTo(-S * 0.12, -S * 0.06); ctx.lineTo(S * 0.1, -S * 0.42); ctx.lineTo(S * 0.32, -S * 0.06); ctx.stroke();
      blob(ctx, pal.white, 0, -S * 0.52, S * 0.38, S * 0.14); ctx.restore();
      for (let i = 0; i < 3; i++) { const k = (c.t - 110 - i * 200) / 560; if (k > 0 && k < 1) note(c, c.x + S * (0.5 + (i - 1) * 0.45) + Math.sin(k * 6 + i) * S * 0.14, c.ground - S * (0.8 + k * 1.2), S * 0.38, pal.rainbow[(i * 2) % 6]!, 0.2, 1 - k * k); }
      friends(c, (m, i) => { if (c.a > 0) rise(c, m, pal.cloud.haste, i); });
    },
  },
  // low and fast along the whole row, and home over the top
  rica: {
    hit: 300, end: 900, pose: (p, c) => { dash(c); p.dx = px; p.row = -(c.ground - c.one.ground) * clamp01(c.k * 1.6) * (c.a > 200 ? 1 - clamp01((c.a - 200) / 300) : 1); p.dy = py; p.turn = c.t < 90 ? -0.3 : c.a < 160 ? 0.32 : -0.4 * (1 - clamp01((c.a - 160) / 380)); },
    air: (c) => {
      const y = c.one.y;
      for (let i = 0; i < 4; i++) {
        const k = clamp01((c.t - 90 - i * 24) / 260); const gone = clamp01((c.a - 40) / 260);
        if (k <= 0 || gone >= 1) continue;
        const from = lerp(c.x, c.one.x + c.S * 2, k * 0.35 + gone * 0.6);
        stroke(c, c.pal.white, 0.07 - i * 0.01, 0.8 * (1 - gone)); c.ctx.moveTo(from, y + (i - 1.5) * c.S * 0.26); c.ctx.lineTo(Math.max(from, lerp(c.x, c.one.x + c.S * 2, k)), y + (i - 1.5) * c.S * 0.2); c.ctx.stroke();
      }
      grumps(c, (m, i) => rays(c, m.x, m.y, m.r * 1.5, c.pal.gold.face, c.a - i * 50));
    },
  },
  // a warm cup for the most tired friend
  pufi: {
    hit: 420, end: 1100, pose: (p, c) => { p.turn = 0.3 * swellOf(c); },
    air: (c) => {
      const { ctx, S, pal } = c;
      friends(c, (m, i) => {
        const x = m.x + S * 0.1; const y = m.y - S * 1.2; const up = easeOutBack(clamp01(c.t / 200)); const a = 1 - c.e ** 3;
        const tilt = clamp01((c.k - 0.45) / 0.35) * 0.7;
        ctx.save(); ctx.translate(x + S * 0.5, y - S * 0.24); ctx.scale(up, up); ctx.rotate(-tilt * (1 - c.e)); alpha(c, a);
        // the pot
        ctx.fillStyle = pal.fam[1]!.face; ctx.strokeStyle = pal.fam[1]!.face; ctx.lineWidth = S * 0.09; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-S * 0.2, S * 0.06); ctx.lineTo(-S * 0.48, -S * 0.12); ctx.stroke(); ctx.beginPath(); ctx.arc(S * 0.3, 0, S * 0.15, -1.4, 1.4); ctx.stroke();
        ctx.beginPath(); oval(ctx, 0, 0, S * 0.32, S * 0.27); ctx.fill(); blob(ctx, pal.fam[1]!.edge, 0, -S * 0.25, S * 0.15, S * 0.06);
        ctx.restore();
        if (c.k > 0.6 && c.a < 260) { stroke(c, pal.gold.face, 0.09, 0.9); ctx.moveTo(x, y - S * 0.28); ctx.quadraticCurveTo(x - S * 0.12, y, x - S * 0.1, lerp(y, m.y - S * 0.36, clamp01((c.k - 0.6) / 0.4))); ctx.stroke(); }
        if (c.a > 0) {
          for (let j = 0; j < 3; j++) { const k = clamp01((c.a - j * 70) / 560); if (k <= 0 || k >= 1) continue; stroke(c, pal.white, 0.08, 0.85 * Math.sin(k * Math.PI)); const sx = m.x + (j - 1) * S * 0.36; const sy = m.y - S * 0.2 - k * S * 0.6; ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + S * 0.16, sy - S * 0.16, sx, sy - S * 0.32); ctx.quadraticCurveTo(sx - S * 0.16, sy - S * 0.48, sx, sy - S * 0.62); ctx.stroke(); }
          rise(c, m, pal.gold.light, i);
        }
      });
      domes(c);
    },
  },
  // the lantern lights up the whole field, and a little light goes to every friend
  lici: {
    hit: 330, end: 1000, pose: (p, c) => { p.dy = c.S * 0.4 * swellOf(c); p.k = 1 + 0.08 * swellOf(c); },
    under: (c) => glow(c, c.x + c.S * 0.3, c.y, c.S * 4 * swellOf(c), c.pal.gold.light, 0.7 * swellOf(c)),
    air: (c) => {
      const { ctx, S, pal } = c;
      friends(c, (m, i) => {
        const k = easeInOut(clamp01((c.t - 60 - i * 40) / 270));
        if (k >= 1 && c.a > 0) { rise(c, m, pal.spark, i); return; }
        arc(k, c.x + S * 0.3, c.y - S * 0.4, m.x, m.y - S * 0.3, S * 0.8);
        fill(c, pal.gold.light, 0.5); dot(ctx, px, py, S * 0.26); ctx.fill(); fill(c, pal.gold.face); dot(ctx, px, py, S * 0.14); ctx.fill(); fill(c, pal.white); dot(ctx, px, py, S * 0.07); ctx.fill();
      });
      grumps(c, (m) => rays(c, m.x, m.y, m.r * 1.5, pal.gold.light, c.a, 420));
    },
  },
};

/** Small lights that rise from a friend who was given something. */
function rise(c: Scene, m: Mark, color: string, i: number): void {
  for (let j = 0; j < 4; j++) {
    const k = clamp01((c.a - j * 60) / 520);
    if (k <= 0 || k >= 1) continue;
    fill(c, j % 2 ? c.pal.white : color, 1 - k * k); twinkle(c.ctx, m.x + (noise(i * 9 + j + 3) - 0.5) * c.S * 1.1, m.y + c.S * 0.3 - k * c.S * (0.8 + noise(j + i) * 0.5), c.S * 0.17); c.ctx.fill();
  }
}
function text(c: Scene, word: string, x: number, y: number, size: number, color: string, a: number): void {
  alpha(c, a); c.ctx.fillStyle = color; c.ctx.font = `900 ${Math.round(size)}px ${c.font}`; c.ctx.textAlign = 'center'; c.ctx.textBaseline = 'middle'; c.ctx.fillText(word, x, y);
}

/* ---------------- the acts of a match ---------------- */

interface Act { hero: HeroId; id: number; at: number; look: Look; every: number; marks: Mark[]; one: Mark; mid: Mark; late: Array<{ at: number; e: GameEvent }>; landed: boolean; x: number; y: number }
const DIM_EVERY = 5000;
/** How long a Grump cheered up is still plain to see, at the game's own speed (ms): then it is fading. */
const SEEN = GONE_STEPS * STEP_MS * 0.7;
const INK = '#0d1b3e';

/** The specials on the field just now: their heroes' poses, what is under and over everyone, and what each has still to tell. */
export class Acts {
  /** Whether one landed with weight since this was last asked. */
  thud = false;
  private readonly acts: Act[] = [];
  /** When a special last landed on each one (by its number). */
  readonly got = new Float64Array(64).fill(-1e9);
  private dimAt = -1e9;
  private dimMs = 0;
  private s: GameState | null = null;
  private calm = false;
  private readonly scene: Scene;

  constructor(private readonly field: Field) {
    const m: Mark = { id: -1, side: 1, x: 0, y: 0, ground: 0, r: 0, dome: false };
    this.scene = { ctx: null as unknown as Ctx, pal: null as unknown as Palette, S: 0, font: '', hit: 0, end: 0, all: 1, every: 0, t: 0, k: 0, a: 0, e: 0, x: 0, y: 0, ground: 0, to: [], one: m, mid: m, wide: 0 };
  }

  clear(): void { this.acts.length = 0; this.thud = false; this.got.fill(-1e9); this.dimAt = -1e9; }
  /** The run is over: what was still to be told is dropped, but for the Grumps who leave (their confetti). */
  over(): void { for (const a of this.acts) a.late = a.late.filter((l) => l.e.type === 'gone'); }

  /** Takes a step's reports: a special begins its act, and what it did is kept until it lands. Gives back what is told at once. */
  start(events: readonly GameEvent[], now: number, calm: boolean): readonly GameEvent[] {
    const i = events.findIndex((e) => e.type === 'special' && !e.weak);
    const s = this.s;
    const e = events[i];
    if (!s || e?.type !== 'special') return events;
    const told = events.slice(0, i + 1);
    const look = ACTS[e.hero];
    const u = s.units.find((o) => o.side === 0 && o.hero === e.hero);
    const act: Act = { hero: e.hero, id: u?.id ?? -1, at: now, look, every: look.every ?? 0, marks: [], one: null!, mid: null!, late: [], landed: false, x: e.x, y: e.y };
    const reach = (id: number, dome = false): number => {
      let n = act.marks.findIndex((m) => m.id === id);
      const o = s.units.find((v) => v.id === id);
      if (n < 0 && o) n = act.marks.push({ id, side: o.side, x: 0, y: 0, ground: 0, r: 0, dome }) - 1;
      if (dome && n >= 0) act.marks[n]!.dome = true;
      return Math.max(0, n);
    };
    let j = i + 1;
    for (; j < events.length; j++) {
      const w = events[j]!;
      if (w.type === 'caught' || w.type === 'ready') { told.push(w); continue; }
      if (w.type !== 'cheer' && w.type !== 'restore' && w.type !== 'cloud' && w.type !== 'gone' && w.type !== 'wake' && w.type !== 'hush') break;
      const n = w.type === 'gone' ? reach(w.id) : w.type === 'wake' || w.type === 'hush' ? 0 : reach(w.to, w.type === 'cloud' && w.what === 'shield');
      act.late.push({ at: n, e: w });
    }
    // (at double speed a Grump cheered up is off the field in half the time: the last ball is there while it can still be seen to land)
    if (act.every && s.speed > 1 && act.marks.length > 1) act.every = Math.min(act.every, (SEEN / s.speed - look.hit) / (act.marks.length - 1));
    for (const l of act.late) l.at = now + look.hit + l.at * act.every;
    // (the lantern's light goes to the whole team: a gift of spark is not among the reports)
    if (e.hero === 'lici') for (const o of s.units) if (o.side === 0 && o.alive && o.id !== act.id) reach(o.id);
    const blank = (side: 0 | 1): Mark => ({ id: -1, side, x: 0, y: 0, ground: 0, r: 0, dome: false });
    // a guard goes to the nearest of them, the others to the first (the one it faces)
    const rivals = act.marks.filter((m) => m.side === 1);
    const far = (m: Mark): number => { const o = s.units.find((v) => v.id === m.id)!; return Math.hypot(o.x - e.x, o.y - e.y); };
    act.one = (HEROES[e.hero].role === 'guard' ? rivals.sort((a, b) => far(a) - far(b)) : rivals)[0] ?? blank(1);
    act.mid = blank(1);
    // (in the order they land: a second round may fall on an earlier friend)
    act.late.sort((a, b) => a.at - b.at);
    if (calm) { told.push(...act.late.map((l) => l.e)); act.late.length = 0; act.landed = true; } else if (now - this.dimAt > DIM_EVERY) { this.dimAt = now; this.dimMs = look.hit + 340; }
    this.acts.push(act);
    if (this.acts.length > 4) this.acts.shift();
    return told.concat(this.start(events.slice(j), now, calm));
  }

  /** Moves the acts on, and tells the picture what has landed. */
  frame(s: GameState, now: number, calm: boolean): void {
    this.s = s; this.calm = calm;
    for (let i = this.acts.length - 1; i >= 0; i--) {
      const a = this.acts[i]!;
      if (a.late.length && now >= a.late[0]!.at) {
        const due: GameEvent[] = [];
        while (a.late.length && now >= a.late[0]!.at) {
          const { e } = a.late.shift()!;
          due.push(e);
          const id = e.type === 'gone' ? e.id : 'to' in e ? e.to : -1;
          if (id >= 0) this.got[id % 64] = now;
        }
        this.field.onEvents(due, now);
      }
      if (!a.landed && now - a.at >= a.look.hit) { a.landed = true; if (a.look.heavy) this.thud = true; }
      if (now - a.at >= a.look.end) this.acts.splice(i, 1);
    }
  }
  /** Whether a special is on its way to someone: until it lands nothing shows of what it did. */
  holds(id: number): boolean { for (const a of this.acts) for (const l of a.late) if (('to' in l.e && l.e.to === id) || (l.e.type === 'gone' && l.e.id === id)) return true; return false; }
  /** Whether a hero is in the middle of its act (its bar waits at home meanwhile). */
  busy(id: number): boolean { return !this.calm && this.acts.some((a) => a.id === id); }

  private place(m: Mark, u: Unit | undefined): void {
    if (!u) return;
    const { size: S } = this.field;
    m.r = u.side ? (S / 1.8) * (u.boss >= 0 ? 1.9 : u.grump === 'mini' ? 0.62 : 1) * 0.9 : S * 0.5;
    m.x = this.field.spot(u.x, u.y, u.id); m.ground = this.field.py(u.y); m.y = m.ground - m.r;
  }
  private set(a: Act, now: number): Scene {
    const c = this.scene;
    const S = c.S = this.field.size;
    c.font = this.field.font; c.hit = a.look.hit; c.end = a.look.end; c.every = a.every;
    c.all = 1; c.t = now - a.at;
    if (this.calm) { c.all = Math.min(1, c.t / 140, (a.look.end - c.t) / 260); c.t = a.look.hit + 170; }
    c.k = clamp01(c.t / a.look.hit); c.a = c.t - a.look.hit; c.e = clamp01(c.a / (a.look.end - a.look.hit));
    const units = this.s!.units;
    c.x = this.field.spot(a.x, a.y, a.id); c.ground = this.field.py(units.find((u) => u.id === a.id)?.y ?? a.y); c.y = c.ground - S * 0.5;
    c.to = a.marks;
    for (const m of a.marks) this.place(m, units.find((u) => u.id === m.id && (u.alive || u.side === 0 || u.goneT > 0)));
    const { one, mid } = a;
    if (one.id < 0) { one.x = c.x + S * 1.7; one.ground = c.ground; one.r = S * 0.5; one.y = c.y; }
    let n = 0; mid.x = mid.y = mid.ground = 0;
    for (const m of a.marks) if (m.side === 1) { mid.x += m.x; mid.y += m.y; mid.ground += m.ground; n++; }
    if (n) { mid.x /= n; mid.y /= n; mid.ground /= n; } else { mid.x = one.x; mid.y = one.y; mid.ground = one.ground; }
    c.wide = 0;
    for (const m of a.marks) if (m.side === 1) c.wide = Math.max(c.wide, Math.abs(m.x - mid.x));
    c.one = one; c.mid = mid;
    return c;
  }
  /** Puts a hero where its act has it. False when it has none. */
  pose(id: number, p: Pose, now: number): boolean {
    if (this.calm) return false;
    const a = this.acts.findLast((v) => v.id === id);
    if (!a) return false;
    p.mood = 1;
    a.look.pose?.(p, this.set(a, now));
    return true;
  }
  /** Under everyone: the land dims for a moment (never twice within five seconds), and what lies on the ground. */
  under(ctx: Ctx, now: number, pal: Palette, l: number, t: number, w: number, h: number): void {
    const since = now - this.dimAt;
    if (since < this.dimMs) { ctx.globalAlpha = 0.3 * Math.min(1, since / 90, (this.dimMs - since) / 260); ctx.fillStyle = INK; ctx.fillRect(l, t, w, h); }
    this.paint('under', ctx, now, pal);
  }
  air(ctx: Ctx, now: number, pal: Palette): void { this.paint('air', ctx, now, pal); }
  private paint(what: 'under' | 'air', ctx: Ctx, now: number, pal: Palette): void {
    for (const a of this.acts) { const c = this.set(a, now); c.ctx = ctx; c.pal = pal; a.look[what]?.(c); }
    ctx.globalAlpha = 1;
  }
}
