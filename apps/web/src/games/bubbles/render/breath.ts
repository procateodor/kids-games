import { TAU, clamp, clamp01, easeInOut, easeOutBack, easeOutCubic, lerp, noise } from '../../kit/canvas';
import { HAND } from '../../kit/firstKeys';
import { COLS, FIELD, FLY, LONG, R, ROW_H, SHOOT, STEP_MS, cellX, cellY, isColor, newSweep, pathPoint, sweep } from '../engine/game';
import type { GameEvent, GameState, Kind } from '../engine/types';
import type { Palette } from './palette';

/**
 * The long breath, as it is seen (D-283): the air of a big haul streams down to Oac's third leaf and becomes a bubble
 * with a curl of wind in it; taken up, it fills his cheeks and shows all it will reach; blown, it goes through the cluster,
 * swells with the bubbles it has swallowed, bursts at its end and lets them rain into the pond. Two of them join
 * into a big one. Everything is measured in bubbles, `u` is one in pixels; nothing is made while drawing.
 */
type G = CanvasRenderingContext2D;
export type DrawBubble = (g: G, kind: Kind, x: number, y: number, r: number, now: number, id: number) => void;

/** The leaf it waits on, across from the bubble that waits. */
export const LEAF = { x: 2.65, y: 12.42, r: 0.45, apart: 0.44 } as const;
/** How the air comes down: so long each puff, one so long after the other; then the bubble is blown up. */
const PUFF = { ms: 420, gap: 22, most: 14 } as const;
const BORN_MS = 380;
const LOAD_MS = 230;
const BURST_MS = 340;
const BACK_MS = 520;
export const HIC = { wait: 760, ms: 260 } as const;
/** A kept breath nobody has touched for so long is pointed at, now and then, until the first one was. */
const POINT = { after: 5200, every: 7000, ms: 2400 } as const;
/** How large it is over his head (two joined hide him if drawn as wide as they fly). */
const HELD = [0, LONG.r[1], 1] as const;

interface Puff { on: boolean; kind: Kind; x: number; y: number; at: number; k: number }
interface Inside { kind: Kind; x: number; y: number; at: number }

/** The bubble of air: see-through, a lip at its foot, a sheen, and the curl that says it is wind. */
export function drawAir(g: G, pal: Palette, x: number, y: number, r: number, lean: number, curl = 1, veil = 0.62): void {
  if (r < 1.5) return;
  const lip = r * 0.13;
  const t = pal.air;
  const a = g.globalAlpha;
  g.globalAlpha = a * veil;
  g.fillStyle = t.face;
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.globalAlpha = a;
  g.fillStyle = t.edge;
  g.beginPath(); g.arc(x, y, r, 0.12, Math.PI - 0.12); g.arc(x, y - lip * 1.6, r, Math.PI - 0.06, 0.06, true); g.closePath(); g.fill();
  g.strokeStyle = t.edge;
  g.lineWidth = Math.max(1.5, r * 0.09);
  g.beginPath(); g.arc(x, y, r - g.lineWidth / 2, 0, TAU); g.stroke();
  g.lineCap = g.lineJoin = 'round';
  if (curl > 0) {
    g.save();
    g.translate(x, y - r * 0.04);
    g.rotate(lean);
    g.scale(r * curl, r * curl);
    g.lineWidth = Math.max(0.13, 1.6 / r);
    g.beginPath();
    g.moveTo(-0.56, 0.22);
    g.bezierCurveTo(-0.2, 0.5, 0.5, 0.36, 0.44, -0.1);
    g.bezierCurveTo(0.38, -0.5, -0.2, -0.46, -0.17, -0.08);
    g.bezierCurveTo(-0.14, 0.14, 0.17, 0.12, 0.17, -0.06);
    g.stroke();
    g.restore();
  }
  g.strokeStyle = t.light;
  g.lineWidth = Math.max(1.2, r * 0.12);
  g.beginPath(); g.arc(x, y, r * 0.74, Math.PI * 1.08, Math.PI * 1.4); g.stroke();
}

