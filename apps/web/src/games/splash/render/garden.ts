import { TAU, clamp01, easeOutBack, noise } from '../../kit/canvas';
import type { GameEvent, Room } from '../engine/types';
import { gateOf } from '../engine/world';
import type { Ground, Palette } from './palette';

/**
 * What a washed trail grows (D-220): where a Mudling was washed the ground turns green and a flower of the place comes
 * up; once the room is clean the green runs out from there over the whole of it, thin after a room of the way and
 * thick, with butterflies, after a trail's last one. So the picture keeps what the child has done, and the end of a
 * trail is a garden and not an empty floor. All of it lies on the ground, under everyone and everything that is
 * played with, and is still: a plant that has come up is painted into the room's kept picture (`Bed.bake`) and costs
 * nothing after. Comes with the places' own things (render/places.ts); without it the floor stays as it was.
 */
type Ctx = CanvasRenderingContext2D;

/** What the garden asks of the picture: a tile in pixels, a place in it, and the room's kept picture (`made`: how often it was painted anew). */
export interface Bed {
  readonly unit: number;
  readonly made: number;
  X(x: number): number;
  Y(y: number): number;
  bake(paint: (c: Ctx) => void): boolean;
}

const GROW_MS = 520;
/** The way the green runs from the last washed one: ms a tile. */
const RUN_MS = 62;
const MOST = 150;

const oval = (c: Ctx, x: number, y: number, rx: number, ry: number, color: string, turn = 0): void => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, TAU); c.fill(); };
const line = (c: Ctx, w: number, color: string, x0: number, y0: number, x1: number, y1: number, x2: number, y2: number): void => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x1, y1, x2, y2); c.stroke(); };
/** A stalk with two leaves; its top is at (lean, -h). */
const stalk = (c: Ctx, pal: Palette, h: number, lean = 0): void => { line(c, 0.05, pal.leaf.edge, 0, 0, 0, -h * 0.5, lean, -h); oval(c, -0.1, -h * 0.28, 0.12, 0.05, pal.leaf.face, 0.55); oval(c, 0.1, -h * 0.4, 0.11, 0.045, pal.leaf.face, -0.55); };
const petals = (c: Ctx, x: number, y: number, r: number, n: number, color: string, heart: string): void => {
  c.fillStyle = color; c.beginPath();
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU; const px = x + Math.cos(a) * r * 0.66; const py = y + Math.sin(a) * r * 0.6; c.moveTo(px + r * 0.42, py); c.ellipse(px, py, r * 0.42, r * 0.3, a, 0, TAU); }
  c.fill(); oval(c, x, y, r * 0.36, r * 0.33, heart);
};

