import { mixRGB, parseColor, rgb } from '../../kit/palette';
import { inPlace, placeOf, type Place } from '../../kit/place';
import { NO_BLEED, mix, type Bleed, type Pose } from '../../kit/run';
import { turnWatch, type Ghost } from '../../kit/duel';
import { CollectEffects, CollectibleSprites, bob, collectiblePalette, drawGatherable, sway } from '../../kit/collectibles';
import { START_X, CAR, CLOUD, DX, RIDE, groundAt, powerLeft, powerOn, surfaceAt, wheelAt, noseUp, lieAt } from '../engine/game';
import type { Body, GameConfig, GameState, HillsEvent, Item, Land } from '../engine/types';
import { drawBody, drawOtherCar, drawStripe, drawWheel, type CarLook } from './car';
import { bodyLift, drawCoil, drawHoldCloud, drawLamps, drawLeapMark, drawPuff, wakes } from './springs';
import type { Palette } from './palette';
import { Stamps, drawBehind } from './scenery';
import { balloonSign, drawBalloons, drawRainbow } from './surprises';
import { Trail } from '../../kit/trail';
import { HAND, type FirstKeys } from '../../kit/firstKeys';
import { Milestones, drawFlag } from '../../kit/milestone';
import { drawFlags, drawWatcher, type Feeling } from '../../kit/watchers';
import { drawPhew } from '../../kit/phew';

/**
 * The Hills' picture (Canvas 2D), flat as the cast and the icons are: plain shapes in the theme's colours, no
 * outlines, no shading. The land is seen from the side and the picture follows the car along it and up and down it,
 * looking a little ahead. The simulation steps 60 times a second; each frame draws the car between where it was a
 * step ago and where it is (`alpha`, kit/run.ts `Pose`), so the drive glides at the display's own rate.
 */

const TAU = Math.PI * 2;
const MAX_PARTICLES = 140;
const MAX_POPUPS = 4;
/** How many bands the sky changes in. */
const HAZE = 30;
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
/** How far over the land the row on a cloud is to be seen, in cells, and how far off the cloud waits, small, at the edge. */
const CLOUD_SEEN = 6.4;
const CLOUD_FROM = 26;
/** How high over the land the arrows stand where to leap for it: clear of the car's roof. */
const MARK_UP = 2.3;
/** How thick the grass lies on the earth, in cells. */
const TURF = 0.3;
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const easeOutBack = (t: number) => { const c = 1.70158; const u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };

/** A spark or a puff, in cells (it stays where it was made while the camera moves on). */
interface Particle { on: boolean; paper: boolean; x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; drag: number; fall: number }
/** A number behind the car: its height is where it was made; along the course it keeps its place from the car. */
interface Popup { on: boolean; y: number; value: number; text: string; color: string; born: number; big: boolean }