export class LongBreaths {
  private readonly puffs: Puff[] = Array.from({ length: PUFF.most * 2 }, () => ({ on: false, kind: 0, x: 0, y: 0, at: 0, k: 0 }));
  private readonly inside: Inside[] = Array.from({ length: 48 }, () => ({ kind: 0, x: 0, y: 0, at: 0 }));
  private held = 0;
  private size = 0;
  /** One lies in the middle of the leaf, two side by side: 0 to 1 between the two. */
  private spread = 0;
  /** When the last one was born on the leaf, was blown, burst and came back; where the last two ended. */
  private bornAt = -1e9;
  blownAt = -1e9;
  sweptAt = -1e9;
  private backAt = -1e9;
  private readonly end = { x: 0, y: 0, r: 0 };
  /** How many he held before the last was taken up or put back. */
  private before = 0;
  private now2 = 0;
  /** Somebody has used the leaf in this run; since when one waits there. */
  private known = false;
  private since = 0;
  /** What will be taken, as last worked out, and what it was worked out for. */
  private readonly way = newSweep();
  private wayAim = NaN;
  private wayRev = -1;
  private wayBig = 0;
  private readonly pt = { x: 0, y: 0 };
  private readonly dash = [0, 0];

  reset(): void {
    for (const p of this.puffs) p.on = false;
    this.bornAt = this.blownAt = this.sweptAt = this.backAt = -1e9;
    this.spread = this.held = this.size = this.before = this.now2 = 0;
    this.known = false;
    this.wayRev = -1;
  }

  /** What a step brought. `let go(kind, x, y, vx, vy)` drops what was inside into the pond. */
  hear(events: readonly GameEvent[], now: number, still: boolean, letGo: (kind: Kind, x: number, y: number, vx: number, vy: number) => void): void {
    for (const e of events) {
      if (e.type === 'breath') {
        this.bornAt = now + (still ? 0 : 440);
        this.since = this.bornAt;
        let i = 0;
        for (const p of events) {
          if (still || i >= PUFF.most || (p.type !== 'pop' && p.type !== 'drop')) continue;
          const at = now + 60 + i * PUFF.gap;
          let q = this.puffs[0]!;
          for (const o of this.puffs) { if (!o.on) { q = o; break; } if (o.at < q.at) q = o; }
          q.on = true; q.kind = isColor(p.kind) ? p.kind : 0; q.x = p.x; q.y = p.y; q.at = at; q.k = noise(i * 7 + 3);
          i++;
        }
      } else if (e.type === 'load') { this.before = this.now2; this.now2 = e.n; this.known = true; }
      else if (e.type === 'breathe') { this.blownAt = now; this.held = 0; this.size = HELD[e.big]!; this.now2 = this.before = 0; }
      else if (e.type === 'gather') {
        if (e.kind === FLY || this.held >= this.inside.length) continue;
        const g = this.inside[this.held++]!;
        g.kind = e.kind; g.x = e.x; g.y = e.y; g.at = now;
      } else if (e.type === 'swept') {
        this.end.x = e.x; this.end.y = e.y; this.end.r = this.size;
        if (!e.carried) { this.backAt = now; continue; }
        this.sweptAt = now;
        for (let i = 0; i < this.held; i++) {
          this.place(i, now, e.x, e.y);
          const dx = this.pt.x - e.x;
          letGo(this.inside[i]!.kind, this.pt.x, this.pt.y, dx * 5 + (noise(i + 40) - 0.5) * 3, -3.5 - noise(i * 3 + 1) * 6 + (this.pt.y - e.y) * 3);
        }
        this.held = 0;
      }
    }
  }

