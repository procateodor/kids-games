import { TAU, clamp01, easeOutBack, easeOutCubic, lerp, noise, type Particles } from '../../kit/canvas';
import { blinkAt } from '../../kit/cast';
import type { CollectibleSprites } from '../../kit/collectibles';
import { PACE, REACH, helperAt } from '../engine/board';
import { isHelper, reachOf } from '../engine/game';
import { BEE, BEES, BIG, COL, HIVE, HOLE, JAR, KINDS, ROW, SWEEP, type Blast, type GameState, type Plan } from '../engine/types';
import { BODY, LIMB, RUN, type HelperArt, type Pose } from './helpers';
import type { Palette } from './palette';

/*
 * What is seen when the helpers go off (D-282). All of it runs on the engine's own steps (`clock`), so a fruit leaves just as
 * the hedgehog passes, the jam reaches it or a bee calls, also when a child's next swap makes the crate hurry. What is
 * thrown out of the crate, the neighbours that are pushed and swing back, and the last of the jam go on by themselves while
 * the rest already falls.
 */
type Ctx = CanvasRenderingContext2D;

/** What the shows need of the picture they are drawn in. */
export interface Stage {
  readonly unit: number;
  readonly cols: number;
  readonly rows: number;
  readonly x0: number;
  readonly y0: number;
  readonly pal: Palette;
  readonly art: HelperArt;
  readonly sprites: CollectibleSprites;
  readonly sparks: Particles;
  readonly reducedMotion: boolean;
}

/** A helper at work: its blast, when it began (on the clock), the kind it had, the steps its bees are due, and until when it is seen. */
interface Actor { on: boolean; b: Blast; h: number; kind: number; from: number; until: number; due: number[][] }
/** A fruit (or a lid) thrown out of the crate. */
interface Thrown { on: boolean; what: number; x: number; y: number; vx: number; vy: number; born: number; spin: number }
/** (A helper's lid thrown is LID + the helper: renderer.ts.) */
const LID = 20;
/** How long a helper just made shows what it does, in steps. */
const PROUD = 46;
/** A helper just made: how large it is, `t` steps after its fruit have run together (it lands with a bounce). */
const born = (t: number): number => (t <= 0 ? 0 : t < 16 ? 0.35 + 0.65 * easeOutBack(t / 16) : 1);
const THROWN_FOR = 24;
const PUSH_FOR = 26;

const NO_BLAST: Blast = { i: 0, fx: 0, arg: 0, size: 0, turn: 0, at: 0, to: [] };

export class Shows {
  private readonly actors: Actor[] = Array.from({ length: 24 }, () => ({ on: false, b: NO_BLAST, h: 0, kind: 0, from: 0, until: 0, due: [] }));
  private readonly thrown: Thrown[] = Array.from({ length: 64 }, () => ({ on: false, what: 0, x: 0, y: 0, vx: 0, vy: 0, born: 0, spin: 0 }));
  /** For each cell not picked: when it is pushed, and which way (in cells). */
  private readonly pushAt = new Float64Array(128).fill(-1e9);
  private readonly pushX = new Float32Array(128);
  private readonly pushY = new Float32Array(128);
  /** Which way a picked piece is thrown. */
  readonly throwX = new Float32Array(128);
  readonly throwY = new Float32Array(128);

  private readonly pose: Pose = { shut: false, sway: 0, hop: 0, now: 0, still: false };
  /** The cells the helper picked up will take, and when it was picked up. */
  private lit: number[] = [];
  private litOf = -1;
  private litAt = 0;

  constructor(private readonly on: Stage) {}

  clear(): void {
    for (const a of this.actors) a.on = false;
    for (const t of this.thrown) t.on = false;
    this.pushAt.fill(-1e9);
    this.litOf = -1;
  }
  get busy(): boolean { return this.actors.some((a) => a.on) || this.thrown.some((t) => t.on); }

  private x(i: number): number { return this.on.x0 + ((i % this.on.cols) + 0.5) * this.on.unit; }
  private y(i: number): number { return this.on.y0 + (Math.floor(i / this.on.cols) + 0.5) * this.on.unit; }