/** The plants, their foot at (0, 0), in tiles; `c1` is the flower's own colour. */
type Plant = (c: Ctx, pal: Palette, c1: string) => void;
const daisy: Plant = (c, pal, c1) => { stalk(c, pal, 0.36, 0.03); petals(c, 0.03, -0.4, 0.17, 8, c1, c1 === pal.gold.face ? pal.wood.edge : pal.gold.face); };
const tulip: Plant = (c, pal, c1) => {
  line(c, 0.05, pal.leaf.edge, 0, 0, 0.02, -0.2, 0, -0.38); line(c, 0.09, pal.leaf.face, -0.02, 0, -0.18, -0.12, -0.16, -0.3); line(c, 0.09, pal.leaf.face, 0.02, 0, 0.18, -0.1, 0.15, -0.26);
  c.fillStyle = c1; c.beginPath(); c.moveTo(-0.14, -0.6); c.lineTo(-0.06, -0.5); c.lineTo(0, -0.63); c.lineTo(0.06, -0.5); c.lineTo(0.14, -0.6); c.bezierCurveTo(0.18, -0.36, 0.08, -0.32, 0, -0.32); c.bezierCurveTo(-0.08, -0.32, -0.18, -0.36, -0.14, -0.6); c.fill();
};
const bell: Plant = (c, pal, c1) => { line(c, 0.045, pal.leaf.edge, 0, 0, -0.04, -0.42, 0.18, -0.5); line(c, 0.08, pal.leaf.face, 0, 0, -0.16, -0.08, -0.2, -0.26); for (const [x, y] of [[0.17, -0.42], [0.04, -0.36], [-0.04, -0.22]] as const) { c.fillStyle = c1; c.beginPath(); c.arc(x, y, 0.075, Math.PI, 0); c.lineTo(x + 0.1, y + 0.09); c.lineTo(x - 0.1, y + 0.09); c.fill(); } };
const sun: Plant = (c, pal, c1) => { stalk(c, pal, 0.6, -0.02); petals(c, -0.02, -0.66, 0.24, 11, c1, pal.wood.edge); };
const wheat: Plant = (c, pal, c1) => { for (const d of [-1, 0, 1]) { line(c, 0.035, pal.hat.straw.edge, d * 0.04, 0, d * 0.06, -0.3, d * 0.16, -0.5); for (let i = 0; i < 3; i++) oval(c, d * (0.12 + i * 0.025), -0.4 - i * 0.09, 0.045, 0.07, c1, d * 0.3); } };
const bed: Plant = (c, pal, c1) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; oval(c, Math.cos(a) * 0.15, -0.16 + Math.sin(a) * 0.1, 0.15, 0.12, i % 2 ? pal.leaf.face : pal.leaf.edge, a); } oval(c, 0, -0.2, 0.14, 0.12, c1); oval(c, -0.03, -0.23, 0.06, 0.05, pal.leaf.light); };
const berry: Plant = (c, pal, c1) => { bed(c, pal, pal.leaf.face); for (const [x, y] of [[-0.17, -0.08], [0.13, -0.05], [0.02, -0.24]] as const) { oval(c, x, y, 0.065, 0.075, c1); oval(c, x - 0.02, y - 0.02, 0.018, 0.018, pal.white); } };
const mush: Plant = (c, pal, c1) => { for (const [x, s] of [[-0.09, 1], [0.15, 0.68]] as const) { c.fillStyle = pal.white; c.beginPath(); c.roundRect(x - 0.05 * s, -0.24 * s, 0.1 * s, 0.25 * s, 0.04); c.fill(); c.fillStyle = c1; c.beginPath(); c.arc(x, -0.21 * s, 0.17 * s, Math.PI, 0); c.fill(); oval(c, x - 0.06 * s, -0.28 * s, 0.03 * s, 0.025 * s, pal.white); oval(c, x + 0.07 * s, -0.27 * s, 0.024 * s, 0.02 * s, pal.white); } };
const fern: Plant = (c, _pal, c1) => { for (const d of [-1, 1]) { line(c, 0.04, c1, 0, 0, d * 0.04, -0.34, d * 0.26, -0.42); for (let i = 1; i < 5; i++) { const k = i / 5; const x = d * k * k * 0.26; const y = -k * 0.44; oval(c, x - d * 0.06, y, 0.07, 0.03, c1, 0.5 * d); oval(c, x + d * 0.06, y + 0.04, 0.07, 0.03, c1, -0.5 * d); } } };
const cattail: Plant = (c, pal, c1) => { for (const [x, h] of [[-0.08, 0.5], [0.08, 0.62]] as const) { line(c, 0.04, pal.leaf.edge, x, 0, x, -h * 0.5, x * 1.4, -h); line(c, 0.1, c1, x * 1.4, -h, x * 1.4, -h + 0.06, x * 1.36, -h + 0.13); } line(c, 0.07, pal.leaf.face, 0, 0, 0.16, -0.14, 0.24, -0.36); };

