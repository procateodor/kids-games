import { NO_BLEED, type Bleed } from './run';

/*
 * What every canvas board needs and each of the first games wrote for itself (D-183): the canvas kept to its box, its
 * pixel ratio and the screen's margin; a pool of sparks; the numbers that rise where points are won; a shake; and the
 * two flat shapes the boards are built from (a slab and a disc, each on a darker lip, as the app's keys and stickers
 * are). Nothing here allocates once it is made: a board calls these every frame.
 */

export const TAU = Math.PI * 2;
export const clamp = (n: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, n));
export const clamp01 = (n: number): number => Math.max(0, Math.min(1, n));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const easeOutCubic = (t: number): number => 1 - (1 - t) * (1 - t) * (1 - t);
export const easeInOut = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) * (1 - t));
/** Past its end and back: a thing that pops in. */
export const easeOutBack = (t: number): number => { const c = 1.70158; const u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
/** A whole number scrambled into [0, 1): scenery that stands where its place says, with no state. */
export function noise(n: number): number {
  let h = Math.imul(n | 0, 0x9e3779b1);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/**
 * Flat shapes gain nothing past two device pixels per CSS pixel, and a large screen is capped at about four million
 * pixels, so a board holds 60 or 120 frames a second on the screens that offer them (as Snake's board, D-133).
 */
export const MAX_PIXELS = 4_200_000;

/**
 * A board's canvas: its box in CSS pixels (`w` × `h`), the pixel ratio it is drawn at and the screen's margin round the
 * box when the game is drawn full screen (D-177). `begin()` starts a frame with the box's top left corner as the
 * origin, whatever the canvas covers, so a board lays its play out in the box and paints its world on to `left`, `top`,
 * `right` and `bottom`.
 */
export class Surface {
  readonly ctx: CanvasRenderingContext2D;
  w = 1;
  h = 1;
  dpr = 1;
  bleed: Bleed = NO_BLEED;

  constructor(private readonly canvas: HTMLCanvasElement) {
    // `desynchronized`: the browser may show the canvas without waiting for the page's own compositing (a frame less
    // between a press and the picture); elsewhere the hint is ignored
    const ctx = canvas.getContext('2d', { desynchronized: true });
    if (!ctx) throw new Error('Canvas 2D is not available');
    this.ctx = ctx;
  }

  /** The screen's edges in the box's own frame (the box's when the canvas does not bleed). */
  get left(): number { return 0 - this.bleed.left; }
  get top(): number { return 0 - this.bleed.top; }
  get right(): number { return this.w + this.bleed.right; }
  get bottom(): number { return this.h + this.bleed.bottom; }
  get fullW(): number { return this.w + this.bleed.left + this.bleed.right; }
  get fullH(): number { return this.h + this.bleed.top + this.bleed.bottom; }
  get bleeds(): boolean { const b = this.bleed; return b.top + b.right + b.bottom + b.left > 0; }

  /** True when the size or the ratio changed (a board then lays itself out again). */
  resize(cssW: number, cssH: number, dpr: number, bleed: Bleed = NO_BLEED): boolean {
    const w = Math.max(1, cssW);
    const h = Math.max(1, cssH);
    const fullW = w + bleed.left + bleed.right;
    const fullH = h + bleed.top + bleed.bottom;
    // (under 1 only where the kit's governor has asked for fewer pixels, kit/run.ts)
    const wanted = Math.min(2, Math.max(0.5, dpr));
    const ratio = Math.max(0.5, Math.min(wanted, Math.sqrt(MAX_PIXELS / (fullW * fullH))));
    const b = this.bleed;
    const same = w === this.w && h === this.h && ratio === this.dpr && b.top === bleed.top && b.right === bleed.right && b.bottom === bleed.bottom && b.left === bleed.left;
    this.w = w; this.h = h; this.dpr = ratio; this.bleed = bleed;
    // (setting a canvas's size clears it and makes its store anew, even to the size it has: only when it changes)
    const pw = Math.round(fullW * ratio);
    const ph = Math.round(fullH * ratio);
    if (this.canvas.width !== pw) this.canvas.width = pw;
    if (this.canvas.height !== ph) this.canvas.height = ph;
    return !same;
  }

  /** Starts a frame: everything cleared, the box's top left corner at the origin, one unit a CSS pixel. */
  begin(): CanvasRenderingContext2D {
    const { ctx, bleed, dpr } = this;
    ctx.setTransform(dpr, 0, 0, dpr, bleed.left * dpr, bleed.top * dpr);
    ctx.clearRect(-bleed.left, -bleed.top, this.fullW, this.fullH);
    ctx.globalAlpha = 1;
    return ctx;
  }

  /** Paints the whole screen (the box and its margin) in one colour: a board's ground. */
  fill(color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(this.left, this.top, this.fullW, this.fullH);
  }
}

/* ---------------- randomness for the picture (never the engine's) ---------------- */

/** A small generator for what only the picture decides (where a spark flies): the engine's seed is never touched. */
export class Dice {
  private seed: number;
  constructor(seed = 1) { this.seed = seed | 0; }
  next(): number {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0;
    return (this.seed >>> 0) / 4294967296;
  }
  /** From -1 to 1. */
  spread(): number { return this.next() * 2 - 1; }
}

/* ---------------- sparks ---------------- */

interface Spark { on: boolean; x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; pull: number; square: boolean; spin: number }

export interface BurstOptions {
  /** Pixels a second, squared: how hard the sparks fall (confetti, crumbs). 0 floats. */
  gravity?: number;
  /** How long a spark lives, in ms (each a little more or less). */
  life?: number;
  /** The middle of the fan the sparks fly in and its half-width, in radians (all round when left out). */
  angle?: number;
  fan?: number;
  /** Small squares that turn as they fly (crumbs of a brick, confetti), not round sparks. */
  square?: boolean;
}

/**
 * A fixed pool of sparks, in the board's own pixels. `burst` throws a few from a place; `draw` moves and draws them.
 * Under reduced motion a burst is a third of its size and nothing falls far.
 */
export class Particles {
  reduced = false;
  private readonly pool: Spark[];
  private readonly dice = new Dice(7);
  private live = 0;

  constructor(max = 96) {
    this.pool = Array.from({ length: max }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 1, color: '', pull: 0, square: false, spin: 0 }));
  }

  get active(): number { return this.live; }

  clear(): void {
    for (const p of this.pool) p.on = false;
    this.live = 0;
  }

  /** One spark with a speed of its own (a puff behind something that moves). */
  emit(x: number, y: number, vx: number, vy: number, color: string, size: number, life = 400, gravity = 0): void {
    for (const p of this.pool) {
      if (p.on) continue;
      p.on = true; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.color = color; p.size = size; p.max = p.life = life; p.pull = gravity; p.square = false; p.spin = 0;
      this.live++;
      return;
    }
  }

  /** `count` sparks from (x, y), flying at up to `speed` pixels a second, each about `size` pixels in radius. */
  burst(x: number, y: number, color: string, count: number, speed: number, size: number, o: BurstOptions = {}): void {
    let n = this.reduced ? Math.ceil(count / 3) : count;
    const life = o.life ?? 480;
    for (const p of this.pool) {
      if (n <= 0) break;
      if (p.on) continue;
      const a = o.angle === undefined ? this.dice.next() * TAU : o.angle + this.dice.spread() * (o.fan ?? Math.PI);
      const v = speed * (0.4 + this.dice.next() * 0.6);
      p.on = true; p.x = x; p.y = y; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v;
      p.max = p.life = life * (0.7 + this.dice.next() * 0.6);
      p.size = size * (0.6 + this.dice.next() * 0.7); p.color = color; p.pull = o.gravity ?? 0; p.square = !!o.square; p.spin = this.dice.spread() * 9;
      this.live++;
      n--;
    }
  }

  /** Moves the sparks by `dt` seconds and draws them. */
  draw(ctx: CanvasRenderingContext2D, dt: number): void {
    if (!this.live) return;
    const a0 = ctx.globalAlpha;
    const drag = Math.pow(0.05, dt);
    for (const p of this.pool) {
      if (!p.on) continue;
      p.life -= dt * 1000;
      if (p.life <= 0) { p.on = false; this.live--; continue; }
      p.vy += p.pull * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (!p.pull) { p.vx *= drag; p.vy *= drag; } else p.vx *= Math.pow(0.4, dt);
      const k = p.life / p.max;
      ctx.globalAlpha = a0 * Math.min(1, k * 1.8);
      ctx.fillStyle = p.color;
      const r = Math.max(0.75, p.size * (0.5 + k * 0.5));
      if (p.square) {
        const turn = p.spin * (1 - k);
        const c = Math.cos(turn) * r; const s = Math.sin(turn) * r;
        ctx.beginPath();
        ctx.moveTo(p.x + c - s, p.y + s + c); ctx.lineTo(p.x - c - s, p.y - s + c); ctx.lineTo(p.x - c + s, p.y - s - c); ctx.lineTo(p.x + c + s, p.y + s - c);
        ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill();
      }
    }
    ctx.globalAlpha = a0;
  }
}

