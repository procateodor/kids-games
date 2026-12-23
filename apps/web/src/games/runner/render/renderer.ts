import { CollectEffects, CollectibleSprites, bob, collectiblePalette, drawGatherable, sway } from '../../kit/collectibles';
import { NO_BLEED, mix, type Bleed, type Pose } from '../../kit/run';
import { APEX, BOUGH_Y, ITEM_Y, STEP_MS, hogX, powerLeft, powerOn, safe } from '../engine/game';
import type { Fruit, GameConfig, GameState, Item, Obstacle, RunnerEvent } from '../engine/types';
import type { RunnerId } from '../who';
import { FEET, drawFriend, type FriendPose } from './friends';
import type { Palette } from './palette';
import { placeOf, type Place } from '../../kit/place';
import { drawDapples, drawForest, drawGrove, noise, Plants, type View } from './scenery';
import { gains, type KeyRoom, type KeyZones } from '../../kit/overKeys';

/**
 * The Dash's picture (D-167, in place of D-165's 3D one): Canvas 2D, flat as the cast and the icons are, the sibling
 * of the Highway's and the Jet Car's boards. The meadow path runs up the board in three lanes between two verges of
 * grass, and scrolls down; the runner is near the bottom, seen from above and a little behind. Height is drawn as a
 * lift up the board: a jump lifts the runner off its shadow, which stays on the ground and shrinks; a low bough is
 * drawn lifted on two posts, its shadow on the ground a little down the path, so the gap under it can be seen.
 *
 * Along the path the board shows a set number of metres (`VIEW_M`; a little less on a very short board), so every
 * child sees about the same time ahead; across it a lane is as wide as the board allows. Rows are made far beyond the top edge (engine/game.ts
 * `SPAWN_AHEAD`), so nothing appears inside the board. What grows on the verges has a place of its own along the
 * world (its index times a step) and its shape comes from that index, so nothing changes as it passes. The simulation
 * steps 60 times a second; each frame is drawn between the step before and the newest (`Pose`, `mix`, the loop's
 * `alpha`). Nothing is made while drawing: the particles and the numbers that rise live in pools made once.
 */

const TAU = Math.PI * 2;
const MAX_PARTICLES = 90;
const MAX_POPUPS = 4;
/**
 * The points for what is gathered (D-170): beside the runner, on the side it is not steering to (else the side with
 * more room), drifting down the board and outwards, behind it, so they never cover the runner or the path ahead. A run
 * gathered close together (a line of carrots) is one number that grows (+10, +20 …) rather than a stack; each is gone soon.
 */
const POP_MS = 650;
const POP_MERGE_MS = 450;
/** In lanes: from the runner's middle to the number's near side, and how far it drifts out; in lanes, how far down. */
const POP = { gap: 0.46, out: 0.18, drift: 0.55 } as const;
/** Metres of path from the bottom of the board to its top, and how far above the bottom the runner's feet are. */
const VIEW_M = 30;
const RUN_AT = 4.5;
/** Lanes across the board: three, and a little grass on each side at the least. */
const ACROSS = 3.5;
const MAX_LANE = 150;
/** How far the verge's plants stand apart along the path (metres). */
const VERGE_STEP = 4.5;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const clamp01 = (n: number) => clamp(n, 0, 1);
const easeOutBack = (t: number) => { const c = 1.70158; const v = t - 1; return 1 + (c + 1) * v * v * v + c * v * v; };

/** The board's edge inside its box, and the drop under the old card: the path is laid out inside them. */
const PAD = 3;
const DROP = 4;

/** Where the path lies in its box: a lane's width, pixels to a metre along the path and to a metre of height, the path's left edge, the board's inner top and bottom, and where the runner's feet are. */
export interface PathLayout { cell: number; m: number; lift: number; pathL: number; top: number; bottom: number; runY: number }

/**
 * The path in a box of `w` × `h`. Lanes as wide as the box allows, up to a sixth of its height (more on a short box,
 * where the on-screen keys take room under it, so the runner stays a good size on a phone) and never wider than
 * `MAX_LANE`.
 *
 * `clear` (D-195): the on-screen keys lie over the box's two lower corners. The path then runs between them with the
 * same little grass on each side as it keeps from the box's own edges, so no lane is ever under a key and the runner,
 * who stands low on the board, is never right beside one.
 */
export function pathLayout(w: number, h: number, clear?: KeyZones | null): PathLayout {
  const top = PAD;
  const bottom = h - PAD - DROP;
  const H = bottom - top;
  const free = clear ? w - clear.left.w - clear.right.w : w;
  const cell = Math.max(8, Math.min((w - PAD * 2) / ACROSS, Math.max(H / 6, Math.min(H / 4.3, 72)), MAX_LANE, clear ? (free - PAD * 2) / ACROSS : Infinity));
  // `VIEW_M` metres from bottom to top; a short board shows fewer, so a line of things to gather never overlaps
  const m = Math.max(H / VIEW_M, cell * 0.2);
  return { cell, m, lift: cell * 0.36, pathL: (clear ? clear.left.w : 0) + (free - cell * 3) / 2, top, bottom, runY: bottom - Math.max(RUN_AT * m, cell * 0.8) };
}

/**
 * Whether the keys may lie over the path at this size (kit/overKeys.ts): the path fits between them with lanes as
 * wide as with the keys outside the board (3% at the most narrower) and at least 5% more of it on the screen. That is
 * a tablet held upright; a phone's path fills its width, and on a screen held sideways the lanes are as wide as its
 * height allows either way, so there the keys stay where they were.
 */
export function pathTakesKeys(room: KeyRoom): boolean {
  const over = pathLayout(room.w, room.h, room.zones);
  const split = pathLayout(room.split.w, room.split.h);
  if (over.pathL < room.zones.left.w || over.pathL + over.cell * 3 > room.w - room.zones.right.w) return false;
  return gains([over.cell, split.cell], [over.cell * (over.bottom - over.top), split.cell * (split.bottom - split.top)]);
}