/** What comes up in each place (the ten of render/places.ts), and in which colours. */
const PLANTS: ReadonlyArray<ReadonlyArray<readonly [Plant, (p: Palette) => string]>> = [
  [[tulip, (p) => p.heart.face], [daisy, (p) => p.white], [tulip, (p) => p.gold.face], [daisy, (p) => p.hat.crown.light]],
  [[bed, (p) => p.leaf.light], [sun, (p) => p.gold.face], [bed, (p) => p.hat.crown.light], [daisy, (p) => p.white]],
  [[daisy, (p) => p.heart.light], [berry, (p) => p.heart.face], [daisy, (p) => p.white], [tulip, (p) => p.heart.face]],
  [[bell, (p) => p.water.face], [daisy, (p) => p.white], [fern, (p) => p.leaf.face], [tulip, (p) => p.hat.crown.face]],
  [[tulip, (p) => p.hat.crown.face], [cattail, (p) => p.wood.edge], [daisy, (p) => p.gold.face], [fern, (p) => p.leaf.face]],
  [[sun, (p) => p.gold.face], [wheat, (p) => p.hat.straw.face], [tulip, (p) => p.heart.face], [daisy, (p) => p.white]],
  [[mush, (p) => p.heart.face], [fern, (p) => p.leaf.light], [bell, (p) => p.water.light], [daisy, (p) => p.white]],
  [[bell, (p) => p.water.face], [daisy, (p) => p.white], [fern, (p) => p.leaf.face], [daisy, (p) => p.sprite.light]],
  [[tulip, (p) => p.heart.face], [wheat, (p) => p.hat.straw.face], [daisy, (p) => p.water.light], [bell, (p) => p.hat.crown.face]],
  [[tulip, (p) => p.gold.face], [daisy, (p) => p.heart.light], [sun, (p) => p.gold.face], [bell, (p) => p.water.face], [tulip, (p) => p.hat.crown.face]],
];

interface Bloom { x: number; y: number; at: number; size: number; plant: number; patch: number; baked: boolean }

export class Garden {
  private room: Room | null = null;
  private place = 0;
  private made = -1;
  private readonly blooms: Bloom[] = [];
  /** The last one washed (the green runs out from there), and when a trail's last room was won. */
  private x = 5;
  private y = 5;
  private feastAt = -1e9;
  /** A big one was washed here: its room is a feast too, in the endless trail as well. */
  private big = false;

  /** How much has come up, or is on its way. */
  get size(): number { return this.blooms.length; }

  /** What a step reported: a washed Mudling, a clean room. */
  told(events: readonly GameEvent[], now: number): void {
    for (const e of events) {
      if (e.type === 'wash') { this.x = e.x; this.y = e.y; if (e.boss >= 0) this.big = true; this.grow(e.x, e.y, now + 160, e.boss >= 0 ? 1.15 : 0.82, e.boss >= 0 ? 1.7 : 0.9 + Math.min(0.4, e.r * 0.4)); }
      else if (e.type === 'clear') this.run(e.last || this.big, now);
    }
  }
  private grow(x: number, y: number, at: number, size: number, patch: number): void {
    const { room } = this;
    if (!room || this.blooms.length >= MOST) return;
    // (on the bare floor only: nothing grows on a wall, in a bush or on the water)
    if (room.cells[Math.floor(y) * room.w + Math.floor(x)] !== 0) return;
    this.blooms.push({ x, y, at, size, plant: Math.floor(noise(this.blooms.length * 3 + room.index * 17 + 5) * 97), patch, baked: false });
  }
  /** The green runs over the room: thin on the way, thick at a trail's end. */
  private run(last: boolean, now: number): void {
    const { room } = this;
    if (!room) return;
    if (last) this.feastAt = now;
    const gate = gateOf(room);
    for (let r = 0; r < room.h; r++) for (let c = 0; c < room.w; c++) {
      const n = noise(c * 31 + r * 7 + room.index * 101 + 11);
      if (n > (last ? 0.74 : 0.3)) continue;
      const x = Math.max(0.2, Math.min(room.w - 0.2, c + 0.5 + (noise(c * 5 + r * 71 + 3) - 0.5) * 0.9));
      const y = r + 0.7 + (noise(c * 13 + r * 29 + 9) - 0.5) * 0.8;
      // (the gate's arrows stay plain to see)
      if (!last && Math.hypot(x - gate.x, y - gate.y) < 1.4) continue;
      this.grow(x, Math.min(room.h - 0.12, y), now + 60 + Math.hypot(x - this.x, y - this.y) * RUN_MS + n * 90, (last ? 0.85 : 0.68) + noise(c + r * 57) * 0.45, last ? 1.25 : 0.85);
    }
  }

