import { CollectEffects, CollectibleSprites, bob, collectiblePalette, drawGatherable, sway } from '../../kit/collectibles';
import { NO_BLEED, mix, type Bleed, type Pose } from '../../kit/run';
import { APEX, BOUGH_Y, HIT_ACROSS, HOG_ACROSS, HOG_H, ITEM_Y, LOG_H, flowAt, hogX, powerLeft, powerOn, safe } from '../engine/game';
import { ALL_POWERS, type Fruit, type GameConfig, type GameState, type Item, type Obstacle, type RunnerEvent } from '../engine/types';
import { RUNNERS, type RunnerId } from '../who';
import type { Ghost } from '../../kit/duel';
import { FEET, drawFriend, type FriendPose } from './friends';
import type { Palette } from './palette';
import { drawPhew } from '../../kit/phew';
import type { Watched } from '../../kit/watchers';
import { DANDELIONS, clockAt, clockLane, drawBunting, drawClocks, newFans } from './glade';
import { placeOf, type Place } from '../../kit/place';
import { TAU, clamp, clamp01, easeOutBack, noise } from '../../kit/canvas';
import { drawBough, drawBush, drawButterflies, drawFeast, drawFinish, drawHog, drawKite, drawLog, drawPathBits, drawPuddle, drawRock, kiteSign, star } from './props';
import { drawDapples, drawForest, drawGrove, drawMeadow, Plants, type View } from './scenery';
import { gains, type KeyRoom, type KeyZones } from '../../kit/overKeys';
import type { FirstKeys, Way } from '../../kit/firstKeys';
import { Milestones, drawFlag } from '../../kit/milestone';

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

const MAX_PARTICLES = 90;
const MAX_POPUPS = 4;
/**
 * The points for what is gathered (D-170): beside the runner, on the side it is not steering to (else the side with
 * more room), drifting down the board and outwards, behind it, so they never cover the runner or the path ahead. A run
 * gathered close together (a line of carrots) is one number that grows (+10, +20 …) rather than a stack; each is gone soon.
 */
const POP_MS = 650;
/** A number's picture is this much finer than it is mostly shown: a big one stays sharp. */
const POP_FINE = 1.25;
const POP_MERGE_MS = 450;
/** In lanes: from the runner's middle to the number's near side, and how far it drifts out; in lanes, how far down. */
const POP = { gap: 0.46, out: 0.18, drift: 0.55 } as const;
/** Metres of path from the bottom of the board to its top, and how far above the bottom the runner's feet are. */
const VIEW_M = 30;
const RUN_AT = 4.5;
/** Lanes across the board: three, and a little grass on each side at the least. */
const ACROSS = 3.5;
const MAX_LANE = 150;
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

interface Particle { on: boolean; x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; ground: boolean; paper: boolean }
/** A number beside the runner: `side` −1 left, 1 right; it keeps its place from the runner. */
interface Popup { on: boolean; side: number; value: number; text: string; color: string; born: number; big: boolean }

