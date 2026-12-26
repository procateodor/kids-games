import type { Ghost } from '../../kit/duel';
import { NO_BLEED, mix, type Bleed } from '../../kit/run';
import { CollectEffects, CollectibleSprites, bob, collectiblePalette, drawGatherable, drawGlints, sway } from '../../kit/collectibles';
import { inPlace, placeOf, type Place } from '../../kit/place';
import { fitsBetterTransposed } from '../engine/config';
import { DX, DY, type GameConfig, type GameState, type Item, type SnakeEvent } from '../engine/types';
import { BodyPath, drawGuard, drawHead, drawPortal, starPath, type HeadLook } from './actors';
import { paintHedge, paintLawn, paintMeadow, paintWalls, paintWrapMarks, type FieldBox } from './field';
import { SnakeLife, seats } from './life';
import { RING_GLOW, drawClosed, drawTrail, ringSign } from './magic';
import { crossing } from '../engine/game';
import { crumple, dazed, recoil } from './crumple';
import { mixRGB, rgb, type Palette } from './palette';
import type { FirstKeys, Way } from '../../kit/firstKeys';
import { Milestones, clothOf } from '../../kit/milestone';

/**
 * The Canvas 2D board. It draws a state between two ticks (`alpha` 0..1 from the previous body to the current one), so
 * the snake glides at the display's rate while the simulation steps on its fixed clock. The grid, walls and patrol
 * paths are painted once into a layer of their own; each frame draws the moving parts and the effects over it.
 * Effects live in fixed pools (no allocation per frame); under reduced motion there is no shake, no particles, no bob.
 */

const TAU = Math.PI * 2;
const MAX_PARTICLES = 220;
const MAX_POPUPS = 8;
/**
 * The points for what is eaten (D-170): beside the snake's neck, behind its head and to the side with more board,
 * drifting further back, so they never cover the head or the cell it goes into next; gone soon, and a quick run of
 * them is one number that grows rather than a stack.
 */
const POP_MS = 700;
const POP_MERGE_MS = 450;
const MAX_RINGS = 16;
/** Full screen (D-177): the layer reaches this far past the screen on every side, so a shake never shows its edge. */
const SHAKE_ROOM = 16;
/** A bite runs down the snake as a wave of its spots, this many cells a second. */
const WAVE_SPEED = 15;

/** The field's room from its box's edges, in CSS px. */
const FIELD_PAD = 6;

/** A cell's side, in CSS px, for a field of `cols` × `rows` in a box of `w` × `h`: as large as the box allows. */
export function fieldCell(cols: number, rows: number, w: number, h: number): number {
  return Math.max(4, Math.min((w - FIELD_PAD * 2) / cols, (h - FIELD_PAD * 2) / rows));
}

/**
 * Whether a field drawn `cols` × `rows` is turned on its side for the `box` (width, height) it is played in: where its
 * cells gain a tenth or more by it (D-153, engine/config.ts `fitsBetterTransposed`).
 *
 * `was` (D-195): the box an older, too large measure of the on-screen keys' room gave on a screen held sideways. A field
 * that measure turned stays turned wherever it still shows larger that way, even by less than a tenth, so that no
 * screen's cells became smaller when the measure was put right.
 */
export function fieldTurns(cols: number, rows: number, box: readonly [number, number], was?: readonly [number, number]): boolean {
  if (fitsBetterTransposed(cols, rows, box[0], box[1])) return true;
  return !!was && fitsBetterTransposed(cols, rows, was[0], was[1]) && fieldCell(rows, cols, box[0], box[1]) > fieldCell(cols, rows, box[0], box[1]);
}

interface Particle { on: boolean; x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string }
/** A number at (x, y) in CSS px, drifting along (dx, dy) (a unit, or none); `value` adds up a run of points (0 for other numbers). */
interface Popup { on: boolean; x: number; y: number; dx: number; dy: number; value: number; text: string; color: string; born: number; big: boolean }
interface Ring { on: boolean; x: number; y: number; r0: number; r1: number; born: number; dur: number; color: string; width: number }