/* ---------------- the points that rise ---------------- */

interface Pop { on: boolean; x: number; y: number; value: number; text: string; color: string; born: number; big: boolean }

/** How long a number shows, and how soon after another it joins it. */
export const SCORE_POP_MS = 700;
const MERGE_MS = 380;

/**
 * The points for a good move („+10”), rising from where they were won and gone in under a second. Points won close
 * together in time and place are one number that grows rather than a stack (D-170). A board places them where they
 * hide nothing that matters; they keep inside `bounds` when given.
 */
export class ScorePops {
  private readonly pool: Pop[];
  private font = '';
  private fontSize = 0;
  private fontFamily = '';

  constructor(max = 5) {
    this.pool = Array.from({ length: max }, () => ({ on: false, x: 0, y: 0, value: 0, text: '', color: '', born: 0, big: false }));
  }

  clear(): void { for (const p of this.pool) p.on = false; }

  /** `points` won at (x, y); `near`: how close (pixels) to a number still young for the two to become one. */
  add(x: number, y: number, points: number, color: string, now: number, big = false, near = 90): void {
    let free: Pop | null = null;
    let oldest: Pop | null = null;
    for (const p of this.pool) {
      if (!p.on) { free ??= p; continue; }
      if (now - p.born < MERGE_MS && Math.abs(p.x - x) < near && Math.abs(p.y - y) < near) {
        p.value += points; p.text = `+${p.value}`; p.born = now; p.x = (p.x + x) / 2; p.y = Math.min(p.y, y);
        if (big) { p.big = true; p.color = color; }
        return;
      }
      if (!oldest || p.born < oldest.born) oldest = p;
    }
    const p = free ?? oldest!;
    p.on = true; p.x = x; p.y = y; p.value = points; p.text = `+${points}`; p.color = color; p.born = now; p.big = big;
  }