  /** On the floor, under everyone. */
  draw(ctx: Ctx, at: Bed, room: Room, place: number, g: Ground, pal: Palette, now: number, still: boolean): void {
    if (room !== this.room) { this.room = room; this.place = place; this.blooms.length = 0; this.feastAt = -1e9; this.big = false; this.x = room.w / 2; this.y = room.h / 2; }
    // (the room's kept picture was painted anew: what had come up is painted into it again)
    if (at.made !== this.made) { this.made = at.made; for (const b of this.blooms) b.baked = false; }
    const u = at.unit;
    // the green first, so no patch lies over a flower
    for (const pass of [0, 1]) for (const b of this.blooms) {
      if (b.baked || now < b.at) continue;
      const k = clamp01((now - b.at) / GROW_MS);
      ctx.save(); ctx.translate(at.X(b.x), at.Y(b.y)); ctx.scale(u, u);
      if (pass) { const s = b.size * (still ? 1 : easeOutBack(k)); ctx.globalAlpha = still ? k : 1; ctx.scale(s, s); this.plant(ctx, b, pal); } else this.patch(ctx, b, g, clamp01(k * 1.4), still);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    this.keep(at, g, pal, now);
  }
  /** Those that have come up are painted into the kept picture for good. */
  private keep(at: Bed, g: Ground, pal: Palette, now: number): void {
    let due = 0;
    for (const b of this.blooms) if (!b.baked && now - b.at >= GROW_MS) due++;
    if (!due) return;
    for (const pass of [0, 1]) {
      const ok = at.bake((c) => {
        for (const b of this.blooms) {
          if (b.baked || now - b.at < GROW_MS) continue;
          c.save(); c.translate(b.x, b.y);
          if (pass) { c.scale(b.size, b.size); this.plant(c, b, pal); } else this.patch(c, b, g, 1, true);
          c.restore();
        }
      });
      if (!ok) return;
    }
    for (const b of this.blooms) if (now - b.at >= GROW_MS) b.baked = true;
  }
  private patch(c: Ctx, b: Bloom, g: Ground, k: number, still: boolean): void {
    const r = b.patch * (still ? 1 : 0.4 + 0.6 * k);
    c.globalAlpha = 0.36 * k; c.fillStyle = g.bush.face;
    c.beginPath(); c.ellipse(0, 0, r * 0.62, r * 0.42, 0, 0, TAU); c.ellipse(r * 0.34, r * 0.12, r * 0.36, r * 0.26, 0, 0, TAU); c.ellipse(-r * 0.36, r * 0.08, r * 0.32, r * 0.24, 0, 0, TAU); c.fill();
    c.globalAlpha = k;
  }
  private plant(c: Ctx, b: Bloom, pal: Palette): void {
    const list = PLANTS[this.place % PLANTS.length]!;
    const [paint, color] = list[b.plant % list.length]!;
    if (b.plant % 2) c.scale(-1, 1);
    paint(c, pal, color(pal));
  }

  /** Over everyone, once a trail is won: butterflies come to the garden. */
  air(ctx: Ctx, at: Bed, pal: Palette, now: number, still: boolean): void {
    const since = now - this.feastAt;
    const { room } = this;
    if (!room || since < 0 || since > 20_000) return;
    const u = at.unit;
    for (let i = 0; i < 6; i++) {
      const come = clamp01((since - i * 110) / 900);
      if (come <= 0) continue;
      const t = still ? i * 2 : since / 1000 + i * 1.7;
      const x = room.w * (0.16 + 0.68 * noise(i * 5 + 2)) + Math.sin(t * 1.3) * 0.8 + (i % 2 ? 1 : -1) * (1 - come) * 4;
      const y = room.h * (0.14 + 0.62 * noise(i * 9 + 4)) + Math.sin(t * 2.1 + i) * 0.5 - (1 - come) * 2;
      const flap = still ? 0.8 : 0.35 + 0.65 * Math.abs(Math.sin(now / 70 + i));
      ctx.save(); ctx.translate(at.X(x), at.Y(y)); ctx.scale(u, u); ctx.rotate(Math.cos(t * 1.3) * 0.4); ctx.globalAlpha = come;
      const color = pal.rainbow[i % pal.rainbow.length]!;
      for (const d of [-1, 1]) { oval(ctx, d * 0.15 * flap, -0.06, 0.15 * flap, 0.15, color, d * 0.4); oval(ctx, d * 0.12 * flap, 0.1, 0.11 * flap, 0.1, color, -d * 0.4); oval(ctx, d * 0.15 * flap, -0.06, 0.06 * flap, 0.06, pal.white, d * 0.4); }
      oval(ctx, 0, 0, 0.035, 0.14, pal.inkText);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}