/** A whole number scrambled into [0, 1): the clouds, hills, trees and flowers come from their place along the land. */
function noise(n: number): number {
  let h = Math.imul(n | 0, 0x9e3779b1);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/** Where the last endless run of each difficulty ended, as long as the app is open: a friend waits there in the next one. A run shorter than `WAITS_FROM` leaves him where he was. */
const lastEnd = new Map<string, number>();
const WAITS_FROM = 40;
/** The nose this far up (radians) by the pedal held, and the sign to let go comes; it stays so long after. */
const LET_GO = { from: 0.55, ms: 260 } as const;
let hand: Path2D | null = null;
/** Who waits on the top of a range. */
const SUMMIT_FRIENDS = ['martinel', 'mimi', 'oac', 'sori'] as const;

export class HillsRenderer {
  /** Where the things were at the step before (kit/trail.ts, D-175), and how far between the two steps this frame is. */
  private readonly trail = new Trail();
  private share = 1;
  reducedMotion = false;
  /** Two at once: this child's own colour, which their car wears; null in every other drive. */
  stripe: { face: string; edge: string } | null = null;
  /** One cell in CSS pixels. */
  cell = 40;
  private readonly ctx: CanvasRenderingContext2D;
  private pal: Palette;
  private font = 'system-ui, sans-serif';
  private cfg: GameConfig | null = null;
  /** The theme's colours, and the place this drive is in: the rolling hills, the forest, the mountain. */
  private base: Palette;
  private place: Place = 1;
  /** Where the last endless run ended a friend waits in this one (0: nobody), and when he was passed. */
  private letGoAt = -Infinity;
  private letGoFrom = 0;
  private rainbow: GameState['rainbow'] = null;
  private waits = 0;
  private metAt = -Infinity;
  private readonly feel: Feeling = { now: 0, still: false, joy: 0, gasp: false };
  /** How far a long run has come (kit/milestone.ts). */
  readonly marks = new Milestones(250);
  private readonly stamps = new Stamps();
  /** The sky's colours from the top's to the horizon's, made when the colours change. */
  private bands: string[] = [];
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
  private readonly particles: Particle[] = Array.from({ length: MAX_PARTICLES }, () => ({ on: false, paper: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 1, color: '', drag: 0.02, fall: 0 }));
  private readonly popups: Popup[] = Array.from({ length: MAX_POPUPS }, () => ({ on: false, y: 0, value: 0, text: '', color: '', born: 0, big: false }));
  /** The numbers' font at their base size (made only when the size or the font changes, not every frame). */
  private popFont = '';
  private popSize = 0;
  private shake = 0;
  private lastNow = 0;
  private hurtAt = -1e9;
  /** When the car last came down off its tail (a near miss), when its tail last struck a spark, and when it was lost. */
  private savedAt = -1e9;
  private sparkAt = 0;
  private lostAt = -1e9;
  /** The springs (D-285): the turns now, when the last was wound, when they were let go, from how many turns, where, and when that leap came down. */
  private turns = 0;
  private windAt = -1e9;
  private leapAt = -1e9;
  private leapN = 0;
  /** The last cloud that woke (its place along the land), and when. */
  private wokeX = -1;
  private wokeAt = 0;
  private leapX = 0;
  private leapY = 0;
  private leaping = false;
  private downAt = -1e9;
  /** The last knock and how hard it was (0 to 1): the car sinks on its springs and comes back. */
  private thudAt = -1e9;
  private thudBy = 0;
  private lift = 0;
  private readonly look: CarLook = { lean: 0, lift: 0, mood: 'calm', blink: 0, braking: false };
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
    this.base = palette;
    this.pal = palette;
    this.sprites = new CollectibleSprites(collectiblePalette(palette, this.font));
    this.pops = new CollectEffects(this.sprites);
  }

  /** The acorns as the app's stickers, drawn once per size (kit/collectibles.ts, D-179), and their pop when gathered. */
  private readonly sprites: CollectibleSprites;
  private readonly pops: CollectEffects;

  setPalette(p: Palette, font?: string) {
    this.base = p;
    this.pal = inPlace(p, this.place);
    this.bands = [];
    if (font && font !== this.font) { this.font = font; this.popSize = 0; }
    this.sprites.setPalette(collectiblePalette(p, this.font));
  }

  setConfig(cfg: GameConfig) {
    this.cfg = cfg;
    this.place = placeOf(cfg);
    this.marks.begin(cfg.mode === 'endless');
    this.waits = (cfg.mode === 'endless' && !turnWatch.on && lastEnd.get(cfg.levelId)) || 0;
    this.metAt = -Infinity;
    this.letGoAt = -Infinity;
    this.pal = inPlace(this.base, this.place);
    this.bands = [];
    for (const p of this.particles) p.on = false;
    for (const p of this.popups) p.on = false;
    this.pops.clear();
    this.shake = 0;
    this.lead = 0;
    this.spin = 0;
    this.snap = true;
    this.thudAt = this.hurtAt = this.savedAt = this.lostAt = this.windAt = this.leapAt = this.downAt = -1e9;
    this.leaping = false;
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

  private spawn(x: number, y: number, vx: number, vy: number, life: number, size: number, color: string, drag = 0.02, fall = 0, paper = false) {
    for (const p of this.particles) {
      if (p.on) continue;
      p.on = true; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.max = p.life = life; p.size = size; p.color = color; p.drag = drag; p.fall = fall; p.paper = paper;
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
  /** Coloured paper thrown up at the finish: it turns as it falls. */
  private confetti(x: number, y: number, count: number) {
    const { pal } = this;
    if (this.reducedMotion) count = Math.ceil(count / 4);
    for (let i = 0; i < count; i++) {
      const a = -Math.PI * (0.2 + this.rand() * 0.6);
      const v = 5 + this.rand() * 6;
      this.spawn(x, y, Math.cos(a) * v, Math.sin(a) * v, 1100 + this.rand() * 900, 0.1 + this.rand() * 0.06, [pal.flag, pal.flowers[1]!, pal.power.shield, pal.flowers[0]!, pal.boost][i % 5]!, 0.16, 6, true);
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
          this.pops.spawn(e.x * cell, e.y * cell, cell * 0.3, 'acorn', e.golden ? 'golden' : 'plain', now, this.reducedMotion);
          this.popup(s.y, e.points, e.multiplier > 1 ? pal.goldShade : pal.text, now, e.multiplier > 2);
          break;
        case 'power':
          this.burst(e.x, e.y, pal.power[e.power], 14, 3.6, 0.11);
          break;
        case 'thud':
          if (!this.reducedMotion && e.speed > 5) this.shake = Math.max(this.shake, cell * Math.min(0.16, 0.025 * e.speed));
          this.thudAt = now; this.thudBy = clamp01((e.speed - 2) / 8);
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
        case 'summit':
          this.confetti(e.x - 2, e.y - 0.8, 24); this.confetti(e.x + 2, e.y - 0.8, 24);
          break;
        case 'wind':
          this.windAt = now;
          for (const i of [0, 1] as const) { wheelAt(s, i, this.wheel); this.burst(this.wheel.x, this.wheel.y - 0.3, pal.boost, 6, 2.4, 0.07, true); }
          break;
        case 'leap':
          this.leapAt = now; this.leapN = e.n; this.leaping = true;
          this.leapX = e.x; this.leapY = groundAt(s.land, e.x);
          this.dust(e.x - 0.5, this.leapY, pal.dust, 8, 2 + e.n);
          break;
        case 'saved':
          this.savedAt = now;
          break;
        case 'crash':
          this.lostAt = now;
          if (!this.reducedMotion) this.shake = Math.max(this.shake, cell * 0.3);
          this.dust(e.x, e.y + RIDE * 0.5, pal.dust, 16, 4.5);
          this.burst(e.x, e.y, rgb(pal.danger), 10, 4.5, 0.11, true);
          break;
        case 'win':
          if (e.points) this.popup(s.y, e.points, pal.goldShade, now, true);
          this.confetti(s.x - 0.8, s.y + 0.2, 30); this.confetti(s.x + 1.6, s.y + 0.2, 30);
          break;
        default:
      }
    }
  }

  /** Draws the car between where it was a step ago (`prev`) and where it is, `alpha` of the way. `now` is wall-clock ms. */
  draw(s: GameState, alpha: number, now: number, prev?: Pose, other?: Ghost | null) {
    const { ctx, pal, cell } = this;
    if (!this.cfg) return;
    const dt = Math.min(0.05, Math.max(0, (now - this.lastNow) / 1000));
    this.lastNow = now;
    const live = s.status === 'playing';
    const share = live && prev ? clamp01(alpha) : 1;
    this.share = share;
    const b = this.drawn;
    b.x = prev ? mix(prev.x, s.x, share) : s.x; b.y = prev ? mix(prev.y, s.y, share) : s.y; b.a = prev ? mix(prev.a, s.a, share) : s.a;
    b.vx = s.vx; b.vy = s.vy; b.w = s.w; b.c0 = s.c0; b.c1 = s.c1; b.g0 = s.g0; b.g1 = s.g1; b.roof = s.roof;
    const land = s.land;
    const rows = this.cssH / cell;

    // the camera: the car a little left of the middle, looking further ahead the faster it goes; up and down it
    // follows the land under the car and ahead of it more than the car's own hops
    const ahead = clamp(s.vx * 0.22, -0.6, 1.5);
    this.lead = this.snap ? ahead : this.lead + (ahead - this.lead) * (1 - Math.exp(-dt * 2.5));
    this.cam = Math.max(land.x0, b.x - this.at + this.lead);
    const floor = 0.5 * (b.y + RIDE) + 0.5 * groundAt(land, b.x + 4);
    // (coming to a cloud on a low screen it looks up a little, for the row on it to be seen under the bar)
    const near = s.clouds.find((c) => c.x > b.x - 2 && c.x < b.x + 14);
    const top = floor - rows * FLOOR_AT - (near ? clamp(CLOUD_SEEN - rows * FLOOR_AT, 0, 1) : 0);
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
      this.paintHaze();
    } else {
      // the board: sky, with a soft drop under it
      ctx.beginPath(); ctx.roundRect(inset, inset + 4, W, H - 4, r); ctx.fillStyle = pal.frame; ctx.fill();
      ctx.beginPath(); ctx.roundRect(inset, inset, W, H - 4, r); ctx.fillStyle = pal.sky; ctx.fill();
      ctx.clip();
      this.paintHaze();
    }
    if (this.shake > 0.2) {
      ctx.translate((this.rand() - 0.5) * this.shake, (this.rand() - 0.5) * this.shake);
      this.shake *= Math.pow(0.0015, dt);
    } else this.shake = 0;

    this.stamps.use(cell, this.dpr, pal);
    this.drawFar(now);
    drawBehind(ctx, this.stamps, this.place, cell, this.cam + this.x0 / cell, this.cam + this.x1 / cell, (x) => this.sx(x), (x) => this.sy(groundAt(land, x)), this.reducedMotion ? 0 : now);
    this.rainbow = s.rainbow;
    this.drawLand(land, now);
    if (other) this.drawOther(land, other);
    this.drawMark(land, now);
    this.drawWaiting(land, now);
    for (const log of s.logs) this.drawLog(log.x, groundAt(land, log.x - log.half - 0.05), log.half, log.tall);
    if (s.finish) this.drawFinish(s.finish.x, s.finish.y, now);
    if (s.summit) this.drawSummit(s.summit, s, now);
    this.trail.note(s.tick, s.items);
    for (const c of s.clouds) this.drawCloud(c, s, now);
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
      if (p.paper) {
        // a slip of paper seen now flat, now on its edge
        const w = p.size * cell * 1.5; const h = w * Math.abs(Math.sin(p.life / 110 + p.max));
        ctx.save(); ctx.translate(this.sx(p.x), this.sy(p.y)); ctx.rotate(p.life / 260 + p.max); ctx.fillRect(-w / 2, -h / 2, w, Math.max(1, h)); ctx.restore();
        continue;
      }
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

    this.drawLetGo(s, now);
    this.drawPopups(now, this.sx(b.x));
    ctx.restore();

    // the frame (not when full screen: the picture runs on to the screen's edges)
    if (this.bleeds) return;
    ctx.beginPath(); ctx.roundRect(inset, inset, W, H - 4, r);
    ctx.lineWidth = 3;
    ctx.strokeStyle = pal.frame;
    ctx.stroke();
  }

  /** The run ended `at` so far along: in an endless one a friend waits there next time. */
  ended(at: number): void { if (this.cfg?.mode === 'endless' && !turnWatch.on && at >= WAITS_FROM) lastEnd.set(this.cfg.levelId, at); }
  /** True at the step that passes the friend who waits where the last run ended, once. */
  meets(at: number, now: number): boolean {
    if (!this.waits || this.metAt > 0 || at < this.waits) return false;
    this.metAt = now;
    return true;
  }
  /** The friend who waits where the last run ended, with a flag. A picture only: nothing to run into. */
  private drawWaiting(land: Land, now: number) {
    const { ctx, cell, feel } = this;
    const x = this.sx(this.waits);
    if (!this.waits || x < this.x0 - cell * 2 || x > this.x1 + cell * 2) return;
    const y = this.sy(groundAt(land, this.waits)) + 2;
    const u = cell * 0.36;
    feel.now = now; feel.still = this.reducedMotion;
    feel.joy = this.metAt > 0 ? 1 : clamp01(1.4 - Math.abs(this.waits - this.drawn.x) / 5);
    drawFlag(ctx, 3, x + u * 1.15, y, u * 3, now, this.reducedMotion);
    drawWatcher(ctx, 'ilinca', x, y - u, u, 2, feel, -0.7, -0.2, 'rgba(20, 30, 40, 0.16)');
  }

  /**
   * The nose climbs because a pedal is held: over the car a finger lifts off that pedal's key, before the car is up on
   * its tail (the words and the shaking key came only then, and a small child reads neither: the thumb covers the key).
   */
  private drawLetGo(s: GameState, now: number) {
    const { ctx, cell, pal } = this;
    const up = noseUp(s, s.land);
    if (s.status === 'playing' && !s.spent && !s.roof && (s.g0 || s.g1 || s.hull) && s.pedal !== 0 && up * s.pedal > LET_GO.from) this.letGoAt = now;
    const since = now - this.letGoAt;
    if (!(since >= 0 && since < LET_GO.ms) || s.status !== 'playing') { this.letGoFrom = now; return; }
    const still = this.reducedMotion;
    const size = clamp(cell * 0.8, 38, 60);
    const x = clamp(this.sx(this.drawn.x), size, this.cssW - size);
    const y = this.sy(this.drawn.y) - cell * 1.5 - size;
    // the finger goes up off the key, stays a moment, and comes again
    const lift = still ? 1 : Math.sin(clamp01((((now - this.letGoFrom) % 900) / 900) * 1.6) * (Math.PI / 2));
    ctx.save();
    ctx.globalAlpha = still ? 1 : clamp01((now - this.letGoFrom) / 90) * clamp01((LET_GO.ms - since) / 120);
    ctx.translate(x, y);
    ctx.fillStyle = pal.white;
    ctx.beginPath(); ctx.roundRect(-size * 0.5, 0, size, size * 0.72, size * 0.2); ctx.fill();
    ctx.lineWidth = Math.max(2, size * 0.06); ctx.strokeStyle = pal.carShade; ctx.stroke();
    // the pedal's own two arrows
    const way = s.pedal || Math.sign(up);
    ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.09;
    ctx.beginPath();
    for (const q of [-0.13, 0.13]) { ctx.moveTo((q - 0.06 * way) * size, size * 0.24); ctx.lineTo((q + 0.06 * way) * size, size * 0.36); ctx.lineTo((q - 0.06 * way) * size, size * 0.48); }
    ctx.stroke();
    hand ??= new Path2D(HAND);
    ctx.translate(size * 0.08, size * (0.12 - 0.62 * lift)); ctx.scale(size / 58, size / 58); ctx.translate(-18, -3);
    ctx.lineWidth = 6; ctx.strokeStyle = pal.white; ctx.stroke(hand);
    ctx.fillStyle = '#ffb900'; ctx.fill(hand);
    ctx.restore();
  }

  /** How far a long run has come: a flag on the ground, and the number painted there, under all that is met. */
  private drawMark(land: Land, now: number) {
    const { ctx, cell, marks } = this;
    const from = this.cam - START_X;
    const n = marks.seen(from + this.x0 / cell - 1, from + this.x1 / cell + 1);
    if (!n) return;
    const at = START_X + n * marks.every;
    const x = this.sx(at);
    const y = this.sy(groundAt(land, at)) + 2;
    marks.write(ctx, n, x, y + cell * 0.75, cell * 0.5, this.font, '#fff', 0.85);
    drawFlag(ctx, n, x, y, cell * 1.5, now, this.reducedMotion);
  }

  /** The record falls in the middle of a run (kit/run.ts `recordFalls`): a burst of gold about the car. */
  record(_now: number): void { this.burst(this.drawn.x, this.drawn.y, this.pal.boost, 28, 6, 0.14, true); }

  /** The first key (kit/firstKeys.ts): the gas, while the car stands; drawn in the earth, where nothing is met. */
  first(keys: FirstKeys, s: GameState, now: number) {
    if (!keys.on) return;
    const size = clamp(this.cell * 0.9, 44, 64);
    const x = keys.by === 'touch' ? this.cssW * 0.75 : this.sx(s.x);
    keys.draw(this.ctx, s.status === 'playing' && s.vx < 1 ? 'right' : null, x, Math.min(this.sy(groundAt(s.land, this.cam + x / this.cell)) + size * 0.9, this.y1 - size * 0.7), size, now, this.reducedMotion);
  }

  /** The sky grows lighter towards the hills: thin flat bands, which cost far less than a gradient the size of the screen. */
  private paintHaze() {
    const { ctx, pal } = this;
    if (!this.bands.length) {
      const top = parseColor(pal.sky); const foot = parseColor(pal.haze);
      if (!top || !foot) return;
      for (let i = 1; i <= HAZE; i++) this.bands.push(rgb(mixRGB(top, foot, i / HAZE)));
    }
    // (they end behind the hills; only what is seen is painted)
    const from = this.cssH * 0.22;
    const each = (this.cssH * 0.56) / HAZE;
    for (let i = 0; i < HAZE; i++) {
      const y = Math.round(from + i * each);
      ctx.fillStyle = this.bands[i]!;
      ctx.fillRect(this.x0, y, this.x1 - this.x0, i < HAZE - 1 ? Math.round(from + (i + 1) * each) - y : this.cssH * 0.1);
    }
  }

  /**
   * Far away: the sun (the moon at night), clouds that drift by slowly, and two rows of land: hills with a village and
   * a windmill, wooded hills, or snowy peaks, by the place; a balloon or a few birds over them.
   */
  private drawFar(now: number) {
    const { ctx, pal, cell, place } = this;
    const still = this.reducedMotion;
    const t = still ? 0 : now / 1000;
    if (pal.dark) {
      // stars, a few of them twinkling
      ctx.fillStyle = pal.white;
      const wide = this.x1 - this.x0; const deep = this.cssH * 0.5 - this.y0;
      for (let k = 0; k < 26; k++) {
        ctx.globalAlpha = 0.3 + 0.25 * Math.sin(t * 0.8 + k * 2.1);
        const r = cell * (0.02 + noise(k * 3 + 400) * 0.03);
        ctx.beginPath(); ctx.arc(this.x0 + noise(k * 3 + 401) * wide, this.y0 + noise(k * 3 + 402) * deep, r, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    const sunX = this.cssW - cell * 2.2;
    const sunY = Math.max(cell * 1.7, this.cssH * 0.16);
    ctx.fillStyle = pal.sun;
    ctx.globalAlpha = 0.22;
    ctx.beginPath(); ctx.arc(sunX, sunY, cell * 1.12, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(sunX, sunY, cell * 0.8, 0, TAU); ctx.fill();
    if (pal.dark) {
      // the moon's face
      ctx.fillStyle = pal.cloud;
      ctx.globalAlpha = 0.35;
      ctx.beginPath(); ctx.arc(sunX - cell * 0.25, sunY - cell * 0.2, cell * 0.16, 0, TAU); ctx.moveTo(sunX + cell * 0.42, sunY + cell * 0.1); ctx.arc(sunX + cell * 0.3, sunY + cell * 0.1, cell * 0.12, 0, TAU); ctx.moveTo(sunX, sunY + cell * 0.42); ctx.arc(sunX - cell * 0.08, sunY + cell * 0.42, cell * 0.09, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }

    // clouds: three rounds on a flat base, a quarter of the camera's pace, blown on a little by the wind; on a tall
    // screen they fill the sky down to the hills
    const slow = this.cam * 0.25 + t * 0.06;
    const every = 6.5;
    const sky = Math.max(3.3, (this.cssH / cell) * 0.52);
    for (let layer = 0; layer < 2; layer++) {
      ctx.fillStyle = layer ? pal.cloud : pal.cloudShade;
      const dy = layer ? 0 : cell * 0.1;
      ctx.beginPath();
      for (let k = Math.floor((slow + this.x0 / cell) / every) - 1; ; k++) {
        const x = (k * every + noise(k * 3 + 1) * 3.5 - slow) * cell;
        if (x > this.x1 + cell * 3) break;
        const y = (0.9 + noise(k * 3 + 2) * (sky - 0.9)) * cell + dy;
        const u = cell * (0.3 + noise(k * 3 + 3) * 0.3);
        ctx.moveTo(x + u, y); ctx.arc(x, y, u, 0, TAU);
        ctx.moveTo(x + u * 2.4, y - u * 0.35); ctx.arc(x + u * 1.15, y - u * 0.35, u * 1.25, 0, TAU);
        ctx.moveTo(x + u * 3.4, y); ctx.arc(x + u * 2.4, y, u, 0, TAU);
        ctx.rect(x, y, u * 2.4, u);
      }
      ctx.fill();
    }

    if (place === 1) {
      // a balloon, now and then
      const far = this.cam * 0.14 - t * 0.05;
      const gap = 24;
      for (let k = Math.floor((far + this.x0 / cell) / gap) - 1; (k * gap - far) * cell < this.x1 + cell * 2; k++) {
        const x = (k * gap + 5 + noise(k * 5) * 8 - far) * cell;
        this.stamps.draw(ctx, 'balloon', x, (sky * 0.62 + noise(k * 5 + 1) * 1.2) * cell + Math.sin(t * 0.8 + k) * cell * 0.12, 0.72, Math.sin(t * 0.6 + k) * 0.03);
      }
    }
    if (sky > 4) this.drawKites(sky, t);
    if (place !== 1) {
      // birds: two strokes that open and close, a few in a flock
      const far = this.cam * 0.2 - t * 0.5;
      ctx.strokeStyle = pal.far; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1.5, cell * 0.06);
      ctx.beginPath();
      for (let k = Math.floor((far + this.x0 / cell) / 14) - 1; (k * 14 - far) * cell < this.x1 + cell * 3; k++) for (let i = 0; i < 3; i++) {
        const x = (k * 14 + noise(k * 9) * 6 + i * 0.75 - far) * cell;
        const y = (1.6 + noise(k * 9 + 1) * (sky - 2) + Math.abs(i - 1) * 0.35) * cell;
        const flap = 0.14 + Math.sin(t * 5 + i * 1.3 + k) * 0.08;
        ctx.moveTo(x - cell * 0.24, y - flap * cell); ctx.quadraticCurveTo(x - cell * 0.1, y - flap * cell * 1.1, x, y); ctx.quadraticCurveTo(x + cell * 0.1, y - flap * cell * 1.1, x + cell * 0.24, y - flap * cell);
      }
      ctx.stroke();
    }

    const m = this.slack;
    for (let layer = 0; layer < 2; layer++) {
      const pace = this.cam * (layer ? 0.5 : 0.3);
      const gap = layer ? 5.5 : 7;
      const base = this.cssH * (layer ? 0.8 : 0.7);
      const first = Math.floor((pace + this.x0 / cell) / gap) - 2;
      ctx.fillStyle = layer ? pal.near : pal.far;
      ctx.beginPath();
      ctx.rect(this.x0 - m, base, this.x1 - this.x0 + m * 2, this.y1 + m - base);
      // a hill's place and size; `x` in pixels
      const big = (k: number) => cell * ((layer ? 1.8 : 2.6) + noise(k * 5 + layer * 1000 + 7) * 1.8);
      const at = (k: number) => (k * gap + noise(k * 5 + layer * 1000 + 8) * 2.5 - pace) * cell;
      const last = Math.ceil((pace + this.x1 / cell) / gap) + 1;
      if (place === 3 && !layer) {
        for (let k = first; k <= last; k++) { const x = at(k); const b = big(k); ctx.moveTo(x - b * 1.3, base + 1); ctx.lineTo(x, base - b * 1.5); ctx.lineTo(x + b * 1.3, base + 1); ctx.closePath(); }
        ctx.fill();
        // the side away from the light, then the snow over both
        ctx.fillStyle = pal.near;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        for (let k = first; k <= last; k++) { const x = at(k); const b = big(k); ctx.moveTo(x, base - b * 1.5); ctx.lineTo(x + b * 0.24, base - b * 0.9); ctx.lineTo(x + b * 0.1, base - b * 0.4); ctx.lineTo(x + b * 0.4, base + 1); ctx.lineTo(x + b * 1.3, base + 1); ctx.closePath(); }
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = pal.frost;
        ctx.beginPath();
        for (let k = first; k <= last; k++) {
          const x = at(k); const y = base - big(k) * 1.5; const w = big(k) * 0.36; const h = (w / 1.3) * 1.5;
          ctx.moveTo(x, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w * 0.62, y + h * 0.86); ctx.lineTo(x + w * 0.36, y + h * 1.16); ctx.lineTo(x, y + h * 0.84); ctx.lineTo(x - w * 0.4, y + h * 1.2); ctx.lineTo(x - w * 0.62, y + h * 0.84); ctx.lineTo(x - w, y + h); ctx.closePath();
        }
        ctx.fill();
        continue;
      }
      const round = (k: number) => { const b = big(k); return base + b * (0.4 + noise(k * 5 + layer * 1000 + 9) * 0.2); };
      for (let k = first; k <= last; k++) { const x = at(k); const b = big(k); ctx.moveTo(x + b, round(k)); ctx.arc(x, round(k), b, 0, TAU); }
      ctx.fill();
      if (place === 1 && !layer) {
        // a village on one hill, a windmill on another
        for (let k = first; k <= last; k++) {
          const x = at(k); const top = round(k) - big(k); const what = ((k % 3) + 3) % 3;
          if (what === 0) {
            this.stamps.draw(ctx, 'mill', x, top, 0.85);
            this.drawSails(x, top - cell * 0.86, cell * 0.72, t * 0.5 + k);
          } else if (what === 1) { this.stamps.draw(ctx, 'house', x - cell * 0.7, top + cell * 0.12, 0.62); this.stamps.draw(ctx, 'house', x + cell * 0.35, top + cell * 0.06, 0.8); }
        }
      } else if (place === 2 && layer) {
        const tile = 6;
        for (let k = Math.floor((pace + this.x0 / cell) / tile); (k * tile - pace - 3) * cell < this.x1; k++) this.stamps.draw(ctx, 'wood', Math.round((k * tile - pace) * cell), base + cell * 0.3, 1);
      }
      if (layer && place !== 2) for (let k = first * 2; k <= last * 2; k++) {
        // small trees on the nearer hills
        const h = k >> 1; const x0 = at(h); const b = big(h); const off = (noise(k * 13) - 0.5) * 1.1 * b;
        this.stamps.draw(ctx, place === 3 ? 'tallFir' : noise(k * 13 + 1) < 0.5 ? 'round' : 'poplar', x0 + off, round(h) - Math.sqrt(b * b - off * off) + cell * 0.05, 0.3 + noise(k * 13 + 2) * 0.12);
      }
    }
  }

  /** Kites high over the hills, where a tall screen has much sky: a square of two colours on its corner, a tail of bows. */
  private drawKites(sky: number, t: number) {
    const { ctx, pal, cell } = this;
    const far = this.cam * 0.17;
    const gap = 11;
    for (let k = Math.floor((far + this.x0 / cell) / gap) - 1; (k * gap - far) * cell < this.x1 + cell * 3; k++) {
      const u = cell * (0.42 + noise(k * 7 + 61) * 0.16);
      const x = (k * gap + 3 + noise(k * 7 + 60) * 5 - far) * cell + Math.sin(t * 0.5 + k * 2) * u * 0.5;
      const y = (1.8 + noise(k * 7 + 62) * (sky - 2.6)) * cell + Math.sin(t * 0.9 + k) * u * 0.25;
      ctx.save();
      ctx.translate(x, y); ctx.rotate(0.45 + Math.sin(t * 0.7 + k) * 0.12);
      ctx.strokeStyle = pal.farThing; ctx.lineWidth = Math.max(1, u * 0.07); ctx.lineCap = 'round';
      const swing = Math.sin(t * 1.6 + k) * u * 0.3;
      ctx.beginPath(); ctx.moveTo(0, u * 1.15); ctx.quadraticCurveTo(swing, u * 1.8, -swing * 0.6, u * 2.7); ctx.stroke();
      ctx.fillStyle = pal.farThing;
      ctx.beginPath(); ctx.moveTo(0, -u); ctx.lineTo(u * 0.72, -u * 0.1); ctx.lineTo(0, u * 1.15); ctx.lineTo(-u * 0.72, -u * 0.1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = pal.farThingLight;
      ctx.beginPath(); ctx.moveTo(0, -u); ctx.lineTo(u * 0.72, -u * 0.1); ctx.lineTo(0, -u * 0.1); ctx.closePath(); ctx.moveTo(0, -u * 0.1); ctx.lineTo(0, u * 1.15); ctx.lineTo(-u * 0.72, -u * 0.1); ctx.closePath();
      for (let i = 0; i < 2; i++) { const by = u * (1.75 + i * 0.55); const bx = swing * (0.55 - i * 0.45); ctx.moveTo(bx, by); ctx.lineTo(bx - u * 0.2, by - u * 0.12); ctx.lineTo(bx - u * 0.2, by + u * 0.12); ctx.closePath(); ctx.moveTo(bx, by); ctx.lineTo(bx + u * 0.2, by - u * 0.12); ctx.lineTo(bx + u * 0.2, by + u * 0.12); ctx.closePath(); }
      ctx.fill();
      ctx.restore();
    }
  }

  /** The windmill's four sails about (x, y), turning slowly. */
  private drawSails(x: number, y: number, r: number, turn: number) {
    const { ctx, pal } = this;
    ctx.fillStyle = pal.farThing;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = turn + (i / 4) * TAU; const c = Math.cos(a); const s = Math.sin(a);
      const p = (u: number, v: number) => [x + (c * u - s * v) * r, y + (s * u + c * v) * r] as const;
      ctx.moveTo(...p(0, -0.05)); ctx.lineTo(...p(1, -0.05)); ctx.lineTo(...p(1, 0.2)); ctx.lineTo(...p(0.28, 0.2)); ctx.lineTo(...p(0.24, 0.05)); ctx.lineTo(...p(0, 0.05)); ctx.closePath();
    }
    ctx.fill();
    ctx.fillStyle = pal.cloud;
    ctx.beginPath(); ctx.arc(x, y, r * 0.1, 0, TAU); ctx.fill();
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
    ctx.fillStyle = pal.soil;
    ctx.beginPath(); ctx.moveTo(this.sx(from), bottom); trace(cell * 0.1); ctx.lineTo(this.sx(to), bottom); ctx.closePath(); ctx.fill();
    // the deeper earth, its top a slow wave under the land's own line
    const deep = (x: number) => this.sy(groundAt(land, x)) + cell * (1.75 + 0.22 * Math.sin(x * 0.9) + 0.14 * Math.sin(x * 2.3));
    ctx.fillStyle = pal.deep;
    ctx.beginPath(); ctx.moveTo(this.sx(from), bottom);
    for (let x = from; x < to + 0.4; x += 0.4) ctx.lineTo(this.sx(x), deep(x));
    ctx.lineTo(this.sx(to + 0.4), bottom); ctx.closePath(); ctx.fill();

    // stones and grit in the earth
    const every = 1.3;
    const k0 = Math.floor((this.cam + this.x0 / cell) / every) - 1;
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass ? pal.stone : pal.pebble;
      ctx.beginPath();
      for (let k = k0; k * every < to; k++) for (let row = 0; row < 5; row++) {
        const key = k * 13 + row * 7;
        const wx = k * every + noise(key) * every;
        const y = this.sy(groundAt(land, wx)) + cell * (TURF + 0.42 + row * 1.15 + noise(key + 1) * 0.75);
        if (y > this.y1 + cell) break;
        const x = this.sx(wx);
        const big = noise(key + 4) < 0.2;
        const w = cell * (0.08 + noise(key + 2) * 0.09);
        if (big) {
          const rr = w * 1.5; const dx = pass ? -rr * 0.22 : 0; const dy = pass ? -rr * 0.18 : 0; const q = pass ? 0.62 : 1;
          ctx.moveTo(x + dx + rr * q, y + dy); ctx.ellipse(x + dx, y + dy, rr * q, rr * 0.72 * q, 0, 0, TAU);
        } else if (!pass) ctx.roundRect(x, y, w * 2, cell * 0.09, cell * 0.045);
      }
      ctx.fill();
    }

    // the turf: its lower edge hangs over the earth in small scallops, its rim is sunlit
    ctx.fillStyle = pal.grass;
    ctx.beginPath(); ctx.moveTo(this.sx(from), this.sy(groundAt(land, from)) + TURF * cell); trace(0);
    const tooth = 0.44;
    const hang = (x: number) => this.sy(groundAt(land, x)) + cell * (TURF - 0.05);
    let k = Math.ceil(to / tooth);
    ctx.lineTo(this.sx(to), hang(to));
    for (; k * tooth > from; k--) {
      const x1 = k * tooth; const x0 = x1 - tooth;
      ctx.quadraticCurveTo(this.sx((x0 + x1) / 2), hang((x0 + x1) / 2) + cell * (0.16 + noise(k * 3 + 2) * 0.24), this.sx(x0), hang(x0));
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = pal.rim;
    ctx.lineWidth = cell * 0.075;
    ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(this.sx(from), this.sy(groundAt(land, from)) + cell * 0.037); trace(cell * 0.037); ctx.stroke();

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
        // light on it, and a bubble that swells and goes now and then
        ctx.fillStyle = pal.mudLight;
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const wx = p.x0 + 0.3 + ((i + noise(p.id * 5 + i) * 0.6) / 4) * (p.x1 - p.x0 - 0.5);
          ctx.roundRect(this.sx(wx), this.sy(groundAt(land, wx)) + cell * (0.07 + (i % 2) * 0.11), cell * (0.22 + noise(p.id + i) * 0.16), cell * 0.06, cell * 0.03);
        }
        for (let i = 0; i < 2; i++) {
          const life = this.reducedMotion ? 0.6 : (now / 1700 + noise(p.id * 3 + i)) % 1;
          const wx = p.x0 + (0.25 + i * 0.4 + noise(p.id * 7 + i) * 0.15) * (p.x1 - p.x0);
          const rr = cell * 0.09 * (life < 0.85 ? life / 0.85 : 0);
          if (rr > 0.4) { const y = this.sy(groundAt(land, wx)); ctx.moveTo(this.sx(wx) + rr, y); ctx.arc(this.sx(wx), y, rr, 0, Math.PI, true); }
        }
        ctx.fill();
      } else {
        // a board laid on the turf, and chevrons on it running forward
        ctx.lineCap = 'butt';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = pal.boostPad;
        ctx.lineWidth = cell * TURF * 1.05;
        const mid = cell * TURF * 0.5;
        ctx.beginPath(); ctx.moveTo(this.sx(p.x0), this.sy(groundAt(land, p.x0)) + mid); trace(mid, p.x0, p.x1); ctx.stroke();
        ctx.strokeStyle = pal.boost;
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(2.5, cell * 0.1);
        const run = this.reducedMotion ? 0 : ((now / 1000) * 1.6) % 0.45;
        ctx.beginPath();
        for (let wx = p.x0 + 0.18 + run; wx < p.x1 - 0.08; wx += 0.45) {
          const x = this.sx(wx);
          const y = this.sy(groundAt(land, wx)) + mid;
          const a = cell * 0.095;
          ctx.moveTo(x - a, y - a); ctx.lineTo(x, y); ctx.lineTo(x - a, y + a);
        }
        ctx.stroke();
      }
    }

    const bow = this.rainbow;
    if (bow && this.sx(bow.x1) > this.x0 - cell * 2 && this.sx(bow.x0) < this.x1 + cell * 2) drawRainbow(ctx, pal, bow.x0, bow.x1, (x) => this.sx(x), (x) => this.sy(groundAt(land, x)), cell, this.reducedMotion ? 0 : now);

    // what grows on the grass (not on mud, not on the arrows): tufts and stems in one path, then the flowers' heads
    const step = 0.92;
    const g0 = Math.floor((this.cam + this.x0 / cell) / step) - 1;
    const share = this.place === 1 ? 0.42 : this.place === 2 ? 0.2 : 0.16;
    const grows = (k: number): number => {
      const wx = k * step + noise(k * 7 + 3) * step * 0.8;
      return wx < land.x0 + 0.5 || (this.rainbow && wx > this.rainbow.x0 - 1 && wx < this.rainbow.x1 + 1) || (land.patches.length && surfaceAt(land, wx)) ? NaN : wx;
    };
    const breeze = (k: number) => (this.reducedMotion ? 0 : Math.sin(now / 620 + k * 0.8) * 0.13);
    ctx.strokeStyle = pal.tuft;
    ctx.lineWidth = Math.max(1.5, cell * 0.055);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let k = g0; k * step < to; k++) {
      const key = k * 7 + 3;
      const wx = grows(k);
      if (!(wx < to)) continue;
      const x = this.sx(wx); const y = this.sy(groundAt(land, wx)) + cell * 0.03;
      const size = cell * (0.15 + noise(key + 3) * 0.14);
      const b = breeze(k);
      if (noise(key + 1) < share) { ctx.moveTo(x, y); ctx.lineTo(x + b * size, y - size * 1.15); }
      else for (let a = -1; a <= 1; a++) { const turn = a * 0.5 + b; ctx.moveTo(x + a * cell * 0.03, y); ctx.lineTo(x + Math.sin(turn) * size, y - Math.cos(turn) * size); }
    }
    ctx.stroke();
    for (let c = 0; c <= pal.flowers.length; c++) {
      const hearts = c === pal.flowers.length;
      ctx.fillStyle = hearts ? pal.lamp : pal.flowers[c]!;
      ctx.beginPath();
      for (let k = g0; k * step < to; k++) {
        const key = k * 7 + 3;
        if (noise(key + 1) >= share) continue;
        const kind = Math.floor(noise(key + 4) * pal.flowers.length);
        if (!hearts && kind !== c) continue;
        const wx = grows(k);
        if (!(wx < to)) continue;
        const size = cell * (0.15 + noise(key + 3) * 0.14);
        const x = this.sx(wx) + breeze(k) * size; const y = this.sy(groundAt(land, wx)) + cell * 0.03 - size * 1.3;
        const r = Math.max(1.1, cell * 0.042);
        if (hearts) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
        else for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + kind; const px = x + Math.cos(a) * r * 1.35; const py = y + Math.sin(a) * r * 1.35; ctx.moveTo(px + r, py); ctx.arc(px, py, r, 0, TAU); }
      }
      ctx.fill();
    }
  }

  /** A log across the way, seen end on: the hump in the land is its top half; bark, its rings, a crack and a cap of moss. */
  private drawLog(x: number, y: number, half: number, tall: number) {
    const { ctx, pal, cell } = this;
    const px = this.sx(x);
    if (px < this.x0 - cell || px > this.x1 + cell) return;
    const py = this.sy(y);
    const top = (k: number, color: string) => { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(px, py, half * cell * k, tall * cell * k, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); };
    top(1, pal.log); top(0.78, pal.logEnd); top(0.56, pal.log); top(0.47, pal.logEnd); top(0.2, pal.log);
    ctx.strokeStyle = pal.log;
    ctx.lineWidth = Math.max(1, cell * 0.03);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px + half * cell * 0.1, py - tall * cell * 0.16); ctx.lineTo(px + half * cell * 0.5, py - tall * cell * 0.52); ctx.stroke();
    ctx.fillStyle = pal.grass;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) { const a = -Math.PI * (0.62 + i * 0.09); const r = cell * (0.075 - Math.abs(i - 1) * 0.018); const mx = px + Math.cos(a) * half * cell * 0.97; const my = py + Math.sin(a) * tall * cell * 0.97; ctx.moveTo(mx + r, my); ctx.arc(mx, my, r, 0, TAU); }
    ctx.fill();
  }

  /** The top of a range in an endless run: bunting over the road, a tall flag, and friends who came up to cheer. */
  private drawSummit(top: { x: number; y: number; n: number; done?: boolean }, s: GameState, now: number) {
    const { ctx, cell, feel, pal } = this;
    const x = this.sx(top.x);
    if (x < this.x0 - cell * 6 || x > this.x1 + cell * 6) return;
    const y = this.sy(top.y) + 2;
    const u = cell * 0.36;
    drawFlag(ctx, top.n, x, y, cell * 3.4, now, this.reducedMotion);
    ctx.fillStyle = pal.pole;
    for (let side = -1; side <= 1; side += 2) {
      ctx.beginPath(); ctx.roundRect(x + side * cell * 4.4 - cell * 0.05, y - cell * 2.7, cell * 0.1, cell * 2.7, cell * 0.05); ctx.fill();
    }
    drawFlags(ctx, x - cell * 4.4, x, y - cell * 2.7, cell * 0.35, 9, cell * 0.24, cell, pal.pole, [pal.flag, pal.power.shield, pal.boost], now, this.reducedMotion);
    drawFlags(ctx, x, x + cell * 4.4, y - cell * 2.7, cell * 0.35, 9, cell * 0.24, cell, pal.pole, [pal.flag, pal.power.shield, pal.boost], now, this.reducedMotion);
    feel.now = now; feel.still = this.reducedMotion;
    feel.joy = top.done ? 1 : clamp01(1.5 - Math.abs(top.x - this.drawn.x) / 9);
    for (let i = 0; i < SUMMIT_FRIENDS.length; i++) {
      const at = x + (i - 1.5) * cell * 2.1;
      drawWatcher(ctx, SUMMIT_FRIENDS[i]!, at, y - u, u, i + 3, feel, (this.sx(s.x) - at) / (cell * 2), -0.3, 'rgba(20, 30, 40, 0.16)');
    }
  }

  /** The finish: squares laid across the road, and over it a gate: two poles, a banner of the same squares, a flag on each that waves. */
  private drawFinish(x: number, y: number, now: number) {
    const { ctx, pal, cell } = this;
    const px = this.sx(x);
    if (px < this.x0 - cell * 3 || px > this.x1 + cell * 3) return;
    const py = this.sy(y);
    const w = cell * 1.2;
    const h = TURF * cell;
    const squares = (left: number, top: number, wide: number, high: number, sq: number) => {
      ctx.fillStyle = pal.check[0];
      ctx.beginPath(); ctx.rect(left, top, wide, high); ctx.fill();
      ctx.fillStyle = pal.check[1];
      ctx.beginPath();
      for (let r = 0; r * sq < high - 0.5; r++) for (let c = r % 2; c * sq < wide - 0.5; c += 2) ctx.rect(left + c * sq, top + r * sq, Math.min(sq + 0.4, wide - c * sq), Math.min(sq + 0.4, high - r * sq));
      ctx.fill();
    };
    squares(px - w / 2, py, w, h, h / 2);
    const reach = cell * 1.3;
    const tall = cell * 2.7;
    ctx.fillStyle = pal.pole;
    ctx.beginPath();
    for (let side = -1; side <= 1; side += 2) ctx.roundRect(px + side * reach - cell * 0.06, py - tall, cell * 0.12, tall + h * 0.6, cell * 0.06);
    ctx.fill();
    squares(px - reach, py - tall + cell * 0.12, reach * 2, cell * 0.52, cell * 0.26);
    ctx.fillStyle = pal.flag;
    ctx.beginPath(); ctx.roundRect(px - reach - cell * 0.03, py - tall + cell * 0.04, reach * 2 + cell * 0.06, cell * 0.1, cell * 0.05); ctx.roundRect(px - reach - cell * 0.03, py - tall + cell * 0.62, reach * 2 + cell * 0.06, cell * 0.1, cell * 0.05); ctx.fill();
    // a pennant on each pole
    const wave = this.reducedMotion ? 0 : Math.sin(now / 230) * cell * 0.07;
    ctx.beginPath();
    for (let side = -1; side <= 1; side += 2) {
      const fx = px + side * reach; const fy = py - tall - cell * 0.52;
      ctx.rect(fx - cell * 0.025, fy, cell * 0.05, cell * 0.56);
      ctx.moveTo(fx, fy); ctx.quadraticCurveTo(fx + cell * 0.3, fy + cell * 0.02 + wave, fx + cell * 0.62, fy + cell * 0.18 + wave * 0.6); ctx.quadraticCurveTo(fx + cell * 0.3, fy + cell * 0.26 + wave, fx, fy + cell * 0.36); ctx.closePath();
    }
    ctx.fill();
  }

  /** A cloud with its acorns; one still ahead waits small at the right edge, so the child sees it in time to keep a turn for it. */
  private drawCloud(c: { x: number; y: number }, s: GameState, now: number) {
    const { ctx, cell } = this;
    const still = this.reducedMotion;
    const far = c.x - this.drawn.x;
    if (far > CLOUD_FROM || this.sx(c.x) < this.x0 - cell * 3) return;
    const left = s.items.reduce((n, it) => n + (it.high === 2 && Math.abs(it.x - c.x) < 3 ? 1 : 0), 0);
    if (left < CLOUD.n && this.wokeX !== c.x) { this.wokeX = c.x; this.wokeAt = now; }
    const awake = this.wokeX === c.x ? wakes(now - this.wokeAt, still) : 0;
    const x = this.sx(c.x); const y = this.sy(c.y) + cell * 0.3;
    const drift = still ? 0 : Math.sin(now / 900 + c.x) * 0.04 * cell;
    // (its row begins to come in: the small one goes as the true one is seen)
    const edge = this.cssW - cell * 1.35;
    const wait = clamp01((x - cell * 1.9 - edge) / cell);
    if (wait < 1) {
      ctx.save();
      ctx.translate(x, y + drift); ctx.scale(1 + 0.12 * Math.sin(awake * Math.PI), 1 - 0.12 * Math.sin(awake * Math.PI));
      drawHoldCloud(ctx, cell, awake, this.pal);
      ctx.restore();
    }
    if (s.status !== 'playing') return;
    // where to leap for it: over the land, and gone once the car is past it or up
    const from = c.x - CLOUD.from;
    const mark = s.leap || s.lift ? 0 : clamp01((from + 1 - this.drawn.x) / 0.6);
    if (mark && this.sx(from) < this.x1 + cell) {
      const my = this.sy(groundAt(s.land, from) - MARK_UP);
      ctx.save(); ctx.globalAlpha = mark; ctx.translate(this.sx(from), my);
      drawLeapMark(ctx, cell, (CLOUD.from - 1.5) * cell, y + cell * 1.1 - my, s.wound, this.pal);
      ctx.restore();
    }
    if (!wait) return;
    const size = 0.5 * wait * (still ? 1 : clamp01((CLOUD_FROM - far) / 1.5));
    ctx.save();
    ctx.translate(edge, Math.max(y, cell * 2.4) + drift); ctx.scale(size, size);
    drawHoldCloud(ctx, cell, 0, this.pal);
    drawLamps(ctx, cell, s.wound, this.pal);
    for (let i = -1; i <= 1; i++) drawGatherable(ctx, this.sprites, 'acorn', i ? 'plain' : 'golden', i * 0.9 * cell, -0.3 * cell, cell * 0.34, now, i + 1, true);
    ctx.restore();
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
      this.sprites.drawToken(ctx, 0, 0, cell * (it.power === 'balloon' ? 0.4 : 0.36), it.power === 'balloon' ? balloonSign : it.power!, pal.power[it.power!], pal.white);
    } else {
      ctx.rotate(sway(now, it.id, still));
      drawGatherable(ctx, this.sprites, 'acorn', it.golden ? 'golden' : 'plain', 0, 0, cell * (it.golden ? 0.36 : 0.3), now, it.id, still);
    }
    ctx.restore();
  }

  /**
   * The other child's car, a soft shape on the land and under all that lies on it. The land is the same for both, so it is
   * where it truly is; one that is out of the picture waits, smaller, at the edge on its side, with a mark that points to it.
   */
  private drawOther(land: Land, g: Ghost) {
    const { ctx, cell } = this;
    const theirs = this.sx(g.at(0));
    const reach = 1.25 * cell;
    const gone = Math.max(this.x0 + reach - theirs, theirs - this.x1 + reach, 0);
    const size = 1 - 0.4 * clamp01(gone / (2 * cell));
    const x = clamp(theirs, this.x0 + reach * size, this.x1 - reach * size);
    const at = this.cam + x / cell;
    // (as high over the land and as aslant to it as it is where it drives)
    const y = this.sy(groundAt(land, at)) - (RIDE + g.at(1)) * cell * size;
    const a = lieAt(land, at) + g.at(2);
    const lean = a - Math.round(a / TAU) * TAU;
    // (by day white with a line of their colour: a tint of it is lost among the trees)
    // (some two dozen pictures: fine steps about level, coarse ones as it turns over)
    const tilt = Math.abs(lean) < 0.75 ? Math.round(lean * 10) / 10 : (Math.max(-5, Math.round((lean * 6) / Math.PI)) * Math.PI) / 6;
    const floats = g.now[3]! > 0;
    g.figure(ctx, x, y, (floats ? 2.8 : 1.2) * cell, `hill car ${tilt.toFixed(1)}${floats ? ' up' : ''}`, (c) => drawOtherCar(c, cell, tilt, floats), size, this.pal.dark ? 0 : 0.5);
    if (gone > 1.5 * cell) g.mark(ctx, x, y - cell * (floats ? 2 : 1), theirs < x ? Math.PI : 0);
  }

  /** Where the car is in the box (CSS px), and how far about it a finger still means it. */
  carAt() { return { x: this.sx(this.drawn.x), y: this.sy(this.drawn.y) - 0.2 * this.cell, r: Math.max(34, this.cell * 1.35) }; }

  private drawCar(s: GameState, b: Body, now: number, dt: number) {
    const { ctx, pal, cell } = this;
    const live = s.status === 'playing';
    const along = b.vx * Math.cos(b.a) + b.vy * Math.sin(b.a);
    // the wheels turn with the land under them; in the air the gas spins them up and the brake holds them
    const grounded = b.g0 || b.g1;
    const turnRate = grounded ? along / CAR.wheelR : live && s.pedal > 0 ? 26 : live && s.pedal < 0 ? 0 : along / CAR.wheelR;
    if (live) this.spin += turnRate * dt;
    if (!this.reducedMotion) {
      if (live && s.reared && s.hull) {
        // up on its tail it sways, and the tail strikes sparks from the road
        b.a += Math.sin(now / 75) * 0.035;
        if (Math.abs(b.vx) > 0.8 && now - this.sparkAt > 45) {
          this.sparkAt = now;
          const y = b.y + 0.93;
          this.spawn(b.x + 0.1, y, -Math.sign(b.vx) * (1.5 + this.rand() * 2.5), -0.8 - this.rand() * 2.2, 260 + this.rand() * 200, 0.06 + this.rand() * 0.04, this.rand() < 0.6 ? pal.boost : pal.dust, 0.1, 9);
        }
      }
      // lost on its back, it rocks to rest and the wheels run on for a moment
      const rest = (now - this.lostAt) / 1000;
      if (!live && rest < 2) { b.a += Math.sin(rest * 11) * 0.13 * Math.exp(-rest * 2.6); this.spin += 9 * Math.exp(-rest * 2) * dt; }
    }

    // dust behind a wheel that drives on the land (mud where the land is mud)
    if (live && !this.reducedMotion && s.pedal !== 0 && grounded && now - this.puffAt > 55) {
      this.puffAt = now;
      wheelAt(b, b.g0 ? 0 : 1, this.wheel);
      const mud = s.land.patches.length ? surfaceAt(s.land, this.wheel.x) === 'mud' : false;
      const dir = s.pedal > 0 ? -1 : 1;
      this.spawn(this.wheel.x + dir * 0.2, this.wheel.y + CAR.wheelR * 0.8, dir * (1.2 + this.rand() * 1.4), -0.5 - this.rand() * 1.1, 300 + this.rand() * 240, mud ? 0.07 + this.rand() * 0.04 : 0.08 + this.rand() * 0.06, mud ? pal.mudSpot : pal.dust, 0.06, mud ? 9 : 0);
    }

    const floats = live && s.lift ? s.power.balloon - s.timeMs : 0;
    const safe = live && !floats && s.timeMs < s.safeUntilMs;
    const cx = this.sx(b.x);
    const cy = this.sy(b.y);
    this.turns = s.wound;
    if (this.leaping && !s.leap) { this.leaping = false; this.downAt = now; }
    const high = bodyLift(this.turns, now - this.windAt, now - this.leapAt, this.leapN, this.reducedMotion);
    // wound to the last turn it cannot keep still
    const eager = this.turns && live && !this.reducedMotion ? Math.sin(now / 38) * 0.008 * this.turns : 0;
    const puff = (now - this.leapAt) / 460;
    if (puff >= 0 && puff < 1 && !this.reducedMotion) { ctx.save(); ctx.translate(this.sx(this.leapX), this.sy(this.leapY)); ctx.rotate(lieAt(s.land, this.leapX)); drawPuff(ctx, cell, puff, pal); ctx.restore(); }
    ctx.save();
    // (while it cannot be lost after a rescue it is see-through, coming and going softly)
    if (safe) ctx.globalAlpha = this.reducedMotion ? 0.7 : 0.72 + 0.28 * Math.cos(now / 90);
    if (floats) {
      ctx.save();
      ctx.translate(cx, cy - cell * 0.5);
      const open = this.reducedMotion ? 1 : clamp01((s.timeMs - s.powerFrom.balloon) / 320);
      drawBalloons(ctx, pal, cell, floats, this.reducedMotion ? 0 : clamp(-b.vx * 0.05 + s.pedal * 0.06, -0.5, 0.5), this.reducedMotion ? 1 : easeOutBack(open), this.reducedMotion ? 0 : now / 1000);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(b.a);
    ctx.translate(0, (-high + eager) * cell);
    const hop = this.marks.hop(now, this.reducedMotion);
    ctx.scale(hop, hop);
    // a hard landing presses the body down on its springs; it comes back past its place and rests
    const since = (now - this.thudAt) / 420;
    if (since >= 0 && since < 1 && !this.reducedMotion) {
      const give = Math.sin(since * Math.PI * 2.2) * (1 - since) * this.thudBy * 0.16;
      ctx.translate(0, 0.28 * cell); ctx.scale(1 + give * 0.5, 1 - give); ctx.translate(0, -0.28 * cell);
    }
    // the ears stream back the faster it goes, and rise when it falls
    const look = this.look;
    const still = this.reducedMotion;
    this.lift += ((still ? 0 : clamp(b.vy * 0.16, -0.25, 0.75) * (grounded ? 0.3 : 1)) - this.lift) * Math.min(1, dt * 9);
    look.lean = -clamp(along * 0.1, -0.3, 0.85) + (still ? 0 : Math.sin(now / 210) * 0.05) + (s.status === 'won' && !still ? Math.sin(now / 110) * 0.2 : 0);
    look.lift = this.lift;
    const saved = now - this.savedAt;
    look.mood = s.status === 'won' || ((saved < 1000 || now - this.downAt < 900 || now - this.windAt < 500) && live) ? 'glad' : s.status === 'lost' ? (s.cause === 'flip' ? 'dizzy' : 'calm') : s.airMs > 220 || b.roof || s.reared ? 'wow' : 'calm';
    look.blink = still || now % 3700 > 130 ? 0 : 1;
    look.braking = live && s.pedal < 0;
    drawBody(ctx, cell, pal, look);
    if (this.stripe) drawStripe(ctx, cell, this.stripe);
    ctx.restore();
    // the wheels, each where its spring holds it
    for (const i of [0, 1] as const) {
      wheelAt(b, i, this.wheel);
      drawWheel(ctx, this.sx(this.wheel.x), this.sy(this.wheel.y), cell, pal, this.spin);
      // its coil, from the body's foot to the hub, in front of both
      if (high > 0.03) {
        const at = CAR.mountY + CAR.droop - Math.min(CAR.travel, i ? b.c1 : b.c0);
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(b.a); ctx.translate((i ? CAR.wheelX : -CAR.wheelX) * cell, (0.12 - high) * cell);
        drawCoil(ctx, (at + high - 0.12) * cell, 0.36 * cell, 3, pal);
        ctx.restore();
      }
    }
    ctx.restore();
    // down off its tail: a breath let out over it, as for a near miss in the other games
    if (live && saved < 800) {
      ctx.save();
      ctx.translate(cx, cy);
      drawPhew(ctx, -Math.PI / 2, cell * 0.95, cell * 0.42, saved / 800, still, -1, pal.goldShade, pal.sun, pal.white);
      ctx.restore();
    }

    // what is on: the shield's bubble, the magnet's pull, a glitter of double points; each comes and goes softly as it runs out
    if (live) {
      const ending = (left: number) => (left < 0.2 && !still ? 0.65 + 0.35 * Math.cos(now / 95) : 1);
      if (powerOn(s, 'magnet')) {
        ctx.globalAlpha = 0.4 * ending(powerLeft(s, 'magnet'));
        ctx.strokeStyle = pal.power.magnet;
        ctx.lineWidth = Math.max(2, cell * 0.06);
        ctx.setLineDash([cell * 0.2, cell * 0.24]);
        ctx.lineDashOffset = still ? 0 : -now / 30;
        ctx.beginPath(); ctx.arc(cx, cy, cell * 1.6, 0, TAU); ctx.stroke();
        ctx.setLineDash([]);
      }
      if (powerOn(s, 'shield')) {
        const on = ending(powerLeft(s, 'shield')); const r = cell * 1.3; const y = cy + cell * 0.1;
        ctx.fillStyle = pal.power.shield;
        ctx.globalAlpha = 0.14 * on;
        ctx.beginPath(); ctx.arc(cx, y, r, 0, TAU); ctx.fill();
        ctx.globalAlpha = 0.7 * on;
        ctx.strokeStyle = pal.power.shield;
        ctx.lineWidth = Math.max(2, cell * 0.08);
        ctx.stroke();
        ctx.strokeStyle = pal.white;
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(2, cell * 0.07);
        ctx.beginPath(); ctx.arc(cx, y, r * 0.86, Math.PI * 1.12, Math.PI * 1.36); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (powerOn(s, 'double') && !still && this.rand() < dt * 12) this.spawn(b.x - 0.9 + this.rand() * 1.4, b.y - 0.7 + this.rand() * 0.8, -0.6, -0.8 - this.rand(), 420, 0.07, pal.boost);
    }
    // turned over: three stars go round over it
    if (s.status === 'lost' && s.cause === 'flip') {
      ctx.fillStyle = pal.boost; ctx.strokeStyle = pal.goldShade; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1, cell * 0.04);
      for (let k = 0; k < 3; k++) {
        const a = (still ? 0 : now / 420) + (k * TAU) / 3;
        ctx.beginPath(); star(ctx, cx + Math.cos(a) * cell * 0.75, cy - cell * 1.2 + Math.sin(a) * cell * 0.2, cell * 0.17); ctx.stroke(); ctx.fill();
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

/** A five-pointed star about (x, y), `r` to its points, on the current path. */
function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k / 10) * TAU; const rr = k % 2 ? r * 0.48 : r;
    if (k) ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}
