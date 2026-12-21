import { rgb } from '../../kit/palette';
import { NO_BLEED, mix, type Bleed, type Pose } from '../../kit/run';
import { CollectEffects, CollectibleSprites, bob, collectiblePalette, drawGatherable, sway } from '../../kit/collectibles';
import { CAR, DX, RIDE, groundAt, powerLeft, powerOn, surfaceAt, wheelAt } from '../engine/game';
import type { Body, GameConfig, GameState, HillsEvent, Item, Land } from '../engine/types';
import type { Palette } from './palette';
import { Trail } from '../../kit/trail';

/**
 * The Hills' picture (Canvas 2D), flat as the cast and the icons are: plain shapes in the theme's colours, no
 * outlines, no shading. The land is seen from the side and the picture follows the car along it and up and down it,
 * looking a little ahead. The simulation steps 60 times a second; each frame draws the car between where it was a
 * step ago and where it is (`alpha`, kit/run.ts `Pose`), so the drive glides at the display's own rate.
 */

const TAU = Math.PI * 2;
const MAX_PARTICLES = 140;
const MAX_POPUPS = 4;
/**
 * The points for what is gathered (D-170): behind the car and a little above it, drifting back and up, away from
 * what comes, so they never cover the car or the way ahead. A run gathered close together is one number that grows
 * (+10, +20 …) rather than a stack, and each is gone soon.
 */
const POP_MS = 650;
const POP_MERGE_MS = 450;
/** Cells: from the car's middle to the number's near side, how far above its middle it is made, how far it drifts back and up. */
const POP = { gap: 1.05, lift: 0.35, drift: 0.6, up: 0.3 } as const;
/**
 * The least the board shows along the land, in cells (a wider canvas shows more), and how far from its left edge the
 * car drives. A canvas taller than wide (a phone held upright) shows less of the land, so nothing is a speck.
 */
const VIEW = { wide: { cells: 17, at: 5.2 }, tall: { cells: 10.5, at: 3.1 } } as const;
/** The least the board shows from top to bottom, in cells, and how far down it the land under the car lies. */
const ROWS_MIN = 7.2;
const FLOOR_AT = 0.7;
/** How thick the grass lies on the earth, in cells. */
const TURF = 0.3;
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const easeOutBack = (t: number) => { const c = 1.70158; const u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };

/** A spark or a puff, in cells (it stays where it was made while the camera moves on). */
interface Particle { on: boolean; x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; drag: number; fall: number }
/** A number behind the car: its height is where it was made; along the course it keeps its place from the car. */
interface Popup { on: boolean; y: number; value: number; text: string; color: string; born: number; big: boolean }

/** What grows and stands along the road: a meadow, a forest, a mountain. */
type Scene = 'meadow' | 'forest' | 'mountain';
const sceneOf = (cfg: GameConfig): Scene => {
  if (cfg.mode === 'endless') return cfg.difficulty === 'calm' ? 'meadow' : cfg.difficulty === 'turbo' ? 'mountain' : 'forest';
  return cfg.levelId.startsWith('u3') ? 'mountain' : cfg.levelId.startsWith('u2') ? 'forest' : 'meadow';
};
/** How many of the places a tree could stand have one. */
const TREES: Record<Scene, number> = { meadow: 0.22, forest: 0.7, mountain: 0.4 };