  /** Where the i-th bubble inside is now, into `pt`; what it returns is its size. */
  private place(i: number, now: number, x: number, y: number): number {
    const g = this.inside[i]!;
    const n = this.held;
    const small = Math.min(0.34, (this.size * 0.78) / Math.sqrt(n + 1));
    const a = i * 2.4 + now / 260;
    const far = Math.max(0, this.size - small - 0.08) * Math.sqrt((i + 0.35) / n);
    const k = easeOutCubic(clamp01((now - g.at) / 170));
    this.pt.x = lerp(g.x, x + Math.cos(a) * far, k);
    this.pt.y = lerp(g.y, y + Math.sin(a) * far, k);
    return lerp(R, small, k);
  }

  /** Where a kept breath lies on the leaf: alone in the middle, or two side by side. */
  private slot(i: number): number { return LEAF.x + (i ? 1 : -1) * LEAF.apart * this.spread; }
  /** Where Oac's own bubble waits while he holds a long breath. */
  curX(): number { return this.slot(1); }

  /** How far the one last taken up (or put back) has come, 0 to 1. */
  loading(s: GameState, alpha: number, still: boolean): number {
    return still ? 1 : easeInOut(clamp01(((s.step - s.loadedAt + alpha) * STEP_MS) / LOAD_MS));
  }

  /** On the leaf: those kept, being born, breathing, and the one that came back. */
  leaf(g: G, pal: Palette, s: GameState, u: number, now: number, alpha: number, dt: number, still: boolean, keys: boolean, low: number): void {
    const two = s.breaths > 1 ? 1 : 0;
    this.spread = still ? two : this.spread + (two - this.spread) * Math.min(1, dt * 11);
    const free = s.breaths - s.loaded;
    const k = this.loading(s, alpha, still);
    const y = LEAF.y + (still ? 0 : Math.sin(now / 760) * 0.03);
    for (let i = 0; i < free; i++) {
      let x = this.slot(i);
      let at = y;
      let r = LEAF.r * (1 - 0.06 * this.spread);
      const back = (now - this.backAt) / BACK_MS;
      if (back < 1 && i === free - 1 && !still) {
        const t = easeInOut(clamp01(back));
        x = lerp(this.end.x, x, t) + Math.sin(t * 9) * 0.25 * (1 - t); at = lerp(this.end.y, at, t); r = lerp(this.end.r, r, t);
      } else if (s.loaded === 0 && this.now2 === 0 && i >= free - this.before && k < 1) {
        // (put back: over his head and down again)
        x = lerp(SHOOT.x, x, k); at = lerp(SHOOT.y, at, k) - Math.sin(k * Math.PI) * 0.5; r = lerp(HELD[1]!, r, k);
      }
      const born = i === free - 1 && !s.loaded ? (now - this.bornAt) / BORN_MS : 1;
      if (born < 0) continue;
      const grow = born < 1 ? Math.max(0.05, easeOutBack(clamp01(born))) : 1;
      // (it breathes, slowly, and hops once as it is done)
      const hop = born >= 1 && now - this.bornAt < BORN_MS + 300 ? Math.sin(((now - this.bornAt - BORN_MS) / 300) * Math.PI) * 0.22 : 0;
      const breath = still ? 1 : 1 + 0.045 * Math.sin(now / 620 + i * 2);
      drawAir(g, pal, x * u, (at - hop) * u, r * grow * breath * u, still ? 0 : Math.sin(now / 900 + i) * 0.22);
    }
    // the air that comes down to it
    for (const p of this.puffs) {
      if (!p.on) continue;
      const t = (now - p.at) / PUFF.ms;
      if (t < 0) continue;
      if (t >= 1) { p.on = false; continue; }
      const e = t * t * (1.6 - 0.6 * t);
      const bend = Math.sin(e * Math.PI) * (p.k - 0.7) * 2.4;
      const px = lerp(p.x, this.slot(free - 1), e) + bend;
      const py = lerp(p.y, LEAF.y, e);
      // (each still has the colour of the bubble it was in, and loses it on the way)
      const r = u * (0.17 + p.k * 0.1) * (1 - e * 0.3) * (0.4 + 0.6 * clamp01(t * 5));
      const seen = clamp01(t * 6);
      g.globalAlpha = seen;
      g.fillStyle = pal.air.face;
      g.beginPath(); g.arc(px * u, py * u, r, 0, TAU); g.fill();
      if (p.kind) { g.globalAlpha = seen * (1 - e); g.fillStyle = pal.hues[p.kind]!.face; g.beginPath(); g.arc(px * u, py * u, r, 0, TAU); g.fill(); g.globalAlpha = seen; }
      g.strokeStyle = pal.air.edge; g.lineWidth = Math.max(1.2, u * 0.05);
      g.beginPath(); g.arc(px * u, py * u, r, 0, TAU); g.stroke();
      g.strokeStyle = pal.air.light;
      g.beginPath(); g.arc(px * u, py * u, r * 0.62, Math.PI * 1.05, Math.PI * 1.45); g.stroke();
    }
    g.globalAlpha = 1;
    if (free && !this.known && !s.shot.on && s.status === 'playing') this.point(g, pal, u, now, still, keys, low);
  }