const easeOutBack = (t: number) => { const c = 1.7; const u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/**
 * The way out of the cell `from` that leads into `to`, one step on: straight, through a portal's near door, or round the
 * field's edge. (The body beside a portal was pointed the way the piece on the far side went next, so for a step or two
 * after a turn it stuck out sideways instead of into the portal.)
 */
export function leads(cfg: Pick<GameConfig, 'w' | 'portal'>, from: number, to: number): number {
  const w = cfg.w;
  const off = (c: number) => [(c % w) - (from % w), Math.floor(c / w) - Math.floor(from / w)] as const;
  const near = ([x, y]: readonly [number, number]) => Math.abs(x) + Math.abs(y) <= 1;
  let [dx, dy] = off(to);
  if (!near([dx, dy]) && cfg.portal[to]! >= 0) [dx, dy] = off(cfg.portal[to]!);
  if (Math.abs(dx) > 1) dx = -Math.sign(dx);
  if (Math.abs(dy) > 1) dy = -Math.sign(dy);
  return dx > 0 ? 1 : dx < 0 ? 3 : dy > 0 ? 2 : 0;
}

export class SnakeRenderer {
  private readonly ctx: CanvasRenderingContext2D;
  /** The theme's colours, and those of the place this field is in. */
  private base: Palette;
  private pal: Palette;
  private place: Place = 1;
  /** How far a long run has come (kit/milestone.ts). */
  readonly marks = new Milestones(10);
  private font = 'system-ui, sans-serif';
  private cfg: GameConfig | null = null;
  private dpr = 1;
  private cssW = 0;
  private cssH = 0;
  /** How far the screen goes past the box (D-177): a meadow is drawn into it round the board, nothing is played there. */
  private bleed: Bleed = NO_BLEED;
  private get bleeds() { const b = this.bleed; return b.top + b.right + b.bottom + b.left > 0; }
  /** What is on screen, in the box's own coordinates: from x0, y0 (≤ 0) to x1, y1 (≥ the box's width and height). */
  private get x0() { return -this.bleed.left; }
  private get x1() { return this.cssW + this.bleed.right; }
  private get y0() { return -this.bleed.top; }
  private get y1() { return this.cssH + this.bleed.bottom; }
  /** Cell size and the board's top-left corner, in CSS px. */
  cell = 0;
  ox = 0;
  oy = 0;
  private layer: HTMLCanvasElement | null = null;
  private layerDirty = true;
  /** What answers to the snake (render/life.ts), and where the head and the tail were at the last step. */
  private readonly life = new SnakeLife();
  private readonly box: FieldBox = { cell: 0, ox: 0, oy: 0, x0: 0, y0: 0, x1: 0, y1: 0 };
  private wasHead = -1;
  private wasTail = -1;
  reducedMotion = false;

  private readonly particles: Particle[] = Array.from({ length: MAX_PARTICLES }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 1, color: '' }));
  private readonly popups: Popup[] = Array.from({ length: MAX_POPUPS }, () => ({ on: false, x: 0, y: 0, dx: 0, dy: 0, value: 0, text: '', color: '', born: 0, big: false }));
  private readonly rings: Ring[] = Array.from({ length: MAX_RINGS }, () => ({ on: false, x: 0, y: 0, r0: 0, r1: 0, born: 0, dur: 1, color: '', width: 2 }));
  private shake = 0;
  private lastNow = 0;
  private headAngle = 0;
  /** Asked to turn straight back: the head shakes ("no way there"). */
  shakeHead(now: number): void { this.noAt = now; }
  private noAt = -1e9;
  /** Where the head was drawn last. */
  /** The ring closed last, as places on the canvas, and when. */
  private closed: { cells: number[]; line: number[]; at: number } | null = null;
  /** Where a dancing apple is drawn: it glides to the cell it has stepped to. */
  private readonly glide = new Map<number, [number, number]>();
  private headX = 0;
  private headY = 0;
  private headAngleSet = false;
  private nextBlink = 0;
  private blinkUntil = 0;
  private bumpAt = -1e9;
  private hurtAt = -1e9;
  private tongueAt = 0;
  private ateAt = -1e9;
  private wonAt = -1e9;
  private lostAt = -1e9;
  /** When the last few bites were taken: each runs down the body as a wave of its spots. */
  private readonly waves = new Float64Array(5).fill(-1e9);
  private wave = 0;
  private readonly body = new BodyPath();
  private readonly look: HeadLook = { angle: 0, face: '', mouth: 0, chew: 0, bump: 0, tongue: 0, blink: 0, eyes: 'open', lookX: 0, lookY: 0 };
  private lookX = 0;
  private lookY = 0;
  private readonly bornAt = new Map<number, number>();
  private px = new Float32Array(64);
  private py = new Float32Array(64);
  private seed = 1;
  /**
   * The apples and gems as the app's stickers, drawn once per size (kit/collectibles.ts, D-179), and their pop when
   * eaten. The power-ups are the shared round token now, as on every other board.
   */
  private readonly sprites: CollectibleSprites;
  private readonly pops: CollectEffects;

  constructor(private readonly canvas: HTMLCanvasElement, palette: Palette) {
    // `desynchronized` lets the browser show the canvas without waiting for the page's own compositing, where it can
    // (a frame less between a key press and the picture); elsewhere the hint is ignored
    const ctx = canvas.getContext('2d', { desynchronized: true });
    if (!ctx) throw new Error('Canvas 2D is not available');
    this.ctx = ctx;
    this.base = palette;
    this.pal = palette;
    this.sprites = new CollectibleSprites(collectiblePalette(palette, this.font));
    this.pops = new CollectEffects(this.sprites);
  }

  setPalette(p: Palette, font?: string) {
    this.base = p;
    this.pal = inPlace(p, this.place);
    if (font) this.font = font;
    this.sprites.setPalette(collectiblePalette(p, this.font));
    this.layerDirty = true;
  }

  setConfig(cfg: GameConfig) {
    this.cfg = cfg;
    this.place = placeOf(cfg);
    this.marks.begin(cfg.mode === 'endless');
    this.pal = inPlace(this.base, this.place);
    this.layerDirty = true;
    this.bornAt.clear();
    this.glide.clear();
    this.closed = null;
    for (const p of this.particles) p.on = false;
    for (const p of this.popups) p.on = false;
    for (const r of this.rings) r.on = false;
    this.pops.clear();
    this.wasHead = this.wasTail = -1;
    this.shake = 0;
    this.headAngleSet = false;
    this.waves.fill(-1e9);
    this.bumpAt = this.hurtAt = this.ateAt = this.wonAt = this.lostAt = -1e9;
    this.layout();
  }

  resize(cssW: number, cssH: number, dpr: number, bleed: Bleed = NO_BLEED) {
    this.cssW = Math.max(1, cssW);
    this.cssH = Math.max(1, cssH);
    this.bleed = bleed;
    // the canvas is the whole screen when it bleeds: its store covers it all (the board is laid out in the box alone)
    const fullW = this.x1 - this.x0;
    const fullH = this.y1 - this.y0;
    // Flat shapes gain nothing past two device pixels per CSS pixel, and a phone at three would paint 2.25 times as many
    // pixels every frame. A large tablet at two is capped too (about four million pixels), so the board holds 60 or
    // 120 frames a second on the screens that offer them (D-133).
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
    this.layerDirty = true;
  }

  private layout() {
    if (!this.cfg || !this.cssW) return;
    this.cell = fieldCell(this.cfg.w, this.cfg.h, this.cssW, this.cssH);
    this.ox = (this.cssW - this.cell * this.cfg.w) / 2;
    this.oy = (this.cssH - this.cell * this.cfg.h) / 2;
  }

  private rand() {
    this.seed = (this.seed * 1103515245 + 12345) & 0x7fffffff;
    return this.seed / 0x7fffffff;
  }

  cx(c: number) { return this.ox + ((c % this.cfg!.w) + 0.5) * this.cell; }
  cy(c: number) { return this.oy + (Math.floor(c / this.cfg!.w) + 0.5) * this.cell; }

  /* ---------------- effects ---------------- */

  /** Sparks from a place; with a way the head goes (`fx`, `fy`, a unit), none fly on into it (D-170). */
  private burst(x: number, y: number, color: string, count: number, speed: number, size = 0.09, fx = 0, fy = 0) {
    if (this.reducedMotion) return;
    let made = 0;
    for (const p of this.particles) {
      if (p.on) continue;
      const a = this.rand() * TAU;
      const v = (0.4 + this.rand() * 0.6) * speed * this.cell;
      let vx = Math.cos(a) * v;
      let vy = Math.sin(a) * v - speed * this.cell * (fx || fy ? 0 : 0.3);
      // what would go ahead is turned back, a little slower
      const on = vx * fx + vy * fy;
      if (on > 0) { vx -= 1.6 * on * fx; vy -= 1.6 * on * fy; }
      p.on = true; p.x = x; p.y = y; p.vx = vx; p.vy = vy;
      p.max = 0.45 + this.rand() * 0.35; p.life = p.max; p.size = (0.6 + this.rand() * 0.6) * size * this.cell; p.color = color;
      if (++made >= count) break;
    }
  }

  /** A number at (x, y), rising a little: for what is not by the head (the tail cut off by a shrink). */
  private popup(x: number, y: number, text: string, color: string, now: number, big = false) {
    const slot = this.popups.find((p) => !p.on) ?? this.popups.reduce((a, b) => (a.born < b.born ? a : b));
    slot.on = true; slot.x = x; slot.y = y - this.cell * 0.3; slot.dx = 0; slot.dy = -1; slot.value = 0;
    slot.text = text; slot.color = color; slot.born = now; slot.big = big;
  }

  /**
   * Points for what the head has just eaten at `cell`, going `dir`: behind the head and to the side with more board
   * (never on the head or on any cell it can go into next), drifting further back; `points` 0 shows `text` as it is.
   */
  private popupByHead(cell: number, dir: number, points: number, text: string, color: string, now: number, big: boolean) {
    let slot: Popup | null = null;
    let newest: Popup | null = null;
    for (const p of this.popups) {
      if (!p.on) slot ??= p;
      else if (!newest || p.born > newest.born) newest = p;
    }
    // one eaten soon after another adds to the number already showing, which pops again
    if (points > 0 && newest && newest.value > 0 && now - newest.born < POP_MERGE_MS) {
      newest.value += points; newest.text = `+${newest.value}`; newest.born = now;
      if (big) newest.big = true;
      if (color !== this.pal.text) newest.color = color;
      return;
    }
    slot ??= newest!;
    const c = this.cell;
    const hx = this.cx(cell); const hy = this.cy(cell);
    const bx = -DX[dir]!; const by = -DY[dir]!;
    // the side across the way it goes that has more of the board
    let sx = -by; let sy = bx;
    const mx = this.ox + (this.cfg!.w * c) / 2; const my = this.oy + (this.cfg!.h * c) / 2;
    if ((mx - hx) * sx + (my - hy) * sy < 0) { sx = -sx; sy = -sy; }
    // the number's half size along the way back, so its near edge stays a little behind the head's cell
    const size = Math.max(12, c * (big ? 0.62 : 0.48));
    const half = bx ? size * 0.31 * Math.max(3, text.length) : size * 0.5;
    const x = hx + bx * (c * 0.55 + half) + sx * c * 0.75;
    const y = hy + by * (c * 0.55 + half) + sy * c * 0.75;
    const left = this.ox + size; const right = this.ox + this.cfg!.w * c - size;
    slot.on = true; slot.x = Math.max(left, Math.min(right, x)); slot.y = Math.max(this.oy + size * 0.6, Math.min(this.oy + this.cfg!.h * c - size * 0.6, y));
    slot.dx = bx; slot.dy = by; slot.value = points; slot.text = text; slot.color = color; slot.born = now; slot.big = big;
  }

  private ring(x: number, y: number, color: string, now: number, r1 = 1.2, dur = 450, width = 3) {
    const slot = this.rings.find((r) => !r.on);
    if (!slot) return;
    slot.on = true; slot.x = x; slot.y = y; slot.r0 = this.cell * 0.3; slot.r1 = this.cell * r1; slot.born = now; slot.dur = dur; slot.color = color; slot.width = width;
  }

  /** Turns a tick's events into effects. */
  onEvents(events: readonly SnakeEvent[], s: GameState, now: number) {
    const pal = this.pal;
    for (const e of events) {
      switch (e.type) {
        case 'eat': {
          this.ateAt = now;
          this.waves[this.wave = (this.wave + 1) % this.waves.length] = now;
          // what is eaten pops where it was (D-179: its sparks and its ring are the kit's)
          const x = this.cx(e.cell); const y = this.cy(e.cell);
          this.pops.spawn(x, y, this.cell * 0.34, e.item === 'gem' ? 'gem' : 'apple', e.item === 'golden' ? 'golden' : 'plain', now, this.reducedMotion);
          this.popupByHead(e.cell, s.dir, e.points, `+${e.points}`, e.multiplier > 1 ? pal.goldDark : pal.text, now, e.multiplier > 2 || e.item !== 'apple');
          break;
        }
        case 'poison': {
          const x = this.cx(e.cell); const y = this.cy(e.cell);
          this.pops.spawn(x, y, this.cell * 0.34, 'apple', 'poison', now, this.reducedMotion);
          this.popupByHead(e.cell, s.dir, 0, e.points ? `${e.points}` : '-', pal.danger, now, true);
          this.hurtAt = now;
          this.shake = Math.max(this.shake, 4);
          break;
        }
        case 'power': {
          const x = this.cx(e.cell); const y = this.cy(e.cell);
          this.ring(x, y, pal.power[e.power], now, 2.2, 600, 4);
          this.burst(x, y, pal.power[e.power], 14, 3.5);
          break;
        }
        case 'shrink': {
          const tail = s.snake[s.snake.length - 1]!;
          this.burst(this.cx(tail), this.cy(tail), pal.power.shrink, 14, 3);
          this.popup(this.cx(tail), this.cy(tail), `-${e.cut}`, pal.power.shrink, now);
          break;
        }
        case 'shieldBreak': {
          const h = s.snake[0]!;
          const x = this.cx(h); const y = this.cy(h);
          this.ring(x, y, pal.shield, now, 2.6, 550, 5);
          this.burst(x, y, pal.shield, 26, 5, 0.12);
          this.shake = Math.max(this.shake, 6);
          this.bumpAt = now;
          break;
        }
        case 'grace':
          this.bumpAt = now;
          break;
        case 'portal': {
          const pair = this.cfg!.portalPair[e.from]!;
          const color = pal.portals[pair % pal.portals.length]!;
          this.ring(this.cx(e.from), this.cy(e.from), color, now, 1.4, 400);
          this.ring(this.cx(e.to), this.cy(e.to), color, now, 1.6, 500);
          break;
        }
        case 'ring': {
          const flat = (cells: readonly number[]) => cells.flatMap((c) => [this.cx(c), this.cy(c)]);
          this.closed = { cells: flat(e.cells), line: flat(e.loop), at: now };
          this.popupByHead(s.snake[0]!, s.dir, e.points, `+${e.points}`, pal.power.ring, now, true);
          break;
        }
        case 'dance':
          for (const c of e.cells) this.burst(this.cx(c), this.cy(c), pal.gold, 2, 2.4);
          break;
        case 'spawn':
          this.bornAt.set(e.item.id, now);
          break;
        case 'expire': {
          const x = this.cx(e.item.cell); const y = this.cy(e.item.cell);
          if (e.item.kind !== 'poison') this.burst(x, y, pal.frame, 6, 1.5);
          this.bornAt.delete(e.item.id);
          break;
        }
        case 'crash': {
          const h = s.snake[0]!;
          this.shake = 12;
          this.lostAt = now;
          // crumbs of what it hit: the hedge's leaves, a wall's stone, a guard's shell, its own green
          const x = this.cx(h) + DX[s.dir]! * this.cell * 0.5; const y = this.cy(h) + DY[s.dir]! * this.cell * 0.5;
          const [one, two] = e.cause === 'self' ? [rgb(pal.snakeHead), pal.snakeBelly] : e.cause === 'hazard' ? [pal.hazard, pal.hazardLight] : e.cell < 0 ? [pal.hedge, pal.hedgeLight] : [pal.wallTones[1], pal.wallLight];
          this.burst(x, y, one, 14, 5, 0.12);
          this.burst(x, y, two, 10, 4, 0.1);
          break;
        }
        case 'win': {
          this.wonAt = now;
          for (let i = 0; i < s.snake.length; i += 2) {
            const c = s.snake[i]!;
            this.burst(this.cx(c), this.cy(c), [pal.gold, pal.gem, pal.portals[3]!][(i >> 1) % 3]!, 4, 4.5);
          }
          break;
        }
        default:
          break;
      }
    }
  }

  /* ---------------- the static layer ---------------- */

  private paintLayer() {
    const cfg = this.cfg!;
    const layer = this.layer ?? (this.layer = document.createElement('canvas'));
    // full screen: the layer reaches past the screen by the shake's room, and the box's top left is its origin (D-177)
    const room = this.bleeds ? SHAKE_ROOM : 0;
    layer.width = this.canvas.width + Math.round(room * 2 * this.dpr);
    layer.height = this.canvas.height + Math.round(room * 2 * this.dpr);
    const g = layer.getContext('2d')!;
    g.setTransform(this.dpr, 0, 0, this.dpr, (this.bleed.left + room) * this.dpr, (this.bleed.top + room) * this.dpr);
    const b: FieldBox = { cell: this.cell, ox: this.ox, oy: this.oy, x0: this.x0 - room, y0: this.y0 - room, x1: this.x1 + room, y1: this.y1 + room };
    g.clearRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
    const pal = this.pal;
    Object.assign(this.box, b);
    const stand = this.bleeds ? seats({ ...b, x0: this.x0, x1: this.x1 }, cfg) : [];
    this.life.begin(stand);
    if (this.bleeds) paintMeadow(g, b, cfg, pal, this.place, stand);
    // the field's edge: a low hedge where it is a wall, arrows where the snake goes through it
    if (cfg.wrap) paintWrapMarks(g, b, cfg, pal);
    else paintHedge(g, b, cfg, pal, this.place);
    g.save();
    paintLawn(g, b, cfg, pal, this.place);
    // the guards' rounds: a dotted trail, so the danger is told before it comes
    g.fillStyle = pal.hazard;
    g.globalAlpha = 0.4;
    g.beginPath();
    for (const p of cfg.patrollers) for (const c of p.cells) { g.moveTo(this.cx(c) + this.cell * 0.085, this.cy(c)); g.arc(this.cx(c), this.cy(c), this.cell * 0.085, 0, TAU); }
    g.fill();
    g.globalAlpha = 1;
    paintWalls(g, b, cfg, pal, this.place);
    g.restore();
    this.layerDirty = false;
  }

  /* ---------------- the frame ---------------- */

  /** Draws the state between `prev` (the body before the last tick) and now. `now` is wall-clock ms. */
  /** `other`: the child who plays the same field in the other half (kit/duel.ts), as the cells of their snake. */
  draw(s: GameState, prev: readonly number[], alpha: number, now: number, other?: Ghost | null) {
    if (!this.cfg || this.cfg !== s.cfg) this.setConfig(s.cfg);
    if (this.layerDirty) this.paintLayer();
    const ctx = this.ctx;
    const dt = Math.min(0.05, Math.max(0, (now - (this.lastNow || now)) / 1000));
    this.lastNow = now;
    const a = clamp01(alpha);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    let sx = 0;
    let sy = 0;
    if (this.shake > 0.2 && !this.reducedMotion) {
      sx = (this.rand() - 0.5) * this.shake * 2;
      sy = (this.rand() - 0.5) * this.shake * 2;
    }
    this.shake *= Math.pow(0.0015, dt);
    // (full screen: the layer starts the shake's room before the screen, and the box's top left is the drawing's origin)
    const room = this.bleeds ? SHAKE_ROOM : 0;
    ctx.setTransform(1, 0, 0, 1, (sx - room) * this.dpr, (sy - room) * this.dpr);
    ctx.drawImage(this.layer!, 0, 0);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, (this.bleed.left + sx) * this.dpr, (this.bleed.top + sy) * this.dpr);

    this.stir(s, now);
    if (other) this.drawOther(other);
    this.drawPortals(now);
    const still = this.reducedMotion;
    const at = (cells: readonly number[]) => cells.flatMap((c) => [this.cx(c), this.cy(c)]);
    if (this.closed && now - this.closed.at < RING_GLOW) drawClosed(ctx, this.closed.cells, this.closed.line, this.cell, this.pal.power.ring, this.pal.gold, now - this.closed.at, still);
    if (s.trail.length && s.status === 'playing') drawTrail(ctx, at(s.trail), this.cell, this.pal.power.ring, still ? 0 : now);
    for (const it of s.items) this.drawItem(it, s, now, dt);
    this.drawPatrollers(s, a, now);
    if (s.status === 'lost' && s.cause !== 'time') this.drawCrash(s, now);
    this.drawSnake(s, prev, a, now, dt);
    // what was just eaten pops over the head that ate it
    this.pops.draw(this.ctx, now);
    this.drawEffects(now, dt);
  }

  /** What answers to the snake: the grass it goes through, who watches it. */
  private stir(s: GameState, now: number) {
    const { ctx, life, reducedMotion: still } = this;
    const head = s.snake[0]!; const tail = s.snake[s.snake.length - 1]!;
    if (!still && s.tick > 0 && s.status === 'playing') {
      if (tail !== this.wasTail && this.wasTail >= 0) life.leave(this.cx(this.wasTail), this.cy(this.wasTail), now);
      if (head !== this.wasHead) life.enter(head, this.cx(head), this.cy(head), DX[s.dir]!, DY[s.dir]!, this.cell, now);
    }
    this.wasHead = head; this.wasTail = tail;
    if (!still) life.drawFloor(ctx, this.pal, this.cell, this.place, now);
    const won = s.status === 'won';
    life.drawRound(ctx, this.pal, this.box, s.cfg, this.place, this.cx(head), this.cy(head), won ? 1 : clamp01(1 - (now - this.ateAt) / 1100), s.status === 'lost' || now - this.hurtAt < 900, now, still);
  }

  /** The record falls in the middle of a run (kit/run.ts `recordFalls`): a burst of gold about the head. */
  record(now: number): void {
    this.ring(this.headX, this.headY, this.pal.gold, now, 2.6, 600, 4);
    this.burst(this.headX, this.headY, this.pal.gold, 26, 5, 0.12);
  }

  /**
   * The first key (kit/firstKeys.ts): the turn that brings the snake to the apple, shown on the square where it does
   * (D-228: it was up a row too early, and a child who did as it said went past the apple into the wall), with the
   * snake standing still for it. An apple left behind: the turn towards its side, the first of the two that lead back.
   */
  first(keys: FirstKeys, s: GameState, now: number) {
    if (!keys.on) return;
    const head = s.snake[0]!;
    const w = s.cfg.w;
    const apple = s.items[0];
    let way: Way | null = null;
    if (apple && s.status === 'playing') {
      const dx = (apple.cell % w) - (head % w);
      const dy = Math.floor(apple.cell / w) - Math.floor(head / w);
      const flat = DX[s.dir] !== 0;
      // how far the apple lies ahead, and to which side
      const ahead = flat ? dx * DX[s.dir]! : dy * DY[s.dir]!;
      const side = flat ? dy : dx;
      if (ahead < 0 || (ahead === 0 && side)) {
        // (right behind: to the side with more room)
        const over = side || (flat ? (Math.floor(head / w) * 2 < s.cfg.h ? 1 : -1) : head % w * 2 < w ? 1 : -1);
        way = flat ? (over > 0 ? 'down' : 'up') : over > 0 ? 'right' : 'left';
      }
    }
    const size = clamp(this.cell * 1.3, 44, 64);
    const off = this.cell + size;
    keys.draw(this.ctx, way, this.cx(head) + (way === 'left' ? off : way === 'right' ? -off : 0), this.cy(head) + (way === 'up' ? off : way === 'down' ? -off : 0), size, now, this.reducedMotion, size, true);
  }

  private drawPortals(now: number) {
    const cfg = this.cfg!;
    const t = this.reducedMotion ? 0 : now / 1000;
    for (let c = 0; c < cfg.portal.length; c++) if (cfg.portal[c]! >= 0) drawPortal(this.ctx, this.pal, this.cx(c), this.cy(c), this.cell * 0.46, cfg.portalPair[c]!, t);
  }

  private popIn(it: Item, now: number): number {
    const born = this.bornAt.get(it.id);
    if (born === undefined || this.reducedMotion) return 1;
    const t = clamp01((now - born) / 320);
    if (t >= 1) this.bornAt.delete(it.id);
    return Math.max(0.01, easeOutBack(t));
  }

  private drawItem(it: Item, s: GameState, now: number, dt: number) {
    const ctx = this.ctx;
    const pal = this.pal;
    const cell = this.cell;
    const still = this.reducedMotion;
    let x = this.cx(it.cell);
    // a gentle bob and sway, the same for every game's things (kit/collectibles.ts, D-179)
    let y = this.cy(it.cell) + bob(now, it.id, still) * cell * 0.04;
    if (it.dance && !still) {
      const g = this.glide.get(it.id) ?? [x, y];
      const k = Math.min(1, dt * 9);
      g[0] += (x - g[0]) * k; g[1] += (y - g[1]) * k;
      this.glide.set(it.id, g);
      x = g[0]; y = g[1] - Math.abs(Math.sin(now / 170 + it.id * 1.3)) * cell * 0.2;
    }
    let scale = this.popIn(it, now);
    // items about to go fade in and out, softly, in their last two seconds, and shrink away at the end
    if (it.expiresMs && it.kind !== 'poison') {
      const left = it.expiresMs - s.timeMs;
      if (left < 2000) ctx.globalAlpha = 0.68 + 0.32 * Math.cos((left / 500) * TAU);
      if (left < 260 && !still) scale *= Math.max(0.05, left / 260);
    }
    ctx.save();
    ctx.translate(x, y);
    if (it.kind === 'power' && !still) {
      scale *= 1 + Math.sin(now / 220) * 0.05;
      // it turns into place as it pops in, then rocks gently while it waits
      ctx.rotate((1 - Math.min(1, scale)) * -1.4 + Math.sin(now / 520 + it.id) * 0.07);
    }
    // a poison apple wobbles, cross; the others sway
    if (it.kind === 'poison') ctx.rotate(still ? 0 : Math.sin(now / 160 + it.id) * 0.06);
    else if (it.kind !== 'power') ctx.rotate(sway(now, it.id, still));
    ctx.scale(scale, scale);
    const r = cell * 0.34;
    switch (it.kind) {
      case 'apple': drawGatherable(ctx, this.sprites, 'apple', 'plain', 0, 0, r, now, it.id, still); break;
      case 'golden': drawGatherable(ctx, this.sprites, 'apple', 'golden', 0, 0, r, now, it.id, still); break;
      case 'poison': drawGatherable(ctx, this.sprites, 'apple', 'poison', 0, 0, r, now, it.id, still); break;
      case 'gem':
        drawGatherable(ctx, this.sprites, 'gem', 'plain', 0, 0, r, now, it.id, still, it.seq ?? 0);
        drawGlints(ctx, 0, 0, r, now, it.id, still, this.sprites.palette.glint);
        break;
      // the shared round token (kit/token.ts), its sign white
      case 'power': this.sprites.drawToken(ctx, 0, 0, cell * (it.power === 'ring' ? 0.45 : 0.4), it.power === 'ring' ? ringSign : it.power!, pal.power[it.power!], '#ffffff'); break;
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  private drawPatrollers(s: GameState, a: number, now: number) {
    const w = this.cfg!.w;
    const still = this.reducedMotion;
    for (const p of s.patrollers) {
      const moving = p.prevCell !== p.cell && this.adjacent(p.prevCell, p.cell);
      const t = moving ? easeInOut(a) : 1;
      const x = this.cx(p.prevCell) + (this.cx(p.cell) - this.cx(p.prevCell)) * t;
      const y = this.cy(p.prevCell) + (this.cy(p.cell) - this.cy(p.prevCell)) * t;
      // where it goes next: it looks that way, and crouches as the step nears
      const n = p.cells.length;
      let i = p.i + p.step;
      if (p.loop) i = (i + n) % n; else if (i < 0 || i >= n) i = p.i - p.step;
      const next = p.cells[Math.max(0, Math.min(n - 1, i))]!;
      const ready = still ? 0 : clamp01((p.wait + a) / p.every) ** 3;
      drawGuard(this.ctx, this.pal, x, y, this.cell, moving && !still ? Math.sin(t * Math.PI) : 0, moving ? 0 : ready, still ? 0 : now / 700,
        Math.sign((next % w) - (p.cell % w)), Math.sign(Math.floor(next / w) - Math.floor(p.cell / w)));
    }
  }

  private adjacent(a: number, b: number): boolean {
    const w = this.cfg!.w;
    return Math.abs((a % w) - (b % w)) + Math.abs(Math.floor(a / w) - Math.floor(b / w)) <= 1;
  }

  /** The other child's snake: a soft band on the lawn and a head that looks where it goes, under all there is to eat and to avoid. */
  private drawOther(g: Ghost) {
    const { ctx, cell } = this;
    const { now, was, share } = g;
    const n = now.length;
    if (!n) return;
    /** Where the piece `i` is, between its two cells; one that goes through a portal or round the edge is there at once. */
    const at = (i: number): readonly [number, number] => {
      const to = now[i]!;
      const from = was[i] ?? to;
      const k = this.adjacent(from, to) ? share : 1;
      return [mix(this.cx(from), this.cx(to), k), mix(this.cy(from), this.cy(to), k)];
    };
    const [hx, hy] = at(0);
    const [tx, ty] = at(n - 1);
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    for (let i = 1; i < n; i++) {
      const [x, y] = [this.cx(now[i]!), this.cy(now[i]!)];
      if (!this.adjacent(now[i - 1]!, now[i]!)) ctx.moveTo(x, y);
      else if (i < n - 1) ctx.lineTo(x, y);
      if (i === n - 1) ctx.lineTo(tx, ty);
    }
    g.band(ctx, cell * 0.62, n > 20 ? 0.8 : 1);
    const neck = now[1] ?? now[0]!;
    const a = this.adjacent(now[0]!, neck) ? Math.atan2(this.cy(now[0]!) - this.cy(neck), this.cx(now[0]!) - this.cx(neck)) : 0;
    ctx.beginPath();
    ctx.arc(hx, hy, cell * 0.4, 0, TAU);
    for (const side of [-0.6, 0.6]) { const [x, y] = [hx + Math.cos(a + side) * cell * 0.24, hy + Math.sin(a + side) * cell * 0.24]; ctx.moveTo(x + cell * 0.07, y); ctx.arc(x, y, cell * 0.07, 0, TAU); }
    g.shape(ctx);
  }

  /** Whose snake it is, where two play at once: a scarf in the child's colour behind the head, one end of it loose. */
  scarf: { face: string; edge: string } | null = null;
  private drawScarf({ face, edge }: { face: string; edge: string }, px: ArrayLike<number>, py: ArrayLike<number>) {
    const { ctx, cell } = this;
    const [dx, dy] = [px[0]! - px[1]!, py[0]! - py[1]!];
    // (not across the edge of the field, nor a portal)
    if (Math.hypot(dx, dy) > cell * 1.5) return;
    ctx.save();
    ctx.translate(px[1]! + dx * 0.42, py[1]! + dy * 0.42);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.fillStyle = face;
    ctx.strokeStyle = edge;
    ctx.lineWidth = Math.max(1, cell * 0.05);
    ctx.beginPath(); ctx.roundRect(-cell * 0.62, cell * 0.2, cell * 0.5, cell * 0.24, cell * 0.08); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(-cell * 0.17, -cell * 0.45, cell * 0.34, cell * 0.9, cell * 0.13); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  private drawSnake(s: GameState, prev: readonly number[], a: number, now: number, dt: number) {
    const ctx = this.ctx;
    const cfg = this.cfg!;
    const cell = this.cell;
    const still = this.reducedMotion;
    const n = s.snake.length;
    if (!n) return;
    if (this.px.length < n + 4) { this.px = new Float32Array(n * 2 + 8); this.py = new Float32Array(n * 2 + 8); }
    const px = this.px;
    const py = this.py;
    const held = s.held && s.status === 'playing';
    const m = prev.length;
    for (let i = 0; i < n; i++) {
      const cur = s.snake[i]!;
      const from = held || !m ? cur : prev[Math.min(i, m - 1)]!;
      let fx = this.cx(from);
      let fy = this.cy(from);
      const tx = this.cx(cur);
      const ty = this.cy(cur);
      if (!this.adjacent(from, cur)) {
        // through a portal or round the edge: slide out of the cell behind, along the way it came in
        const d = leads(cfg, from, cur);
        fx = tx - DX[d]! * cell;
        fy = ty - DY[d]! * cell;
      }
      px[i] = fx + (tx - fx) * a;
      py[i] = fy + (ty - fy) * a;
    }
    const crashed = s.status === 'lost' && s.cause !== 'time';
    const since = crashed && !still ? (now - this.lostAt) / 1000 : -1;
    if (since >= 0) this.push(s, since);

    const half = cell * 0.37;
    // what a power shows ends with the run, as its chip in the band does
    const live = s.status === 'playing';
    const ghost = live && s.power.ghost > 0;
    // a power that is about to end says so: what shows it fades in and out in its last second and a half
    const ending = (until: number) => (until - s.timeMs < 1500 ? 0.7 + 0.3 * Math.cos(((until - s.timeMs) / 500) * TAU) : 1);
    const won = s.status === 'won';
    ctx.save();
    // (the field is square now, D-178: a piece going round the edge is cut at the field's own edge)
    ctx.beginPath();
    ctx.rect(this.ox, this.oy, cfg.w * cell, cfg.h * cell);
    ctx.clip();
    const seen = ghost ? 0.55 + 0.25 * (1 - ending(s.power.ghost)) / 0.6 : 1;
    ctx.globalAlpha = seen;

    /*
     * The body is ONE shape from head to tail (D-135), not a stroke per piece: pieces drawn one by one met at seams.
     * Its line runs from where the head is now, through the centre of every cell the body lies in, to where the tail's
     * end is now; each bend is a quarter circle half a cell in radius, so a turn is a smooth curve like the one on the
     * game's icon. A portal or the board's edge splits it into two lines, one on each side. It is one width (D-133)
     * from the head to the tail, whose round end wags a little.
     */
    const broken = (i: number) => !this.adjacent(s.snake[i]!, s.snake[i + 1]!);
    const R = cell * 0.5;
    this.body.begin();
    let line: number[] = [px[0]!, py[0]!];
    for (let i = 0; i < n - 1; i++) {
      const c = s.snake[i + 1]!;
      if (broken(i)) {
        // this side ends where its last piece is (still sliding out of the cell behind it); the far side starts at
        // the point that is sliding into the portal, ahead of the next piece's cell
        if (i > 0 && !held) line.push(px[i]!, py[i]!);
        this.body.line(line, R);
        line = [];
        if (!held) { const d = leads(cfg, c, s.snake[i]!); line.push(this.cx(c) + DX[d]! * cell * a, this.cy(c) + DY[d]! * cell * a); }
      }
      if (since >= 0 && i < n - 2) line.push(px[i + 1]!, py[i + 1]!); else line.push(this.cx(c), this.cy(c));
    }
    let tx = px[n - 1]!; let ty = py[n - 1]!;
    if (!still && n > 2 && !crashed) {
      const dx = tx - line[line.length - 2]!; const dy = ty - line[line.length - 1]!;
      const len = Math.hypot(dx, dy);
      const wag = Math.sin(now / (won ? 70 : 170)) * cell * (won ? 0.14 : 0.07) * Math.min(1, len / (cell * 0.5));
      if (len > 1) { tx += (-dy / len) * wag; ty += (dx / len) * wag; }
    }
    line.push(tx, ty);
    this.body.line(line, R);
    ctx.fillStyle = rgb(this.pal.snakeHead);
    this.body.fill(ctx, half);
    // its spots: one on each piece behind the head, travelling with the body (the tail's end has none); a bite runs down
    // them as a wave, a win keeps them dancing in colours
    const spot = cell * 0.105;
    const passing = (i: number) => !held && (broken(i - 1) || broken(i)); // a piece passing a portal is half on each side
    if (s.status === 'playing' && crossing(s)) {
      // while it may go across itself its spots are big and of every colour
      const hues = this.pal.portals;
      for (let i = 1; i < n - 1; i++) {
        if (passing(i)) continue;
        ctx.fillStyle = [this.pal.power.ring, this.pal.gold, hues[0]!, hues[2]!, hues[1]!][(i + (still ? 0 : Math.floor(now / 160))) % 5]!;
        ctx.beginPath(); ctx.arc(px[i]!, py[i]!, spot * 1.75, 0, TAU); ctx.fill();
      }
    } else {
      ctx.fillStyle = this.pal.snakeSpot;
      ctx.beginPath();
      for (let i = 1; i < n - 1; i++) if (!passing(i)) { ctx.moveTo(px[i]! + spot, py[i]!); ctx.arc(px[i]!, py[i]!, spot, 0, TAU); }
      ctx.fill();
    }
    // every ten pieces a ring of a new colour: how long a long run has made it
    if (cfg.mode === 'endless') for (let i = this.marks.every; i < n - 1; i += this.marks.every) {
      if (passing(i)) continue;
      ctx.fillStyle = clothOf(i / this.marks.every);
      ctx.beginPath(); ctx.arc(px[i]!, py[i]!, spot * 2.4, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(px[i]!, py[i]!, spot * 1.05, 0, TAU); ctx.fill();
    }
    if (!still) {
      const party = won ? clamp01((now - this.wonAt) / 300) : 0;
      for (let i = 1; i < n - 1; i++) {
        let g = 0;
        for (const born of this.waves) g = Math.max(g, 1 - Math.abs(((now - born) / 1000) * WAVE_SPEED - i) / 1.5);
        if (party) g = Math.max(g, party * (0.55 + 0.45 * Math.sin(now / 130 - i * 0.9)));
        if (g <= 0.02 || passing(i)) continue;
        ctx.fillStyle = party ? [this.pal.gold, '#ffffff', this.pal.portals[3]!, this.pal.gemLight][i % 4]! : this.pal.snakeBelly;
        ctx.beginPath(); ctx.arc(px[i]!, py[i]!, spot * (0.6 + 1.15 * g), 0, TAU); ctx.fill();
      }
    }

    if (this.scarf && n > 1) this.drawScarf(this.scarf, px, py);

    // the head
    const hx = this.headX = px[0]!;
    const hy = this.headY = py[0]!;
    // the head faces the way it is travelling (the step it is on), not towards the piece behind it: mid-turn that piece
    // is still short of the corner, and aiming along the line between them tilted the head 45° through every turn
    // (a turn that waits for its cell shows at once: the head leans that way, up to a quarter of a second before it goes)
    const next = s.queue[0];
    const lean = next === undefined || s.status !== 'playing' ? 0 : Math.sign(DX[s.dir]! * DY[next]! - DY[s.dir]! * DX[next]!) * 0.42;
    const target = Math.atan2(DY[s.dir]!, DX[s.dir]!) + lean;
    if (!this.headAngleSet) { this.headAngle = target; this.headAngleSet = true; }
    let diff = target - this.headAngle;
    while (diff > Math.PI) diff -= TAU;
    while (diff < -Math.PI) diff += TAU;
    this.headAngle += diff * Math.min(1, dt * 22);
    const hurt = clamp01(1 - (now - this.hurtAt) / 500);
    if (!this.tongueAt || now > this.tongueAt + 4000) this.tongueAt = now + 1500 + this.rand() * 3000;
    if (!this.nextBlink || now > this.nextBlink + 200) this.nextBlink = now + 2200 + this.rand() * 3500;
    const look = this.look;
    const tongue = (now - this.tongueAt) / 420;
    look.angle = this.headAngle + (won && !still ? Math.sin(now / 120) * 0.22 : 0) + (since >= 0 ? dazed(since) : 0) + (still ? 0 : Math.sin((now - this.noAt) / 26) * 0.3 * Math.max(0, 1 - (now - this.noAt) / 330));
    look.face = hurt > 0 ? rgb(mixRGB(this.pal.snakeHead, [255, 75, 75], hurt * 0.6)) : rgb(this.pal.snakeHead);
    look.mouth = s.status === 'playing' ? this.bite(s, hx, hy) : 0;
    look.chew = still ? 0 : clamp01(1 - (now - this.ateAt) / 420);
    look.bump = still ? 0 : Math.max(clamp01(1 - (now - this.bumpAt) / 260), since >= 0 ? clamp01(1 - since / 0.2) : 0);
    look.tongue = tongue > 0 && tongue < 1 && !crashed && !still && !look.mouth ? Math.sin(tongue * Math.PI) : 0;
    look.blink = now > this.nextBlink && now < this.nextBlink + 130 && !still ? 1 : s.power.slow ? 0.42 : 0;
    look.eyes = crashed ? 'dizzy' : won ? 'glad' : held || hurt > 0.3 ? 'wide' : 'open';
    this.glance(s, dt);
    look.lookX = this.lookX; look.lookY = this.lookY;
    ctx.globalAlpha = Math.min(1, seen + 0.15);
    ctx.save();
    ctx.translate(hx, hy);
    drawHead(ctx, this.pal, cell * 0.465 * this.marks.hop(now, still), look);
    ctx.restore();
    ctx.globalAlpha = 1;

    // power-up auras round the head
    if (live && s.power.magnet) {
      ctx.strokeStyle = this.pal.power.magnet;
      ctx.globalAlpha = 0.34 * ending(s.power.magnet);
      ctx.lineWidth = Math.max(2, cell * 0.07);
      ctx.setLineDash([cell * 0.22, cell * 0.3]);
      ctx.lineDashOffset = still ? 0 : -now / 40;
      ctx.beginPath(); ctx.arc(hx, hy, cell * 3, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
    if (live && s.power.shield) {
      const r = cell * (0.74 + (still ? 0 : Math.sin(now / 180) * 0.03));
      const on = ending(s.power.shield);
      ctx.fillStyle = this.pal.shield;
      ctx.globalAlpha = 0.2 * on;
      ctx.beginPath(); ctx.arc(hx, hy, r, 0, TAU); ctx.fill();
      ctx.strokeStyle = this.pal.shield;
      ctx.lineWidth = Math.max(2, cell * 0.085);
      ctx.globalAlpha = 0.95 * on;
      ctx.stroke();
      // the bubble's gloss
      ctx.strokeStyle = '#ffffff';
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(1.5, cell * 0.07);
      ctx.beginPath(); ctx.arc(hx, hy, r * 0.8, Math.PI * 1.1, Math.PI * 1.4); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (live && s.power.double && !still && this.rand() < dt * 10) this.burst(hx, hy, this.pal.gold, 1, 1.5, 0.07);
    if (live && s.power.slow && !still && this.rand() < dt * 6) this.burst(hx, hy, this.pal.power.slow, 1, 0.8, 0.06);
    ctx.restore();

    if (crashed) this.drawDaze(hx, hy, now);
  }

  /** After a bump: the head pressed on and thrown back, the push running down the body (crumple.ts). */
  private push(s: GameState, since: number) {
    const { px, py, cell } = this;
    const n = s.snake.length;
    // (each piece to the side of the way the body lies there, read before any of them is moved)
    let ax = px[0]!; let ay = py[0]!;
    const on = recoil(since) * cell;
    px[0] = ax + DX[s.dir]! * on; py[0] = ay + DY[s.dir]! * on;
    for (let i = 1; i < n; i++) {
      const x = px[i]!; const y = py[i]!;
      if (this.adjacent(s.snake[i - 1]!, s.snake[i]!) && (i === n - 1 || this.adjacent(s.snake[i]!, s.snake[i + 1]!))) {
        const bx = i < n - 1 ? px[i + 1]! : x; const by = i < n - 1 ? py[i + 1]! : y;
        const len = Math.hypot(ax - bx, ay - by) || 1;
        const off = crumple(since, i) * cell;
        px[i] = x - ((ay - by) / len) * off; py[i] = y + ((ax - bx) / len) * off;
      }
      ax = x; ay = y;
    }
  }

  /** Three small stars going round over the head that bumped (they stand still under reduced motion). */
  private drawDaze(x: number, y: number, now: number) {
    const ctx = this.ctx;
    const cell = this.cell;
    const inn = this.reducedMotion ? 1 : clamp01((now - this.lostAt - 120) / 220);
    if (inn <= 0) return;
    ctx.fillStyle = this.pal.gold;
    ctx.strokeStyle = this.pal.goldDark;
    ctx.lineWidth = Math.max(1, cell * 0.05);
    ctx.lineJoin = 'round';
    for (let k = 0; k < 3; k++) {
      const a = (this.reducedMotion ? 0 : now / 420) + (k * TAU) / 3;
      ctx.beginPath();
      starPath(ctx, x + Math.cos(a) * cell * 0.62, y - cell * 0.52 + Math.sin(a) * cell * 0.2, cell * 0.17 * inn * (0.85 + 0.15 * Math.sin(a)), Math.cos(a) * 0.3);
      ctx.stroke(); ctx.fill();
    }
  }

  /** How wide the mouth is open: something tasty is within two cells, straight ahead, and it is getting near. */
  private bite(s: GameState, hx: number, hy: number): number {
    const w = this.cfg!.w;
    const h = s.snake[0]!;
    let open = 0;
    for (const it of s.items) {
      if (it.kind === 'poison') continue;
      const dx = (it.cell % w) - (h % w);
      const dy = Math.floor(it.cell / w) - Math.floor(h / w);
      const ahead = dx * DX[s.dir]! + dy * DY[s.dir]!;
      if (ahead < 1 || ahead > 2 || dx * DY[s.dir]! !== 0 || dy * DX[s.dir]! !== 0) continue;
      open = Math.max(open, clamp01(1.05 - (Math.hypot(this.cx(it.cell) - hx, this.cy(it.cell) - hy) / this.cell - 1) * 0.85));
    }
    return open;
  }

  /** The eyes drift to the nearest thing to eat. */
  private glance(s: GameState, dt: number) {
    const w = this.cfg!.w;
    const h = s.snake[0]!;
    let best = 1e9; let gx = DX[s.dir]!; let gy = DY[s.dir]!;
    for (const it of s.items) {
      if (it.kind === 'poison') continue;
      const dx = (it.cell % w) - (h % w);
      const dy = Math.floor(it.cell / w) - Math.floor(h / w);
      const d = Math.hypot(dx, dy);
      if (d > 0 && d < best) { best = d; gx = dx / d; gy = dy / d; }
    }
    const k = this.reducedMotion ? 1 : Math.min(1, dt * 7);
    this.lookX += (gx - this.lookX) * k;
    this.lookY += (gy - this.lookY) * k;
  }

  /** Where it bumped: a comic star on the spot, a ring that breathes round it. */
  private drawCrash(s: GameState, now: number) {
    const ctx = this.ctx;
    const cell = this.cell;
    const h = s.snake[0]!;
    const x = this.cx(h) + (s.crashX - (h % this.cfg!.w)) * cell * 0.62;
    const y = this.cy(h) + (s.crashY - Math.floor(h / this.cfg!.w)) * cell * 0.62;
    const still = this.reducedMotion;
    const pulse = still ? 0.5 : (Math.sin(now / 200) + 1) / 2;
    const pop = still ? 1 : easeOutBack(clamp01((now - this.lostAt) / 260));
    ctx.strokeStyle = this.pal.danger;
    ctx.lineWidth = Math.max(2, cell * 0.08);
    ctx.globalAlpha = 0.35 + pulse * 0.4;
    ctx.beginPath(); ctx.arc(x, y, cell * (0.5 + pulse * 0.1), 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1;
    for (let k = 0; k < 2; k++) {
      ctx.fillStyle = k ? this.pal.gold : this.pal.danger;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const rr = (i % 2 ? 0.22 : 0.4) * cell * pop * (k ? 0.62 : 1);
        const a = (i / 16) * TAU + 0.2;
        if (i) ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
    }
  }

  private drawEffects(now: number, dt: number) {
    const ctx = this.ctx;
    for (const r of this.rings) {
      if (!r.on) continue;
      const t = (now - r.born) / r.dur;
      if (t >= 1 || this.reducedMotion) { r.on = false; continue; }
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = 1 - t;
      ctx.lineWidth = r.width * (1 - t * 0.5);
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r0 + (r.r1 - r.r0) * (1 - (1 - t) * (1 - t)), 0, TAU); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const p of this.particles) {
      if (!p.on) continue;
      p.life -= dt;
      if (p.life <= 0) { p.on = false; continue; }
      p.vy += this.cell * 9 * dt;
      p.vx *= 1 - dt * 2;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = Math.min(1, (p.life / p.max) * 1.5);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const p of this.popups) {
      if (!p.on) continue;
      const t = (now - p.born) / POP_MS;
      if (t >= 1 || t < 0) { p.on = false; continue; }
      const go = this.reducedMotion ? 0 : easeOut(t) * this.cell * 0.5;
      const size = Math.max(12, this.cell * (p.big ? 0.62 : 0.48)) * (this.reducedMotion ? 1 : 0.8 + 0.4 * easeOutBack(clamp01(t * 5)) * (1 - t * 0.2));
      ctx.font = `900 ${size}px ${this.font}`;
      ctx.globalAlpha = t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4;
      ctx.lineWidth = Math.max(3, size * 0.22);
      ctx.strokeStyle = this.pal.board;
      ctx.lineJoin = 'round';
      ctx.strokeText(p.text, p.x + p.dx * go, p.y + p.dy * go);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x + p.dx * go, p.y + p.dy * go);
    }
    ctx.globalAlpha = 1;
  }
}

const easeOut = (t: number) => 1 - (1 - t) * (1 - t);
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