  /** A clearing starts at `base` on the clock: who goes off when, which way each piece is thrown and which are only pushed. */
  begin(plan: Plan, s: GameState, base: number): void {
    const { cols } = this.on;
    for (let i = 0; i < s.kind.length; i++) { this.throwX[i] = (noise(i + 3) - 0.5) * 0.7; this.throwY[i] = -0.55; }
    for (const b of plan.blasts) {
      const from = base + b.at;
      const x = b.i % cols;
      const y = Math.floor(b.i / cols);
      const line = b.fx === ROW || b.fx === COL;
      const kind = s.kind[b.i]!;
      const a = this.actors.find((q) => !q.on);
      if (a) {
        a.on = true; a.b = b; a.from = from;
        a.h = line ? b.fx : b.fx === JAR ? (b.size > 1 ? BIG : JAR) : b.fx === BEES ? BEE : HIVE;
        a.kind = kind < HIVE ? kind : 0;
        a.due = b.to.map((round) => round.map((j) => base + (plan.turned.find((q) => q.i === j)?.at ?? plan.at[j]!)));
        const last = Math.max(from, ...a.due.map((d) => d[d.length - 1] ?? from));
        a.until = line ? from + (Math.max(cols, this.on.rows) + 2 + b.size) * PACE.run : b.fx === JAR ? from + REACH[b.size]! * PACE.splash + 16 : last + 16;
      }
      if (!line && b.fx !== JAR) continue;
      const r = REACH[b.size]!;
      for (let i = 0; i < s.kind.length; i++) {
        const dx = (i % cols) - x;
        const dy = Math.floor(i / cols) - y;
        const picked = plan.clear[i] || plan.crates.includes(i);
        if (line) {
          const [along, wide] = b.fx === ROW ? [dx, dy] : [dy, dx];
          const beyond = Math.abs(wide) - b.size;
          if (beyond > 2) continue;
          const way = wide ? Math.sign(wide) : (noise(i) < 0.5 ? -1 : 1);
          const on = Math.sign(along);
          if (picked) {
            if (beyond > 0) continue;
            // (bumped up and on by who runs by)
            this.throwX[i] = b.fx === ROW ? on * 0.55 : way * 0.8; this.throwY[i] = b.fx === ROW ? -0.95 : -0.5 + on * 0.35;
          } else if (beyond > 0) this.push(i, from + Math.abs(along) * PACE.run, b.fx === ROW ? 0 : way, b.fx === ROW ? way : 0, beyond > 1 ? 0.05 : 0.14);
          continue;
        }
        const d = Math.hypot(dx, dy);
        if (!d) continue;
        if (picked && d <= r) { this.throwX[i] = (dx / d) * 0.95; this.throwY[i] = (dy / d) * 0.95 - 0.35; }
        else if (!picked && d < r + 2) this.push(i, from + d * PACE.splash, dx / d, dy / d, 0.17 * (1 - (d - r) / 2.2));
      }
    }
  }
  private push(i: number, at: number, dx: number, dy: number, k: number): void { this.pushAt[i] = at; this.pushX[i] = dx * k; this.pushY[i] = dy * k; }

  /** How far a piece (or a crate) that was only pushed is from its place, in cells times `k`: out, back past it, and still. */
  pushed(i: number, clock: number): number {
    const q = (clock - this.pushAt[i]!) / PUSH_FOR;
    return q <= 0 || q >= 1 || this.on.reducedMotion ? 0 : Math.sin(Math.sqrt(q) * TAU) * (1 - q);
  }
  dx(i: number): number { return this.pushX[i]!; }
  dy(i: number): number { return this.pushY[i]!; }

  /** A piece leaves its cell, thrown the way it was hit. */
  toss(i: number, what: number, clock: number, vx = this.throwX[i]!, vy = this.throwY[i]!): void {
    if (this.on.reducedMotion) return;
    const t = this.thrown.find((q) => !q.on);
    if (!t) return;
    t.on = true; t.what = what; t.x = this.x(i); t.y = this.y(i); t.vx = vx; t.vy = vy; t.born = clock; t.spin = (noise(i + 11) - 0.5) * 2 + vx;
  }