  /** The first time it waits: a hand taps the leaf (or the key says which one it is). */
  private point(g: G, pal: Palette, u: number, now: number, still: boolean, keys: boolean, low: number): void {
    const age = now - this.since - POINT.after;
    if (age < 0) return;
    const t = (age % POINT.every) / POINT.ms;
    if (t >= 1 && !still) return;
    const x = LEAF.x * u;
    const y = (LEAF.y - 0.1) * u;
    const size = clamp(u * 1.35, 34, 58);
    g.save();
    g.globalAlpha = still ? 1 : clamp01(Math.min(t * 6, (1 - t) * 6));
    const down = !still && ((t * 2) % 1) > 0.45 && ((t * 2) % 1) < 0.75;
    if (keys) {
      const w = size * 0.8;
      const lip = w * 0.12;
      const top = y - u * 0.75 - w + (down ? lip * 0.7 : 0);
      g.fillStyle = pal.air.edge; g.beginPath(); g.roundRect(x - w / 2, y - u * 0.75 - w + lip, w, w, w * 0.26); g.fill();
      g.fillStyle = pal.white; g.beginPath(); g.roundRect(x - w / 2, top, w, w, w * 0.26); g.fill();
      g.strokeStyle = pal.air.edge; g.lineWidth = w * 0.1; g.lineCap = g.lineJoin = 'round';
      g.beginPath(); g.moveTo(x + w * 0.16, top + w * 0.28); g.lineTo(x - w * 0.14, top + w * 0.28); g.lineTo(x - w * 0.14, top + w * 0.72); g.lineTo(x + w * 0.16, top + w * 0.72); g.moveTo(x - w * 0.14, top + w * 0.5); g.lineTo(x + w * 0.1, top + w * 0.5); g.stroke();
    } else {
      hand ??= new Path2D(HAND);
      if (down) { g.strokeStyle = pal.gold; g.lineWidth = Math.max(2, u * 0.08); g.beginPath(); g.arc(x, y, u * 0.62, 0, TAU); g.stroke(); }
      const k = size / 48;
      // (where there is no room under the leaf the hand comes from over it: `low` is the picture's edge)
      const from = y + u * 0.4 + size * 0.75 > low ? -1 : 1;
      g.translate(x + u * 0.1 * from, y + from * (u * (from < 0 ? 0.42 : 0.2) + (down ? 0 : u * 0.22))); g.scale(k, k * from); g.translate(-18, -3);
      g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke(hand);
      g.fillStyle = '#c98f00'; g.translate(0, 2); g.fill(hand); g.translate(0, -2);
      g.fillStyle = '#ffb900'; g.fill(hand);
    }
    g.restore();
  }

