import { TAU, clamp01, easeInOut, easeOutCubic, lerp, noise } from '../../kit/canvas';
import type { Palette } from './palette';

/**
 * The fireflies that were caught fly along: one after another in a line behind the rocket, like the tail of a kite, so a
 * flight lights up as it goes and the way between two catches has company. A catch sends a wave of light down the line,
 * a burr scares them apart for a moment, and at the end they make a heart over the rocket (a ring round it while they
 * are few); lost, it has them about it. A picture only: they are worth nothing and nothing meets them. They are small,
 * and never fly ahead of the rocket, where what comes is seen.
 */

/** The most that fly along; past them a catch still lights up the line. */
export const MOST = 12;
/** Fewer than this make a ring: a heart cannot be told from so few. */
const HEART = 8;
/** Cells: from the rocket's middle to the first, from one to the next, and how fast the air carries them back, so they hang in a line behind a rocket that hovers. */
const LEAD = 0.85;
const GAP = 0.4;
const DRIFT = 0.8;
/** How long the pop of a caught one hides it, how long it takes to its place, a scare, and all of them to the feast. */
const JOIN = { wait: 130, ms: 460 } as const;
const SCARE = { out: 170, back: 900, far: 1.4 } as const;
const HOME = { ms: 560, each: 22 } as const;

/** `n` places evenly along a heart 2 cells wide about the origin, from its point round (y down). */
function heart(n: number): Array<readonly [number, number]> {
  const at = (t: number) => [Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16] as const;
  const steps = 240;
  const way = [0];
  for (let k = 1; k <= steps; k++) { const [ax, ay] = at(((k - 1) / steps) * TAU); const [bx, by] = at((k / steps) * TAU); way.push(way[k - 1]! + Math.hypot(bx - ax, by - ay)); }
  return Array.from({ length: n }, (_, i) => at((way.findIndex((w) => w >= ((0.5 + i / n) % 1) * way[steps]!) / steps) * TAU));
}

export class Swarm {
  /** How many fly along. */
  n = 0;
  /** Where each is on the line, and where and when it was caught. */
  private readonly line = Array.from({ length: MOST }, () => ({ x: 0, y: 0, fromX: 0, fromY: 0, at: -1e9 }));
  private waveAt = -1e9;
  private scareAt = -1e9;
  /** The feast's (or the comfort's) places about a middle, and when it began. */
  private home: ReadonlyArray<readonly [number, number]> | null = null;
  private homeAt = 0;
  private homeX = 0;
  private homeY = 0;
  private big = false;
  private readonly spot = { x: 0, y: 0 };

  begin(): void { this.n = 0; this.home = null; this.big = false; this.waveAt = this.scareAt = -1e9; }

  /** One is caught at (x, y): it joins at the line's end. */
  join(x: number, y: number, now: number): void {
    this.waveAt = now;
    if (this.n >= MOST) return;
    const last = this.n ? this.line[this.n - 1]! : null;
    const f = this.line[this.n++]!;
    f.x = last ? last.x - GAP : x; f.y = last ? last.y : y; f.fromX = x; f.fromY = y; f.at = now;
  }

  scare(now: number): void { this.scareAt = now; }