  /** Under the pieces: the jam on the floor of the crate and the light a runner leaves. */
  under(ctx: Ctx, clock: number): void {
    const { pal, unit: u, reducedMotion: still } = this.on;
    for (const a of this.actors) {
      if (!a.on || clock < a.from) continue;
      const t = clock - a.from;
      const x = this.x(a.b.i);
      const y = this.y(a.b.i);
      if (a.b.fx === JAR) {
        const r = REACH[a.b.size]!;
        const grow = still ? 1 : clamp01(t / (r * PACE.splash));
        const fade = 1 - clamp01((t - r * PACE.splash) / 16);
        ctx.globalAlpha = 0.9 * fade;
        ctx.fillStyle = pal.kinds[a.kind]!.face;
        ctx.beginPath(); splat(ctx, x, y, u * (r + 0.15) * easeOutCubic(grow), a.b.i); ctx.fill();
        ctx.globalAlpha = 0.6 * fade;
        ctx.fillStyle = pal.kinds[a.kind]!.light;
        ctx.beginPath(); splat(ctx, x - u * 0.08, y - u * 0.1, u * (r - 0.25) * easeOutCubic(grow) * 0.72, a.b.i + 5); ctx.fill();
      } else if (a.b.fx === ROW || a.b.fx === COL) {
        const row = a.b.fx === ROW;
        const long = still ? 9 : t / PACE.run;
        const fade = still ? 1 - clamp01(t / 16) : 1 - clamp01((t - 8) / 14);
        const w = (a.b.size * 2 + 1) * u * 0.9;
        ctx.save();
        ctx.beginPath(); ctx.rect(this.on.x0, this.on.y0, this.on.cols * u, this.on.rows * u); ctx.clip();
        ctx.fillStyle = pal.hint;
        ctx.globalAlpha = 0.5 * fade;
        ctx.beginPath();
        if (row) ctx.roundRect(x - long * u, y - w / 2, long * u * 2, w, u * 0.3); else ctx.roundRect(x - w / 2, y - long * u, w, long * u * 2, u * 0.3);
        ctx.fill();
        ctx.restore();
      }
      else if (still) {
        // (no bee flies: the cells they call at are lit until each has gone)
        ctx.fillStyle = pal.hint;
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        a.b.to.forEach((round, q) => round.forEach((j, m) => { if (clock < a.due[q]![m]! + 8) ctx.roundRect(this.x(j) - u * 0.46, this.y(j) - u * 0.46, u * 0.92, u * 0.92, u * 0.2); }));
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  /** Over the pieces: who runs and flies, what splashes up, and what is thrown out. */
  over(ctx: Ctx, clock: number, now: number): void {
    const { unit: u, art, sprites, reducedMotion: still } = this.on;
    for (const t of this.thrown) {
      if (!t.on) continue;
      const q = (clock - t.born) / THROWN_FOR;
      if (q >= 1 || q < 0) { t.on = false; continue; }
      const x = t.x + t.vx * u * q * 2.2;
      const y = t.y + (t.vy * q * 2.4 + q * q * 2.6) * u;
      const k = q < 0.15 ? 1 + q * 1.4 : 1.21 * (1 - ((q - 0.15) / 0.85) ** 2);
      ctx.save();
      ctx.translate(x, y); ctx.rotate(t.spin * q * 2.6);
      if (t.what >= LID) art.part(ctx, t.what - LID, LIMB, 0, 0, u * 0.3, 1);
      else { ctx.scale(k, k); sprites.draw(ctx, KINDS[t.what]!, 'plain', 0, 0, u * 0.35); }
      ctx.restore();
    }
    for (const a of this.actors) {
      if (!a.on) continue;
      if (clock >= a.until) { a.on = false; continue; }
      if (still || clock < a.from - 1) continue;
      const t = Math.max(0, clock - a.from);
      if (a.b.fx === ROW || a.b.fx === COL) this.runners(ctx, a, t);
      else if (a.b.fx === JAR) this.jar(ctx, a, t);
      else this.bees(ctx, a, clock, now);
    }
  }

  /** The hedgehog and its little one roll out both ways; the squirrel goes up and its little one down. */
  private runners(ctx: Ctx, a: Actor, t: number): void {
    const { unit: u, art, cols, rows } = this.on;
    const row = a.b.fx === ROW;
    const far = t / PACE.run;
    const k = a.b.size * 2 + 1;
    for (const way of [-1, 1]) {
      const at = way * far;
      const place = (row ? a.b.i % cols : Math.floor(a.b.i / cols)) + at;
      const out = way < 0 ? -0.5 - place : place - (row ? cols : rows) + 0.5;
      if (out > 1.4) continue;
      const x = this.x(a.b.i) + (row ? at * u : 0);
      const y = this.y(a.b.i) + (row ? 0 : at * u);
      ctx.save();
      ctx.globalAlpha = 1 - clamp01(out / 1.4);
      ctx.translate(x, y);
      const grow = 0.75 + 0.25 * clamp01(t / 4);
      if (row) {
        const hop = Math.abs(Math.sin(far * 1.6)) * 0.1 * u;
        ctx.translate(0, -hop);
        ctx.scale(way * grow, grow);
        ctx.rotate((far / (k * 0.45)) * 1.1);
      } else {
        ctx.scale(grow, grow * (way > 0 ? -1 : 1));
        ctx.rotate(Math.sin(far * 2.6) * 0.16);
      }
      art.part(ctx, a.b.fx, RUN, 0, 0, 0, (k === 1 ? 1.02 : k * 0.93));
      ctx.restore();
    }
  }

  /** The lid is off: the glass jumps and is gone, and the jam comes up in drops. */
  private jar(ctx: Ctx, a: Actor, t: number): void {
    const { unit: u, pal } = this.on;
    const x = this.x(a.b.i);
    const y = this.y(a.b.i);
    const r = REACH[a.b.size]!;
    const tone = pal.kinds[a.kind]!;
    const q = clamp01(t / (r * PACE.splash + 13));
    if (q >= 1) return;
    const n = 7 + a.b.size * 3;
    for (let k = 0; k < n; k++) {
      const turn = (k / n) * TAU + noise(k + a.b.i) * 0.5;
      const d = u * (r + 0.5) * easeOutCubic(q) * (0.6 + noise(k + 40) * 0.5);
      const up = Math.sin(q * Math.PI) * u * (0.5 + 0.12 * a.b.size);
      const size = u * (0.11 + noise(k + 80) * 0.1) * (1 - q * q) * (1 + a.b.size * 0.12);
      const px = x + Math.cos(turn) * d;
      const py = y + Math.sin(turn) * d - up;
      ctx.fillStyle = tone.face;
      ctx.beginPath(); ctx.arc(px, py, size, 0, TAU); ctx.fill();
      ctx.fillStyle = tone.light;
      ctx.beginPath(); ctx.arc(px - size * 0.3, py - size * 0.3, size * 0.36, 0, TAU); ctx.fill();
    }
  }

  /** Bees on their rounds: out of the hive, or from the bee's own cell; what they bring; and home, up over the crate. */
  private bees(ctx: Ctx, a: Actor, clock: number, now: number): void {
    const { unit: u, art } = this.on;
    const hx = this.x(a.b.i);
    const hy = this.y(a.b.i);
    const sweep = a.b.fx === SWEEP;
    if (sweep) {
      // the hive hums on its place till the last is out, then it is gone
      const k = 1 - clamp01((clock - a.until + 14) / 9);
      if (k > 0) {
        const hum = Math.sin(clock * 0.9) * 0.05;
        ctx.save(); ctx.translate(hx, hy); ctx.scale((a.b.arg < 0 ? 1.5 : 1.12) * (1 + hum) * k, (a.b.arg < 0 ? 1.5 : 1.12) * (1 - hum) * k);
        art.part(ctx, HIVE, BODY, 0, 0, 0);
        ctx.restore();
      }
    }
    const every = sweep && a.b.to.length > 26 ? 2 : 1;
    for (let q = 0; q < a.b.to.length; q += every) {
      const round = a.b.to[q]!;
      const due = a.due[q]!;
      let fx = hx;
      let fy = hy;
      let start = sweep ? due[0]! - PACE.fly - 2 : a.from;
      if (clock < start) continue;
      let done = true;
      for (let m = 0; m < round.length; m++) {
        const x = this.x(round[m]!);
        const y = this.y(round[m]!) - u * 0.12;
        const end = due[m]!;
        if (clock < end) {
          const t = clamp01((clock - start) / Math.max(1, end - start));
          const e = t * t * (3 - 2 * t);
          const bow = Math.sin(t * Math.PI) * u * (0.35 + 0.25 * noise(q * 7 + m)) * (q % 2 ? 1 : -1);
          const len = Math.max(1, Math.hypot(x - fx, y - fy));
          const bx = lerp(fx, x, e) - ((y - fy) / len) * bow;
          const by = lerp(fy, y, e) + ((x - fx) / len) * bow - Math.sin(t * Math.PI) * u * 0.25;
          this.trail(ctx, fx, fy, bx, by);
          if (a.b.turn && (sweep || (q === 0 && m === 0))) art.draw(ctx, sweep ? helperOf(a.b.turn, q) : a.b.turn, a.kind, bx, by + u * 0.3, CARRIED, sweep ? 0.6 : 0.95);
          art.bee(ctx, bx, by, sweep ? 0.62 : 0.85, x < fx ? -1 : 1, 0, now, false, false);
          done = false;
          break;
        }
        fx = x; fy = y; start = end;
      }
      if (!done) continue;
      // home: up and away
      const t = (clock - start) / 16;
      if (t >= 1) continue;
      ctx.globalAlpha = 1 - t * t;
      art.bee(ctx, fx + (q % 2 ? 1 : -1) * t * u * 0.9, fy - t * t * u * 2.6, (sweep ? 0.62 : 0.85) * (1 - 0.3 * t), q % 2 ? 1 : -1, 0, now, false, true);
      ctx.globalAlpha = 1;
    }
  }
  /** Three dots behind a bee. */
  private trail(ctx: Ctx, fx: number, fy: number, x: number, y: number): void {
    const { unit: u, pal } = this.on;
    ctx.fillStyle = pal.white;
    ctx.beginPath();
    for (let k = 1; k <= 3; k++) { const px = lerp(x, fx, k * 0.13); const py = lerp(y, fy, k * 0.13); const r = u * (0.075 - k * 0.015); ctx.moveTo(px + r, py); ctx.arc(px, py, r, 0, TAU); }
    ctx.fill();
  }

  /** A helper as it lives in the crate: it lands with a bounce where it is born and shows itself, blinks, sways, and gives a hop now and then. */
  alive(ctx: Ctx, h: number, kind: number, x: number, y: number, k: number, i: number, calm: boolean, now: number, since: number): void {
    const { pose } = this;
    const { unit: u, art, reducedMotion } = this.on;
    const still = calm || reducedMotion;
    const age = calm ? 1e9 : since;
    pose.now = now + i * 137; pose.still = still;
    pose.shut = !still && blinkAt(now, noise(i + 21) * 3.6) > 0.4;
    pose.sway = still ? 0 : Math.sin(now / 620 + i * 1.3);
    // (every five seconds or so, each in its own time)
    const rest = (now + noise(i + 9) * 5200) % 5200;
    pose.hop = still || rest > 520 ? 0 : Math.sin((rest / 520) * Math.PI);
    if (!still && rest < 520) pose.sway = Math.sin(rest / 42);
    let grow = 1;
    if (!still && age < PROUD) {
      grow = born(age);
      if (grow <= 0) return;
      const e = clamp01((age - 14) / (PROUD - 14));
      if (age > 14) { pose.hop = Math.abs(Math.sin(e * TAU)) * (1 - e); pose.sway = Math.sin(age * 0.7) * (1 - e); pose.shut = e > 0.1 && e < 0.7; }
      // it leaps up out of its fruit and comes down on its feet
      y -= Math.sin(clamp01(age / 18) * Math.PI) * u * 0.34;
      if (age > 17 && age < 27) { const q = Math.sin(((age - 17) / 10) * Math.PI); ctx.save(); ctx.translate(x, y + u * 0.4); ctx.scale(1 + q * 0.13, 1 - q * 0.16); art.draw(ctx, h, kind, 0, -u * 0.4, pose, k); ctx.restore(); return; }
    }
    art.draw(ctx, h, kind, x, y, pose, k * grow);
  }

  /** Under the pieces: the cells a helper picked up (or hinted) will take, and once the ones a newborn could. */
  light(ctx: Ctx, s: GameState, now: number, clock: number, bornAt: ArrayLike<number>, newborn: ArrayLike<number>): void {
    const { unit: u, pal, cols, reducedMotion } = this.on;
    const cell = (i: number, k: number) => { const r = u * 0.46 * k; ctx.roundRect(this.x(i) - r, this.y(i) - r, r * 2, r * 2, u * 0.2 * k); };
    const shown = s.sel >= 0 ? s.sel : s.hintA === s.hintB ? s.hintA : -1;
    const picked = s.phase === 'idle' && shown >= 0 && isHelper(s, shown) ? shown : -1;
    if (picked >= 0) {
      const of = picked * 1000 + s.movesMade;
      if (of !== this.litOf) { this.litOf = of; this.lit = reachOf(s, picked); this.litAt = now; }
      const t = (now - this.litAt) / 45;
      ctx.fillStyle = pal.hint;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      for (const i of this.lit) {
        const far = Math.hypot((i % cols) - (picked % cols), Math.floor(i / cols) - Math.floor(picked / cols));
        const k = reducedMotion ? 1 : clamp01((t - far) / 3);
        if (k > 0) cell(i, k);
      }
      ctx.fill();
      ctx.globalAlpha = 1;
    } else {
      this.litOf = -1;
      if (s.hintA >= 0 && s.phase === 'idle') { ctx.fillStyle = pal.hint; ctx.globalAlpha = 0.75; ctx.beginPath(); cell(s.hintA, 1); cell(s.hintB, 1); ctx.fill(); ctx.globalAlpha = 1; }
    }
    if (reducedMotion || s.status !== 'playing') return;
    ctx.fillStyle = pal.hint;
    for (let i = 0; i < s.kind.length; i++) {
      const age = clock - bornAt[i]! - 16;
      if (age <= 0 || age >= 30) continue;
      const h = s.clearing[i] === 2 ? newborn[i]! : helperAt(s, i);
      if (h !== ROW && h !== COL && h !== JAR && h !== BIG) continue;
      // a breath of light runs out the way it will go
      ctx.beginPath();
      for (let j = 0; j < s.kind.length; j++) {
        if (s.kind[j] === HOLE || j === i) continue;
        const dx = (j % cols) - (i % cols);
        const dy = Math.floor(j / cols) - Math.floor(i / cols);
        const far = Math.hypot(dx, dy);
        if (h === ROW ? dy : h === COL ? dx : far > (h === JAR ? 1.5 : 2.3)) continue;
        const q = 1 - Math.abs(age / 5 - far - 0.6) / 1.8;
        if (q > 0) cell(j, q);
      }
      ctx.globalAlpha = 0.7;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

const CARRIED = { shut: false, sway: 0, hop: 0, now: 0, still: true };
/** The helper a hive's `q`-th bee brings where it makes helpers `turn` (runners go one along, one down). */
const helperOf = (turn: number, q: number): number => (turn === ROW || turn === COL ? (q % 2 ? COL : ROW) : turn);

/** A splash about (x, y): a round blot with tongues, `r` to their tips. */
function splat(ctx: Ctx, x: number, y: number, r: number, seed: number): void {
  const n = 11;
  for (let k = 0; k <= n; k++) {
    const a = (k / n) * TAU;
    const tip = r * (0.88 + noise((k % n) + seed * 13) * 0.2);
    const px = x + Math.cos(a) * tip;
    const py = y + Math.sin(a) * tip;
    if (!k) { ctx.moveTo(px, py); continue; }
    const mid = a - TAU / n / 2;
    ctx.quadraticCurveTo(x + Math.cos(mid) * r * 0.72, y + Math.sin(mid) * r * 0.72, px, py);
  }
  ctx.closePath();
}