  /** In his cheeks: the breath over his head, larger with the second one in it. */
  ready(g: G, pal: Palette, s: GameState, u: number, now: number, alpha: number, still: boolean, bob: number): void {
    if (!s.loaded) return;
    const k = this.loading(s, alpha, still);
    const joining = s.loaded === 2;
    const from = this.slot(joining ? 0 : 1);
    const one = HELD[1]!;
    const lean = still ? 0 : Math.sin(now / 420) * 0.3;
    // (it swells as the second one comes into it, and trembles like a drop)
    const joined = joining ? clamp01((k - 0.7) / 0.3) : 0;
    const since = ((s.step - s.loadedAt + alpha) * STEP_MS - LOAD_MS) / 480;
    const shake = !still && since > 0 && since < 1 ? Math.sin(since * 16) * (1 - since) * (joining ? 0.13 : 0.07) : 0;
    const breath = still ? 0 : Math.sin(now / 520) * 0.025;
    const r = joining ? lerp(one, HELD[2]!, easeOutBack(joined)) : lerp(LEAF.r, one, k);
    const x = joining ? SHOOT.x : lerp(from, SHOOT.x, k);
    const y = (joining ? SHOOT.y : lerp(LEAF.y, SHOOT.y, k) - Math.sin(k * Math.PI) * 0.5) - (r - 0.5) * 0.85 + bob;
    g.save();
    g.translate(x * u, y * u);
    g.scale(1 + shake + breath, 1 - shake + breath);
    drawAir(g, pal, 0, 0, r * u, lean);
    g.restore();
    if (joining && k < 1) drawAir(g, pal, lerp(from, SHOOT.x, k) * u, (lerp(LEAF.y, SHOOT.y, k) - Math.sin(k * Math.PI) * 0.5) * u, lerp(LEAF.r, one, k) * (1 - joined) * u, lean);
  }

  private look(s: GameState): void {
    if (s.aim === this.wayAim && s.rev === this.wayRev && s.loaded === this.wayBig) return;
    sweep(s, s.aim, s.loaded, this.way);
    this.wayAim = s.aim; this.wayRev = s.rev; this.wayBig = s.loaded;
  }

  /** While it waits over his head: the way it will take, as wide as it is, under the bubbles. */
  band(g: G, pal: Palette, s: GameState, u: number, now: number, still: boolean): void {
    this.look(s);
    const w = this.way;
    g.save();
    g.beginPath(); g.rect(0, s.ceiling * ROW_H * u - u * 0.05, FIELD.w * u, FIELD.h * u); g.clip();
    g.strokeStyle = pal.air.face;
    g.globalAlpha = 0.6;
    g.lineWidth = LONG.r[s.loaded]! * 2 * u;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(w.pts[0]! * u, w.pts[1]! * u);
    for (let i = 1; i < w.n; i++) g.lineTo(w.pts[i * 2]! * u, w.pts[i * 2 + 1]! * u);
    g.stroke();
    g.restore();
    // small gusts run along it
    g.strokeStyle = pal.air.edge;
    g.globalAlpha = 0.75;
    g.lineWidth = Math.max(2, u * 0.09);
    const gap = 1.1;
    g.beginPath();
    for (let d = 0.9 + (still ? 0 : ((now / 520) % 1) * gap); d < w.len - 0.4; d += gap) {
      pathPoint(w.pts, w.n, d, this.pt);
      const [x, y] = [this.pt.x, this.pt.y];
      pathPoint(w.pts, w.n, d + 0.42, this.pt);
      g.moveTo(x * u, y * u); g.lineTo(this.pt.x * u, this.pt.y * u);
    }
    g.stroke();
    g.globalAlpha = 1;
  }

