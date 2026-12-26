import { TAU, clamp, clamp01, easeOutCubic, noise } from '../../kit/canvas';
import type { Place } from '../../kit/place';
import { BALL_R, GRID, PADDLE } from '../engine/game';
import type { Palette } from './palette';

/**
 * What floats in the open air between the wall and the paddle, where the ball spends most of its time with nothing to
 * meet: soap bubbles in the morning, dandelion seeds in the golden afternoon, fireflies in the evening. The ball bursts
 * a bubble, whirls a seed away, lights a firefly up. It is picture and sound only: no points, and the rules know nothing
 * of it. Nothing here falls (what falls is a gift), and all of it is drawn behind the wall, the gifts and the ball.
 */
interface Mote {
  x: number; y: number;
  /** Its own size, and the part of a second it is out of step with the others. */
  r: number; off: number;
  /** What a ball that went by gave it, in blocks a second; it dies away. */
  vx: number; vy: number;
  /** When it came, when it burst (-1: it has not), and when a ball last met it. */
  born: number; gone: number; met: number;
}

const MANY = 6;
/** Where they float: down to a little over the paddle, and up to this far under the wall. */
const FOOT = PADDLE.y - 0.9;
const UNDER_WALL = 0.55;
/** How soon a burst bubble is followed by the next (ms). */
const NEXT_MS = 1900;
const COME_MS = 420;
const GLOW_MS = 1500;

export class Air {
  private readonly motes: Mote[] = Array.from({ length: MANY }, (_, i) => ({ x: 0, y: 0, r: 0.3, off: noise(i * 7 + 3) * 9, vx: 0, vy: 0, born: 0, gone: -1, met: -1e9 }));
  private n = 0;
  private hung = false;
  /** What a ball did as it went by: where, and which of them it was. */
  onMet: ((x: number, y: number, i: number, dx: number, dy: number) => void) | null = null;

  reset(): void { this.hung = false; }

  /** A new place for one: each has its own stretch across the field, so a ball seldom goes by without meeting one. */
  private put(m: Mote, i: number, y: number, now: number): void {
    this.n++;
    m.x = clamp(((i + 0.22 + noise(this.n * 13 + i) * 0.56) * 10) / MANY, 0.5, 9.5);
    m.y = y;
    m.r = 0.25 + noise(this.n * 5 + i) * 0.12;
    m.vx = m.vy = 0;
    m.born = now; m.gone = -1; m.met = -1e9;
  }

  /** One frame on. `top` is the wall's foot (blocks down the field); a ball going `dx, dy` was at `bx, by` and has gone `way` since. */
  step(place: Place, top: number, now: number, dt: number, still: boolean): void {
    const high = top + UNDER_WALL;
    if (!this.hung) {
      this.hung = true;
      this.motes.forEach((m, i) => this.put(m, i, high + noise(i * 11 + 5) * Math.max(0.5, FOOT - high), now - COME_MS));
    }
    this.motes.forEach((m, i) => {
      if (m.gone >= 0) { if (now - m.gone > NEXT_MS) this.put(m, i, place === 1 && !still ? FOOT : high + noise(this.n * 3 + i) * Math.max(0.5, FOOT - high), now); return; }
      if (still) return;
      const t = now / 1000 + m.off;
      // a bubble rises, a seed drifts down on the air and is taken up again, a firefly wanders
      m.x += (m.vx + Math.cos(t * 0.9) * 0.16) * dt;
      m.y += (m.vy + (place === 1 ? -0.4 : Math.sin(t * 0.7) * 0.3)) * dt;
      const keep = Math.exp(-dt * 1.7);
      m.vx *= keep; m.vy *= keep;
      m.x = clamp(m.x, 0.5, 9.5);
      if (m.y > FOOT) m.y = FOOT;
      // (at the wall's foot a bubble bursts by itself, with no sound; the others keep under it)
      if (m.y < high) { if (place === 1) m.gone = now; else m.y = high; }
    });
  }

  /** A ball that has just flown from (x0, y0) to (x1, y1): what it met on the way. */
  pass(place: Place, x0: number, y0: number, x1: number, y1: number, now: number): void {
    const wx = x1 - x0; const wy = y1 - y0;
    const long = Math.hypot(wx, wy);
    if (long < 1e-4 || long > 1.5) return;
    this.motes.forEach((m, i) => {
      if (m.gone >= 0 || now - m.met < 700 || now - m.born < COME_MS) return;
      const k = clamp01(((m.x - x0) * wx + (m.y - y0) * wy) / (long * long));
      if (Math.hypot(m.x - x0 - wx * k, m.y - y0 - wy * k) > m.r + BALL_R + 0.04) return;
      m.met = now;
      if (place === 1) m.gone = now;
      else {
        // carried along a little, and to the side it was passed on
        const side = Math.sign((m.x - x0) * wy - (m.y - y0) * wx) || 1;
        m.vx = (wx / long) * 1.6 + side * (wy / long) * 1.9;
        m.vy = (wy / long) * 1.6 - side * (wx / long) * 1.9;
      }
      this.onMet?.(m.x, m.y, i, wx / long, wy / long);
    });
  }