  /** A word in place of a number („Super!”). */
  say(x: number, y: number, text: string, color: string, now: number): void {
    let slot: Pop | null = null;
    for (const p of this.pool) {
      if (!p.on) { slot = p; break; }
      if (!slot || p.born < slot.born) slot = p;
    }
    const p = slot!;
    p.on = true; p.x = x; p.y = y; p.value = 0; p.text = text; p.color = color; p.born = now; p.big = true;
  }

  /**
   * Draws the numbers: `size` is their height in pixels, `outline` the colour round them (the board's ground), `still`
   * keeps them where they were won (reduced motion). `minX`..`maxX` keeps each inside the board.
   */
  draw(ctx: CanvasRenderingContext2D, now: number, size: number, fontFamily: string, outline: string, still: boolean, minX = -Infinity, maxX = Infinity): void {
    let any = false;
    for (const p of this.pool) if (p.on) { any = true; break; }
    if (!any) return;
    const base = Math.round(size);
    if (base !== this.fontSize || fontFamily !== this.fontFamily) { this.fontSize = base; this.fontFamily = fontFamily; this.font = `900 ${base}px ${fontFamily}`; }
    const a0 = ctx.globalAlpha;
    ctx.font = this.font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3, base * 0.26);
    ctx.strokeStyle = outline;
    for (const p of this.pool) {
      if (!p.on) continue;
      const age = (now - p.born) / SCORE_POP_MS;
      if (age >= 1 || age < 0) { p.on = false; continue; }
      const rise = still ? 0 : easeOutCubic(age) * base * 1.5;
      const k = (p.big ? 1.3 : 1) * (still ? 1 : 0.7 + 0.3 * easeOutBack(clamp01(age * 5)));
      const half = base * k * 0.31 * p.text.length;
      ctx.globalAlpha = a0 * clamp01((1 - age) * 2.6);
      ctx.save();
      ctx.translate(clamp(p.x, minX + half + 4, Math.max(minX + half + 4, maxX - half - 4)), p.y - rise);
      ctx.scale(k, k);
      ctx.strokeText(p.text, 0, 0);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, 0, 0);
      ctx.restore();
    }
    ctx.globalAlpha = a0;
  }
}

