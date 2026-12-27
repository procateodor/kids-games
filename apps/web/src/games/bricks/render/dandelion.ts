import { TAU, clamp01, easeInOut, easeOutBack, easeOutCubic, lerp } from '../../kit/canvas';
import { BLOW_STEPS, GRID, MOST_BLOOMS, PADDLE, STEP_MS, inReach, seedAims } from '../engine/game';
import type { GameEvent, GameState } from '../engine/types';
import type { Palette } from './palette';

/**
 * The dandelions on the paddle (D-284). One grows there with each block of a flight, a leaf, a bud, a yellow flower,
 * and closes into a puff at the last; let go, the puff leaps to the ball and opens, and its seeds sail to their blocks.
 * Everything here is drawn round its own middle, so the start card's pictures are the same drawings.
 */
const GROW_MS = 260;
const FADE_MS = 130;
const NOD_MS = 340;
const FLIGHTS = 14;

/** A seed under its little parachute of down, its foot at (0, 0): a piece of the puff. */
export function seedAt(ctx: CanvasRenderingContext2D, pal: Palette, r: number): void {
  const rim = Math.max(0.8, r * 0.13);
  const top = -r * 0.95;
  // (its darker rim first: it is seen on the pale field and on any block)
  for (const [color, more] of [[pal.puff.edge, rim], [pal.puff.face, 0]] as const) {
    ctx.strokeStyle = ctx.fillStyle = color; ctx.lineCap = 'round';
    ctx.lineWidth = r * 0.13 + more * 1.6;
    ctx.beginPath(); ctx.moveTo(0, r * 0.35); ctx.lineTo(0, top * 0.5); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, top * 0.35 + more);
    ctx.lineTo(r * 0.8 + more, top); ctx.lineTo(-r * 0.8 - more, top); ctx.closePath();
    for (const [x, y, w] of [[-0.6, 0.02, 0.27], [-0.22, -0.16, 0.31], [0.22, -0.16, 0.31], [0.6, 0.02, 0.27]] as const) { ctx.moveTo(x * r + w * r + more, top + y * r); ctx.arc(x * r, top + y * r, w * r + more, 0, TAU); }
    ctx.fill();
  }
  // its hairs
  ctx.strokeStyle = pal.puff.edge; ctx.lineWidth = Math.max(0.7, r * 0.07);
  ctx.beginPath();
  for (const k of [-1, 0, 1]) { ctx.moveTo(k * r * 0.1, top * 0.62); ctx.lineTo(k * r * 0.44, top - r * (k ? 0.02 : 0.14)); }
  ctx.stroke();
  ctx.fillStyle = pal.trunk;
  ctx.beginPath(); ctx.ellipse(0, r * 0.45, r * 0.17, r * 0.3, 0, 0, TAU); ctx.fill();
}

/** The closed puff, `r` from its heart to its hairs' ends. `lift` (0 to 1): a tap would open it, and its hairs stand out. */
export function puff(ctx: CanvasRenderingContext2D, pal: Palette, r: number, lift = 0): void {
  const out = r * (1 + 0.14 * lift);
  // a ball of down: tufts all round it, the darker ones under them its rim
  for (const [color, more, down] of [[pal.puff.edge, 0.075, 0.05], [pal.puff.face, 0, 0]] as const) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(0, r * down, out * 0.8, 0, TAU);
    for (let k = 0; k < 12; k++) {
      const a = ((k + 0.5) / 12) * TAU;
      const x = Math.cos(a) * out * 0.78; const y = Math.sin(a) * out * 0.78 + r * down;
      ctx.moveTo(x + out * (0.235 + more), y); ctx.arc(x, y, out * (0.235 + more), 0, TAU);
    }
    ctx.fill();
  }
  // its seeds: a hair each, with a small fork
  ctx.strokeStyle = pal.puff.edge; ctx.lineWidth = Math.max(0.75, r * 0.055); ctx.lineCap = 'round';
  ctx.globalAlpha *= 0.75;
  ctx.beginPath();
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * TAU;
    const far = k % 2 ? 0.8 : 0.62;
    ctx.moveTo(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3); ctx.lineTo(Math.cos(a) * out * far, Math.sin(a) * out * far);
    for (const d of [-0.2, 0.2]) { ctx.moveTo(Math.cos(a) * out * (far - 0.12), Math.sin(a) * out * (far - 0.12)); ctx.lineTo(Math.cos(a + d) * out * (far + 0.08), Math.sin(a + d) * out * (far + 0.08)); }
  }
  ctx.stroke();
  ctx.globalAlpha /= 0.75;
  ctx.fillStyle = pal.trunk;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.24, 0, TAU); ctx.fill();
}

