import { TAU, clamp01, easeInOut, easeOutBack, easeOutCubic, lerp, starPath } from '../../kit/canvas';
import { FLOWERS } from '../engine/data';
import { ownReady } from '../engine/game';
import type { GameState, Look } from '../engine/types';
import { drawContestant, newRig } from '../render/art';
import type { Palette } from '../render/palette';
import { drawOwn, setOwn } from './acts';

/**
 * Where the child's own move grows and waits (D-285): a lily pad under the log with three buds. A nudge that lands sends
 * a petal star from the bump to a bud, which opens; with the third the flowers fly together and become a medal with
 * the champion on it, caught in the middle of its move. It lies there, breathing, beside the key that uses it, until the
 * child does; then it leaps to the champion and three new buds come up.
 */
type Ctx = CanvasRenderingContext2D;
const sin = Math.sin;
const cos = Math.cos;
/** Ms: a petal star's way to its bud, a bud's opening, the flowers' gathering, and from the first of it to the medal. */
const FLY = 420;
const OPEN = 200;
const GATHER = 300;
const SPENT = 240;
/** The moment of its move each animal is caught in on its medal, and how large it is there. */
const CAUGHT: readonly (readonly [number, number])[] = [[0.36, 1.05], [0.54, 1.25], [0.34, 1.2], [0.3, 1.15], [0.4, 1.7], [0.5, 1.2], [0.4, 1.35], [0.4, 1.25], [0.3, 1.2], [0.42, 1.15], [0.4, 2.2], [0.4, 1.2]];

function ell(ctx: Ctx, x: number, y: number, rx: number, ry: number, rot = 0): void {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); ctx.fill();
}

/** A water lily `s` tall standing at (x, y): `k` 0 a bud, 1 open. The two are told apart by their shape. */
export function flower(ctx: Ctx, x: number, y: number, s: number, k: number, pal: Palette): void {
  const petal = (a: number, len: number, wide: number, color: string): void => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(x, y);
    const px = sin(a); const py = -cos(a);
    ctx.quadraticCurveTo(x + px * len * 0.5 - py * wide, y + py * len * 0.5 + px * wide, x + px * len, y + py * len);
    ctx.quadraticCurveTo(x + px * len * 0.5 + py * wide, y + py * len * 0.5 - px * wide, x, y);
    ctx.fill();
  };
  const w = s * (0.38 + 0.02 * k);
  // the leaves that hold the bud, folding down as it opens
  petal(-0.25 - 1.15 * k, s * (0.72 - 0.1 * k), w * 0.8, pal.lily.edge); petal(0.25 + 1.15 * k, s * (0.72 - 0.1 * k), w * 0.8, pal.lily.edge);
  for (const side of [-1, 1]) petal(side * (0.16 + 0.92 * k), s * 0.84, w, pal.petal);
  for (const side of [-1, 1]) petal(side * (0.06 + 0.52 * k), s * 0.96, w, pal.flower);
  if (k > 0.3) { ctx.fillStyle = pal.star; ell(ctx, x, y - s * 0.36, s * 0.2 * k, s * 0.16 * k); }
  for (const side of [-1, 1]) petal(side * 0.3 * k, s * (0.74 - 0.14 * k), w * (0.5 + 0.45 * k), pal.petalLight);
}