/** A bush and a rock of the path as small pictures, eight looks of each. */
const BUSH = (g: CanvasRenderingContext2D, pal: Palette, r: number, kind: number) => drawBush(g, pal, 0, 0, r, (kind + 0.5) / 8);
const ROCK = (g: CanvasRenderingContext2D, pal: Palette, r: number, kind: number) => drawRock(g, pal, 0, 0, r, (kind + 0.5) / 8);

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
  /** The numbers as pictures, each written once: outlining the letters anew in every frame cost a tenth of the whole picture. */
  private readonly popPictures = new Map<string, HTMLCanvasElement>();
  private cfg: GameConfig | null = null;
  /** Where the path is (kit/place.ts, D-205): the glade, the grove or the forest; and what of it is on screen. */
  private place: Place = 1;
  /** How far a long run has come (kit/milestone.ts). */
  readonly marks = new Milestones(400);
  private readonly view: View = { x0: 0, x1: 0, y0: 0, y1: 0, left: 0, right: 0, run: 0, cam: 0, m: 0, cell: 0 };
  private readonly plants = new Plants();
  private readonly fans = newFans();
  private readonly mood: Watched = { now: 0, still: false, x: 0, y: 0, cheer: 0, gasp: false, won: false, near: 0 };
  /** When the runner last turned, jumped or slid (wall-clock ms): the friends beside the path hop for it. */
  private actAt = -1e9;
  private edgeAt = -1e9;
  private edgeDir = 0;
  /** The dandelions run through (render/glade.ts), and what tells the game's sound of one. */
  private readonly clocks: boolean[] = [];
  onClock: ((i: number) => void) | null = null;
  /** A near miss: a small sign beside the runner and a soft sound (`onNear`), worth nothing. The least room there was to what it is passing, and on which side. */
  onNear: (() => void) | null = null;
  private nearAt = -1e9;
  private nearSide = 0;
  private beside = false;
  private closest = 1;
  private closeSide = 0;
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
  /** When the runner last came down from a jump, tripped, and won; and which step of the run was drawn last. */
  private landAt = -1e9;
  private tripAt = -1e9;
  private wonAt = -1e9;
  private foot = 0;
  private readonly pose: FriendPose = { phase: 0, run: 0, air: 0, duck: 0, face: true, wave: 0, dizzy: false, glad: false, blink: false };
  private readonly otherPose: FriendPose = { phase: 0, run: 1, air: 0, duck: 0, face: false, wave: 0, dizzy: false, glad: false, blink: false };
  private readonly particles: Particle[] = Array.from({ length: MAX_PARTICLES }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 1, color: '', ground: false, paper: false }));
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
    this.marks.begin(cfg.mode === 'endless');
    this.fruit = cfg.fruit;
    for (const p of this.particles) p.on = false;
    for (const p of this.popups) p.on = false;
    this.pops.clear();
    this.shake = 0;
    this.landAt = this.tripAt = this.wonAt = this.downAt = this.upAt = this.nearAt = this.actAt = this.edgeAt = -1e9;
    this.beside = false;
    this.clocks.length = 0;
    this.duckWas = 0;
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

  /** Where a lane's middle is across the board, in CSS px from its left. */
  laneX(lane: number) { return this.pathL + (lane + 0.5) * this.cell; }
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
      p.max = p.life = 350 + this.rand() * 300; p.size = size * cell * (0.6 + this.rand() * 0.7); p.color = color; p.ground = ground; p.paper = false;
      count--;
    }
  }
  /** Coloured paper thrown up from both ends of the finish; it slows, turns and comes down. */
  private confetti() {
    const { pal, cell } = this;
    let left = this.reducedMotion ? 12 : 60;
    for (const p of this.particles) {
      if (p.on) continue;
      if (left-- <= 0) return;
      const side = left % 2 ? 1 : -1;
      p.on = true; p.paper = true; p.ground = false; p.x = this.pathL + (side > 0 ? 0 : cell * 3); p.y = this.runY - cell * 0.6;
      p.vx = side * cell * (0.8 + this.rand() * 3.4); p.vy = -cell * (3 + this.rand() * 4.5);
      p.max = p.life = 1400 + this.rand() * 900; p.size = cell * (0.055 + this.rand() * 0.04);
      p.color = [pal.power.magnet, pal.gold, pal.power.shield, pal.leaf, pal.power.slow][left % 5]!;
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
        case 'jump': case 'lane': this.actAt = this.lastNow; break;
        case 'edge': this.edgeAt = this.lastNow; this.edgeDir = e.dir; break;
        case 'land': this.landAt = this.lastNow; if (!still) this.burst(rx, this.runY, pal.dust, 5, 1.6, 0.07, true); break;
        case 'slide': this.actAt = this.lastNow; if (!still) this.burst(rx, this.runY, pal.dust, 7, 2, 0.08, true); break;
        case 'splash': this.burst(rx, this.runY, pal.water, 12, 2.6, 0.08, true); break;
        case 'shieldBreak':
          this.burst(rx, this.runY - this.cell * 0.4, pal.power.shield, 18, 4.5, 0.1);
          if (!still) this.shake = Math.max(this.shake, this.cell * 0.14);
          break;
        case 'stumble':
          this.tripAt = this.lastNow;
          // a puff of dust where the runner tripped, and a jolt of the board (none with reduced motion)
          this.burst(rx, this.runY - this.cell * 0.2, pal.dust, 14, 3.4, 0.1, true);
          this.burst(rx, this.runY - this.cell * 0.3, pal.ring, 6, 3, 0.07);
          if (!still) this.shake = Math.max(this.shake, this.cell * 0.22);
          break;
        case 'win':
          this.wonAt = this.lastNow;
          this.confetti();
          break;
        default: break;
      }
    }
  }

  /* ---------------- a frame ---------------- */

  /** Draws the state as it was `1 − alpha` of a step ago (`prev`: across, up and along at the step before). `now` is wall-clock ms. */
  /** `other`: the child who runs the same path in the other half (kit/duel.ts): across, up, how far along, how low, and who. */
  draw(s: GameState, alpha: number, now: number, prev: Pose, prevDuck: number, other?: Ghost | null) {
    const { ctx, pal } = this;
    if (!this.cfg || !this.cssW) return;
    const dt = Math.min(0.05, Math.max(0, (now - this.lastNow) / 1000));
    this.lastNow = now;
    const a = clamp01(alpha);
    this.lastCam = this.cam;
    this.cam = mix(prev.a, s.dist, a);
    // (the run restarted, or the board was just made: nothing has gone by)
    const passed = this.cam >= this.lastCam && this.cam - this.lastCam < 5 ? (this.cam - this.lastCam) * this.m : 0;
    // (a lane asked for past the edge: a lean that way, and back)
    const across = mix(prev.x, s.x, a) + (this.reducedMotion ? 0 : this.edgeDir * 0.13 * Math.sin(Math.PI * clamp01((now - this.edgeAt) / 190)));
    const height = mix(prev.y, s.y, a);
    const duck = mix(prevDuck, s.duck, a);
    const live = s.status === 'playing';
    // the world's own clock at this frame, for what moves by it (a hedgehog's walk)
    const simMs = flowAt(s, a);

    if (live) this.watch(s, now);
    const { mood } = this;
    mood.now = now; mood.still = this.reducedMotion; mood.x = this.laneX(across); mood.y = this.runY; mood.near = this.m * 5;
    mood.cheer = clamp01(1 - (now - this.actAt) / 1000); mood.won = s.status === 'won'; mood.gasp = s.status === 'lost' || now - this.tripAt < 900;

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

    const v = this.see();
    this.fans.lay(v, v.run + v.cam * v.m, v.m);
    this.drawPlace();
    this.drawPath(s, now);
    if (s.feast) drawFeast(ctx, pal, this.see(), s.feast.from, s.feast.to, this.reducedMotion ? 0 : now);
    this.fans.draw(ctx, mood, pal.shadow, this.who);
    if (this.cam < 40) drawClocks(ctx, pal, this.see(), this.clocks, now, this.reducedMotion);
    if (this.place < 3 && !this.reducedMotion) drawButterflies(ctx, pal, this.see(), now);
    this.drawMark(now);
    if (other) this.drawOther(other, across);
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
    for (const o of s.obstacles) if (o.kind === 'bough' && (o.z > this.cam || height > 1.6)) this.drawLowBough(o, now);
    this.drawRunner(s, across, height, duck, now);
    for (const o of s.obstacles) if (o.kind === 'bough' && o.z <= this.cam && height <= 1.6) this.drawLowBough(o, now);
    this.drawSparks(dt, passed);
    if (this.cam < 20) drawBunting(ctx, pal, this.see(), now, this.reducedMotion);
    const near = (now - this.nearAt) / 700;
    if (near >= 0 && near < 1) {
      ctx.save();
      ctx.translate(this.runnerX, this.runnerY);
      const { nearSide } = this;
      drawPhew(ctx, nearSide ? (nearSide > 0 ? 0 : Math.PI) : Math.PI / 2, this.cell * 0.36, this.cell * 0.3, near, this.reducedMotion, nearSide > 0 ? -1 : 1, pal.logLip, pal.water, pal.mark);
      ctx.restore();
    }
    this.drawPopups(now);
    ctx.restore();

    // the frame (not when full screen: the picture runs on to the screen's edges)
    if (this.bleeds) return;
    ctx.beginPath(); ctx.roundRect(pad, pad, W, H - 4, r);
    ctx.lineWidth = 3;
    ctx.strokeStyle = pal.frame;
    ctx.stroke();
  }

  /** What the picture itself takes note of, and the rules know nothing of: a dandelion run through, and how close the runner came to what it passes. */
  private watch(s: GameState, now: number) {
    for (let i = 0; i < DANDELIONS; i++) {
      if (this.clocks[i] || Math.abs(s.dist - clockAt(i)) > 0.6 || Math.abs(s.x - clockLane(i)) > 0.5) continue;
      this.clocks[i] = true;
      const x = this.laneX(clockLane(i)); const y = this.sy(clockAt(i)) - this.cell * 0.25;
      this.burst(x, y, this.pal.mark, 14, 2.4, 0.045, false, true);
      this.burst(x, y, this.pal.dash, 6, 2, 0.04, false, true);
      this.onClock?.(i);
    }
    let beside = false;
    for (const o of s.obstacles) {
      if (o.kind === 'puddle' || o.kind === 'bough' || o.hit) continue;
      const away = o.z - s.dist;
      const ox = o.kind === 'hog' ? hogX(o, s.flowMs) : o.lane;
      const low = o.kind === 'log' || o.kind === 'roller' ? LOG_H : o.kind === 'hog' ? HOG_H : 9;
      // three ways to be clear of it, each in shares of a lane: short of it or past it, beside it, over it
      const along = (Math.abs(away) - o.depth / 2 - 0.25) / 3;
      const aside = o.span === 1 ? Math.abs(s.x - ox) - (o.kind === 'hog' ? HOG_ACROSS : HIT_ACROSS) : -9;
      const over = (s.y - low) / 1.5;
      const room = Math.max(along, aside, over);
      if (along > 0.3 || room > 0.35) continue;
      if (!this.beside) { this.closest = 1; this.beside = true; }
      beside = true;
      if (room < this.closest) { this.closest = room; this.closeSide = over >= aside ? 0 : ox > s.x ? 1 : -1; }
    }
    if (beside || !this.beside) return;
    this.beside = false;
    // (what is passed in the next lane is 0.4 of a lane away: only what is dodged at the last moment comes under this)
    if (this.closest > 0.09 || now - this.nearAt < 1500 || safe(s)) return;
    this.nearAt = now; this.nearSide = this.closeSide;
    this.onNear?.();
  }

  /** How far a long run has come: a flag on the ground, and the number painted there, under all that is met. */
  private drawMark(now: number) {
    const { ctx, cell, m, marks, pathL } = this;
    const n = marks.seen(this.cam - (this.y1 - this.runY) / m - 1, this.cam + (this.runY - this.y0) / m + 1);
    if (!n) return;
    const y = this.sy(n * marks.every);
    marks.write(ctx, n, pathL + cell * 1.5, y, cell * 0.6, this.font, this.pal.pathEdge, 0.75);
    // (as tall as lets the whole cloth be seen in the grass there is)
    const tall = clamp((pathL - this.x0) * 1.35, cell * 0.4, cell * 0.8);
    drawFlag(ctx, n, pathL - tall * 0.12, y, tall, now, this.reducedMotion, -1);
    drawFlag(ctx, n, pathL + cell * 3 + tall * 0.12, y, tall, now, this.reducedMotion);
  }

  /** The record falls in the middle of a run (kit/run.ts `recordFalls`): a burst of gold about the runner. */
  record(_now: number): void { this.burst(this.runnerX, this.runnerY, this.pal.gold, 28, 6, 0.12); }

  /** The first key (kit/firstKeys.ts): out of a lane that is filled ahead, or to what lies in the next one, drawn behind the runner, where nothing comes. */
  first(keys: FirstKeys, s: GameState, now: number) {
    if (!keys.on) return;
    let next: Obstacle | null = null;
    for (const o of s.obstacles) if (!o.passed && o.lane === s.lane && (o.kind === 'bush' || o.kind === 'rock') && (!next || o.z < next.z)) next = o;
    let way: Way | null = null;
    if (next && s.status === 'playing' && next.z - s.dist < s.speed * 3) {
      let left = s.lane > 0 ? 1 : -1;
      let right = s.lane < 2 ? 1 : -1;
      for (const o of s.obstacles) if (o.row === next.row) { if (o.lane === s.lane - 1) left = -1; if (o.lane === s.lane + 1) right = -1; }
      // (of two that are open, the one with more to gather)
      for (const it of s.items) if (Math.abs(it.z - next.z) < 6) { if (left > 0 && it.x < s.lane) left++; if (right > 0 && it.x > s.lane) right++; }
      if (Math.max(left, right) > 0) way = left > right ? 'left' : 'right';
    } else if (s.status === 'playing') {
      // nothing in the way: to what lies in the next lane, when nothing stands there
      let far = 9;
      for (const it of s.items) {
        const side = Math.round(it.x) - s.lane; const d = it.z - s.dist;
        if (d <= 1 || d >= far || Math.abs(side) > 1) continue;
        let free = true;
        if (side) for (const o of s.obstacles) if (o.lane === s.lane + side && o.z > s.dist - 1 && o.z < it.z + 1) free = false;
        if (free) { far = d; way = side < 0 ? 'left' : side > 0 ? 'right' : null; }
      }
    }
    const size = clamp(this.cell * 0.5, 44, 64);
    keys.draw(this.ctx, way, this.laneX(s.x), Math.min(this.runY + size, this.y1 - size * 0.7), size, now, this.reducedMotion);
  }

  /** What grows beside the path: the glade, the grove or the forest (render/scenery.ts). */
  private drawPlace() {
    this.plants.fit(this.pal, this.cell, this.dpr, this.fans);
    (this.place === 1 ? drawMeadow : this.place === 2 ? drawGrove : drawForest)(this.ctx, this.pal, this.see(), this.plants);
  }
  /** What is on screen at this frame, for the places' drawings (render/scenery.ts); written in place. */
  private see(): View {
    const v = this.view;
    v.x0 = this.x0; v.x1 = this.x1; v.y0 = this.y0; v.y1 = this.y1;
    v.left = this.pathL; v.right = this.pathL + this.cell * 3;
    v.run = this.runY; v.cam = this.cam; v.m = this.m; v.cell = this.cell;
    return v;
  }

  /** The sandy path, its darker lip along each side, the marks between the lanes, and the finish line. */
  private drawPath(s: GameState, now: number) {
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
    drawPathBits(ctx, pal, this.see(), this.place);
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
      if (y > y0 - cell && y < y1 + cell * 1.2) drawFinish(ctx, pal, pathL, pathL + cell * 3, y, cell, this.reducedMotion ? 0 : now / 420);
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
      case 'log': drawLog(ctx, pal, x, y, L, cell * 0.36, n, null); break;
      // (a rolling one turns as it comes: its girth is what it has gone)
      case 'roller': drawLog(ctx, pal, x, y, L, cell * 0.36, n, -oz / 0.28); break;
      case 'bough': {
        // on the ground: the shadow of the bough a little down the path, and the posts' feet
        ctx.fillStyle = pal.shadow;
        ctx.beginPath(); ctx.roundRect(x - L / 2 + cell * 0.06, y + cell * 0.06, L - cell * 0.12, cell * 0.2, cell * 0.1); ctx.fill();
        ctx.fillStyle = pal.logLip;
        ctx.beginPath(); ctx.ellipse(x - L / 2, y, cell * 0.08, cell * 0.05, 0, 0, TAU); ctx.ellipse(x + L / 2, y, cell * 0.08, cell * 0.05, 0, 0, TAU); ctx.fill();
        break;
      }
      // (these two never change as they come: copied, like the plants, not drawn anew every frame)
      case 'bush': this.plants.draw(ctx, 20, BUSH, Math.floor(n * 8), x, y, 0.34, 0.34, 0, 1.5); break;
      case 'rock': this.plants.draw(ctx, 21, ROCK, Math.floor(n * 8), x, y, 0.33, 0.33, 0, 1.5); break;
      case 'puddle': drawPuddle(ctx, pal, x, y, cell * 0.4, n, this.reducedMotion ? null : now); break;
      case 'hog': {
        const hx = hogX(o, simMs);
        // which way it walks: towards where it will be a moment later
        const R = cell * 0.24;
        drawHog(ctx, pal, this.laneX(hx), y, R, hogX(o, simMs + 30) >= hx ? 1 : -1, this.reducedMotion ? 0 : Math.sin(now / 70 + o.id) * R * 0.18);
        break;
      }
    }
  }

  /** A low bough over its lane, or over all three (render/props.ts), lifted off the path. */
  private drawLowBough(o: Obstacle, now: number) {
    const { cell } = this;
    const y = this.sy(o.z);
    if (y < this.y0 - cell * 1.5 || y > this.y1 + cell * 1.5) return;
    const x = o.span === 3 ? this.pathL + cell * 1.5 : this.laneX(o.lane);
    drawBough(this.ctx, this.pal, x, y, y - (BOUGH_Y + 0.3) * this.lift, o.span === 3 ? cell * 2.94 : cell * 0.86, cell, o.id, o.span === 3 ? 9 : 3, this.reducedMotion ? 0 : Math.sin(now / 700 + o.id));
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
      this.sprites.drawToken(ctx, 0, 0, cell * (it.power === 'kite' ? 0.33 : 0.3), it.power === 'kite' ? kiteSign : it.power!, pal.power[it.power!], '#ffffff');
    } else {
      ctx.rotate(sway(now, it.id, still));
      const golden = it.kind === 'golden';
      drawGatherable(ctx, this.sprites, this.fruit, golden ? 'golden' : 'plain', 0, 0, cell * (golden ? 0.19 : 0.16), now, it.id, still);
    }
    ctx.restore();
  }

  /**
   * The other child's friend where it truly is on the path, a soft shape on the ground's side of everything that is gathered
   * or in the way; out of the picture, a small mark at its edge that keeps to their lane and hops as they jump.
   */
  private drawOther(g: Ghost, mine: number) {
    const { ctx, cell } = this;
    const u = cell * 0.34;
    const gap = g.at(2) - this.cam;
    // side by side in one lane the one covers the other: there it runs a little beside, towards the middle of the path
    const lane = g.at(0);
    const beside = 0.2 * clamp01(2 - Math.abs(gap)) * clamp01(1.4 - Math.abs(lane - mine) * 2) * clamp((1.5 - mine) * 6, -1, 1);
    const x = this.laneX(lane + beside);
    const height = g.at(1);
    // the one who has fallen behind stays in the picture: past some three metres smaller and smaller, and at its lower edge
    const size = 1 - 0.42 * clamp01((-gap - 3) / 2);
    const y = Math.min(this.sy(g.at(2)), this.y1 - 8);
    const lift = height * this.lift * size;
    const top = 16;
    if (y - u * 2 < top) {
      g.mark(ctx, x, top - lift * 0.3, -Math.PI / 2);
      return;
    }
    const d = g.at(3);
    const who = RUNNERS[g.now[4]!] ?? 'tup';
    const pose = this.otherPose;
    // (a stride in twelve steps, a jump and a slide in six each, a slide without its stride: some two dozen, each painted once)
    const high = Math.round(clamp(height / APEX, 0, 1.2) * 5) / 5;
    const low = Math.round(d * d * (3 - 2 * d) * 5) / 5;
    const step = high || low ? 0 : Math.round(((g.at(2) * 2.3) % TAU) / TAU * 12) % 12;
    pose.phase = (step / 12) * TAU;
    pose.air = clamp01((high * APEX) / 0.35);
    pose.duck = low;
    const k = 1 + 0.24 * high;
    const [sx, sy] = [k * (1 + 0.2 * pose.duck), k * (1 - 0.4 * pose.duck)];
    g.figure(ctx, x, y - lift - FEET[who] * u * sy * size, u * 2.6 * k, `${who} ${step} ${high} ${low}`, (c) => { c.scale(sx, sy); drawFriend(c, who, u, pose, this.pal); }, size);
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
    // at the finish it turns round to the child, both arms up; out of tries it turns round dazed
    const won = s.status === 'won';
    const lost = s.status === 'lost';
    const over = won || lost;
    pose.face = this.greeting || over;
    pose.glad = won;
    pose.dizzy = lost && s.lives <= 0;
    pose.wave = this.greeting || won ? (still ? 1.57 : now / (won ? 95 : 150)) : 0;
    pose.blink = !still && now % 3400 < 130;
    if (over) pose.run = 0;
    // a jump lifts it and draws it a little bigger; a slide presses it low and wide, its feet still on the ground
    // (about the share of its height the engine gives a slide, `SLIDE_H` of `STAND_H`), so a bough clears its head
    const scale = (1 + 0.24 * k) * this.marks.hop(now, still);
    // (and gives a little as it lands)
    const give = still ? 0 : pulse((now - this.landAt) / 210) * (1 - d);
    const sx = scale * (1 + 0.2 * d + 0.1 * squash - 0.07 * stretch + 0.16 * give);
    const syk = scale * (1 - 0.4 * d - 0.1 * squash + 0.12 * stretch - 0.18 * give);
    // glad hops on the spot, each smaller than the one before
    const bounce = still || !pose.run ? 0 : Math.abs(Math.sin(pose.phase)) * u * 0.1 * (1 - pose.air) * (1 - d);
    const idle = still || pose.run || !this.greeting ? 0 : Math.sin(now / 400) * u * 0.05;
    const hop = won && !still ? Math.abs(Math.sin((now - this.wonAt) / 170)) * u * 0.7 * Math.exp((this.wonAt - now) / 1400) : 0;
    const cy = gy - hop - float - height * this.lift - FEET[this.who] * u * syk + u * 0.06 * d - bounce + idle;

    // a little dust at every other step, off the foot that pushes
    const step = Math.floor(pose.phase / Math.PI);
    if (step !== this.foot) {
      this.foot = step;
      if (live && pose.run && !still && !pose.air && d < 0.2 && this.who !== 'nori') this.burst(gx + (step & 1 ? 1 : -1) * u * 0.42, gy + u * 0.08, pal.dust, 1, 0.5, 0.045, true);
    }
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
    if (hurt) ctx.globalAlpha = still ? 0.7 : 0.7 + 0.3 * Math.cos(now / 90);
    drawFriend(ctx, this.who, u, pose, pal);
    ctx.globalAlpha = 1;
    ctx.restore();
    // the kite opens over its head as it lifts, and folds as it lets go
    const kite = live ? clamp01((height - 0.4) / 1.4) * (powerOn(s, 'kite') ? 1 : 0) : 0;
    if (kite > 0) {
      ctx.save();
      ctx.translate(gx, cy - u * 1.95);
      if (!still) ctx.rotate(clamp(s.lane - across, -1, 1) * 0.3 + Math.sin(now / 420) * 0.05);
      ctx.scale(0.35 + 0.65 * kite, 0.35 + 0.65 * kite);
      drawKite(ctx, pal, u, u * 1.8, still ? 0 : now / 1000);
      ctx.restore();
    }

    // stars go round over the head after a stumble, and while it is dazed
    const trip = live && now - this.tripAt < 1100 ? 1 - (now - this.tripAt) / 1100 : pose.dizzy ? 1 : 0;
    if (trip > 0) {
      ctx.globalAlpha = Math.min(1, trip * 3);
      ctx.fillStyle = pal.gold; ctx.strokeStyle = pal.goldShade; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1, u * 0.09);
      for (let i = 0; i < 3; i++) { const a = (still ? 0 : now / 300) + (i * TAU) / 3; ctx.beginPath(); star(ctx, gx + Math.cos(a) * u * 0.95, cy - u * 1.15 + Math.sin(a) * u * 0.3, u * 0.24); ctx.stroke(); ctx.fill(); }
      ctx.globalAlpha = 1;
    }

    // the power-ups it carries while the run lasts: a ring each, emptying as the time goes (the shield's ring is a bubble too)
    let ring = u * 1.75 * scale;
    for (const p of POWERS) {
      if (!live || !powerOn(s, p)) continue;
      ctx.lineWidth = Math.max(2.5, cell * 0.05);
      ctx.lineCap = 'round';
      ctx.strokeStyle = pal.power[p];
      // the whole ring faintly, so what is left reads as a share of it; it comes and goes softly as it runs out
      const left = powerLeft(s, p);
      ctx.globalAlpha = 0.2;
      ctx.beginPath(); ctx.arc(gx, cy, ring, 0, TAU); ctx.stroke();
      ctx.globalAlpha = (p === 'shield' ? 0.95 : 0.8) * (left < 0.2 && !still ? 0.65 + 0.35 * Math.cos(now / 95) : 1);
      ctx.beginPath(); ctx.arc(gx, cy, ring, -Math.PI / 2, -Math.PI / 2 + TAU * left); ctx.stroke();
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
      const keep = Math.pow(p.paper ? 0.3 : 0.02, dt);
      p.vx *= keep; p.vy *= keep;
      if (p.paper) p.vy += this.cell * 5 * dt;
      const k = p.life / p.max;
      ctx.globalAlpha = Math.min(1, k * 1.6);
      ctx.fillStyle = p.color;
      if (p.paper) {
        // a slip of paper seen now flat, now on its edge
        const w = p.size * 1.5; const h = w * Math.abs(Math.sin(p.life / 110 + p.max));
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.life / 260 + p.max); ctx.fillRect(-w / 2, -h / 2, w, Math.max(1, h)); ctx.restore();
        continue;
      }
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, p.size * (0.5 + k * 0.5)), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /** The points: beside the runner, drifting down the board (behind it) and outwards (D-170). */
  private drawPopups(now: number) {
    const { ctx, pal, cell } = this;
    const base = Math.max(13, cell * 0.3);
    if (base !== this.popSize) { this.popSize = base; this.popFont = `900 ${Math.round(base)}px ${this.font}`; this.popPictures.clear(); }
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
      const picture = this.popPicture(p.text, p.color, pal.board, base);
      const [w, h] = [picture.width / POP_FINE / this.dpr, picture.height / POP_FINE / this.dpr];
      ctx.drawImage(picture, x - (w * k) / 2, y - (h * k) / 2, w * k, h * k);
    }
    ctx.globalAlpha = 1;
  }

  private popPicture(text: string, color: string, edge: string, base: number): HTMLCanvasElement {
    const key = `${text} ${color} ${edge} ${this.dpr}`;
    let c = this.popPictures.get(key);
    if (c) return c;
    c = document.createElement('canvas');
    const fine = this.dpr * POP_FINE;
    c.width = Math.ceil(base * (0.75 * text.length + 0.6) * fine);
    c.height = Math.ceil(base * 1.7 * fine);
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.setTransform(fine, 0, 0, fine, c.width / 2, c.height / 2);
      ctx.font = this.popFont;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(3, base * 0.26);
      ctx.strokeStyle = edge;
      ctx.strokeText(text, 0, 0);
      ctx.fillStyle = color;
      ctx.fillText(text, 0, 0);
    }
    if (this.popPictures.size > 40) this.popPictures.clear();
    this.popPictures.set(key, c);
    return c;
  }

  dispose() {
    for (const p of this.particles) p.on = false;
  }
}

const POWERS = ALL_POWERS;

/** A quick rise and fall over `t` from 0 to 1 (0 outside it): a squash or a stretch that comes and goes. */
const pulse = (t: number) => (t > 0 && t < 1 ? Math.sin(t * Math.PI) * (1 - t) : 0);