  /** The flight is over with the rocket at (x, y): a heart above it when it is won (under it, where the sky's top at `top` is too near), a ring about it otherwise. */
  gather(won: boolean, x: number, y: number, top: number, now: number): void {
    const { n } = this;
    const big = this.big = won && n >= HEART;
    this.home = big ? heart(n) : Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU - Math.PI / 2) * 1.2, Math.sin((i / n) * TAU - Math.PI / 2) * 1.2] as const);
    this.homeAt = now + (won ? 0 : SCARE.out + SCARE.back * 0.4);
    this.homeX = x;
    this.homeY = y + (big ? (y - top > 3.6 ? -2.35 : 2.2) : -0.1);
  }

  /** A frame on: the line follows the rocket at (rx, ry) as a string would, above the grass at `floor`. */
  step(rx: number, ry: number, floor: number, dt: number): void {
    let px = rx; let py = ry; let far = LEAD;
    for (let i = 0; i < this.n; i++) {
      const f = this.line[i]!;
      f.x -= DRIFT * dt;
      const d = Math.hypot(f.x - px, f.y - py);
      if (d > far) { f.x = px + ((f.x - px) * far) / d; f.y = py + ((f.y - py) * far) / d; }
      f.x = Math.min(f.x, rx - LEAD / 2);
      f.y = Math.min(f.y, floor);
      px = f.x; py = f.y; far = GAP;
    }
  }

  /** Where the `i`-th is seen (cells), or null while the pop of its catch still hides it. */
  seen(i: number, now: number, still: boolean): Readonly<{ x: number; y: number }> | null {
    const f = this.line[i]!;
    const { spot, home } = this;
    const t = still ? 1 : (now - f.at - JOIN.wait) / JOIN.ms;
    if (t < 0) return null;
    // each wanders a little about its place
    let x = f.x + (still ? 0 : Math.cos(now / 410 + i * 1.7) * 0.05);
    let y = f.y + (still ? 0 : Math.sin(now / 330 + i * 0.9) * 0.08);
    if (home && home[i]) {
      const k = still ? 1 : easeInOut(clamp01((now - this.homeAt - i * HOME.each) / HOME.ms));
      const beat = still ? 1 : 1 + 0.05 * Math.sin(now / 170);
      x = lerp(x, this.homeX + home[i][0] * beat, k); y = lerp(y, this.homeY + home[i][1] * beat, k);
    }
    const s = now - this.scareAt;
    if (!still && s >= 0 && s < SCARE.out + SCARE.back) {
      const go = s < SCARE.out ? easeOutCubic(s / SCARE.out) : 1 - easeInOut((s - SCARE.out) / SCARE.back);
      // up, back or down, not ahead
      const a = Math.PI / 2 + (0.1 + 0.8 * noise(i * 7 + 3)) * Math.PI;
      x += Math.cos(a) * SCARE.far * go; y -= Math.sin(a) * SCARE.far * go;
    }
    const k = easeInOut(clamp01(t));
    spot.x = lerp(f.fromX, x, k); spot.y = lerp(f.fromY, y, k);
    return spot;
  }

  /** On the canvas: the course's place `cam` at its left edge, the sky's top at `top`. */
  draw(ctx: CanvasRenderingContext2D, pal: Palette, cell: number, cam: number, top: number, now: number, still: boolean): void {
    if (!this.n) return;
    ctx.save();
    const drawn = this.big ? clamp01((now - this.homeAt - HOME.ms) / 300) : 0;
    if (still ? this.big : drawn > 0) {
      // the heart's lights are joined by a thin line, as a constellation's are
      ctx.globalAlpha = 0.5 * (still ? 1 : drawn);
      ctx.strokeStyle = pal.firefly; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1.5, cell * 0.05);
      ctx.beginPath();
      for (let i = 0; i < this.n; i++) { const p = this.seen(i, now, still); if (p) ctx.lineTo((p.x - cam) * cell, top + p.y * cell); }
      ctx.closePath(); ctx.stroke();
    }
    // the glow, the wings, the body and the head: one path each for all of them
    for (let part = 0; part < 4; part++) {
      ctx.globalAlpha = part === 0 ? 0.32 : part === 1 ? 0.85 : 1;
      ctx.fillStyle = part === 0 || part === 2 ? pal.firefly : part === 1 ? pal.white : pal.goldShade;
      ctx.beginPath();
      for (let i = 0; i < this.n; i++) {
        const p = this.seen(i, now, still);
        if (!p) continue;
        const x = (p.x - cam) * cell;
        const y = top + p.y * cell;
        // the wave of light that a catch sends down the line
        const w = still ? 0 : (now - this.waveAt - JOIN.wait - i * 42) / 130;
        const u = cell * (1 + 0.55 * Math.exp(-w * w));
        if (part === 0) { const r = u * (0.21 + (still ? 0 : 0.03 * Math.sin(now / 260 + i * 1.3))); ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
        else if (part === 1) {
          const flap = still ? 0.6 : 0.35 + 0.65 * Math.abs(Math.sin(now / 45 + i));
          for (const side of [-1, 1]) { const a = -Math.PI / 2 + side * 0.62; const l = u * 0.12 * flap; const wx = x + Math.cos(a) * u * 0.1; const wy = y + Math.sin(a) * u * 0.13; ctx.moveTo(wx + Math.cos(a) * l, wy + Math.sin(a) * l); ctx.ellipse(wx, wy, l, u * 0.055, a, 0, TAU); }
        } else if (part === 2) { ctx.moveTo(x + u * 0.115, y); ctx.ellipse(x, y, u * 0.115, u * 0.085, 0, 0, TAU); }
        else { const r = u * 0.055; ctx.moveTo(x + u * 0.1 + r, y - u * 0.01); ctx.arc(x + u * 0.1, y - u * 0.01, r, 0, TAU); }
      }
      ctx.fill();
    }
    ctx.restore();
  }
}