interface Particle { on: boolean; x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; ground: boolean }
/** A number beside the runner: `side` −1 left, 1 right; it keeps its place from the runner. */
interface Popup { on: boolean; side: number; value: number; text: string; color: string; born: number; big: boolean }

/** Three flowers in a small knot, and a tuft's three blades: the verge's small plants. */
const KNOT = [[0, 0], [3, 1.4], [1.2, -2.6]] as const;
const BLADES = [-0.5, 0, 0.5] as const;

export class RunnerRenderer {
  reducedMotion = false;
  /** Before the start the friend faces the child and waves; once the run begins its back is to the child. */
  greeting = true;
  private readonly ctx: CanvasRenderingContext2D;
  private pal: Palette;
  private font = 'system-ui, sans-serif';
  /** The numbers' font, at the size they are drawn at before their pop (made when the size or the font changes). */
  private popFont = '';
  private popSize = 0;
  private cfg: GameConfig | null = null;
  /** Where the path is (kit/place.ts, D-205): the glade, the grove or the forest; and what of it is on screen. */
  private place: Place = 1;
  private readonly view: View = { x0: 0, x1: 0, y0: 0, y1: 0, left: 0, right: 0, run: 0, cam: 0, m: 0, cell: 0 };
  private readonly plants = new Plants();
  private fruit: Fruit = 'carrot';
  private who: RunnerId = 'tup';
  private cssW = 0;
  private cssH = 0;
  private dpr = 1;
  /** How far the screen goes past the box (D-177): the path and the meadow are drawn on into it, nothing is played there. */
  private bleed: Bleed = NO_BLEED;
  private get bleeds() { const b = this.bleed; return b.top + b.right + b.bottom + b.left > 0; }
  /** What is on screen, in the box's own coordinates: from x0, y0 (≤ 0) to x1, y1 (≥ the box's width and height). */
  private get x0() { return -this.bleed.left; }
  private get x1() { return this.cssW + this.bleed.right; }
  private get y0() { return -this.bleed.top; }
  private get y1() { return this.cssH + this.bleed.bottom; }
  /** The lower corners the on-screen keys lie over, when they lie over the board (D-195): the path keeps out of them. */
  private clear: KeyZones | null = null;
  /** One lane's width (CSS px), pixels to a metre along the path, pixels to a metre of height. */
  private cell = 40;
  private m = 10;
  private lift = 14;
  /** The path's left edge and the board's inner box; where the runner's feet are. */
  private pathL = 0;
  private top = 0;
  private bottom = 0;
  private runY = 0;
  /** The place along the path at the bottom of the board's view, at this frame, and at the frame before. */
  private cam = 0;
  private lastCam = 0;
  private lastNow = 0;
  private shake = 0;
  private seed = 1;
  private dustAt = 0;
  /** The slide as last drawn, and when the runner was last pressed all the way down and began to come up (wall-clock ms). */
  private duckWas = 0;
  private downAt = -1e9;
  private upAt = -1e9;
  private readonly pose: FriendPose = { phase: 0, run: 0, air: 0, duck: 0, face: true, wave: 0 };
  private readonly particles: Particle[] = Array.from({ length: MAX_PARTICLES }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 1, color: '', ground: false }));
  private readonly popups: Popup[] = Array.from({ length: MAX_POPUPS }, () => ({ on: false, side: 1, value: 0, text: '', color: '', born: 0, big: false }));
  /** Where the runner was drawn at this frame (its middle, CSS px), for the numbers beside it. */
  private runnerX = 0;
  private runnerY = 0;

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

  /**
   * The things to gather as the app's stickers, drawn once per size (kit/collectibles.ts, D-179), and their pop when
   * gathered. The acorn is the kit's, the same as the Hills' (one acorn across the games).
   */
  private readonly sprites: CollectibleSprites;
  private readonly pops: CollectEffects;

  setPalette(p: Palette, font?: string) {
    this.pal = p;
    if (font && font !== this.font) { this.font = font; this.popSize = 0; }
    this.sprites.setPalette(collectiblePalette(p, this.font));
  }

  /** Who runs. */
  setRunner(who: RunnerId) { this.who = who; }

  setConfig(cfg: GameConfig) {
    this.cfg = cfg;
    this.place = placeOf(cfg);
    this.fruit = cfg.fruit;
    for (const p of this.particles) p.on = false;
    for (const p of this.popups) p.on = false;
    this.pops.clear();
    this.shake = 0;
    this.cam = this.lastCam = 0;
  }

  /** The corners the keys lie over (null: the keys are outside the board, or there are none). */
  setClear(clear: KeyZones | null) {
    this.clear = clear;
    if (this.cssW) this.layout();
  }

  private layout() {
    const l = pathLayout(this.cssW, this.cssH, this.clear);
    this.top = l.top;
    this.bottom = l.bottom;
    this.cell = l.cell;
    this.pathL = l.pathL;
    this.m = l.m;
    this.lift = l.lift;
    this.runY = l.runY;
    this.popSize = 0;
  }

  resize(cssW: number, cssH: number, dpr: number, bleed: Bleed = NO_BLEED) {
    this.cssW = Math.max(1, cssW);
    this.cssH = Math.max(1, cssH);
    this.bleed = bleed;
    // the canvas is the whole screen when it bleeds: its store covers it all
    const fullW = this.x1 - this.x0;
    const fullH = this.y1 - this.y0;
    // flat shapes gain nothing past two device pixels per CSS pixel, and a large tablet is capped at about four million
    // pixels, as the Highway's board is (under 1 only where the kit's governor has asked for fewer pixels, kit/run.ts)
    const MAX_PIXELS = 4_200_000;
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

  /* ---------------- where things are on the board ---------------- */

  private laneX(lane: number) { return this.pathL + (lane + 0.5) * this.cell; }
  /** A place along the path, on the board (the ground there). */
  private sy(z: number) { return this.runY - (z - this.cam) * this.m; }
  /** Height over the ground, as a lift up the board (things to gather lie at `ITEM_Y`, which is drawn as the ground). */
  private up(y: number) { return Math.max(-0.1, y - ITEM_Y) * this.lift; }

  private rand() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0;
    return (this.seed >>> 0) / 4294967296;
  }

  /**
   * A puff of small rounds at a place on the board; `ground` ones lie on the path and go by with it. Unless `all` (the
   * finish), none fly up the board, so they never hide what comes (D-170).
   */
  private burst(x: number, y: number, color: string, count: number, speed: number, size: number, ground = false, all = false) {
    if (this.reducedMotion) count = Math.ceil(count / 3);
    const { cell } = this;
    for (const p of this.particles) {
      if (count <= 0) break;
      if (p.on) continue;
      const a = this.rand() * TAU;
      const v = speed * cell * (0.4 + this.rand() * 0.6);
      const down = Math.sin(a) * v * (ground ? 0.5 : 1);
      p.on = true; p.x = x; p.y = y; p.vx = Math.cos(a) * v; p.vy = all || down > 0 ? down : -down * 0.6;
      p.max = p.life = 350 + this.rand() * 300; p.size = size * cell * (0.6 + this.rand() * 0.7); p.color = color; p.ground = ground;
      count--;
    }
  }
  private popup(points: number, color: string, big: boolean, s: GameState) {
    const now = this.lastNow;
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
    // away from the lane it is going to; else the left of the middle lane, the outer side of the others; and the
    // other side where this one has no room for the number between the runner and the board's edge
    const steer = s.lane - s.x;
    let side = steer > 0.05 ? -1 : steer < -0.05 ? 1 : s.x > 1 ? 1 : -1;
    const rx = this.laneX(s.x);
    if ((side > 0 ? this.cssW - rx : rx) < (POP.gap + POP.out + 0.75) * this.cell) side = -side;
    slot.side = side;
    slot.on = true; slot.value = points; slot.text = `+${points}`; slot.color = color; slot.born = now; slot.big = big;
  }

  /** What the simulation reported since the last frame: the sparks, the dust, the numbers that rise, the jolt. */
  onEvents(events: readonly RunnerEvent[], s: GameState) {
    const { pal } = this;
    const still = this.reducedMotion;
    const rx = this.laneX(s.x);
    for (const e of events) {
      switch (e.type) {
        case 'item': {
          const x = this.laneX(e.x);
          const y = this.sy(e.z) - this.up(e.y);
          // it pops where it was (D-179), at its size there (a thing along the jump's arc is drawn a little larger)
          const k = 1 + Math.max(0, e.y - ITEM_Y) * 0.12;
          this.pops.spawn(x, y, this.cell * (e.golden ? 0.19 : 0.16) * k, this.fruit, e.golden ? 'golden' : 'plain', this.lastNow, still);
          this.popup(e.points, e.multiplier > 1 || e.golden ? pal.goldShade : pal.text, e.multiplier > 2 || e.golden, s);
          break;
        }
        case 'power': this.burst(this.laneX(e.x), this.sy(e.z) - this.up(e.y), pal.power[e.power], 14, 3.6, 0.1); break;
        case 'land': if (!still) this.burst(rx, this.runY, pal.dust, 5, 1.6, 0.07, true); break;
        case 'slide': if (!still) this.burst(rx, this.runY, pal.dust, 7, 2, 0.08, true); break;
        case 'splash': this.burst(rx, this.runY, pal.water, 12, 2.6, 0.08, true); break;
        case 'shieldBreak':
          this.burst(rx, this.runY - this.cell * 0.4, pal.power.shield, 18, 4.5, 0.1);
          if (!still) this.shake = Math.max(this.shake, this.cell * 0.14);
          break;
        case 'stumble':
          // a puff of dust where the runner tripped, and a jolt of the board (none with reduced motion)
          this.burst(rx, this.runY - this.cell * 0.2, pal.dust, 14, 3.4, 0.1, true);
          this.burst(rx, this.runY - this.cell * 0.3, pal.ring, 6, 3, 0.07);
          if (!still) this.shake = Math.max(this.shake, this.cell * 0.22);
          break;
        case 'win':
          for (let i = 0; i < 4; i++) this.burst(this.pathL + this.cell * (0.4 + i * 0.75), this.runY - this.cell * 1.4, pal.flowers[i % pal.flowers.length]!, 10, 4.5, 0.1, false, true);
          break;
        default: break;
      }
    }
  }

  /* ---------------- a frame ---------------- */

  /** Draws the state as it was `1 − alpha` of a step ago (`prev`: across, up and along at the step before). `now` is wall-clock ms. */
  draw(s: GameState, alpha: number, now: number, prev: Pose, prevDuck: number) {
    const { ctx, pal } = this;
    if (!this.cfg || !this.cssW) return;
    const dt = Math.min(0.05, Math.max(0, (now - this.lastNow) / 1000));
    this.lastNow = now;
    const a = clamp01(alpha);
    this.lastCam = this.cam;
    this.cam = mix(prev.a, s.dist, a);
    // (the run restarted, or the board was just made: nothing has gone by)
    const passed = this.cam >= this.lastCam && this.cam - this.lastCam < 5 ? (this.cam - this.lastCam) * this.m : 0;
    const across = mix(prev.x, s.x, a);
    const height = mix(prev.y, s.y, a);
    const duck = mix(prevDuck, s.duck, a);
    const live = s.status === 'playing';
    // the simulation's own time at this frame, for what moves by the clock (a hedgehog's walk)
    const simMs = s.timeMs - (1 - a) * STEP_MS;

    // the box's top left corner is the drawing's origin, wherever the canvas begins (D-177)
    ctx.setTransform(this.dpr, 0, 0, this.dpr, this.bleed.left * this.dpr, this.bleed.top * this.dpr);
    ctx.clearRect(this.x0, this.y0, this.x1 - this.x0, this.y1 - this.y0);
    const pad = 3;
    const W = this.cssW - pad * 2;
    const H = this.cssH - pad * 2;
    const r = Math.min(18, this.cell * 0.3);
    ctx.save();
    if (this.bleeds) {
      // full screen: the ground to every edge, no frame
      ctx.fillStyle = pal.ground[this.place];
      ctx.fillRect(this.x0, this.y0, this.x1 - this.x0, this.y1 - this.y0);
    } else {
      // the board: grass, with a soft drop under it
      ctx.beginPath(); ctx.roundRect(pad, pad + 4, W, H - 4, r); ctx.fillStyle = pal.frame; ctx.fill();
      ctx.beginPath(); ctx.roundRect(pad, pad, W, H - 4, r); ctx.fillStyle = pal.ground[this.place]; ctx.fill();
      ctx.clip();
    }
    if (this.shake > 0.2) {
      ctx.translate((this.rand() - 0.5) * this.shake, (this.rand() - 0.5) * this.shake);
      this.shake *= Math.pow(0.0015, dt);
    } else this.shake = 0;

    if (this.place === 1) this.drawVerge(); else this.drawWood();
    this.drawPath(s);
    for (const o of s.obstacles) this.drawGround(o, a, simMs, now);
    // what is gathered lies under the runner, and its pop too: he runs through it and it is gone behind him. While he
    // blinks he can be seen through, so then nothing of it is drawn where his body is
    const hidden = live && s.tick > 0 && safe(s);
    if (hidden) {
      const u = this.cell * 0.34;
      ctx.save();
      ctx.beginPath();
      ctx.rect(this.x0, this.y0, this.x1 - this.x0, this.y1 - this.y0);
      ctx.ellipse(this.runnerX, this.runnerY - u * 0.1, u * 1.02, u * 1.3, 0, 0, TAU);
      ctx.clip('evenodd');
    }
    for (const it of s.items) this.drawItem(it, a, now);
    this.pops.draw(ctx, now);
    if (hidden) ctx.restore();
    // a bough still ahead is further from the child than the runner, so the runner's head is drawn over it; from
    // the moment the runner is under it, it is drawn over the runner (D-170: it is seen to pass over a slide)
    for (const o of s.obstacles) if (o.kind === 'bough' && o.z > this.cam) this.drawBough(o);
    this.drawRunner(s, across, height, duck, now);
    for (const o of s.obstacles) if (o.kind === 'bough' && o.z <= this.cam) this.drawBough(o);
    this.drawSparks(dt, passed);
    this.drawPopups(now);
    ctx.restore();

    // the frame (not when full screen: the picture runs on to the screen's edges)
    if (this.bleeds) return;
    ctx.beginPath(); ctx.roundRect(pad, pad, W, H - 4, r);
    ctx.lineWidth = 3;
    ctx.strokeStyle = pal.frame;
    ctx.stroke();
  }

  /** The grove or the forest beside the path. */
  private drawWood() {
    this.plants.fit(this.pal, this.cell, this.dpr);
    (this.place === 2 ? drawGrove : drawForest)(this.ctx, this.pal, this.see(), this.plants);
  }
  /** What is on screen at this frame, for the places' drawings (render/scenery.ts); written in place. */
  private see(): View {
    const v = this.view;
    v.x0 = this.x0; v.x1 = this.x1; v.y0 = this.y0; v.y1 = this.y1;
    v.left = this.pathL; v.right = this.pathL + this.cell * 3;
    v.run = this.runY; v.cam = this.cam; v.m = this.m; v.cell = this.cell;
    return v;
  }

  /**
   * The grass on both sides: bushes, trees, flowers and tufts that stand where their place along the path says. Full
   * screen, they stand on to the screen's sides and from its bottom to its top (D-177).
   */
  private drawVerge() {
    const { ctx, pal, cell } = this;
    const pathR = this.pathL + cell * 3;
    const full = this.bleeds;
    const first = Math.floor((this.cam - ((full ? this.y1 : this.bottom) - this.runY) / this.m) / VERGE_STEP) - 1;
    for (let side = 0; side < 2; side++) {
      const room = side ? (full ? this.x1 : this.cssW - 3) - pathR : this.pathL - (full ? this.x0 : 3);
      const rows = Math.max(1, Math.round(room / (cell * 1.3)));
      for (let row = 0; row < rows; row++) for (let k = first; ; k++) {
        const key = k * 7 + side * 3 + row * 101;
        const py = this.sy(k * VERGE_STEP + noise(key) * VERGE_STEP * 0.8);
        if (py < (full ? this.y0 : this.top) - cell) break;
        // a narrow verge (a phone held upright) shows the plants peeping out beside the path
        const depth = rows === 1 && room < cell * 0.6 ? 0.45 : (row + 0.25 + noise(key + 2) * 0.55) / rows;
        const px = side ? pathR + cell * 0.08 + room * depth : this.pathL - cell * 0.08 - room * depth;
        const kind = noise(key + 1);
        const size = cell * (0.17 + noise(key + 3) * 0.17);
        if (kind < 0.34) {
          // a bush: two overlapping rounds, a lighter spot on the bigger
          ctx.fillStyle = pal.bush;
          ctx.beginPath(); ctx.arc(px, py, size, 0, TAU); ctx.moveTo(px + size * 1.62, py + size * 0.15); ctx.arc(px + size * 0.9, py + size * 0.15, size * 0.72, 0, TAU); ctx.fill();
          ctx.fillStyle = pal.bushLight;
          ctx.beginPath(); ctx.arc(px - size * 0.25, py - size * 0.3, size * 0.36, 0, TAU); ctx.fill();
        } else if (kind < 0.5) {
          // a tree from above: a big round with a lighter one inside
          ctx.fillStyle = pal.bush;
          ctx.beginPath(); ctx.arc(px, py, size * 1.5, 0, TAU); ctx.fill();
          ctx.fillStyle = pal.bushLight;
          ctx.beginPath(); ctx.arc(px - size * 0.35, py - size * 0.4, size * 0.75, 0, TAU); ctx.fill();
        } else if (kind < 0.82) {
          ctx.fillStyle = pal.flowers[Math.floor(noise(key + 4) * pal.flowers.length)]!;
          const d = Math.max(1.5, cell * 0.05);
          ctx.beginPath();
          for (const [fx, fy] of KNOT) { ctx.moveTo(px + d * (fx + 1), py + d * fy); ctx.arc(px + d * fx, py + d * fy, d, 0, TAU); }
          ctx.fill();
        } else {
          ctx.strokeStyle = pal.bush;
          ctx.lineWidth = Math.max(1.5, cell * 0.045);
          ctx.lineCap = 'round';
          ctx.beginPath();
          for (const b of BLADES) { ctx.moveTo(px, py); ctx.lineTo(px + Math.sin(b) * size * 0.7, py - Math.cos(b) * size * 0.7); }
          ctx.stroke();
        }
      }
    }
  }

  /** The sandy path, its darker lip along each side, the marks between the lanes, and the finish line. */
  private drawPath(s: GameState) {
    const { ctx, pal, cell, pathL } = this;
    const lip = Math.max(2, cell * 0.07);
    // full screen, from the screen's top to its bottom, under the bar and the keys, and a cell past each so a jolt
    // shows no end to it
    const { y0, y1 } = this;
    const runs = this.bleeds ? cell : 0;
    ctx.fillStyle = pal.pathEdge;
    ctx.fillRect(pathL - lip, y0 - runs, cell * 3 + lip * 2, y1 - y0 + runs * 2);
    ctx.fillStyle = pal.path;
    ctx.fillRect(pathL, y0 - runs, cell * 3, y1 - y0 + runs * 2);
    if (this.place === 2) drawDapples(ctx, pal, this.see());
    // the marks between the lanes: a dash every four metres (one path, so nothing seams)
    const w = Math.max(2, cell * 0.05);
    const len = 1.6 * this.m;
    ctx.fillStyle = pal.dash;
    ctx.beginPath();
    for (let k = Math.floor((this.cam - ((this.bleeds ? y1 : this.bottom) - this.runY) / this.m) / 4) - 1; ; k++) {
      const y = this.sy(k * 4);
      if (y + len < y0) break;
      for (let l = 1; l < 3; l++) ctx.roundRect(pathL + l * cell - w / 2, y - len, w, len, w / 2);
    }
    ctx.fill();

    const g = s.cfg.goal;
    if (g && g.kind !== 'items') {
      const y = this.sy(g.metres);
      if (y > y0 - cell && y < y1 + cell) {
        const cols = 10;
        const sq = (cell * 3) / cols;
        for (let col = 0; col < cols; col++) for (let row = 0; row < 2; row++) {
          ctx.fillStyle = pal.check[(col + row) % 2]!;
          ctx.fillRect(pathL + col * sq, y - (row + 1) * sq, sq + 0.5, sq + 0.5);
        }
        // a post at each side, a gold ball on top
        for (let side = 0; side < 2; side++) {
          const x = side ? pathL + cell * 3 + lip * 2 : pathL - lip * 2;
          ctx.fillStyle = pal.check[0];
          ctx.beginPath(); ctx.roundRect(x - cell * 0.05, y - cell * 0.75, cell * 0.1, cell * 0.75, cell * 0.05); ctx.fill();
          ctx.fillStyle = pal.gold;
          ctx.beginPath(); ctx.arc(x, y - cell * 0.78, cell * 0.1, 0, TAU); ctx.fill();
        }
      }
    }
  }

  /** What stands or lies on the path (a bough's shadow and its posts' feet: the bough itself comes after the runner). */
  private drawGround(o: Obstacle, alpha: number, simMs: number, now: number) {
    const { ctx, pal, cell } = this;
    const oz = mix(o.pz, o.z, alpha);
    const y = this.sy(oz);
    if (y < this.y0 - cell * 1.5 || y > this.y1 + cell * 1.5) return;
    const x = o.span === 3 ? this.pathL + cell * 1.5 : this.laneX(o.lane);
    const L = o.span === 3 ? cell * 2.94 : cell * 0.86;
    const n = noise(o.id * 31 + 7);
    switch (o.kind) {
      case 'log':
      case 'roller': {
        const T = cell * 0.36;
        ctx.fillStyle = pal.shadow;
        ctx.beginPath(); ctx.roundRect(x - L / 2, y - T / 2 + T * 0.35, L, T, T / 2); ctx.fill();
        ctx.fillStyle = pal.logLip;
        ctx.beginPath(); ctx.roundRect(x - L / 2, y - T / 2 + T * 0.16, L, T, T / 2); ctx.fill();
        ctx.fillStyle = pal.log;
        ctx.beginPath(); ctx.roundRect(x - L / 2, y - T / 2, L, T, T / 2); ctx.fill();
        // the bark's grain along it; on a rolling log it goes round, so the log is seen to roll towards the runner
        ctx.strokeStyle = pal.logLip;
        ctx.lineWidth = Math.max(1.5, T * 0.09);
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (o.kind === 'roller') {
          const roll = -oz / 0.28;
          for (let i = 0; i < 3; i++) {
            const t = roll + (i * TAU) / 3;
            if (Math.cos(t) < 0.15) continue;
            const gy = y + Math.sin(t) * T * 0.36;
            ctx.moveTo(x - L / 2 + T * 0.75, gy); ctx.lineTo(x + L / 2 - T * 0.75, gy);
          }
        } else {
          ctx.moveTo(x - L * 0.32 + n * L * 0.1, y - T * 0.12); ctx.lineTo(x + L * 0.05, y - T * 0.12);
          ctx.moveTo(x + L * 0.12, y + T * 0.14); ctx.lineTo(x + L * 0.34 - n * L * 0.1, y + T * 0.14);
        }
        ctx.stroke();
        // the cut ends with their rings
        for (let side = -1; side <= 1; side += 2) {
          const ex = x + side * (L / 2 - T * 0.2);
          ctx.fillStyle = pal.logEnd;
          ctx.beginPath(); ctx.ellipse(ex, y, T * 0.22, T * 0.5, 0, 0, TAU); ctx.fill();
          ctx.strokeStyle = pal.logRing;
          ctx.lineWidth = Math.max(1, T * 0.07);
          ctx.beginPath(); ctx.ellipse(ex, y, T * 0.12, T * 0.3, 0, 0, TAU); ctx.stroke();
          if (o.kind === 'roller') {
            // a notch on the cut that turns with it
            const t = -oz / 0.28;
            ctx.beginPath(); ctx.moveTo(ex, y); ctx.lineTo(ex + Math.cos(t) * T * 0.2, y + Math.sin(t) * T * 0.46); ctx.stroke();
          }
        }
        break;
      }
      case 'bough': {
        // on the ground: the shadow of the bough a little down the path, and the posts' feet
        ctx.fillStyle = pal.shadow;
        ctx.beginPath(); ctx.roundRect(x - L / 2 + cell * 0.06, y + cell * 0.06, L - cell * 0.12, cell * 0.2, cell * 0.1); ctx.fill();
        ctx.fillStyle = pal.logLip;
        ctx.beginPath(); ctx.ellipse(x - L / 2, y, cell * 0.08, cell * 0.05, 0, 0, TAU); ctx.ellipse(x + L / 2, y, cell * 0.08, cell * 0.05, 0, 0, TAU); ctx.fill();
        break;
      }
      case 'bush': {
        const R = cell * 0.34;
        ctx.fillStyle = pal.shadow;
        ctx.beginPath(); ctx.ellipse(x, y + R * 0.55, R * 1.25, R * 0.5, 0, 0, TAU); ctx.fill();
        for (let k = 0; k < 2; k++) {
          const dy = k ? 0 : R * 0.2;
          ctx.fillStyle = k ? pal.shrub : pal.shrubLip;
          ctx.beginPath();
          ctx.arc(x - R * 0.5, y + R * 0.12 + dy, R * 0.68, 0, TAU);
          ctx.moveTo(x + R * 1.12, y + R * 0.15 + dy); ctx.arc(x + R * 0.48, y + R * 0.15 + dy, R * 0.64, 0, TAU);
          ctx.moveTo(x + R * 0.8, y - R * 0.25 + dy); ctx.arc(x, y - R * 0.25 + dy, R * 0.8, 0, TAU);
          ctx.fill();
        }
        ctx.fillStyle = pal.shrubLight;
        ctx.beginPath(); ctx.arc(x - R * 0.25, y - R * 0.5, R * 0.3, 0, TAU); ctx.moveTo(x + R * 0.68, y - R * 0.02); ctx.arc(x + R * 0.5, y - R * 0.02, R * 0.18, 0, TAU); ctx.fill();
        break;
      }
      case 'rock': {
        const R = cell * 0.33;
        const tw = (n - 0.5) * 0.4;
        ctx.fillStyle = pal.shadow;
        ctx.beginPath(); ctx.ellipse(x, y + R * 0.5, R * 1.2, R * 0.5, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = pal.rockLip;
        ctx.beginPath(); ctx.ellipse(x, y + R * 0.2, R * 1.05, R * 0.8, tw, 0, TAU); ctx.fill();
        ctx.fillStyle = pal.rock;
        ctx.beginPath(); ctx.ellipse(x, y, R * 1.05, R * 0.8, tw, 0, TAU); ctx.fill();
        ctx.fillStyle = pal.rockLight;
        ctx.beginPath(); ctx.ellipse(x - R * 0.3, y - R * 0.28, R * 0.42, R * 0.26, tw - 0.3, 0, TAU); ctx.fill();
        break;
      }
      case 'puddle': {
        const R = cell * 0.4;
        ctx.fillStyle = pal.water;
        ctx.beginPath(); ctx.ellipse(x, y, R, R * 0.66, 0, 0, TAU); ctx.moveTo(x + R * 0.9, y + R * 0.3); ctx.ellipse(x + R * 0.5, y + R * 0.3, R * 0.4, R * 0.3, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = pal.waterLight;
        ctx.beginPath(); ctx.ellipse(x - R * 0.3 + n * R * 0.2, y - R * 0.22, R * 0.3, R * 0.1, -0.2, 0, TAU); ctx.moveTo(x + R * 0.3, y + R * 0.05); ctx.ellipse(x + R * 0.2, y + R * 0.05, R * 0.1, R * 0.05, 0, 0, TAU); ctx.fill();
        break;
      }
      case 'hog': this.drawHog(o, y, simMs, now); break;
    }
  }

  /** A hedgehog walking across the path, seen from above: its coat of spikes, its pale face and nose on the way it goes. */
  private drawHog(o: Obstacle, y: number, simMs: number, now: number) {
    const { ctx, pal, cell } = this;
    const hx = hogX(o, simMs);
    const x = this.laneX(hx);
    // which way it walks: towards where it will be a moment later
    const dir = hogX(o, simMs + 30) >= hx ? 1 : -1;
    const R = cell * 0.24;
    const step = this.reducedMotion ? 0 : Math.sin(now / 70 + o.id) * R * 0.18;
    ctx.fillStyle = pal.shadow;
    ctx.beginPath(); ctx.ellipse(x, y + R * 0.55, R * 1.3, R * 0.5, 0, 0, TAU); ctx.fill();
    // four feet that step
    ctx.fillStyle = pal.hogSpike;
    ctx.beginPath();
    ctx.ellipse(x + dir * R * 0.5 + step, y - R * 0.72, R * 0.18, R * 0.14, 0, 0, TAU);
    ctx.ellipse(x + dir * R * 0.5 - step, y + R * 0.72, R * 0.18, R * 0.14, 0, 0, TAU);
    ctx.ellipse(x - dir * R * 0.5 - step, y - R * 0.72, R * 0.18, R * 0.14, 0, 0, TAU);
    ctx.ellipse(x - dir * R * 0.5 + step, y + R * 0.72, R * 0.18, R * 0.14, 0, 0, TAU);
    ctx.fill();
    // the face, ahead of the coat
    ctx.fillStyle = pal.hogFace;
    ctx.beginPath(); ctx.ellipse(x + dir * R * 0.85, y, R * 0.55, R * 0.42, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.cast.ink;
    ctx.beginPath(); ctx.arc(x + dir * R * 1.36, y, R * 0.13, 0, TAU); ctx.moveTo(x + dir * R * 0.95, y - R * 0.18); ctx.arc(x + dir * R * 0.9, y - R * 0.18, R * 0.07, 0, TAU); ctx.moveTo(x + dir * R * 0.95, y + R * 0.18); ctx.arc(x + dir * R * 0.9, y + R * 0.18, R * 0.07, 0, TAU); ctx.fill();
    // the coat: a round with a ring of spikes about it, behind the face
    ctx.fillStyle = pal.hogSpike;
    ctx.beginPath();
    const face = dir > 0 ? 0 : Math.PI;
    for (let i = 0; i <= 14; i++) {
      const t = face + 0.95 + (i / 14) * (TAU - 1.9);
      const d = i % 2 ? R * 1.25 : R * 0.95;
      const px = x - dir * R * 0.12 + Math.cos(t) * d;
      const py = y + Math.sin(t) * d * 0.85;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.lineTo(x + dir * R * 0.3, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = pal.hog;
    ctx.beginPath(); ctx.ellipse(x - dir * R * 0.12, y, R * 0.82, R * 0.68, 0, 0, TAU); ctx.fill();
  }

  /** A low bough: a leafy branch held up across its lane (or all three) by a post at each side, lifted off the path. */
  private drawBough(o: Obstacle) {
    const { ctx, pal, cell } = this;
    const y = this.sy(o.z);
    if (y < this.y0 - cell * 1.5 || y > this.y1 + cell * 1.5) return;
    const x = o.span === 3 ? this.pathL + cell * 1.5 : this.laneX(o.lane);
    const L = o.span === 3 ? cell * 2.94 : cell * 0.86;
    const by = y - (BOUGH_Y + 0.3) * this.lift;
    const pw = cell * 0.09;
    ctx.fillStyle = pal.post;
    ctx.beginPath();
    ctx.roundRect(x - L / 2 - pw / 2, by, pw, y - by, pw / 2);
    ctx.roundRect(x + L / 2 - pw / 2, by, pw, y - by, pw / 2);
    ctx.fill();
    ctx.fillStyle = pal.log;
    ctx.beginPath(); ctx.roundRect(x - L / 2 - pw, by - cell * 0.06, L + pw * 2, cell * 0.12, cell * 0.06); ctx.fill();
    // the leaves along it, each clump the same every time (it comes from the bough's own id)
    const clumps = o.span === 3 ? 8 : 3;
    for (let k = 0; k < 2; k++) {
      ctx.fillStyle = k ? pal.leafLight : pal.leaf;
      ctx.beginPath();
      for (let i = 0; i < clumps; i++) {
        if (k && i % 2 === 0) continue;
        const lx = x + ((i + 0.5) / clumps - 0.5) * L * 0.96;
        const rr = cell * (0.14 + noise(o.id * 31 + i) * 0.05) * (k ? 0.7 : 1);
        const ly = by - cell * 0.04 + (i % 2 ? -cell * 0.05 : cell * 0.03);
        ctx.moveTo(lx + rr, ly); ctx.arc(lx, ly, rr, 0, TAU);
      }
      ctx.fill();
    }
  }

  /** A thing to gather, bobbing a little (along the jump's arc it is drawn lifted, so the arc can be seen), or a power-up. */
  private drawItem(it: Item, alpha: number, now: number) {
    const { ctx, pal, cell } = this;
    const gy = this.sy(it.z);
    if (gy < this.y0 - cell || gy > this.y1 + cell) return;
    const x = this.laneX(mix(it.px, it.x, alpha));
    const h = mix(it.py, it.y, alpha);
    const lift = this.up(h);
    const still = this.reducedMotion;
    if (lift > cell * 0.08) {
      ctx.fillStyle = pal.shadow;
      ctx.beginPath(); ctx.ellipse(x, gy + cell * 0.12, cell * 0.14, cell * 0.06, 0, 0, TAU); ctx.fill();
    }
    ctx.save();
    // a gentle bob and sway, the same for every game's things (kit/collectibles.ts, D-179)
    ctx.translate(x, gy - lift + bob(now, it.id, still) * cell * 0.03);
    const k = 1 + Math.max(0, h - ITEM_Y) * 0.12;
    if (k !== 1) ctx.scale(k, k);
    if (it.kind === 'power') {
      ctx.rotate(sway(now, it.id, still) * 1.3);
      ctx.fillStyle = pal.frame;
      ctx.beginPath(); ctx.arc(0, cell * 0.04, cell * 0.3, 0, TAU); ctx.fill();
      // the sign white in both themes (D-179)
      this.sprites.drawToken(ctx, 0, 0, cell * 0.3, it.power!, pal.power[it.power!], '#ffffff');
    } else {
      ctx.rotate(sway(now, it.id, still));
      const golden = it.kind === 'golden';
      drawGatherable(ctx, this.sprites, this.fruit, golden ? 'golden' : 'plain', 0, 0, cell * (golden ? 0.19 : 0.16), now, it.id, still);
    }
    ctx.restore();
  }

  private drawRunner(s: GameState, across: number, height: number, duck: number, now: number) {
    const { ctx, pal, cell, pose } = this;
    const still = this.reducedMotion;
    const live = s.status === 'playing';
    const started = s.tick > 0;
    const gx = this.laneX(across);
    const gy = this.runY;
    const k = clamp(height / APEX, 0, 1.2);
    const u = cell * 0.34;
    // The slide (D-170): the engine takes the runner down in 70 ms, holds it for `SLIDE_MS` and lets it up in 70 ms
    // (engine/game.ts); the picture follows that exactly, eased at both ends, with a squash as it reaches the bottom and
    // a stretch as it comes up (none under reduced motion), so the pose goes in and out without a snap.
    if (duck >= 0.999 && this.duckWas < 0.999) this.downAt = now;
    if (duck < this.duckWas && this.duckWas >= 0.999) this.upAt = now;
    this.duckWas = duck;
    const d = duck * duck * (3 - 2 * duck);
    const squash = still ? 0 : pulse((now - this.downAt) / 200) * d;
    const stretch = still ? 0 : pulse((now - this.upAt) / 240) * (1 - d);
    // a cloud floats a hand over the path (lower in a slide)
    const float = this.who === 'nori' ? cell * 0.08 * (1 - 0.6 * d) : 0;

    // the shadow stays on the ground: smaller the higher the runner goes; in a slide wider and deeper, so the runner
    // pressed low sits in it
    const sk = 1 - 0.4 * k;
    ctx.fillStyle = pal.shadow;
    ctx.beginPath(); ctx.ellipse(gx, gy, u * 0.95 * sk * (1 + 0.3 * d + 0.08 * squash), u * 0.34 * sk * (1 + 0.5 * d), 0, 0, TAU); ctx.fill();
    // while nothing can hit it (after a stumble), a ring about its feet
    const hurt = live && safe(s);
    if (hurt) {
      ctx.strokeStyle = pal.ring;
      ctx.lineWidth = Math.max(2, cell * 0.04);
      ctx.beginPath(); ctx.ellipse(gx, gy, u * 1.35, u * 0.55, 0, 0, TAU); ctx.stroke();
    }

    pose.phase = this.cam * 2.3;
    pose.run = started && !this.greeting ? 1 : 0;
    pose.air = clamp01(height / 0.35);
    pose.duck = d;
    pose.face = this.greeting;
    pose.wave = this.greeting ? (still ? 1.57 : now / 150) : 0;
    // a jump lifts it and draws it a little bigger; a slide presses it low and wide, its feet still on the ground
    // (about the share of its height the engine gives a slide, `SLIDE_H` of `STAND_H`), so a bough clears its head
    const scale = 1 + 0.24 * k;
    const sx = scale * (1 + 0.2 * d + 0.1 * squash - 0.07 * stretch);
    const syk = scale * (1 - 0.4 * d - 0.1 * squash + 0.12 * stretch);
    const bounce = still || !pose.run ? 0 : Math.abs(Math.sin(pose.phase)) * u * 0.1 * (1 - pose.air) * (1 - d);
    const idle = still || pose.run || !this.greeting ? 0 : Math.sin(now / 400) * u * 0.05;
    const cy = gy - float - height * this.lift - FEET[this.who] * u * syk + u * 0.06 * d - bounce + idle;

    // a short trail of dust from both sides of a slide, left behind on the path
    if (live && d > 0.5 && !still && now > this.dustAt) {
      this.dustAt = now + 60;
      for (let side = -1; side <= 1; side += 2) this.burst(gx + side * u * (0.6 + this.rand() * 0.3), gy + u * 0.15, pal.dust, 1, 0.7, 0.05, true);
    }

    this.runnerX = gx;
    this.runnerY = cy;
    ctx.save();
    ctx.translate(gx, cy);
    // it leans into a change of lane
    if (!still) ctx.rotate(clamp(s.lane - across, -1, 1) * 0.2);
    ctx.scale(sx, syk);
    if (hurt && !still && Math.floor(now / 90) % 2 === 0) ctx.globalAlpha = 0.4;
    drawFriend(ctx, this.who, u, pose, pal);
    ctx.globalAlpha = 1;
    ctx.restore();

    // the power-ups it carries: a ring each, emptying as the time goes (the shield's ring is a bubble too)
    let ring = u * 1.75 * scale;
    for (const p of POWERS) {
      if (!powerOn(s, p)) continue;
      ctx.lineWidth = Math.max(2.5, cell * 0.05);
      ctx.lineCap = 'round';
      ctx.strokeStyle = pal.power[p];
      ctx.globalAlpha = p === 'shield' ? 0.95 : 0.8;
      ctx.beginPath(); ctx.arc(gx, cy, ring, -Math.PI / 2, -Math.PI / 2 + TAU * powerLeft(s, p)); ctx.stroke();
      if (p === 'shield') { ctx.globalAlpha = 0.14; ctx.fillStyle = pal.power.shield; ctx.beginPath(); ctx.arc(gx, cy, ring, 0, TAU); ctx.fill(); }
      ring += cell * 0.08;
    }
    ctx.globalAlpha = 1;
  }

  private drawSparks(dt: number, passed: number) {
    const { ctx } = this;
    for (const p of this.particles) {
      if (!p.on) continue;
      p.life -= dt * 1000;
      if (p.life <= 0) { p.on = false; continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      // dust and water lie on the path and go by with it
      if (p.ground) p.y += passed;
      p.vx *= Math.pow(0.02, dt); p.vy *= Math.pow(0.02, dt);
      const k = p.life / p.max;
      ctx.globalAlpha = Math.min(1, k * 1.6);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, p.size * (0.5 + k * 0.5)), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /** The points: beside the runner, drifting down the board (behind it) and outwards (D-170). */
  private drawPopups(now: number) {
    const { ctx, pal, cell } = this;
    const base = Math.max(13, cell * 0.3);
    if (base !== this.popSize) { this.popSize = base; this.popFont = `900 ${Math.round(base)}px ${this.font}`; }
    ctx.font = this.popFont;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (const p of this.popups) {
      if (!p.on) continue;
      const age = (now - p.born) / POP_MS;
      if (age >= 1 || age < 0) { p.on = false; continue; }
      const still = this.reducedMotion;
      const go = still ? 0 : 1 - (1 - age) * (1 - age);
      const k = (p.big ? 1.25 : 1) * (still ? 1 : 0.75 + 0.25 * easeOutBack(clamp01(age * 5)));
      // the number is about this wide and tall: kept inside the board
      const half = base * k * 0.31 * p.text.length;
      const x = clamp(this.runnerX + p.side * ((POP.gap + POP.out * go) * cell + half), half + 4, this.cssW - half - 4);
      const y = clamp(this.runnerY + POP.drift * go * cell, this.top + base, this.bottom - base * 0.7);
      ctx.globalAlpha = clamp01((1 - age) * 2.4);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(k, k);
      ctx.lineWidth = Math.max(3, base * 0.26);
      ctx.strokeStyle = pal.board;
      ctx.strokeText(p.text, 0, 0);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, 0, 0);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  dispose() {
    for (const p of this.particles) p.on = false;
  }
}

const POWERS = ['shield', 'magnet', 'slow', 'double'] as const;

/** A quick rise and fall over `t` from 0 to 1 (0 outside it): a squash or a stretch that comes and goes. */
const pulse = (t: number) => (t > 0 && t < 1 ? Math.sin(t * Math.PI) * (1 - t) : 0);