const RIG = newRig();
/** The medal, `r` in radius about (x, y): a golden rim, a piece of sky, and the champion in the middle of its own move. */
export function medal(ctx: Ctx, look: Look, x: number, y: number, r: number, pal: Palette, now: number): void {
  ctx.fillStyle = pal.gold.edge; ell(ctx, x, y + r * 0.09, r, r);
  ctx.fillStyle = pal.gold.face; ell(ctx, x, y, r, r);
  ctx.fillStyle = pal.pad.light; ell(ctx, x, y, r * 0.84, r * 0.84);
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r * 0.84, 0, TAU); ctx.clip();
  ctx.fillStyle = pal.log.face; ctx.fillRect(x - r, y + r * 0.58, r * 2, r * 0.5);
  const [p, size] = CAUGHT[look.animal]!;
  const u = r * 0.42 * size;
  const rig = setOwn(RIG, look.animal, p, 0);
  rig.dx = 0; if (rig.dy < -0.4) rig.dy = -0.4; rig.squash = Math.min(1.1, rig.squash);
  drawOwn(ctx, look.animal, p, rig, x, x + r * 2.4, y + r * 0.6, u, 1, pal, true);
  drawContestant(ctx, look, rig, x - u * 0.12, y + r * 0.6, u, 1, pal, now);
  ctx.restore();
  ctx.fillStyle = pal.gold.light; ell(ctx, x - r * 0.64, y - r * 0.67, r * 0.12, r * 0.06, -0.8);
}

export class OwnPad {
  /** The place kept for it over the tray, in the picture's pixels (h 0: none yet). */
  x = 0; y = 0; w = 0; h = 0;
  /** The medal has come: the key beside it may show. */
  shown = false;
  private count = -1;
  private readonly flight: number[] = [0, 0, 0];
  private readonly from: number[] = [0, 0, 0];
  private fromY = 0;
  private gather = 0;
  private spent = -1e9;
  private grow = -1e9;

  reset(): void { this.count = -1; this.shown = false; this.gather = 0; this.spent = -1e9; this.grow = -1e9; }

