import { Dice, TAU, clamp01, easeOutCubic } from '../../kit/canvas';
import type { ThingKind } from '../engine/types';
import { artOf } from './brush';
import { BREAK, type Flakes } from './effects';

/** What flies when something gives: crumbs of the same stuff that fall, bounce on the cloth and lie there a while, and dust (they come with cracks.ts). */
type G = CanvasRenderingContext2D;

interface Crumb { on: boolean; x: number; y: number; vx: number; vy: number; a: number; va: number; r: number; long: number; floor: number; life: number; color: string; cut: number; round: boolean }
interface Puff { on: boolean; x: number; y: number; vx: number; vy: number; r: number; age: number; life: number; color: string }

const FALL = 1500;

class Crumbs implements Flakes {
  private readonly pool: Crumb[] = Array.from({ length: 110 }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, r: 1, long: 1, floor: 0, life: 0, color: '', cut: 0, round: false }));
  private readonly puffs: Puff[] = Array.from({ length: 18 }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, r: 1, age: 0, life: 1, color: '' }));
  private readonly dice = new Dice(11);
  readonly one = crumb;

  constructor(private readonly still: boolean) {}

  clear(): void { for (const c of this.pool) c.on = false; for (const p of this.puffs) p.on = false; }

  /** `n` crumbs from (x, y), each about `size` pixels, thrown at up to `speed`, more to where (`ax`, `ay`) points; they land between `far` and `near`. */
  burst(kind: ThingKind, x: number, y: number, n: number, size: number, speed: number, far: number, near: number, ax = 0, ay = -0.6): void {
    let left = this.still ? Math.ceil(n / 3) : n;
    const { s: { crumbs }, shard } = artOf(kind);
    for (const c of this.pool) {
      if (left <= 0) return;
      if (c.on) continue;
      left--;
      const a = this.dice.next() * TAU;
      const v = speed * (0.25 + 0.75 * this.dice.next());
      c.on = true; c.x = x + this.dice.spread() * size; c.y = y + this.dice.spread() * size;
      c.vx = (Math.cos(a) + ax) * v; c.vy = (Math.sin(a) * 0.8 + ay) * v;
      c.a = a; c.va = this.dice.spread() * 14;
      c.r = size * (0.35 + 0.85 * this.dice.next() ** 2); c.long = shard * (1 + this.dice.next() * (shard - 1) * 0.35); c.round = false;
      c.floor = far + (near - far) * this.dice.next(); c.life = 1.5 + this.dice.next() * 1.3;
      c.color = crumbs[Math.floor(this.dice.next() * crumbs.length)]!; c.cut = this.dice.next();
    }
  }
  /** Peas: `n` whole ones that hop out, bounce and roll. */
  peas(kind: ThingKind, x: number, y: number, n: number, r: number, far: number, near: number): void {
    let left = n;
    for (const c of this.pool) {
      if (left <= 0) return;
      if (c.on) continue;
      left--;
      c.on = c.round = true; c.x = x; c.y = y; c.vx = (left - (n - 1) / 2) * r * 11 + this.dice.spread() * r * 4; c.vy = -r * (26 + this.dice.next() * 14); c.a = c.va = 0; c.r = r; c.long = 1;
      c.floor = far + (near - far) * this.dice.next(); c.life = 2.4; c.color = artOf(kind).s.crumbs[0]!; c.cut = 0;
    }
  }
  /** Dust that opens and thins out. */
  dust(kind: ThingKind, x: number, y: number, n: number, r: number): void {
    if (this.still) return;
    let left = n;
    for (const p of this.puffs) {
      if (left <= 0) return;
      if (p.on) continue;
      left--;
      const a = (left / n) * TAU + this.dice.next();
      const v = r * (2.2 + this.dice.next() * 2.4);
      p.on = true; p.x = x; p.y = y; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v * 0.7; p.r = r * (0.5 + this.dice.next() * 0.6); p.age = 0; p.life = 0.38 + this.dice.next() * 0.24; p.color = artOf(kind).s.insideLight;
    }
  }

  drawDust(g: G, dt: number): void {
    const a0 = g.globalAlpha;
    for (const p of this.puffs) {
      if (!p.on) continue;
      p.age += dt;
      const k = p.age / p.life;
      if (k >= 1) { p.on = false; continue; }
      const drag = 0.02 ** dt;
      p.vx *= drag; p.vy *= drag; p.x += p.vx * dt; p.y += p.vy * dt;
      g.globalAlpha = a0 * 0.62 * (1 - k); g.fillStyle = p.color;
      g.beginPath(); g.arc(p.x, p.y, p.r * (0.5 + easeOutCubic(k) * 0.9), 0, TAU); g.fill();
    }
    g.globalAlpha = a0;
  }
  draw(g: G, dt: number): void {
    const a0 = g.globalAlpha;
    for (const c of this.pool) {
      if (!c.on) continue;
      c.life -= dt;
      if (c.life <= 0) { c.on = false; continue; }
      if (c.y < c.floor || c.vy < 0) { c.vy += FALL * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.va * dt; }
      if (c.y >= c.floor && c.vy > 0) {
        c.y = c.floor;
        if (c.vy > 130) { c.vy *= -0.34; c.vx *= 0.5; c.va *= 0.5; } else { c.vy = 0; c.vx = 0; c.va = 0; }
      }
      g.globalAlpha = a0 * clamp01(c.life * 2.5);
      if (c.round) { g.fillStyle = c.color; g.beginPath(); g.arc(c.x, c.y, c.r, 0, TAU); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(c.x - c.r * 0.35, c.y - c.r * 0.38, c.r * 0.24, 0, TAU); g.fill(); } else crumb(g, c.x, c.y, c.r, c.long, c.a, c.cut, c.color);
    }
    g.globalAlpha = a0;
  }
}

/** One crumb: an uneven flake. */
function crumb(g: G, x: number, y: number, r: number, long: number, a: number, cut: number, color: string): void {
  const c = Math.cos(a) * r; const s = Math.sin(a) * r;
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x + c * long, y + s * long);
  g.lineTo(x - s * (0.6 + cut * 0.5) + c * 0.2, y + c * (0.6 + cut * 0.5) + s * 0.2);
  g.lineTo(x - c * long * (0.75 + cut * 0.3), y - s * long * (0.75 + cut * 0.3));
  g.lineTo(x + s * (1.05 - cut * 0.4), y - c * (1.05 - cut * 0.4));
  g.closePath(); g.fill();
}

BREAK.crumbs = (still) => new Crumbs(still);