/* ---------------- a shake ---------------- */

/** The board's shake after a bump: a few pixels that die away in a quarter of a second; none under reduced motion. */
export class Shake {
  reduced = false;
  private amount = 0;
  private readonly dice = new Dice(3);
  /** This frame's offset, written by `step`. */
  x = 0;
  y = 0;

  kick(pixels: number): void { if (!this.reduced) this.amount = Math.max(this.amount, pixels); }
  clear(): void { this.amount = 0; this.x = 0; this.y = 0; }

  step(dt: number): void {
    if (this.amount < 0.2) { this.amount = 0; this.x = 0; this.y = 0; return; }
    this.x = this.dice.spread() * this.amount * 0.5;
    this.y = this.dice.spread() * this.amount * 0.5;
    this.amount *= Math.pow(0.0015, dt);
  }
}

/* ---------------- the two flat shapes ---------------- */

/**
 * A slab: a rounded box in `face` on a lip of `edge` that shows `lip` pixels under it, as the app's keys and cards are
 * drawn. (x, y) is the face's top left corner; the lip reaches past its bottom.
 */
export function slab(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, face: string, edge: string, lip: number): void {
  if (lip > 0) {
    ctx.fillStyle = edge;
    ctx.beginPath(); ctx.roundRect(x, y + lip, w, h, r); ctx.fill();
  }
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
}

/** A disc in `face` on a lip of `edge`, with a short light arc along its upper left when `light` is given (the sticker's sheen). */
export function disc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, face: string, edge: string, lip: number, light?: string): void {
  if (lip > 0) {
    ctx.fillStyle = edge;
    ctx.beginPath(); ctx.arc(x, y + lip, r, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  if (light) {
    ctx.strokeStyle = light;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1, r * 0.14);
    ctx.beginPath(); ctx.arc(x, y, r * 0.72, Math.PI * 1.1, Math.PI * 1.45); ctx.stroke();
  }
}

/** A five-point star's outline about (x, y), `r` to its points: a path to fill. */
export function starPath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, turn = 0): void {
  for (let i = 0; i < 10; i++) {
    const a = turn - Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 ? r * 0.46 : r;
    if (i === 0) ctx.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d); else ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
}

/** A soft flat shadow on the ground under something: an ellipse, never a blur. */
export function groundShadow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill();
}