  /** On the bubbles: a whole rim on those it will take along, a broken one on those that will fall. */
  rims(g: G, pal: Palette, s: GameState, u: number, now: number, still: boolean): void {
    this.look(s);
    const w = this.way;
    const swell = still ? 0 : Math.sin(now / 240) * 0.015;
    for (const pass of [0, 1]) {
      g.strokeStyle = pass ? pal.white : pal.air.edge;
      g.lineWidth = Math.max(pass ? 2 : 3.5, u * (pass ? 0.085 : 0.17));
      g.beginPath();
      for (let i = 0; i < w.nc; i++) this.ring(g, s, w.cells[i]!, u, 0.47 + swell);
      g.stroke();
    }
    if (!w.nl) return;
    this.dash[0] = u * 0.2; this.dash[1] = u * 0.193;
    g.setLineDash(this.dash);
    g.lineCap = 'butt';
    for (const pass of [0, 1]) {
      g.strokeStyle = pass ? pal.white : pal.air.edge;
      g.lineWidth = Math.max(pass ? 1.8 : 3, u * (pass ? 0.08 : 0.15));
      g.beginPath();
      for (let i = 0; i < w.nl; i++) this.ring(g, s, w.loose[i]!, u, 0.46);
      g.stroke();
    }
    g.setLineDash(NONE);
  }
  private ring(g: G, s: GameState, p: number, u: number, r: number): void {
    const row = Math.floor(p / COLS);
    const x = cellX(s, row, p - row * COLS) * u;
    const y = (cellY(s, row) - 0.04) * u;
    g.moveTo(x + r * u, y); g.arc(x, y, r * u, 0, TAU);
  }

  /** How a bubble at (x, y) leans away as the long breath goes by: into `out`, in bubbles. */
  lean(s: GameState, at: { x: number; y: number }, x: number, y: number, out: { x: number; y: number }): void {
    const dx = x - at.x;
    const dy = y - at.y;
    const d = Math.hypot(dx, dy);
    const far = LONG.reach[s.shot.big]! + 1.5;
    const k = d < far && d > 0.1 ? ((far - d) / far) * 0.36 : 0;
    out.x = (dx / (d || 1)) * k; out.y = (dy / (d || 1)) * k;
  }

  /** On its way: drawn out along it, larger with every bubble it has swallowed, which tumble about in it. */
  flight(g: G, pal: Palette, s: GameState, at: number, u: number, now: number, dt: number, still: boolean, bubble: DrawBubble): void {
    const sh = s.shot;
    const base = LONG.r[sh.big]!;
    const want = Math.sqrt(base * base + this.held * 0.085);
    this.size = still ? want : this.size + (want - this.size) * Math.min(1, dt * 16);
    pathPoint(sh.pts, sh.n, at, this.pt);
    const [x, y] = [this.pt.x, this.pt.y];
    pathPoint(sh.pts, sh.n, Math.max(0, at - 0.3), this.pt);
    const a = Math.atan2(y - this.pt.y, x - this.pt.x);
    // the wind it leaves behind: three lines that curl
    if (!still) {
      g.strokeStyle = pal.air.edge; g.lineCap = 'round';
      for (let i = -1; i <= 1; i++) {
        g.globalAlpha = 0.55 - Math.abs(i) * 0.15;
        g.lineWidth = Math.max(1.5, u * 0.08);
        g.beginPath();
        // (square to the way it had there: round a corner they stay side by side)
        for (let q = 0; q <= 6; q++) {
          const d = at - this.size * 0.8 - q * 0.22;
          if (d < 0.2) break;
          pathPoint(sh.pts, sh.n, d - 0.2, this.pt);
          const [bx, by] = [this.pt.x, this.pt.y];
          pathPoint(sh.pts, sh.n, d + 0.2, this.pt);
          const b = Math.atan2(this.pt.y - by, this.pt.x - bx);
          const off = i * this.size * 0.62 + Math.sin(q * 1.1 + now / 60 + i) * 0.08;
          const px = ((this.pt.x + bx) / 2 - Math.sin(b) * off) * u;
          const py = ((this.pt.y + by) / 2 + Math.cos(b) * off) * u;
          if (q) g.lineTo(px, py); else g.moveTo(px, py);
        }
        g.stroke();
      }
      g.globalAlpha = 1;
    }
    for (let i = 0; i < this.held; i++) {
      const r = this.place(i, now, x, y);
      bubble(g, this.inside[i]!.kind, this.pt.x * u, this.pt.y * u, r * u, now, i);
    }
    const wob = still ? 0 : 0.07 * clamp01(at / 1.5) + Math.sin(now / 55) * 0.035 * clamp01(this.held / 3);
    g.save();
    g.translate(x * u, y * u);
    g.rotate(a); g.scale(1 + wob, 1 - wob); g.rotate(-a);
    drawAir(g, pal, 0, 0, this.size * u, now / 200, this.held ? Math.max(0, 1 - this.held / 3) : 1, this.held ? 0.3 : 0.62);
    g.restore();
  }