  draw(ctx: CanvasRenderingContext2D, place: Place, pal: Palette, u: number, ux: number, now: number, still: boolean): void {
    this.motes.forEach((m, i) => {
      const come = still ? 1 : clamp01((now - m.born) / COME_MS);
      const x = m.x * ux; const y = m.y * u; const r = m.r * u;
      ctx.save();
      ctx.translate(x, y);
      if (place === 1) this.bubble(ctx, m, r * easeOutCubic(come), pal, now, still);
      else if (place === 2) this.seed(ctx, m, r * 1.25, come, pal, now, still);
      else this.firefly(ctx, m, r, come, pal, now, i, still);
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  }

  /** A soap bubble: a thin skin, a breath of blue in it and light on its shoulder; burst, its skin opens wide and is gone. */
  private bubble(ctx: CanvasRenderingContext2D, m: Mote, r: number, pal: Palette, now: number, still: boolean): void {
    const t = m.gone < 0 ? 0 : (now - m.gone) / 190;
    if (t >= 1 || (t && still) || r < 1) return;
    const wob = still || t ? 0 : Math.sin(now / 210 + m.off) * 0.05;
    ctx.scale((1 + wob) * (1 + t * 0.5), (1 - wob) * (1 + t * 0.5));
    const blue = pal.hues[4]!;
    ctx.fillStyle = blue.light;
    ctx.globalAlpha = 0.24 * pal.air * (1 - t);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = blue.face;
    ctx.globalAlpha = 0.5 * pal.air * (1 - t);
    ctx.lineWidth = Math.max(1, r * 0.1);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
    if (t) return;
    ctx.strokeStyle = pal.white; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.2, r * 0.17);
    ctx.globalAlpha = 0.9 * pal.air;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.68, -2.7, -1.75); ctx.stroke();
  }

  /** A dandelion's seed under its parachute of hairs, swinging from it. */
  private seed(ctx: CanvasRenderingContext2D, m: Mote, r: number, come: number, pal: Palette, now: number, still: boolean): void {
    const whirl = clamp01(1 - (now - m.met) / 900);
    ctx.rotate(still ? 0.15 : Math.sin(now / 620 + m.off) * 0.26 + whirl * whirl * Math.sin(now / 70) * 0.7);
    ctx.strokeStyle = pal.fieldEdge; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1, r * 0.09);
    ctx.globalAlpha = 0.95 * come;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.2); ctx.lineTo(0, r * 0.75);
    for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.4; ctx.moveTo(0, -r * 0.2); ctx.lineTo(Math.cos(a) * r, -r * 0.2 + Math.sin(a) * r * 0.85); }
    ctx.stroke();
    ctx.fillStyle = pal.trunk;
    ctx.beginPath(); ctx.ellipse(0, r * 0.88, r * 0.1, r * 0.2, 0, 0, TAU); ctx.fill();
  }

  /** A firefly: a small dark body with a light that breathes, and shines out when the ball goes by. */
  private firefly(ctx: CanvasRenderingContext2D, m: Mote, r: number, come: number, pal: Palette, now: number, i: number, still: boolean): void {
    const lit = clamp01(1 - (now - m.met) / GLOW_MS);
    const breath = still ? 0.5 : 0.5 + 0.5 * Math.sin(now / 520 + i * 1.9);
    ctx.fillStyle = pal.gold.face;
    ctx.globalAlpha = (0.13 + 0.12 * breath + 0.4 * lit) * come;
    ctx.beginPath(); ctx.arc(0, 0, r * (0.95 + 0.15 * breath + 0.75 * lit), 0, TAU); ctx.fill();
    ctx.fillStyle = pal.gold.light;
    ctx.globalAlpha = (0.55 + 0.45 * Math.max(lit, breath * 0.6)) * come;
    ctx.beginPath(); ctx.arc(0, r * 0.1, r * (0.36 + 0.16 * lit), 0, TAU); ctx.fill();
    ctx.fillStyle = pal.inkText;
    ctx.globalAlpha = 0.75 * come;
    ctx.beginPath(); ctx.ellipse(0, -r * 0.26, r * 0.15, r * 0.24, 0, 0, TAU); ctx.fill();
  }
}

/** The foot of the wall, in blocks down the field: under the lowest row where a block hangs. */
export const footOf = (lowest: number): number => GRID.top + (lowest + 1) * GRID.bh;