  /**
   * One frame of it. `struck`: the action shown has landed (its flower may come), from the other's side (`ox`, `oy`);
   * `cx`, `cy` the champion the medal goes to when it is used; `mine` the child may press it now, and `ends`: it would end the match.
   */
  draw(ctx: Ctx, s: GameState, now: number, struck: boolean, ox: number, oy: number, cx: number, cy: number, mine: boolean, ends: boolean, pal: Palette, still: boolean): void {
    if (s.cfg.own === undefined || !this.h) return;
    const { x, y, w, h } = this;
    const spot = (i: number): number => x + w / 2 + (i - 1) * h * 0.66;
    const foot = y + h * 0.84;
    if (this.count < 0) { this.count = struck ? s.flowers : Math.min(s.flowers, s.cfg.own); for (let i = 0; i < 3; i++) this.flight[i] = -1e9; this.gather = this.count >= FLOWERS ? -1e9 : 0; }
    if (s.flowers < this.count) { this.count = 0; this.shown = false; this.gather = 0; this.spent = now; this.grow = now + 500; }
    if (struck && s.flowers > this.count) {
      for (let i = this.count; i < s.flowers; i++) { this.flight[i] = still ? -1e9 : now + (i - this.count) * 120; this.from[i] = ox; }
      this.fromY = oy;
      this.count = s.flowers;
      if (this.count >= FLOWERS) this.gather = still ? -1e9 : this.flight[2]! + FLY + OPEN + 80;
    }
    const g = this.gather ? clamp01((now - this.gather) / GATHER) : 0;
    this.shown = ownReady(s) && this.gather !== 0 && now >= this.gather + GATHER;

    // the pad on the water: whole under the buds, and smaller under the medal's place once they are one
    const born = this.gather ? clamp01((now - this.gather - GATHER) / 260) : 0;
    const back = clamp01((now - this.grow) / 380);
    const mx = lerp(x + w / 2, x + h * 0.52, easeInOut(born));
    const my = y + h * 0.5;
    const bob = still ? 0 : sin(now / 700) * h * 0.02;
    const pw = lerp(h * 1.12, h * 0.6, easeInOut(born));
    ctx.fillStyle = pal.shade; ell(ctx, mx, foot + h * 0.09 + bob, pw * 1.03, h * 0.12);
    ctx.fillStyle = pal.lily.edge; ell(ctx, mx, foot + h * 0.045 + bob, pw, h * 0.13);
    ctx.fillStyle = pal.lily.face; ell(ctx, mx, foot + bob, pw, h * 0.13);
    ctx.strokeStyle = pal.lily.light; ctx.lineWidth = Math.max(1, h * 0.02); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(mx - pw * 0.7, foot + bob); ctx.lineTo(mx + pw * 0.7, foot + bob); ctx.stroke();

    // the flowers and buds
    if (g < 1) for (let i = 0; i < 3; i++) {
      const at = this.flight[i]! + FLY;
      const k = i < this.count ? clamp01((now - at) / OPEN) : 0;
      const size = h * 0.52 * (this.grow > 0 && back < 1 ? easeOutBack(clamp01(back * 1.4 - i * 0.14)) : 1);
      const sway = still ? 0 : sin(now / 600 + i * 1.3) * h * 0.012;
      // gathering: up, round each other and into one
      const t = g * g;
      const a = (i / 3) * TAU + g * 5;
      const fx = lerp(spot(i) + sway, mx + cos(a) * h * 0.34 * (1 - t), Math.min(1, g * 1.8));
      const fy = lerp(foot + bob - h * 0.03, my + h * 0.2 + sin(a) * h * 0.2 * (1 - t), Math.min(1, g * 1.8));
      if (size > 1) flower(ctx, fx, fy, size * (1 - 0.35 * t) * (k > 0 && k < 1 ? 0.8 + 0.2 * easeOutBack(k) : 1), k > 0 ? easeOutBack(k) : 0, pal);
      // the petal star on its way
      const f = clamp01((now - this.flight[i]!) / FLY);
      if (i < this.count && f > 0 && f < 1) {
        const e = easeInOut(f);
        const tx = lerp(this.from[i]!, spot(i), e);
        const ty = lerp(this.fromY, foot - h * 0.4, e) - sin(f * Math.PI) * h * 0.9;
        for (let j = 2; j >= 0; j--) { const b = easeInOut(clamp01(f - j * 0.06)); ctx.globalAlpha = j ? 0.5 - j * 0.15 : 1; ctx.fillStyle = j ? pal.petalLight : pal.star; const qx = lerp(this.from[i]!, spot(i), b); const qy = lerp(this.fromY, foot - h * 0.4, b) - sin(clamp01(f - j * 0.06) * Math.PI) * h * 0.9; if (j) ell(ctx, qx, qy, h * 0.07, h * 0.07); else { ctx.beginPath(); starPath(ctx, tx, ty, h * 0.19, f * 7); ctx.fill(); } }
        ctx.globalAlpha = 1;
      }
    }

    // the medal: comes with a ring and one small bounce, and breathes
    if (this.gather && now >= this.gather + GATHER) {
      const q = clamp01((now - this.gather - GATHER) / 360);
      if (q < 1) { ctx.strokeStyle = pal.star; ctx.globalAlpha = 1 - q; ctx.lineWidth = h * 0.09 * (1 - q); ctx.beginPath(); ctx.arc(mx, my, h * (0.4 + 0.5 * easeOutCubic(q)), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
      const breath = still || !mine ? 0 : 0.035 * sin(now / 330);
      // it may be pressed: a ring of gold beads goes round it, and where it would end the match, rays; while it waits it only lies there
      if (mine && q >= 1) {
        const turn = still ? 0 : now / 2600;
        for (let i = 0; i < 12; i++) {
          const a = turn + (i / 12) * TAU;
          const bx = mx + cos(a) * h * 0.62; const by = my + bob + sin(a) * h * 0.62;
          if (ends) {
            ctx.strokeStyle = i % 2 ? pal.star : pal.gold.edge; ctx.lineCap = 'round'; ctx.lineWidth = h * 0.07;
            const far = h * (0.68 + (still ? 0.05 : 0.05 * sin(now / 260 + (i % 2) * 3)));
            ctx.beginPath(); ctx.moveTo(mx + cos(a) * h * 0.57, my + bob + sin(a) * h * 0.57); ctx.lineTo(mx + cos(a) * far, my + bob + sin(a) * far); ctx.stroke();
          } else { ctx.fillStyle = pal.gold.edge; ell(ctx, bx, by, h * 0.045, h * 0.045); ctx.fillStyle = pal.star; ell(ctx, bx, by, h * 0.03, h * 0.03); }
        }
      }
      medal(ctx, s.cfg.player.look, mx, my + bob, h * 0.5 * (q < 1 ? easeOutBack(q) : 1) * (1 + breath), pal, still ? 0 : now);
    }
    // used: it leaps up to the champion and is gone in it
    const gone = (now - this.spent) / SPENT;
    if (gone >= 0 && gone < 1 && !still) {
      const e = easeInOut(gone);
      medal(ctx, s.cfg.player.look, lerp(x + h * 0.52, cx, e), lerp(my, cy, e) - sin(gone * Math.PI) * h * 0.5, h * 0.5 * (1 - 0.6 * e), pal, 0);
    }
  }
}

/**
 * Where the own move would send the other, told on the log itself before it is made: a dotted way and a soft ring on that
 * spot. Where it would end the match (`ends`) one sees that too: rings that open on the water, or a small white flag that waits over its place.
 */
export function reach(ctx: Ctx, x: number, tx: number, y: number, u: number, water: number | null, ends: 'pond' | 'flag' | null, pal: Palette, now: number, still: boolean): void {
  const k = still ? 0.5 : 0.5 + 0.5 * sin(now / 330);
  const ty = water ?? y;
  const size = water === null ? 1 : 1.25;
  ctx.lineCap = 'round';
  // (the water's rings open one after another, as if something had just gone in)
  if (water !== null) for (let i = 0; i < 2; i++) {
    const q = still ? 0.35 + i * 0.4 : (now / 1500 + i / 2) % 1;
    ctx.globalAlpha = 1 - q; ctx.strokeStyle = pal.white; ctx.lineWidth = Math.max(1.5, u * 0.09);
    ctx.beginPath(); ctx.ellipse(tx, ty + u * 0.06, u * (0.7 + 0.85 * q), u * (0.2 + 0.22 * q), 0, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  for (const [color, wide] of [[pal.white, 0.17], [pal.star, 0.09]] as const) {
    ctx.strokeStyle = color; ctx.lineWidth = Math.max(2, u * wide);
    ctx.beginPath(); ctx.ellipse(tx, ty + u * 0.06, u * (0.62 + 0.05 * k) * size, u * (0.17 + 0.014 * k) * size, 0, 0, TAU); ctx.stroke();
  }
  if (ends === 'flag') {
    const top = ty - u * (1.15 + 0.08 * k);
    ctx.strokeStyle = pal.pole; ctx.lineWidth = Math.max(2, u * 0.09); ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx, top); ctx.stroke();
    const sway = still ? 0 : sin(now / 200) * u * 0.06;
    ctx.beginPath(); ctx.moveTo(tx, top); ctx.quadraticCurveTo(tx + u * 0.3, top - sway, tx + u * 0.66, top + sway + u * 0.04); ctx.lineTo(tx + u * 0.62, top + sway + u * 0.44); ctx.quadraticCurveTo(tx + u * 0.3, top + u * 0.4 - sway, tx, top + u * 0.42); ctx.closePath();
    ctx.fillStyle = pal.flag; ctx.fill(); ctx.lineWidth = Math.max(1, u * 0.04); ctx.stroke();
  }
  const from = x + u * 0.75;
  const n = Math.max(2, Math.min(7, Math.round((tx - from) / (u * 0.42))));
  for (let i = 0; i < n; i++) {
    const t = (i + (still ? 0.5 : (now / 700) % 1)) / n;
    const px = lerp(from, tx, t); const py = lerp(y - u * 0.5, ty - u * 0.1, t * t) - sin(t * Math.PI) * u * 0.75;
    ctx.globalAlpha = Math.min(1, 4 * t, 4 * (1 - t));
    ctx.fillStyle = pal.white; ell(ctx, px, py, u * 0.11, u * 0.11); ctx.fillStyle = pal.star; ell(ctx, px, py, u * 0.075, u * 0.075);
  }
  ctx.globalAlpha = 1;
}