/** One on its stem, its foot at (0, 0), `u` a block's height: `grown` from nothing (0) over leaf, bud and flower to the puff (1). */
export function plant(ctx: CanvasRenderingContext2D, pal: Palette, u: number, grown: number, lift = 0, head = true): void {
  if (grown <= 0) return;
  const tall = u * (0.28 + 0.5 * Math.min(1, grown));
  const green = pal.looks.leaf;
  ctx.lineCap = 'round';
  ctx.strokeStyle = green.edge; ctx.lineWidth = Math.max(2, u * 0.1);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-u * 0.07, -tall * 0.5, 0, -tall); ctx.stroke();
  // two leaves at its foot, toothed as a dandelion's are
  const long = u * 0.36 * Math.min(1, grown * 3);
  ctx.fillStyle = green.face;
  ctx.beginPath();
  for (const d of [-1, 1]) {
    ctx.moveTo(0, 0);
    ctx.lineTo(d * long * 0.3, -long * 0.5); ctx.lineTo(d * long * 0.42, -long * 0.28); ctx.lineTo(d * long * 0.7, -long * 0.6); ctx.lineTo(d * long * 0.74, -long * 0.32);
    ctx.lineTo(d * long * 1.1, -long * 0.34); ctx.quadraticCurveTo(d * long * 0.6, u * 0.04, 0, 0);
  }
  ctx.fill();
  if (!head) return;
  ctx.save();
  ctx.translate(0, -tall);
  if (grown >= 0.99) { ctx.translate(0, -u * 0.24); puff(ctx, pal, u * 0.42, lift); }
  else if (grown > 0.6) {
    // the yellow flower: petals about a heart
    const r = u * 0.26;
    ctx.fillStyle = pal.gold.edge;
    ctx.beginPath();
    for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU; ctx.moveTo(0, u * 0.03); ctx.ellipse(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62 + u * 0.03, r * 0.48, r * 0.3, a, 0, TAU); }
    ctx.fill();
    ctx.fillStyle = pal.gold.face;
    ctx.beginPath();
    for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU; ctx.moveTo(0, 0); ctx.ellipse(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.46, r * 0.28, a, 0, TAU); }
    ctx.fill();
    ctx.fillStyle = pal.gold.light;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.36, 0, TAU); ctx.fill();
  } else if (grown > 0.35) {
    // the bud, a drop of yellow at its tip
    ctx.fillStyle = pal.gold.face;
    ctx.beginPath(); ctx.arc(0, -u * 0.12, u * 0.08, 0, TAU); ctx.fill();
    ctx.fillStyle = green.face;
    ctx.beginPath(); ctx.ellipse(0, -u * 0.03, u * 0.1, u * 0.13, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

interface Fly { on: boolean; x: number; y: number; fx: number; fy: number; t0: number; t1: number; bend: number }

/** What the picture keeps of them from frame to frame. */
export class Dandelions {
  /** How far the one that grows has come, as drawn, and when each closed. */
  private grown = 0;
  private closedAt = -1e9;
  private had = 0;
  private lift = 0;
  /** One let go: when, whether two, where it opened and when. */
  private blownAt = -1e9;
  private blownN = 0;
  private armed = false;
  private lean = 0;
  private openAt = -1e9;
  private ox = 0;
  private oy = 0;
  private bigOpen = false;
  private readonly flights: Fly[] = Array.from({ length: FLIGHTS }, () => ({ on: false, x: 0, y: 0, fx: 0, fy: 0, t0: 0, t1: 0, bend: 0 }));
  /** How far each block's mark (a seed would come here) has faded in. */
  private readonly marks = new Float32Array(GRID.cols * GRID.rows);
  private readonly aims = new Int16Array(16);

  reset(): void {
    this.grown = this.lift = this.had = this.lean = 0;
    this.armed = false;
    this.closedAt = this.blownAt = this.openAt = -1e9;
    this.marks.fill(0);
    for (const f of this.flights) f.on = false;
  }

  onEvent(e: GameEvent, now: number): void {
    if (e.type === 'bloom') this.closedAt = now;
    else if (e.type === 'blow') { this.blownAt = now; this.blownN = e.big ? 2 : 1; }
    else if (e.type === 'open') {
      this.openAt = now; this.ox = e.x; this.oy = e.y; this.bigOpen = e.big;
      e.seeds.forEach((q, k) => {
        const f = this.flights.find((o) => !o.on || o.t1 < now) ?? this.flights[k % FLIGHTS]!;
        f.on = true; f.x = q.x; f.y = q.y; f.fx = q.fx; f.fy = q.fy;
        f.t0 = now + q.from * STEP_MS; f.t1 = now + q.to * STEP_MS; f.bend = (k % 2 ? 1 : -1) * 0.22;
      });
    }
  }

  /** The place of the `i`th on the paddle: the right end's first, then the left's. */
  static spot(i: number, w: number): number { return (i ? -1 : 1) * w * 0.31; }

  /** On the paddle, behind it: `x` its middle and `w` its width in pixels, `y` its top. */
  stems(ctx: CanvasRenderingContext2D, pal: Palette, s: GameState, x: number, y: number, w: number, u: number, now: number, dt: number, still: boolean): void {
    if (!s.cfg.bloom && !s.bloom.n) return;
    const { n } = s.bloom;
    if (n !== this.had) this.grown = 0;
    this.had = n;
    this.armed = s.bloom.armed;
    const ready = this.armed || inReach(s) > 0 ? 1 : 0;
    const leans = this.armed ? 1 : 0;
    this.lean = still ? leans : this.lean + (leans - this.lean) * Math.min(1, dt * 14);
    this.lift = still ? ready : this.lift + (ready - this.lift) * Math.min(1, dt * 12);
    const since = now - this.blownAt;
    for (let i = 0; i < MOST_BLOOMS; i++) {
      const at = x + Dandelions.spot(i, w);
      ctx.save();
      ctx.translate(at, y + u * 0.06);
      const sway = still ? 0 : Math.sin(now / 460 + i * 2) * (0.05 + 0.05 * this.lift);
      if (i < n) {
        const pop = i === n - 1 && !still ? easeOutBack(clamp01((now - this.closedAt) / GROW_MS)) : 1;
        // (told to go, it leans far out over the paddle's end and holds still, drawn back to spring)
        ctx.rotate(sway * (1 - 0.8 * this.lean) + (i ? -1 : 1) * (0.12 + 0.42 * this.lean));
        ctx.scale(0.6 + 0.4 * pop, 0.6 + 0.4 * pop);
        const up = still ? 0 : this.lift * (1 - this.lean) * Math.abs(Math.sin(now / 150)) * u * 0.05;
        ctx.translate(0, -up);
        plant(ctx, pal, u, 1, this.lift);
      } else if (since < NOD_MS && i < this.blownN && !still) {
        // the bare stem nods after what it let go, and folds down
        const k = since / NOD_MS;
        ctx.rotate(Math.sin(k * 9) * 0.25 * (1 - k));
        ctx.scale(1, 1 - k * k);
        plant(ctx, pal, u, 1, 0, false);
      } else if (i === n && s.cfg.bloom) {
        // the next, a step for each block: a bud on its leaves, the yellow flower (and the puff); a step less when the ball comes home
        const to = s.bloom.grown ? 0.25 + (0.5 * s.bloom.grown) / (s.cfg.bloom - 1) : 0;
        this.grown = still ? to : this.grown + (to - this.grown) * Math.min(1, dt * (to > this.grown ? 16 : 7));
        if (this.grown > 0.06) { ctx.rotate(sway + (i ? -0.12 : 0.12)); plant(ctx, pal, u, this.grown); }
      }
      ctx.restore();
    }
  }

  /** Whether a tap would open it now, as drawn: near enough to 1, it stands ready. */
  get ready(): boolean { return this.lift > 0.5 && !this.armed; }

  /** The blocks a tap would send a seed to, each with a small seed on it. Nothing flickers: a mark fades in and out as the ball goes by. */
  reach(ctx: CanvasRenderingContext2D, pal: Palette, s: GameState, u: number, ux: number, dt: number, still: boolean): void {
    const { marks, aims } = this;
    const n = s.status === 'playing' && inReach(s) > 0 ? seedAims(s, aims) : 0;
    const step = still ? 1 : Math.min(1, (dt * 1000) / FADE_MS);
    for (let i = 0; i < marks.length; i++) {
      let on = 0;
      for (let k = 0; k < n; k++) if (aims[k] === i) { on = 1; break; }
      const m = marks[i]!;
      if (!m && !on) continue;
      marks[i] = on ? Math.min(1, m + step) : Math.max(0, m - step);
      if (!s.bricks[i]) { marks[i] = 0; continue; }
      const a = marks[i]!;
      if (a < 0.04) continue;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(((i % GRID.cols) + 0.5) * ux, (GRID.top + (Math.floor(i / GRID.cols) + 0.42) * GRID.bh) * u);
      ctx.scale(0.6 + 0.4 * a, 0.6 + 0.4 * a);
      seedAt(ctx, pal, u * 0.24);
      ctx.restore();
    }
  }

  /** The puff on its way to the ball, the ring as it opens, and the seeds in the air. */
  air(ctx: CanvasRenderingContext2D, pal: Palette, s: GameState, bx: number, by: number, u: number, ux: number, now: number, still: boolean): void {
    if (s.bloom.openAt >= 0 && !still) {
      const k = clamp01((now - this.blownAt) / (BLOW_STEPS * STEP_MS));
      const e = easeInOut(k);
      for (let i = 0; i < this.blownN; i++) {
        const x0 = (s.paddle.x + Dandelions.spot(i, s.paddle.w)) * ux;
        ctx.save();
        ctx.translate(lerp(x0, bx * ux, e), lerp((PADDLE.y - 0.9) * u, by * u, e));
        ctx.rotate((i ? -1 : 1) * k * 1.6);
        puff(ctx, pal, u * lerp(0.42, 0.52, k), 1);
        ctx.restore();
      }
    }
    // a breath: one soft ring that opens where it burst
    const t = (now - this.openAt) / (still ? 420 : 380);
    if (t >= 0 && t < 1) {
      ctx.save();
      ctx.translate(this.ox * ux, this.oy * u);
      ctx.scale(ux / u, 1);
      const r = u * (still ? 2.1 : 0.4 + (this.bigOpen ? 3 : 2.1) * easeOutCubic(t));
      ctx.globalAlpha = 0.45 * (1 - t);
      ctx.strokeStyle = pal.puff.edge; ctx.lineWidth = Math.max(1.5, u * 0.06);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
      ctx.restore();
    }
    for (const f of this.flights) {
      if (!f.on || now < f.t0) continue;
      const k = (now - f.t0) / Math.max(1, f.t1 - f.t0);
      if (k > 1) { f.on = false; continue; }
      if (still) continue;
      const e = 1 - (1 - k) * (1 - k);
      const dx = f.x - f.fx; const dy = f.y - f.fy;
      const side = Math.sin(k * Math.PI) * f.bend;
      ctx.save();
      ctx.translate((f.fx + dx * e - dy * side) * ux, (f.fy + dy * e + dx * side) * u);
      ctx.rotate(Math.atan2(dy, dx) - Math.PI / 2 + (1 - k) * 0.5);
      seedAt(ctx, pal, u * 0.36);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}