/** A whole number scrambled into [0, 1): the clouds, hills, trees and flowers come from their place along the land. */
function noise(n: number): number {
  let h = Math.imul(n | 0, 0x9e3779b1);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/** A closed shape through `pts`, each corner rounded by its own radius (x, y, r in pixels). */
function roundPoly(ctx: CanvasRenderingContext2D, pts: ReadonlyArray<readonly [number, number, number]>, u: number) {
  const n = pts.length;
  const a = pts[n - 1]!;
  const b = pts[0]!;
  ctx.moveTo(((a[0] + b[0]) / 2) * u, ((a[1] + b[1]) / 2) * u);
  for (let i = 0; i < n; i++) {
    const p = pts[i]!;
    const q = pts[(i + 1) % n]!;
    ctx.arcTo(p[0] * u, p[1] * u, ((p[0] + q[0]) / 2) * u, ((p[1] + q[1]) / 2) * u, p[2] * u);
  }
  ctx.closePath();
}

/** The car's body and cabin as one shape, and its window, in cells about its middle. */
const BODY: ReadonlyArray<readonly [number, number, number]> = [
  [-0.95, 0.28, 0.12], [-0.95, -0.14, 0.16], [-0.62, -0.2, 0.06], [-0.46, -0.62, 0.16],
  [0.22, -0.62, 0.2], [0.56, -0.2, 0.08], [0.95, -0.1, 0.14], [0.95, 0.28, 0.12],
];
const GLASS: ReadonlyArray<readonly [number, number, number]> = [[-0.5, -0.24, 0.05], [-0.39, -0.53, 0.08], [0.17, -0.53, 0.1], [0.42, -0.24, 0.05]];

export class HillsRenderer {
  /** Where the things were at the step before (kit/trail.ts, D-175), and how far between the two steps this frame is. */
  private readonly trail = new Trail();
  private share = 1;
  reducedMotion = false;
  /** One cell in CSS pixels. */
  cell = 40;
  private readonly ctx: CanvasRenderingContext2D;
  private pal: Palette;
  private font = 'system-ui, sans-serif';
  private cfg: GameConfig | null = null;
  private scene: Scene = 'meadow';
  private cssW = 0;
  private cssH = 0;
  private dpr = 1;
  /**
   * How far the screen goes past the box (D-177): the sky, the far hills and the land are drawn on into it, the land
   * with its earth to the screen's bottom; nothing is played there.
   */
  private bleed: Bleed = NO_BLEED;
  private get bleeds() { const b = this.bleed; return b.top + b.right + b.bottom + b.left > 0; }
  /** What is on screen, in the box's own coordinates: from x0, y0 (≤ 0) to x1, y1 (≥ the box's width and height). */
  private get x0() { return -this.bleed.left; }
  private get x1() { return this.cssW + this.bleed.right; }
  private get y0() { return -this.bleed.top; }
  private get y1() { return this.cssH + this.bleed.bottom; }
  /** Room the land's fills keep past the screen's edges, so a shake never shows the sky behind them (none in the box, whose clip hides it). */
  private get slack() { return this.bleeds ? this.cell : 0; }
  /** How far from the left edge the car drives (cells). */
  private at: number = VIEW.wide.at;
  private readonly particles: Particle[] = Array.from({ length: MAX_PARTICLES }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 1, color: '', drag: 0.02, fall: 0 }));
  private readonly popups: Popup[] = Array.from({ length: MAX_POPUPS }, () => ({ on: false, y: 0, value: 0, text: '', color: '', born: 0, big: false }));
  /** The numbers' font at their base size (made only when the size or the font changes, not every frame). */
  private popFont = '';
  private popSize = 0;
  private shake = 0;
  private lastNow = 0;
  private hurtAt = -1e9;
  private puffAt = 0;
  private seed = 1;
  /** The land's place at the canvas's left edge and top edge at this frame, in cells. */
  private cam = 0;
  private camY = 0;
  /** How far ahead of the car the picture looks, and whether to jump to its place at once (a new drive). */
  private lead = 0;
  private snap = true;
  /** How far the wheels have turned (radians). */
  private spin = 0;
  private readonly wheel = { x: 0, y: 0 };
  private readonly drawn: Body = { x: 0, y: 0, vx: 0, vy: 0, a: 0, w: 0, c0: 0, c1: 0, g0: false, g1: false, hull: false, roof: false, hit: 0 };

  constructor(private readonly canvas: HTMLCanvasElement, palette: Palette) {
    // `desynchronized`: the browser may show the canvas without waiting for the page's own compositing (a frame less
    // between a key press and the picture); elsewhere the hint is ignored
    const ctx = canvas.getContext('2d', { desynchronized: true });
    if (!ctx) throw new Error('Canvas 2D is not available');
    this.ctx = ctx;
    this.pal = palette;
    this.sprites = new CollectibleSprites(collectiblePalette(palette, this.font));
    this.pops = new CollectEffects(this.sprites);
  }

  /** The acorns as the app's stickers, drawn once per size (kit/collectibles.ts, D-179), and their pop when gathered. */
  private readonly sprites: CollectibleSprites;
  private readonly pops: CollectEffects;

  setPalette(p: Palette, font?: string) {
    this.pal = p;
    if (font && font !== this.font) { this.font = font; this.popSize = 0; }
    this.sprites.setPalette(collectiblePalette(p, this.font));
  }

  setConfig(cfg: GameConfig) {
    this.cfg = cfg;
    this.scene = sceneOf(cfg);
    for (const p of this.particles) p.on = false;
    for (const p of this.popups) p.on = false;
    this.pops.clear();
    this.shake = 0;
    this.lead = 0;
    this.spin = 0;
    this.snap = true;
    this.layout();
  }

  resize(cssW: number, cssH: number, dpr: number, bleed: Bleed = NO_BLEED) {
    this.cssW = Math.max(1, cssW);
    this.cssH = Math.max(1, cssH);
    this.bleed = bleed;
    // the canvas is the whole screen when it bleeds: its store covers it all (the layout below is still the box's)
    const fullW = this.x1 - this.x0;
    const fullH = this.y1 - this.y0;
    // flat shapes gain nothing past two device pixels per CSS pixel, and a large tablet is capped at about four million
    // pixels, so the land holds 60 or 120 frames a second on the screens that offer them (as Snake's board, D-133)
    const MAX_PIXELS = 4_200_000;
    // (under 1 only where the kit's governor has asked for fewer pixels, kit/run.ts)
    const wanted = Math.min(2, Math.max(0.5, dpr));
    this.dpr = Math.max(0.5, Math.min(wanted, Math.sqrt(MAX_PIXELS / (fullW * fullH))));
    // (setting a canvas's size clears it and makes its store anew, even to the size it has: only when it changes)
    const pw = Math.round(fullW * this.dpr);
    const ph = Math.round(fullH * this.dpr);
    if (this.canvas.width !== pw) this.canvas.width = pw;
    if (this.canvas.height !== ph) this.canvas.height = ph;
    this.sprites.setScale(this.dpr);
    this.layout();
  }

  private layout() {
    if (!this.cssW) return;
    const view = this.cssW >= this.cssH ? VIEW.wide : VIEW.tall;
    this.at = view.at;
    this.cell = Math.max(8, Math.min(this.cssW / view.cells, this.cssH / ROWS_MIN));
    this.snap = true;
  }

  private rand() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0;
    return (this.seed >>> 0) / 4294967296;
  }
  private sx(x: number) { return (x - this.cam) * this.cell; }
  private sy(y: number) { return (y - this.camY) * this.cell; }

  private spawn(x: number, y: number, vx: number, vy: number, life: number, size: number, color: string, drag = 0.02, fall = 0) {
    for (const p of this.particles) {
      if (p.on) continue;
      p.on = true; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.max = p.life = life; p.size = size; p.color = color; p.drag = drag; p.fall = fall;
      return;
    }
  }
  /** Sparks from a place; unless `all` (a crash, the finish) none fly on ahead, so they never hide what comes (D-170). */
  private burst(x: number, y: number, color: string, count: number, speed: number, size: number, all = false) {
    if (this.reducedMotion) count = Math.ceil(count / 3);
    for (let i = 0; i < count; i++) {
      const a = this.rand() * TAU;
      const v = speed * (0.4 + this.rand() * 0.6);
      const ahead = Math.cos(a) * v;
      this.spawn(x, y, all || ahead < 0 ? ahead : -ahead * 0.6, Math.sin(a) * v, 350 + this.rand() * 300, size * (0.6 + this.rand() * 0.7), color);
    }
  }
  /** Dust thrown up from the land at (x, y), mostly upwards. */
  private dust(x: number, y: number, color: string, count: number, speed: number) {
    if (this.reducedMotion) count = Math.ceil(count / 3);
    for (let i = 0; i < count; i++) {
      const a = -Math.PI * (0.15 + this.rand() * 0.7);
      const v = speed * (0.4 + this.rand() * 0.6);
      this.spawn(x, y, Math.cos(a) * v, Math.sin(a) * v, 320 + this.rand() * 280, 0.08 + this.rand() * 0.07, color, 0.05);
    }
  }
  /** Points beside the car whose middle is `y` (cells down the course). */
  private popup(y: number, points: number, color: string, now: number, big = false) {
    let slot: Popup | null = null;
    let newest: Popup | null = null;
    for (const p of this.popups) {
      if (!p.on) slot ??= p;
      else if (!newest || p.born > newest.born) newest = p;
    }
    // one gathered soon after another adds to the number already showing, which pops again
    if (newest && now - newest.born < POP_MERGE_MS) {
      newest.value += points; newest.text = `+${newest.value}`; newest.born = now;
      if (big) newest.big = true;
      if (color !== this.pal.text) newest.color = color;
      return;
    }
    slot ??= newest!;
    slot.on = true; slot.y = y - POP.lift; slot.value = points; slot.text = `+${points}`; slot.color = color; slot.born = now; slot.big = big;
  }

  /** The points, behind the car drawn at `px` (CSS px across the board), drifting back and up (D-170). */
  private drawPopups(now: number, px: number) {
    const { ctx, pal, cell } = this;
    const base = Math.max(13, cell * 0.38);
    if (base !== this.popSize) { this.popSize = base; this.popFont = `900 ${Math.round(base)}px ${this.font}`; }
    ctx.font = this.popFont;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3, base * 0.26);
    ctx.strokeStyle = pal.board;
    for (const p of this.popups) {
      if (!p.on) continue;
      const age = (now - p.born) / POP_MS;
      if (age >= 1 || age < 0) { p.on = false; continue; }
      const still = this.reducedMotion;
      const go = still ? 0 : 1 - (1 - age) * (1 - age);
      const k = (p.big ? 1.3 : 1) * (still ? 1 : 0.75 + 0.25 * easeOutBack(clamp01(age * 5)));
      // the number is about this wide and tall: kept inside the board
      const half = base * k * 0.31 * p.text.length;
      const tall = base * k * 0.6;
      const x = clamp(px - (POP.gap + POP.drift * go) * cell - half, half + 4, this.cssW - half - 4);
      const y = clamp(this.sy(p.y) - POP.up * go * cell, tall + 4, this.cssH - tall - 8);
      ctx.globalAlpha = clamp01((1 - age) * 2.4);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(k, k);
      ctx.strokeText(p.text, 0, 0);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, 0, 0);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  /** What the simulation reported since the last frame: the sparks, the numbers that rise, the shake. */
  onEvents(events: readonly HillsEvent[], s: GameState, now: number) {
    const { pal, cell } = this;
    for (const e of events) {
      switch (e.type) {
        case 'acorn':
          // the acorn pops where it was on the land (D-179): in cells times the cell, drawn from the camera (see `draw`)
          this.pops.spawn(e.x * cell, e.y * cell, cell * 0.3, 'acorn', 'plain', now, this.reducedMotion);
          this.popup(s.y, e.points, e.multiplier > 1 ? pal.goldShade : pal.text, now, e.multiplier > 2);
          break;
        case 'power':
          this.burst(e.x, e.y, pal.power[e.power], 14, 3.6, 0.11);
          break;
        case 'thud':
          if (!this.reducedMotion && e.speed > 5) this.shake = Math.max(this.shake, cell * Math.min(0.16, 0.025 * e.speed));
          this.dust(e.x, e.y, pal.dust, Math.min(10, Math.round(e.speed * 1.4)), 2.6);
          break;
        case 'jump':
          this.popup(s.y, e.points, pal.goldShade, now, true);
          break;
        case 'shieldBreak':
          this.hurtAt = now;
          if (!this.reducedMotion) this.shake = Math.max(this.shake, cell * 0.2);
          this.burst(e.x, e.y, pal.power.shield, 18, 5, 0.12);
          break;
        case 'crash':
          if (!this.reducedMotion) this.shake = Math.max(this.shake, cell * 0.3);
          this.dust(e.x, e.y + RIDE * 0.5, pal.dust, 16, 4.5);
          this.burst(e.x, e.y, rgb(pal.danger), 10, 4.5, 0.11, true);
          break;
        case 'win':
          if (e.points) this.popup(s.y, e.points, pal.goldShade, now, true);
          for (let i = 0; i < 5; i++) this.burst(s.x - 2 + i, s.y - 1.2 - (i % 2), pal.flowers[i % pal.flowers.length]!, 9, 4.5, 0.11, true);
          break;
        default:
      }
    }
  }

  /** Draws the car between where it was a step ago (`prev`) and where it is, `alpha` of the way. `now` is wall-clock ms. */
  draw(s: GameState, alpha: number, now: number, prev?: Pose) {
    const { ctx, pal, cell } = this;
    if (!this.cfg) return;
    const dt = Math.min(0.05, Math.max(0, (now - this.lastNow) / 1000));
    this.lastNow = now;
    const live = s.status === 'playing';
    const share = live && prev ? clamp01(alpha) : 1;
    this.share = share;
    const b = this.drawn;
    b.x = prev ? mix(prev.x, s.x, share) : s.x; b.y = prev ? mix(prev.y, s.y, share) : s.y; b.a = prev ? mix(prev.a, s.a, share) : s.a;
    b.vx = s.vx; b.vy = s.vy; b.w = s.w; b.c0 = s.c0; b.c1 = s.c1; b.g0 = s.g0; b.g1 = s.g1;
    const land = s.land;
    const rows = this.cssH / cell;

    // the camera: the car a little left of the middle, looking further ahead the faster it goes; up and down it
    // follows the land under the car and ahead of it more than the car's own hops
    const ahead = clamp(s.vx * 0.22, -0.6, 1.5);
    this.lead = this.snap ? ahead : this.lead + (ahead - this.lead) * (1 - Math.exp(-dt * 2.5));
    this.cam = Math.max(land.x0, b.x - this.at + this.lead);
    const floor = 0.5 * (b.y + RIDE) + 0.5 * groundAt(land, b.x + 4);
    const top = floor - rows * FLOOR_AT;
    this.camY = this.snap ? top : this.camY + (top - this.camY) * (1 - Math.exp(-dt * 4.5));
    this.snap = false;

    // the box's top left corner is the drawing's origin, wherever the canvas begins (D-177)
    ctx.setTransform(this.dpr, 0, 0, this.dpr, this.bleed.left * this.dpr, this.bleed.top * this.dpr);
    ctx.clearRect(this.x0, this.y0, this.x1 - this.x0, this.y1 - this.y0);
    const inset = 3;
    const W = this.cssW - inset * 2;
    const H = this.cssH - inset * 2;
    const r = Math.min(18, cell * 0.45);
    ctx.save();
    if (this.bleeds) {
      // full screen: the sky to every edge, no frame
      ctx.fillStyle = pal.sky;
      ctx.fillRect(this.x0, this.y0, this.x1 - this.x0, this.y1 - this.y0);
    } else {
      // the board: sky, with a soft drop under it
      ctx.beginPath(); ctx.roundRect(inset, inset + 4, W, H - 4, r); ctx.fillStyle = pal.frame; ctx.fill();
      ctx.beginPath(); ctx.roundRect(inset, inset, W, H - 4, r); ctx.fillStyle = pal.sky; ctx.fill();
      ctx.clip();
    }
    if (this.shake > 0.2) {
      ctx.translate((this.rand() - 0.5) * this.shake, (this.rand() - 0.5) * this.shake);
      this.shake *= Math.pow(0.0015, dt);
    } else this.shake = 0;

    this.drawFar();
    this.drawTrees(land);
    this.drawLand(land, now);
    for (const log of s.logs) this.drawLog(log.x, groundAt(land, log.x - log.half - 0.05), log.half, log.tall);
    if (s.finish) this.drawFinish(s.finish.x, s.finish.y, now);
    this.trail.note(s.tick, s.items);
    for (const it of s.items) this.drawItem(it, now);
    this.drawCar(s, b, now, dt);

    // sparks, puffs and dust
    for (const p of this.particles) {
      if (!p.on) continue;
      p.life -= dt * 1000;
      if (p.life <= 0) { p.on = false; continue; }
      p.vy += p.fall * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const keep = Math.pow(p.drag, dt);
      p.vx *= keep; p.vy *= keep;
      const k = p.life / p.max;
      ctx.globalAlpha = Math.min(1, k * 1.6);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(this.sx(p.x), this.sy(p.y), Math.max(1, p.size * cell * (0.5 + k * 0.5)), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // the gathered acorns' pops, where they were on the land
    if (this.pops.active) {
      ctx.save();
      ctx.translate(-this.cam * cell, -this.camY * cell);
      this.pops.draw(ctx, now);
      ctx.restore();
    }

    this.drawPopups(now, this.sx(b.x));
    ctx.restore();

    // the frame (not when full screen: the picture runs on to the screen's edges)
    if (this.bleeds) return;
    ctx.beginPath(); ctx.roundRect(inset, inset, W, H - 4, r);
    ctx.lineWidth = 3;
    ctx.strokeStyle = pal.frame;
    ctx.stroke();
  }

  /** Far away: the sun (the moon at night), clouds that drift by slowly, and two rows of hills (peaks on the mountain). */
  private drawFar() {
    const { ctx, pal, cell } = this;
    ctx.fillStyle = pal.sun;
    ctx.beginPath(); ctx.arc(this.cssW - cell * 2.2, cell * 1.7, cell * 0.8, 0, TAU); ctx.fill();

    // clouds: three rounds on a flat base, a quarter of the camera's pace
    const slow = this.cam * 0.25;
    const every = 8.5;
    ctx.fillStyle = pal.cloud;
    ctx.beginPath();
    for (let k = Math.floor((slow + this.x0 / cell) / every) - 1; ; k++) {
      const x = (k * every + noise(k * 3 + 1) * 5 - slow) * cell;
      if (x > this.x1 + cell * 3) break;
      const y = (0.9 + noise(k * 3 + 2) * 2.4) * cell;
      const u = cell * (0.42 + noise(k * 3 + 3) * 0.3);
      ctx.moveTo(x + u, y); ctx.arc(x, y, u, 0, TAU);
      ctx.moveTo(x + u * 2.4, y - u * 0.35); ctx.arc(x + u * 1.15, y - u * 0.35, u * 1.25, 0, TAU);
      ctx.moveTo(x + u * 3.4, y); ctx.arc(x + u * 2.4, y, u, 0, TAU);
      ctx.rect(x, y, u * 2.4, u);
    }
    ctx.fill();

    const peaks = this.scene === 'mountain';
    for (const layer of [0, 1] as const) {
      const pace = this.cam * (layer ? 0.5 : 0.3);
      const gap = layer ? 5.5 : 7;
      const base = this.cssH * (layer ? 0.8 : 0.7);
      ctx.fillStyle = layer ? pal.near : pal.far;
      ctx.beginPath();
      const m = this.slack;
      ctx.rect(this.x0 - m, base, this.x1 - this.x0 + m * 2, this.y1 + m - base);
      const caps: number[] = [];
      for (let k = Math.floor((pace + this.x0 / cell) / gap) - 2; ; k++) {
        const key = k * 5 + layer * 1000;
        const big = cell * ((layer ? 1.8 : 2.6) + noise(key + 7) * 1.8);
        const x = (k * gap + noise(key + 8) * 2.5 - pace) * cell;
        if (x - big * 1.4 > this.x1) break;
        if (peaks && !layer) {
          // a peak: a triangle, and its snow
          const tall = big * 1.5;
          ctx.moveTo(x - big * 1.3, base + 1); ctx.lineTo(x, base - tall); ctx.lineTo(x + big * 1.3, base + 1); ctx.closePath();
          caps.push(x, base - tall, big);
        } else {
          const cy = base + big * (0.4 + noise(key + 9) * 0.2);
          ctx.moveTo(x + big, cy); ctx.arc(x, cy, big, 0, TAU);
        }
      }
      ctx.fill();
      if (caps.length) {
        ctx.fillStyle = pal.cloud;
        ctx.beginPath();
        for (let i = 0; i < caps.length; i += 3) {
          const x = caps[i]!;
          const y = caps[i + 1]!;
          const w = caps[i + 2]! * 0.34;
          const h = (w / 1.3) * 1.5;
          ctx.moveTo(x, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w * 0.4, y + h * 0.78); ctx.lineTo(x, y + h * 1.05); ctx.lineTo(x - w * 0.45, y + h * 0.8); ctx.lineTo(x - w, y + h); ctx.closePath();
        }
        ctx.fill();
      }
    }
  }

  /** The trees behind the road, standing on the land where their place along it says (no state). */
  private drawTrees(land: Land) {
    const { ctx, pal, cell } = this;
    const step = 2.3;
    const share = TREES[this.scene];
    const first = Math.floor((this.cam + this.x0 / cell - 2) / step);
    const last = Math.ceil((this.cam + this.x1 / cell + 2) / step);
    for (let k = first; k <= last; k++) {
      const key = k * 11;
      if (k < 3 || noise(key) >= share) continue;
      const wx = k * step + noise(key + 1) * step * 0.7;
      const x = this.sx(wx);
      const y = this.sy(groundAt(land, wx)) + cell * 0.2;
      const tall = cell * (1.5 + noise(key + 2) * 1.1);
      const fir = this.scene === 'mountain' ? noise(key + 3) < 0.8 : this.scene === 'forest' ? noise(key + 3) < 0.5 : false;
      ctx.fillStyle = pal.trunk;
      ctx.beginPath(); ctx.roundRect(x - cell * 0.07, y - tall * 0.55, cell * 0.14, tall * 0.55, cell * 0.04); ctx.fill();
      if (fir) {
        // a fir: two tiers, one shape
        const w = tall * 0.3;
        ctx.fillStyle = pal.fir;
        ctx.beginPath();
        ctx.moveTo(x, y - tall);
        ctx.lineTo(x + w * 0.72, y - tall * 0.58); ctx.lineTo(x + w * 0.36, y - tall * 0.58);
        ctx.lineTo(x + w, y - tall * 0.24); ctx.lineTo(x - w, y - tall * 0.24);
        ctx.lineTo(x - w * 0.36, y - tall * 0.58); ctx.lineTo(x - w * 0.72, y - tall * 0.58);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = pal.crown;
        ctx.beginPath(); ctx.arc(x, y - tall * 0.72, tall * 0.3, 0, TAU); ctx.fill();
      }
    }
  }

  /** The land: grass over earth, each one shape from edge to edge (D-142), then what lies on and in it. */
  private drawLand(land: Land, now: number) {
    const { ctx, pal, cell } = this;
    // (full screen: from the screen's left edge to its right, the earth down to its bottom; before the land's start it
    // lies flat, as `groundAt` holds its first height)
    const m = this.slack;
    const from = Math.floor((this.cam + (this.x0 - m) / cell - 1) / DX) * DX;
    const to = this.cam + (this.x1 + m) / cell + 1;
    const bottom = this.y1 + m + 8;
    const trace = (drop: number, a = from, z = to) => {
      ctx.lineTo(this.sx(a), this.sy(groundAt(land, a)) + drop);
      for (let x = a + DX; x < z; x += DX) ctx.lineTo(this.sx(x), this.sy(groundAt(land, x)) + drop);
      ctx.lineTo(this.sx(z), this.sy(groundAt(land, z)) + drop);
    };
    ctx.fillStyle = pal.grass;
    ctx.beginPath(); ctx.moveTo(this.sx(from), bottom); trace(0); ctx.lineTo(this.sx(to), bottom); ctx.closePath(); ctx.fill();
    ctx.fillStyle = pal.soil;
    ctx.beginPath(); ctx.moveTo(this.sx(from), bottom); trace(TURF * cell); ctx.lineTo(this.sx(to), bottom); ctx.closePath(); ctx.fill();

    // pebbles in the earth
    ctx.fillStyle = pal.pebble;
    ctx.beginPath();
    const every = 1.3;
    for (let k = Math.floor((this.cam + this.x0 / cell) / every) - 1; k * every < to; k++) for (let row = 0; row < 3; row++) {
      const key = k * 13 + row * 7;
      const wx = k * every + noise(key) * every;
      const y = this.sy(groundAt(land, wx)) + cell * (TURF + 0.35 + row * 1.25 + noise(key + 1) * 0.8);
      if (y > this.y1) break;
      const w = cell * (0.16 + noise(key + 2) * 0.2);
      ctx.roundRect(this.sx(wx), y, w, cell * 0.1, cell * 0.05);
    }
    ctx.fill();

    // mud lies where the grass would; a strip of arrows lies on it
    for (const p of land.patches) {
      if (this.sx(p.x1) < this.x0 || this.sx(p.x0) > this.x1) continue;
      if (p.kind === 'mud') {
        // a puddle: the land's own line on top, a round belly under it
        const ax = this.sx(p.x0);
        const ay = this.sy(groundAt(land, p.x0));
        const zx = this.sx(p.x1);
        const zy = this.sy(groundAt(land, p.x1));
        ctx.fillStyle = pal.mud;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        trace(-cell * 0.02, p.x0, p.x1);
        ctx.bezierCurveTo(zx - cell * 0.1, zy + cell * 0.62, ax + cell * 0.1, ay + cell * 0.62, ax, ay);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = pal.mudSpot;
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const wx = p.x0 + 0.3 + ((i + noise(p.id * 5 + i) * 0.6) / 4) * (p.x1 - p.x0 - 0.5);
          ctx.roundRect(this.sx(wx), this.sy(groundAt(land, wx)) + cell * (0.08 + (i % 2) * 0.1), cell * (0.22 + noise(p.id + i) * 0.16), cell * 0.07, cell * 0.035);
        }
        ctx.fill();
      } else {
        // chevrons along the land, running forward
        ctx.strokeStyle = pal.boost;
        ctx.lineWidth = Math.max(2.5, cell * 0.11);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const run = this.reducedMotion ? 0 : ((now / 1000) * 1.4) % 0.5;
        ctx.beginPath();
        for (let wx = p.x0 + 0.15 + run; wx < p.x1 - 0.1; wx += 0.5) {
          const x = this.sx(wx);
          const y = this.sy(groundAt(land, wx)) + cell * (TURF * 0.5);
          const a = cell * 0.11;
          ctx.moveTo(x - a, y - a); ctx.lineTo(x, y); ctx.lineTo(x - a, y + a);
        }
        ctx.stroke();
      }
    }

    // what grows on the grass (not on mud, not on the arrows)
    const step = 1.15;
    for (let k = Math.floor((this.cam + this.x0 / cell) / step) - 1; k * step < to; k++) {
      const key = k * 7 + 3;
      const wx = k * step + noise(key) * step * 0.8;
      if (wx < land.x0 + 0.5 || (land.patches.length && surfaceAt(land, wx))) continue;
      const x = this.sx(wx);
      const y = this.sy(groundAt(land, wx)) + cell * 0.03;
      const size = cell * (0.16 + noise(key + 3) * 0.12);
      if (noise(key + 1) < (this.scene === 'meadow' ? 0.4 : 0.15)) {
        // a flower: a short stem and a head
        ctx.strokeStyle = pal.tuft;
        ctx.lineWidth = Math.max(1.5, cell * 0.045);
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - size * 1.1); ctx.stroke();
        ctx.fillStyle = pal.flowers[Math.floor(noise(key + 4) * pal.flowers.length)]!;
        ctx.beginPath(); ctx.arc(x, y - size * 1.25, Math.max(2, cell * 0.075), 0, TAU); ctx.fill();
      } else {
        // a tuft: three short blades
        ctx.strokeStyle = pal.tuft;
        ctx.lineWidth = Math.max(1.5, cell * 0.05);
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (const a of [-0.5, 0, 0.5]) { ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(a) * size, y - Math.cos(a) * size); }
        ctx.stroke();
      }
    }
  }

  /** A log across the way, seen end on: the hump in the land is its top half. */
  private drawLog(x: number, y: number, half: number, tall: number) {
    const { ctx, pal, cell } = this;
    const px = this.sx(x);
    if (px < this.x0 - cell || px > this.x1 + cell) return;
    const py = this.sy(y);
    ctx.fillStyle = pal.log;
    ctx.beginPath(); ctx.ellipse(px, py, half * cell, tall * cell, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = pal.logEnd;
    ctx.beginPath(); ctx.ellipse(px, py, half * cell * 0.62, tall * cell * 0.62, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = pal.log;
    ctx.beginPath(); ctx.ellipse(px, py, half * cell * 0.26, tall * cell * 0.26, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
  }

  /** The finish: a strip of the finish's squares across the road, and a pole with a flag that waves. */
  private drawFinish(x: number, y: number, now: number) {
    const { ctx, pal, cell } = this;
    const px = this.sx(x);
    if (px < this.x0 - cell * 3 || px > this.x1 + cell * 3) return;
    const py = this.sy(y);
    const w = cell * 1.2;
    const h = TURF * cell;
    ctx.save();
    ctx.beginPath(); ctx.rect(px - w / 2, py, w, h);
    ctx.fillStyle = pal.check[0];
    ctx.fill();
    ctx.clip();
    const sq = h / 2;
    ctx.fillStyle = pal.check[1];
    ctx.beginPath();
    for (let c = 0; c * sq < w; c++) ctx.rect(px - w / 2 + c * sq, py + (c % 2) * sq, sq + 0.5, sq + 0.5);
    ctx.fill();
    ctx.restore();
    const pole = px + w / 2 + cell * 0.12;
    const tall = cell * 2.6;
    const wave = this.reducedMotion ? 0 : Math.sin(now / 260) * cell * 0.06;
    ctx.fillStyle = pal.pole;
    ctx.beginPath(); ctx.roundRect(pole - cell * 0.05, py - tall, cell * 0.1, tall + h * 0.5, cell * 0.05); ctx.fill();
    ctx.fillStyle = pal.flag;
    ctx.beginPath();
    ctx.moveTo(pole, py - tall + cell * 0.06);
    ctx.quadraticCurveTo(pole - cell * 0.5, py - tall + cell * 0.2 + wave, pole - cell * 1.05, py - tall + cell * 0.42 + wave);
    ctx.quadraticCurveTo(pole - cell * 0.5, py - tall + cell * 0.6 + wave, pole, py - tall + cell * 0.86);
    ctx.closePath();
    ctx.fill();
  }

  private drawItem(it: Item, now: number) {
    const { ctx, pal, cell } = this;
    const x = this.sx(this.trail.x(it, this.share));
    if (x < this.x0 - cell || x > this.x1 + cell) return;
    const still = this.reducedMotion;
    ctx.save();
    // a gentle bob and sway, the same for every game's things (kit/collectibles.ts, D-179)
    ctx.translate(x, this.sy(this.trail.y(it, this.share)) + bob(now, it.id, still) * cell * 0.05);
    if (it.kind === 'power') {
      ctx.rotate(sway(now, it.id, still) * 1.3);
      this.sprites.drawToken(ctx, 0, 0, cell * 0.36, it.power!, pal.power[it.power!], pal.white);
    } else {
      ctx.rotate(sway(now, it.id, still));
      drawGatherable(ctx, this.sprites, 'acorn', 'plain', 0, 0, cell * 0.3, now, it.id, still);
    }
    ctx.restore();
  }

  private drawCar(s: GameState, b: Body, now: number, dt: number) {
    const { ctx, pal, cell } = this;
    const live = s.status === 'playing';
    const along = b.vx * Math.cos(b.a) + b.vy * Math.sin(b.a);
    // the wheels turn with the land under them; in the air the gas spins them up and the brake holds them
    const grounded = b.g0 || b.g1;
    const turnRate = grounded ? along / CAR.wheelR : live && s.pedal > 0 ? 26 : live && s.pedal < 0 ? 0 : along / CAR.wheelR;
    if (live) this.spin += turnRate * dt;

    // dust behind a wheel that drives on the land (mud where the land is mud)
    if (live && !this.reducedMotion && s.pedal !== 0 && grounded && now - this.puffAt > 55) {
      this.puffAt = now;
      wheelAt(b, b.g0 ? 0 : 1, this.wheel);
      const mud = s.land.patches.length ? surfaceAt(s.land, this.wheel.x) === 'mud' : false;
      const dir = s.pedal > 0 ? -1 : 1;
      this.spawn(this.wheel.x + dir * 0.2, this.wheel.y + CAR.wheelR * 0.8, dir * (1.2 + this.rand() * 1.4), -0.5 - this.rand() * 1.1, 300 + this.rand() * 240, mud ? 0.07 + this.rand() * 0.04 : 0.08 + this.rand() * 0.06, mud ? pal.mudSpot : pal.dust, 0.06, mud ? 9 : 0);
    }

    const safe = live && s.timeMs < s.safeUntilMs;
    const cx = this.sx(b.x);
    const cy = this.sy(b.y);
    ctx.save();
    if (safe && !this.reducedMotion && Math.floor(now / 90) % 2) ctx.globalAlpha = 0.45;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(b.a);
    // the ears stream back the faster it goes
    const lean = -clamp(along * 0.1, -0.3, 0.85) + (this.reducedMotion ? 0 : Math.sin(now / 210) * 0.05);
    drawBody(ctx, cell, pal, lean);
    ctx.restore();
    // the wheels, each where its spring holds it
    for (const i of [0, 1] as const) {
      wheelAt(b, i, this.wheel);
      drawWheel(ctx, this.sx(this.wheel.x), this.sy(this.wheel.y), cell, pal, this.spin);
    }
    ctx.restore();

    // the shield: a ring round the car that blinks as it runs out
    if (live && powerOn(s, 'shield')) {
      const left = powerLeft(s, 'shield');
      if (left > 0.2 || this.reducedMotion || Math.floor(now / 140) % 2) {
        ctx.save();
        ctx.globalAlpha = 0.6;
        ctx.strokeStyle = pal.power.shield;
        ctx.lineWidth = Math.max(2, cell * 0.08);
        ctx.beginPath(); ctx.arc(cx, cy + cell * 0.1, cell * 1.3, 0, TAU); ctx.stroke();
        ctx.restore();
      }
    }
    if (now - this.hurtAt < 260) {
      ctx.save();
      ctx.globalAlpha = 0.5 * (1 - (now - this.hurtAt) / 260);
      ctx.fillStyle = pal.power.shield;
      ctx.beginPath(); ctx.arc(cx, cy, cell * (1.3 + (now - this.hurtAt) / 260), 0, TAU); ctx.fill();
      ctx.restore();
    }
  }
}

/**
 * The car's body, level at the origin and facing right, `u` pixels to a cell: Țup's ears out of the roof (as they are
 * out of his car on the Highway), the body and cabin as one lime shape, the window with him in it, and its lamps.
 */
export function drawBody(ctx: CanvasRenderingContext2D, u: number, pal: Palette, lean: number) {
  // the ears, behind the roof
  for (const side of [0, 1] as const) {
    ctx.save();
    ctx.translate((-0.14 + side * 0.12) * u, -0.56 * u);
    ctx.rotate(-0.12 + side * 0.24 + lean);
    ctx.fillStyle = pal.ear;
    ctx.beginPath(); ctx.ellipse(0, -0.22 * u, 0.075 * u, 0.27 * u, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.earInner;
    ctx.beginPath(); ctx.ellipse(0, -0.22 * u, 0.034 * u, 0.17 * u, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = rgb(pal.car);
  ctx.beginPath(); roundPoly(ctx, BODY, u); ctx.fill();
  // the sill: a darker band along the foot of the body
  ctx.fillStyle = pal.carShade;
  ctx.beginPath(); ctx.roundRect(-0.95 * u, 0.14 * u, 1.9 * u, 0.14 * u, [0, 0, 0.12 * u, 0.12 * u]); ctx.fill();
  ctx.fillStyle = pal.glass;
  ctx.beginPath(); roundPoly(ctx, GLASS, u); ctx.fill();
  // who drives
  ctx.fillStyle = pal.ear;
  ctx.beginPath(); ctx.arc(-0.04 * u, -0.34 * u, 0.14 * u, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.pupil;
  ctx.beginPath(); ctx.arc(0.03 * u, -0.37 * u, 0.024 * u, 0, TAU); ctx.fill();
  // lamps
  ctx.fillStyle = pal.lamp;
  ctx.beginPath(); ctx.roundRect(0.83 * u, -0.05 * u, 0.12 * u, 0.13 * u, [0.04 * u, 0.06 * u, 0.06 * u, 0.04 * u]); ctx.fill();
  ctx.fillStyle = pal.tail;
  ctx.beginPath(); ctx.roundRect(-0.95 * u, -0.07 * u, 0.07 * u, 0.14 * u, [0.05 * u, 0.03 * u, 0.03 * u, 0.05 * u]); ctx.fill();
}

/** A wheel: a dark tyre, a pale hub, and three marks that show it turning. */
export function drawWheel(ctx: CanvasRenderingContext2D, x: number, y: number, u: number, pal: Palette, spin: number) {
  const r = CAR.wheelR * u;
  ctx.fillStyle = pal.wheel;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.hub;
  ctx.beginPath(); ctx.arc(x, y, r * 0.52, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.wheel;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = spin + (i / 3) * TAU;
    const mx = x + Math.cos(a) * r * 0.3;
    const my = y + Math.sin(a) * r * 0.3;
    ctx.moveTo(mx + r * 0.1, my); ctx.arc(mx, my, r * 0.1, 0, TAU);
  }
  ctx.fill();
}