  /** His cheeks, round with all that air. */
  cheeks(g: G, y: number, f: number, k: number, now: number): void {
    const r = f * 0.42 * k * (1 + (now ? Math.sin(now / 70) * 0.03 : 0));
    for (const side of [-1, 1]) {
      const x = side * f * 0.8;
      g.fillStyle = '#478700';
      g.beginPath(); g.arc(x, y + f * 0.06, r * 1.06, 0, TAU); g.fill();
      g.fillStyle = '#8ee04a';
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      g.fillStyle = '#ff9fb0'; g.globalAlpha = 0.75;
      g.beginPath(); g.ellipse(x + side * r * 0.1, y + r * 0.12, r * 0.42, r * 0.3, 0, 0, TAU); g.fill();
      g.globalAlpha = 1;
    }
  }

  /** So much air: a moment after it burst he has the hiccups, 0 to 1 and back. */
  hic(now: number): number {
    const t = (now - this.sweptAt - HIC.wait) / HIC.ms;
    return t > 0 && t < 1 ? Math.sin(t * Math.PI) : 0;
  }
  /** ... and a last small bubble comes out. */
  hiccup(g: G, pal: Palette, u: number, now: number, x: number, y: number): void {
    const t = (now - this.sweptAt - HIC.wait) / 900;
    if (t <= 0 || t >= 1) return;
    const up = easeOutCubic(t);
    const px = (x + 0.35 * up + Math.sin(t * 9) * 0.07) * u;
    const py = (y - 1.15 * up) * u;
    const r = u * 0.17 * easeOutBack(clamp01(t * 5));
    if (t < 0.86) { drawAir(g, pal, px, py, r, 0, 0); return; }
    const b = (t - 0.86) / 0.14;
    g.strokeStyle = pal.air.edge; g.globalAlpha = 1 - b; g.lineWidth = Math.max(1, u * 0.05);
    g.beginPath(); g.arc(px, py, r * (1 + 0.8 * b), 0, TAU); g.stroke(); g.globalAlpha = 1;
  }

  /** It bursts: its skin opens into a ring, and three small gusts go off. */
  burst(g: G, pal: Palette, u: number, now: number, still: boolean): void {
    const t = (now - this.sweptAt) / BURST_MS;
    if (t < 0 || t >= 1) return;
    const { x, y, r } = this.end;
    const k = easeOutCubic(t);
    g.globalAlpha = 1 - t;
    g.strokeStyle = pal.air.edge;
    g.lineWidth = Math.max(1.5, u * 0.26 * (1 - k));
    g.beginPath(); g.arc(x * u, y * u, (r + (still ? 0 : k * 0.85)) * u, 0, TAU); g.stroke();
    g.strokeStyle = pal.white;
    g.lineWidth = Math.max(1, u * 0.12 * (1 - t));
    g.beginPath(); g.arc(x * u, y * u, (r * 0.8 + (still ? 0 : k * 0.7)) * u, 0, TAU); g.stroke();
    g.globalAlpha = 1;
  }
}
const NONE: number[] = [];
let hand: Path2D | null = null;
