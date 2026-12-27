import { clamp, clamp01, easeOutBack, TAU } from '../../kit/canvas';
import { mixRGB, rgb } from '../../kit/palette';
import { NO_BLEED, mix, type Bleed, type Pose } from '../../kit/run';
import { turnWatch, type Ghost, type Half } from '../../kit/duel';
import { CollectEffects, CollectibleSprites, bob, collectiblePalette, drawGatherable, sway } from '../../kit/collectibles';
import { GATE_LEN, PLAYER, flowAt, powerLeft, powerOn, openingAt, starLine } from '../engine/game';
import type { GameConfig, GameState, Gate, Item, JetEvent } from '../engine/types';
import type { Palette } from './palette';
import { Trail } from '../../kit/trail';
import { placeOf, type Place } from '../../kit/place';
import { drawBar, drawCone, drawOtherCar, drawPlayerCar, drawRock, drawWheel, drawSurface, star, type CarLook, type Road } from './actors';
import { drawBlobs, drawJellyBar, drawJellyRock, drawRibbon, jellySign } from './jelly';
import { loseCone, loseWheel, spin, type Loose, type Spin } from './spin';
import { drawPhew } from '../../kit/phew';
import { Roadside, drawLife, type Mood, type View } from './scenery';
import type { FirstKeys, Way } from '../../kit/firstKeys';
import { Milestones, drawFlag } from '../../kit/milestone';
import { drawWatcher, type Feeling } from '../../kit/watchers';

/**
 * The Jet Car's picture (Canvas 2D), flat as the cast and the icons are: plain shapes in the theme's colours, no
 * outlines, no shading. The road runs from the bottom of the board to its top at every size, so the car's left is the
 * screen's left and a thruster's side is easy to read (D-153, D-156). Everything is drawn for a road lying on its
 * side, in a frame `lw` long and `lh` across, and that frame is turned a quarter; what must stay the
 * right way up (numbers, strawberries, the verge's plants) is turned back where it stands. The simulation steps 60
 * times a second; each frame is drawn a part of a step back along every speed (`alpha`), so the road glides at the
 * display's own rate.
 */

const MAX_PARTICLES = 90;
const MAX_POPUPS = 4;
/**
 * The points for what is gathered (D-170): beside the car and a little behind it, on the side it is not steering to
 * (else the nearer kerb), drifting back down the road and outwards, so they never cover the car or the road ahead of
 * it. A run gathered close together is one number that grows (+10, +20 …) rather than a stack, and each is gone soon.
 */
const POP_MS = 650;
const POP_MERGE_MS = 450;
/** Where a number sits from the car's middle, in cells: behind it along the road, clear of its side across, and how far it drifts back and out. */
const POP = { back: 0.15, gap: PLAYER.wid / 2 + 0.12, drift: 0.7, out: 0.22 } as const;
/**
 * The least the board shows along the road, in cells (a taller board shows more), and how far from its bottom the car
 * sits: high enough that the car and the gate it is passing stand clear of the two on-screen keys in the corners.
 * (On a screen wider than tall it showed 10.5: at the turbo pace's top speed, reached within a minute, a gate then came
 * into sight 0.7 s before the car, and 0.9 s before it on a phone held upright. Now it is 0.9 s on both.)
 */
const VIEW = { cells: 12.5, at: 2.7 } as const;

interface Particle { on: boolean; x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; paper: boolean; keep: number }
/** A number beside the car: `side` −1 left, 1 right; it moves with the car (its place is kept from the car, not the road). */
interface Popup { on: boolean; side: number; value: number; text: string; color: string; born: number; big: boolean }

/** The other child's car is drawn so far behind its place, in cells: where both drive alike nothing of it is ahead of one's own, where a child looks for what is to be avoided. */
const BEHIND = 0.6;

/** The fastest the nose is seen to turn, in radians a second (steering turns it at under two; only a kerb asks for more). */
const SWING = 14;

/** Where the last endless run of each difficulty ended, as long as the app is open: a friend waits there in the next one. A run shorter than `WAITS_FROM` leaves him where he was. */
const lastEnd = new Map<string, number>();
const WAITS_FROM = 40;

export class JetRenderer {
  /** Where the things were at the step before (kit/trail.ts, D-175), and how far between the two steps this frame is. */
  private readonly trail = new Trail();
  private share = 1;
  reducedMotion = false;
  /** Where two play at once: this child's own colour, as a band along the car (the two cars are alike). */
  ink: Half['ink'] | null = null;
  /** One cell of road in CSS pixels. */
  cell = 40;
  private readonly ctx: CanvasRenderingContext2D;
  private pal: Palette;
  private font = 'system-ui, sans-serif';
  private cfg: GameConfig | null = null;
  /** Where the road is (kit/place.ts, D-205): the test track, the stony road or the big race; and what of it is on screen. */
  private place: Place = 1;
  /** Where the last endless run ended a friend waits in this one (0: nobody), and when he was passed. */
  private waits = 0;
  private metAt = -Infinity;
  private readonly feel: Feeling = { now: 0, still: false, joy: 0, gasp: false };
  /** How far a long run has come (kit/milestone.ts). */
  readonly marks = new Milestones(400);
  /** The place beside the road, painted a stretch at a time; those who watch are drawn over it. */
  private readonly side = new Roadside();
  private readonly mood: Mood = { now: 0, still: false, x: 0, y: 0, cheer: 0, gasp: false, won: false, near: 0 };
  private readonly view: View = { x0: 0, x1: 0, y0: 0, y1: 0, left: 0, right: 0, zero: 0, cell: 0 };
  /** The gates just passed: they swing after the car (by their place, and when). */
  private readonly passed = [{ x: -1e9, at: -1e9 }, { x: -1e9, at: -1e9 }, { x: -1e9, at: -1e9 }];
  private passes = 0;
  /** A near miss: a small sign beside the car and a soft sound (`onNear`), worth nothing. The least room there was to the gate or the rock being passed, on which side, and which one. */
  onNear: (() => void) | null = null;
  private nearAt = -1e9;
  private nearSide = 1;
  private closeTo = '';
  private closest = 1;
  private closeSide = 1;
  private cssW = 0;
  private cssH = 0;
  /** The road's own frame: how long it is on the screen and how far across, whichever way it lies. */
  private lw = 0;
  private lh = 0;
  /** The road runs bottom to top at every size, the car's left at the screen's left (D-156; D-154 laid it on its side on a desktop). */
  readonly upright = true;
  private dpr = 1;
  /** How far the screen goes past the box (D-177): the road and the verges are drawn on into it, nothing is played there. */
  private bleed: Bleed = NO_BLEED;
  private get bleeds() { const b = this.bleed; return b.top + b.right + b.bottom + b.left > 0; }
  /**
   * What is on screen in the road's own frame (turned a quarter from the screen's): along the road from u0 (≤ 0, the
   * screen's bottom) to u1 (≥ the box's height, the screen's top); across it from v0 (≤ 0, the screen's left) to v1.
   */
  private get u0() { return -this.bleed.bottom; }
  private get u1() { return this.lw + this.bleed.top; }
  private get v0() { return -this.bleed.left; }
  private get v1() { return this.lh + this.bleed.right; }
  private roadTop = 0;
  /** Where the car sits from the left edge, in cells. */
  private at: number = VIEW.at;
  private readonly particles: Particle[] = Array.from({ length: MAX_PARTICLES }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 1, color: '', paper: false, keep: 0.02 }));
  private readonly popups: Popup[] = Array.from({ length: MAX_POPUPS }, () => ({ on: false, side: 1, value: 0, text: '', color: '', born: 0, big: false }));
  /** The numbers' font at their base size (made only when the size or the font changes, not every frame). */
  private popFont = '';
  private popSize = 0;
  private shake = 0;
  private lastNow = 0;
  private tilt = 0;
  /** Where the car is across the road at this frame. */
  private across = 0;
  private bumpAt = -1e9;
  private hurtAt = -1e9;
  private crashAt = -1e9;
  /** The front wheels' turn, eased towards where the thrusters push. */
  private steer = 0;
  private readonly look: CarLook = { left: false, right: false, flick: 1, steer: 0, dizzy: false, glad: false, lean: 0, lost: 0 };
  private readonly road: Road = { u0: 0, u1: 0, top: 0, high: 0, zero: 0, cell: 1 };
  private puffAt = 0;
  /** After a crash (spin.ts): the side it was hit on, the gate or the rock it hit, and where the car and what flew off it are. */
  private hitSide: -1 | 1 = 1;
  private hitGate = -1;
  private hitRock = -1;
  private readonly spun: Spin = { press: 0, back: 0, across: 0, turn: 0, lift: 0 };
  private readonly loose: Loose = { along: 0, across: 0, turn: 0, lift: 0, flat: 0 };
  private seed = 1;
  /** The camera's place along the road at this frame. */
  private cam = 0;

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

  /** The strawberries as the app's stickers, drawn once per size (kit/collectibles.ts, D-179), and their pop when gathered. */
  private readonly sprites: CollectibleSprites;
  private readonly pops: CollectEffects;

  setPalette(p: Palette, font?: string) {
    this.pal = p;
    if (font && font !== this.font) { this.font = font; this.popSize = 0; }
    this.sprites.setPalette(collectiblePalette(p, this.font));
  }

  setConfig(cfg: GameConfig) {
    this.cfg = cfg;
    this.place = placeOf(cfg);
    this.marks.begin(cfg.mode === 'endless');
    this.waits = (cfg.mode === 'endless' && !turnWatch.on && lastEnd.get(cfg.levelId)) || 0;
    this.metAt = -Infinity;
    for (const p of this.particles) p.on = false;
    for (const p of this.popups) p.on = false;
    this.pops.clear();
    this.shake = 0;
    this.steer = 0;
    this.bumpAt = this.hurtAt = this.crashAt = this.nearAt = -1e9;
    this.hitGate = this.hitRock = -1;
    this.closeTo = '';
    for (const g of this.passed) g.at = -1e9;
    this.tilt = 0;
    this.layout();
  }

  resize(cssW: number, cssH: number, dpr: number, bleed: Bleed = NO_BLEED) {
    this.cssW = Math.max(1, cssW);
    this.cssH = Math.max(1, cssH);
    this.bleed = bleed;
    // the canvas is the whole screen when it bleeds: its store covers it all
    const fullW = this.cssW + bleed.left + bleed.right;
    const fullH = this.cssH + bleed.top + bleed.bottom;
    // flat shapes gain nothing past two device pixels per CSS pixel, and a large tablet is capped at about four million
    // pixels, so the road holds 60 or 120 frames a second on the screens that offer them (as Snake's board, D-133)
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
    if (!this.cfg || !this.cssW) return;
    // a lane is as wide as the canvas allows: at least the view's cells along the road, and a little grass on each side
    this.lw = this.cssH;
    this.lh = this.cssW;
    this.at = VIEW.at;
    this.cell = Math.max(8, Math.min(this.lw / VIEW.cells, this.lh / (this.cfg.width + 0.9)));
    this.roadTop = (this.lh - this.cell * this.cfg.width) / 2;
  }

  private rand() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0;
    return (this.seed >>> 0) / 4294967296;
  }
  /** A place along the road, on the screen (sparks and numbers keep theirs from the camera: see `burst`). */
  private sx(x: number) { return this.cell * this.at + (x - this.cam) * this.cell; }
  private sy(y: number) { return this.roadTop + y * this.cell; }
  /** Turns what is drawn next back the right way up on an upright road (call between a `save` and a `restore`, at the thing's own place). */
  private level() { this.ctx.rotate(Math.PI / 2); }

  /** Sparks from a place; unless `all` (a crash, the finish) none fly up the road, so they never hide what comes (D-170). */
  private burst(x: number, y: number, color: string, count: number, speed: number, size: number, all = false) {
    if (this.reducedMotion) count = Math.ceil(count / 3);
    for (const p of this.particles) {
      if (count <= 0) break;
      if (p.on) continue;
      const a = this.rand() * TAU;
      const v = speed * (0.4 + this.rand() * 0.6);
      const along = Math.cos(a) * v;
      p.on = true; p.x = x - this.cam; p.y = y; p.vx = all || along < 0 ? along : -along * 0.6; p.vy = Math.sin(a) * v;
      p.max = p.life = 350 + this.rand() * 300; p.size = size * (0.6 + this.rand() * 0.7); p.color = color; p.paper = false; p.keep = 0.02;
      count--;
    }
  }
  /** One puff left behind the car, at (x, y) in cells from the camera and across the road. */
  private puff(x: number, y: number, vx: number, vy: number, life: number, size: number, color: string) {
    for (const p of this.particles) {
      if (p.on) continue;
      p.on = true; p.paper = false; p.keep = 0.3; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.max = p.life = life; p.size = size; p.color = color;
      return;
    }
  }
  /** Coloured paper thrown from both sides of the road at the finish. */
  private confetti(width: number) {
    const { pal } = this;
    let left = this.reducedMotion ? 12 : 56;
    for (const p of this.particles) {
      if (p.on) continue;
      if (left-- <= 0) return;
      const side = left % 2 ? 1 : -1; const v = 2.5 + this.rand() * 5;
      p.on = true; p.paper = true; p.keep = 0.2; p.x = 0.2 + this.rand() * 2.2; p.y = side > 0 ? 0 : width; p.vx = (this.rand() - 0.4) * 3.5; p.vy = side * v;
      p.max = p.life = 1200 + this.rand() * 900; p.size = 0.1 + this.rand() * 0.06;
      p.color = [pal.barrier, pal.gold, pal.power.shield, pal.leaf, pal.power.slow][left % 5]!;
    }
  }
  private popup(points: number, color: string, now: number, big: boolean, s: GameState) {
    let slot: Popup | null = null;
    let newest: Popup | null = null;
    for (const p of this.popups) {
      if (!p.on) slot ??= p;
      else if (!newest || p.born > newest.born) newest = p;
    }
    // a berry soon after another adds to the number already showing, which pops again
    if (newest && now - newest.born < POP_MERGE_MS) {
      newest.value += points; newest.text = `+${newest.value}`; newest.born = now;
      if (big) newest.big = true;
      if (color !== this.pal.text) newest.color = color;
      return;
    }
    slot ??= newest!;
    // away from where the car is steering; else towards the nearer kerb (the left from the middle); and the other
    // side where this one has no room for the number between the car and the board's edge
    let side = s.vy > 0.3 ? -1 : s.vy < -0.3 ? 1 : s.y > this.cfg!.width / 2 ? 1 : -1;
    const room = side > 0 ? this.lh - this.sy(s.y) : this.sy(s.y);
    if (room < (POP.gap + POP.out + 0.9) * this.cell) side = -side;
    slot.side = side;
    slot.on = true; slot.value = points; slot.text = `+${points}`; slot.color = color; slot.born = now; slot.big = big;
  }

  /** What it ran into tells what it was: a barrier flies in splinters, a rock in chips. And the side it was hit on, which it spins towards. */
  private met(x: number, y: number, s: GameState) {
    const { pal } = this;
    const half = PLAYER.wid / 2;
    const gate = s.gates.find((g) => Math.abs(g.x - s.dist) < (GATE_LEN + PLAYER.len) / 2 && (s.y - half < g.lo || s.y + half > g.hi));
    if (gate) {
      this.hitGate = gate.id;
      this.hitSide = s.y < (gate.lo + gate.hi) / 2 ? -1 : 1;
      this.burst(x, y + this.hitSide * half, rgb(pal.danger), 14, 6, 0.12, true);
      this.burst(x, y + this.hitSide * half, pal.barrierLight, 12, 5, 0.11, true);
      return;
    }
    const rock = s.rocks.find((r) => Math.abs(r.x - s.dist) < r.r + PLAYER.len / 2 && Math.abs(r.y - s.y) < r.r + half);
    if (rock) { this.hitRock = rock.id; this.hitSide = rock.y < s.y ? -1 : 1; }
    this.burst(x, y, pal.rock, 14, 5.5, 0.12, true);
    this.burst(x, y, pal.rockLight, 12, 4.5, 0.1, true);
  }

  /** What the simulation reported since the last frame: the sparks, the numbers that rise, the shake. */
  onEvents(events: readonly JetEvent[], s: GameState, now: number) {
    const { pal, cell } = this;
    for (const e of events) {
      switch (e.type) {
        case 'berry':
          this.bumpAt = now;
          // the strawberry pops where it was (D-179), kept from the camera as the sparks are; in the box's own frame,
          // the road being drawn a quarter turn round (see `draw`)
          this.pops.spawn(this.sy(e.y), this.cssH - this.sx(e.x), cell * (e.golden ? 0.34 : 0.3), 'berry', e.golden ? 'golden' : 'plain', now, this.reducedMotion);
          this.popup(e.points, e.multiplier > 1 || e.golden ? pal.goldShade : pal.text, now, e.multiplier > 2 || e.golden, s);
          break;
        case 'power':
          this.bumpAt = now;
          this.burst(e.x, e.y, pal.power[e.power], 14, 3.6, 0.11);
          break;
        case 'splash':
          this.bumpAt = now;
          this.burst(e.x, e.y, pal.jelly, 16, 4.5, 0.15);
          this.popup(e.points, e.multiplier > 1 ? pal.goldShade : pal.text, now, e.multiplier > 2, s);
          break;
        case 'star':
          this.burst(e.x, e.y, pal.roadStar, 7, 2.8, 0.09);
          this.popup(e.points, pal.goldShade, now, false, s);
          break;
        case 'kerb':
          if (!this.reducedMotion) this.shake = Math.max(this.shake, cell * 0.1);
          this.burst(e.x, e.y, pal.mark, 8, 3, 0.08);
          break;
        case 'shieldBreak':
          this.hurtAt = now;
          if (!this.reducedMotion) this.shake = Math.max(this.shake, cell * 0.2);
          this.burst(e.x, e.y, pal.power.shield, 20, 5, 0.12);
          break;
        case 'gate': {
          const g = this.passed[this.passes++ % this.passed.length]!;
          g.x = e.x; g.at = now;
          break;
        }
        case 'crash':
          this.crashAt = now;
          if (!this.reducedMotion) this.shake = Math.max(this.shake, cell * 0.34);
          this.met(e.x, e.y, s);
          break;
        case 'win':
          this.confetti(this.cfg!.width);
          break;
        default:
      }
    }
  }

  /** Draws the state as it was `1 − alpha` of a step ago. `now` is wall-clock ms. */
  draw(s: GameState, alpha: number, now: number, prev?: Pose, other?: Ghost | null) {
    const { ctx, pal, cell } = this;
    const cfg = this.cfg;
    if (!cfg) return;
    const dt = Math.min(0.05, Math.max(0, (now - this.lastNow) / 1000));
    this.lastNow = now;
    const live = s.status === 'playing';
    // the car between where it was a step ago and where it is (kit/run.ts `Pose`): along the road, across it, its nose
    const share = live && prev ? clamp01(alpha) : 1;
    this.share = share;
    this.cam = prev ? mix(prev.x, s.dist, share) : s.dist;
    this.across = prev ? mix(prev.y, s.y, share) : s.y;
    // (a kerb turns the nose over in one step: the car is seen to swing round, in a tenth of a second)
    const nose = prev ? mix(prev.a, s.a, share) : s.a;
    this.tilt += Math.max(-SWING * dt, Math.min(SWING * dt, nose - this.tilt));

    if (live) this.watch(s, share, now);
    const { mood } = this;
    mood.now = now; mood.still = this.reducedMotion; mood.x = this.sy(this.across); mood.y = this.cssH - cell * this.at; mood.near = cell * 2.4; mood.won = s.status === 'won';
    mood.gasp = s.status === 'lost' || now - this.hurtAt < 900;
    mood.cheer = 0;
    for (const g of this.passed) mood.cheer = Math.max(mood.cheer, clamp01(1 - (now - g.at) / 1100));

    // the box's top left corner is the drawing's origin, wherever the canvas begins (D-177)
    const { bleed } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, bleed.left * this.dpr, bleed.top * this.dpr);
    ctx.clearRect(-bleed.left, -bleed.top, this.cssW + bleed.left + bleed.right, this.cssH + bleed.top + bleed.bottom);
    const pad = 3;
    const W = this.cssW - pad * 2;
    const H = this.cssH - pad * 2;
    const r = Math.min(18, cell * 0.45);
    ctx.save();
    if (this.bleeds) {
      // full screen: the ground to every edge, no frame
      ctx.fillStyle = pal.ground[this.place];
      ctx.fillRect(-bleed.left, -bleed.top, this.cssW + bleed.left + bleed.right, this.cssH + bleed.top + bleed.bottom);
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
    // the road upright: the picture a quarter turn round, its start at the bottom and the kerb at 0 on the left
    ctx.translate(0, this.cssH); ctx.rotate(-Math.PI / 2);

    const roadH = cell * cfg.width;
    const top = this.roadTop;
    this.drawVerge(top, roadH);

    // the road, its edge lines and its lane marks (one path each, so nothing seams); full screen, from the screen's
    // bottom to its top, under the keys and the bar, and a cell past each so a shake shows no end to it
    const { u0, u1 } = this;
    const runs = this.bleeds ? cell : 0;
    ctx.fillStyle = pal.roads[this.place];
    ctx.fillRect(u0 - runs, top, u1 - u0 + runs * 2, roadH);
    const { road } = this;
    road.u0 = u0 - runs; road.u1 = u1 + runs; road.top = top; road.high = roadH; road.zero = this.sx(0); road.cell = cell;
    drawSurface(ctx, pal, road, this.place);
    ctx.fillStyle = pal.mark;
    const edge = Math.max(2, cell * 0.06);
    ctx.fillRect(u0 - runs, top + edge * 1.2, u1 - u0 + runs * 2, edge);
    ctx.fillRect(u0 - runs, top + roadH - edge * 2.2, u1 - u0 + runs * 2, edge);
    // a dashed line down the middle
    const dash = 1.1; const period = 2.6;
    const first = Math.floor((this.cam - this.at + u0 / cell) / period) - 1;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    for (let k = first; ; k++) {
      const x = this.sx(k * period);
      if (x > u1) break;
      ctx.roundRect(x, top + roadH / 2 - edge / 2, dash * cell, edge, edge / 2);
    }
    ctx.fill();
    ctx.globalAlpha = 1;

    this.drawMark(top, roadH, now);
    this.drawWaiting(top, roadH, now);
    // the finish line, where the road has one
    if (cfg.goal?.kind === 'distance') {
      const fx = this.sx(cfg.goal.cells + PLAYER.len / 2);
      if (fx < u1 + cell && fx > u0 - cell * 2) {
        const rows = Math.round(cfg.width * 2);
        const sq = roadH / rows;
        for (let col = 0; col < 2; col++) for (let row = 0; row < rows; row++) {
          ctx.fillStyle = pal.check[(col + row) % 2]!;
          ctx.fillRect(fx + col * sq, top + row * sq, sq + 0.5, sq + 0.5);
        }
      }
    }

    const way = s.starRoad;
    if (way && this.sx(way.x1) > u0 && this.sx(way.x0) < u1) {
      const line: number[] = [];
      for (let q = way.x0; q <= way.x1; q += 0.75) line.push(this.sx(q), this.sy(starLine(way, q, cfg.width)));
      drawRibbon(ctx, line, cell * 1.15, pal.roadStar, '#ffffff');
    }
    if (other) this.drawOther(other);
    // what the jelly has softened: all the car can come to while it lasts
    const soft = live && powerOn(s, 'jelly') ? s.dist + ((s.power.jelly - s.timeMs) / 1000) * s.speed : -1;
    const wobble = this.reducedMotion ? 0 : now / 1000;
    // what lies on the road, then what drives on it
    for (const r of s.rocks) {
      const x = this.sx(r.x);
      if (r.burst) { drawBlobs(ctx, x, this.sy(r.y), r.r * cell, pal.jelly, this.reducedMotion ? 1 : (s.dist - r.x) / 4, r.id); continue; }
      if (r.x < soft && x > u0 - cell && x < u1 + cell) { drawJellyRock(ctx, x, this.sy(r.y), r.r * cell, pal.jelly, pal.jellyLight, wobble, r.id); continue; }
      if (x > u0 - cell && x < u1 + cell) drawRock(ctx, pal, x + (r.id === this.hitRock ? this.tremble(now) : 0), this.sy(r.y), r.r * cell, r.id);
    }
    this.trail.note(s.tick, s.items);
    for (const it of s.items) this.drawItem(it, now);
    // a sliding opening is drawn where it is at this frame's own moment, between two steps
    const at = flowAt(s, share);
    for (const g of s.gates) {
      if (g.hole !== undefined || g.x < soft) this.drawSoft(g, cfg.width, at, wobble); else this.drawGate(g, cfg.width, at, now);
    }
    this.drawPlayer(s, now, dt);

    // sparks
    for (const p of this.particles) {
      if (!p.on) continue;
      p.life -= dt * 1000;
      if (p.life <= 0) { p.on = false; continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      const keep = Math.pow(p.keep, dt);
      p.vx *= keep; p.vy *= keep;
      const k = p.life / p.max;
      ctx.globalAlpha = Math.min(1, k * 1.6);
      ctx.fillStyle = p.color;
      if (p.paper) {
        // a slip of paper seen now flat, now on its edge
        const w = p.size * cell * 1.5; const h = w * Math.abs(Math.sin(p.life / 110 + p.max));
        ctx.save(); ctx.translate(this.sx(this.cam + p.x), this.sy(p.y)); ctx.rotate(p.life / 260 + p.max); ctx.fillRect(-w / 2, -h / 2, w, Math.max(1, h)); ctx.restore();
        continue;
      }
      ctx.beginPath(); ctx.arc(this.sx(this.cam + p.x), this.sy(p.y), Math.max(1, p.size * cell * (0.5 + k * 0.5)), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // the gathered strawberries' pops, in the box's frame (the road's quarter turn undone), under the numbers
    if (this.pops.active) {
      ctx.save();
      ctx.rotate(Math.PI / 2); ctx.translate(0, -this.cssH);
      this.pops.draw(ctx, now);
      ctx.restore();
    }

    const near = (now - this.nearAt) / 700;
    if (near >= 0 && near < 1) {
      ctx.save();
      ctx.translate(this.sx(this.cam), this.sy(this.across));
      this.level();
      drawPhew(ctx, this.nearSide > 0 ? 0 : Math.PI, PLAYER.wid * cell * 0.5, cell * 0.42, near, this.reducedMotion, this.nearSide > 0 ? -1 : 1, pal.barrierLight, pal.drop, pal.barrierLight);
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

  /** Keeps the least room there was to the gate or the rock beside the car; once it is behind, a close one is a near miss (the rules know nothing of it). */
  private watch(s: GameState, share: number, now: number) {
    const cfg = this.cfg!;
    let beside = '';
    const note = (id: string, left: number, right: number) => {
      beside = id;
      if (this.closeTo !== id) { this.closeTo = id; this.closest = 1; }
      const room = Math.min(left, right);
      if (room < this.closest) { this.closest = room; this.closeSide = left < right ? -1 : 1; }
    };
    const half = PLAYER.wid / 2;
    for (const g of s.gates) {
      if (Math.abs(g.x - s.dist) >= (GATE_LEN + PLAYER.len) / 2) continue;
      const { lo, hi } = g.amp ? openingAt(g, flowAt(s, share), cfg.width) : g;
      // (an opening that begins at the kerb has nothing to miss on that side)
      note(`g${g.id}`, lo > 0.05 ? s.y - half - lo : 9, cfg.width - hi > 0.05 ? hi - s.y - half : 9);
    }
    for (const r of s.rocks) {
      if (Math.abs(r.x - s.dist) >= r.r + PLAYER.len / 2) continue;
      const room = Math.abs(r.y - s.y) - r.r - half;
      note(`r${r.id}`, r.y < s.y ? room : 9, r.y < s.y ? 9 : room);
    }
    if (beside || !this.closeTo) return;
    this.closeTo = '';
    if (this.closest > 0.17 || now - this.nearAt < 1500 || now - this.hurtAt < 600) return;
    this.nearAt = now; this.nearSide = this.closeSide;
    this.onNear?.();
  }

  /** The run ended `at` so far along: in an endless one a friend waits there next time. */
  ended(at: number): void { if (this.cfg?.mode === 'endless' && !turnWatch.on && at >= WAITS_FROM) lastEnd.set(this.cfg.levelId, at); }
  /** True at the step that passes the friend who waits where the last run ended, once. */
  meets(at: number, now: number): boolean {
    if (!this.waits || this.metAt > 0 || at < this.waits) return false;
    this.metAt = now;
    return true;
  }
  /** The friend who waits where the last run ended, in the grass beside the road with a flag. A picture only. */
  private drawWaiting(top: number, roadH: number, now: number) {
    const { ctx, cell, feel } = this;
    const x = this.sx(this.waits);
    if (!this.waits || x < this.u0 - cell || x > this.u1 + cell) return;
    // the place itself, in dots of chalk across the road
    const r = cell * 0.07;
    ctx.save();
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = this.pal.mark;
    ctx.beginPath();
    for (let y = top + r * 3; y < top + roadH - r * 2; y += r * 4.5) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
    ctx.fill();
    ctx.restore();
    // (a phone held upright has no grass wide enough for him)
    const u = Math.min(cell * 0.42, top * 0.32);
    if (u < 11) return;
    feel.now = now; feel.still = this.reducedMotion;
    feel.joy = this.metAt > 0 ? 1 : clamp01(1.4 - Math.abs(this.waits - this.cam) / 5);
    ctx.save();
    ctx.translate(x, top - u * 1.5); ctx.rotate(Math.PI / 2);
    drawFlag(ctx, 3, -u * 0.95, u, u * 2.6, now, this.reducedMotion, -1);
    drawWatcher(ctx, 'ilinca', 0, 0, u, 2, feel, 0.8, 0.3, 'rgba(20, 30, 40, 0.16)');
    ctx.restore();
  }

  /** How far a long run has come: a flag on the ground, and the number painted there, under all that is met. */
  private drawMark(top: number, roadH: number, now: number) {
    const { ctx, cell, marks } = this;
    const from = this.cam - this.at;
    const n = marks.seen(from + this.u0 / cell - 1, from + this.u1 / cell + 1);
    if (!n) return;
    ctx.save();
    ctx.translate(this.sx(n * marks.every), top + roadH / 2); ctx.rotate(Math.PI / 2);
    marks.write(ctx, n, 0, 0, cell * 0.72, this.font, this.pal.mark, 0.6);
    // (as tall as lets the whole cloth be seen in the grass there is)
    const tall = clamp(top * 1.4, cell * 0.5, cell * 0.95);
    const out = roadH / 2 + tall * 0.08;
    drawFlag(ctx, n, -out, 0, tall, now, this.reducedMotion, -1);
    drawFlag(ctx, n, out, 0, tall, now, this.reducedMotion);
    ctx.restore();
  }

  /** The record falls in the middle of a run (kit/run.ts `recordFalls`): a burst of gold about the car. */
  record(_now: number): void { this.burst(this.cam, this.across, this.pal.gold, 28, 6, 0.14); }

  /** The first key (kit/firstKeys.ts): the thruster that turns the car towards the opening, drawn where nothing more is met. */
  first(keys: FirstKeys, s: GameState, now: number) {
    if (!keys.on) return;
    let way: Way | null = null;
    let next: GameState['gates'][number] | null = null;
    for (const g of s.gates) if (!g.passed && (!next || g.x < next.x)) next = g;
    if (next && s.status === 'playing') {
      // (the left thruster turns the car to the right)
      if (s.y < next.lo + PLAYER.wid / 2) way = 'left';
      else if (s.y > next.hi - PLAYER.wid / 2) way = 'right';
    }
    const size = clamp(this.cell * 0.9, 44, 64);
    // (a finger on its side of the road, level with the car so the on-screen key does not hide it; a key behind the car)
    const touch = keys.by === 'touch';
    const beside = way === 'left' ? Math.max(this.cssW * 0.17, this.roadTop - size) : Math.min(this.cssW * 0.83, this.cssW - this.roadTop + size);
    const x = touch ? beside : this.sy(this.across);
    const y = this.cssH - this.sx(this.cam);
    keys.draw(this.ctx, way, x, touch ? y : Math.min(y + this.cell * PLAYER.len / 2 + size * 0.8, this.cssH - size * 0.7), size, now, this.reducedMotion);
  }

  /** The points: beside the car and drifting back down the road and outwards, the right way up (D-170). */
  private drawPopups(now: number) {
    const { ctx, pal, cell } = this;
    const base = Math.max(13, cell * 0.34);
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
      const k = (p.big ? 1.25 : 1) * (still ? 1 : 0.75 + 0.25 * easeOutBack(clamp01(age * 5)));
      // across the screen the number is about this wide: kept inside the board
      const half = base * k * 0.31 * p.text.length;
      const across = clamp(this.sy(this.across) + p.side * ((POP.gap + POP.out * go) * cell + half), half + 4, this.lh - half - 4);
      ctx.globalAlpha = clamp01((1 - age) * 2.4);
      ctx.save();
      ctx.translate(this.sx(this.cam - POP.back - POP.drift * go), across);
      this.level();
      ctx.scale(k, k);
      ctx.strokeText(p.text, 0, 0);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, 0, 0);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  /**
   * The place on both sides of the road (render/scenery.ts), in the box's own frame, the quarter turn undone. Full
   * screen, it goes on to the screen's sides and from its bottom to its top (D-177).
   */
  private drawVerge(top: number, roadH: number) {
    const { ctx, view: v } = this;
    v.x0 = this.v0; v.x1 = this.v1; v.y0 = this.cssH - this.u1; v.y1 = this.cssH - this.u0;
    v.left = top; v.right = top + roadH; v.zero = this.cssH - this.sx(0); v.cell = this.cell;
    ctx.save();
    ctx.rotate(Math.PI / 2); ctx.translate(0, -this.cssH);
    this.side.draw(ctx, this.pal, v, this.place, this.dpr);
    drawLife(ctx, this.pal, v, this.place, this.mood);
    ctx.restore();
  }

  private drawItem(it: Item, now: number) {
    const { ctx, pal, cell } = this;
    const x = this.sx(this.trail.x(it, this.share));
    if (x < this.u0 - cell || x > this.u1 + cell) return;
    const still = this.reducedMotion;
    ctx.save();
    ctx.translate(x, this.sy(this.trail.y(it, this.share)));
    this.level();
    // a gentle bob and sway, the same for every game's things (kit/collectibles.ts, D-179)
    ctx.translate(0, bob(now, it.id, still) * cell * 0.035);
    if (it.kind === 'power') {
      ctx.rotate(sway(now, it.id, still) * 1.3);
      // the sign white in both themes (D-179)
      this.sprites.drawToken(ctx, 0, 0, cell * (it.power === 'jelly' ? 0.37 : 0.33), it.power === 'jelly' ? jellySign : it.power!, pal.power[it.power!], '#ffffff');
    } else if (it.kind === 'star') {
      // painted on the road
      const k = still ? 1 : 1 + Math.sin(now / 260 + it.id * 0.9) * 0.1;
      ctx.fillStyle = pal.goldShade;
      ctx.beginPath(); star(ctx, 0, cell * 0.045, cell * 0.31 * k); ctx.fill();
      ctx.fillStyle = pal.roadStar;
      ctx.beginPath(); star(ctx, 0, 0, cell * 0.29 * k); ctx.fill();
    } else {
      ctx.rotate(sway(now, it.id, still));
      const golden = it.kind === 'golden';
      drawGatherable(ctx, this.sprites, 'berry', golden ? 'golden' : 'plain', 0, 0, cell * (golden ? 0.34 : 0.3), now, it.id, still);
    }
    ctx.restore();
  }

  /** A gate: a striped barrier from each kerb to the opening, with a cone at each end of the opening. */
  private drawGate(g: Gate, width: number, timeMs: number, now: number) {
    const { ctx, pal, cell } = this;
    const { lo, hi } = g.amp ? openingAt(g, timeMs, width) : g;
    const x = this.sx(g.x);
    if (x < this.u0 - cell || x > this.u1 + cell) return;
    const thick = GATE_LEN * cell * 0.62;
    // the lamps on it breathe slowly
    const glow = this.reducedMotion ? 0.6 : 0.5 + 0.5 * Math.sin(now / 480 + g.id);
    // once the car is through, its lamps are green, and the wind of the car swings both arms after it, each about its kerb
    let since = g.passed ? 1e9 : -1;
    if (g.passed) for (const p of this.passed) if (p.x === g.x) since = now - p.at;
    const lamp = since >= 0 ? pal.lampGo : pal.lampWarn;
    const wind = since < 0 || since > 1200 || this.reducedMotion ? 0 : Math.sin(since / 95) * Math.exp(-since / 330) * 0.13;
    const cone = cell * 0.2 * (1 + Math.abs(wind) * 1.6);
    // the arm the car ran into is knocked round about its kerb, and its cone has flown (`drawLoose`)
    const hit = g.id === this.hitGate && !this.reducedMotion ? (this.hitSide < 0 ? 0 : 1) : -1;
    const u = (now - this.crashAt) / 1000;
    for (let side = 0; side < 2; side++) {
      const swing = side === hit ? 0.3 * (1 - Math.exp(-u * 14)) + 0.16 * Math.sin(u * 24) * Math.exp(-u * 5) : wind;
      const from = side ? hi : 0; const long = side ? width - hi : lo;
      const kerb = this.sy(side ? width : 0);
      ctx.save();
      if (swing) { ctx.translate(x, kerb); ctx.rotate(side ? swing : -swing); ctx.translate(-x, -kerb); }
      if (long > 0.05) drawBar(ctx, pal, x, this.sy(from), long * cell, thick, this.sy(0), glow, lamp);
      // (it stands on the barrier's end, not in the opening: what looks free is free)
      if (side !== hit) drawCone(ctx, pal, x, this.sy(side ? hi : lo) + (side ? cone : -cone), cone);
      ctx.restore();
      if (side === hit) {
        const c = loseCone(u, this.hitSide, this.loose);
        // (it stays on the road)
        this.drawLoose(this.sx(g.x) + c.along * cell, this.sy(clamp((side ? hi : lo) + (side ? 0.2 : -0.2) + c.across, 0.25, width - 0.25)), c, () => drawCone(ctx, pal, 0, 0, cone));
      }
    }
  }

  /** A barrier while it is jelly, and with the hole the car left in it. */
  private drawSoft(g: Gate, width: number, timeMs: number, t: number) {
    const { ctx, pal, cell } = this;
    const { lo, hi } = g.amp ? openingAt(g, timeMs, width) : g;
    const x = this.sx(g.x);
    if (x < this.u0 - cell || x > this.u1 + cell) return;
    for (const [a, b] of [[0, lo], [hi, width]] as const) {
      const cut = g.hole ?? -9;
      for (const [y0, y1] of cut > a - 0.6 && cut < b + 0.6 ? [[a, cut - 0.6], [cut + 0.6, b]] as const : [[a, b]] as const) {
        if (y1 > y0) drawJellyBar(ctx, x, this.sy(y0), (y1 - y0) * cell, GATE_LEN * cell * 0.95, pal.jelly, pal.jellyLight, t, g.id);
      }
    }
  }

  /** A shake that dies away, after a crash (CSS px). */
  private tremble(now: number) {
    const u = (now - this.crashAt) / 1000;
    return this.reducedMotion || u > 0.8 ? 0 : Math.sin(u * 50) * Math.exp(-u * 7) * this.cell * 0.09;
  }

  /** Something thrown off in a crash: the higher it is, the nearer to the eye. */
  private drawLoose(x: number, y: number, at: Loose, draw: () => void) {
    const { ctx } = this;
    const near = 1 + at.lift * 0.45;
    ctx.save();
    ctx.translate(x, y); ctx.rotate(at.turn); ctx.scale(near, near);
    draw();
    ctx.restore();
  }

  /**
   * The other child's car, a soft shape under all that is gathered or met, where they are on the same road and turned as
   * they are. The two stay within a length or two of each other (engine, `TOGETHER`), so it is always in the picture.
   */
  private drawOther(g: Ghost) {
    const { ctx, cell } = this;
    const [y, along] = [g.at(1), g.at(0) - BEHIND];
    const mid = this.cfg!.width / 2;
    // (in one place the one would cover the other: there it is drawn a little to the side, towards the road's middle)
    const beside = 0.34 * clamp01(1.8 - Math.abs(along - this.cam)) * clamp01(1.5 - Math.abs(y - this.across) * 1.6) * (this.across > mid ? -1 : 1);
    const L = PLAYER.len * cell; const wid = PLAYER.wid * cell;
    const lean = Math.round(g.at(2) / 0.1);
    ctx.save();
    // (in the box's own frame, the right way up)
    ctx.rotate(Math.PI / 2); ctx.translate(0, -this.cssH);
    g.figure(ctx, this.sy(clamp(y + beside, PLAYER.wid / 2, this.cfg!.width - PLAYER.wid / 2)), this.cssH - this.sx(along), L * 0.66, `car ${lean}`, (c) => { c.rotate(lean * 0.1 - Math.PI / 2); drawOtherCar(c, L, wid); }, 1, this.pal.other);
    ctx.restore();
  }

  private drawPlayer(s: GameState, now: number, dt: number) {
    const { ctx, pal, cell } = this;
    const L = PLAYER.len * cell;
    const wid = PLAYER.wid * cell;
    const still = this.reducedMotion;
    const crashed = s.status === 'lost' && s.cause === 'obstacle';
    // (thrown back from what it ran into, off its wheels for a moment, and spinning out)
    const since = (now - this.crashAt) / 1000;
    const spun = crashed && !still ? spin(since, this.hitSide, this.spun) : null;
    const half = PLAYER.wid / 2;
    const y = spun ? clamp(this.across + spun.across, half, this.cfg!.width - half) : this.across;
    const x = this.sx(this.cam - (spun?.back ?? 0));
    const turn = this.tilt + (spun?.turn ?? 0);
    const hurt = clamp01(1 - (now - this.hurtAt) / 500);
    const bump = still ? 0 : clamp01(1 - (now - this.bumpAt) / 200);
    const live = s.status === 'playing';
    const safe = live && s.timeMs < s.safeUntilMs;

    // a puff behind each thruster that fires; dust off the wheels on the stony road; smoke after a crash
    if (!still && now - this.puffAt > (crashed ? 190 : 55)) {
      this.puffAt = now;
      const sin = Math.sin(this.tilt); const cos = Math.cos(this.tilt);
      const behind = (across: number, back: number, size: number, life: number, color: string, out: number) => this.puff(-back * cos - across * sin, y - back * sin + across * cos, -s.speed * 0.45 - 0.8, out + (this.rand() - 0.5) * 0.7, life, size, color);
      if (live) {
        if (s.left) behind(-0.37, 1.05, 0.075 + this.rand() * 0.05, 320, pal.puff, -0.8);
        if (s.right) behind(0.37, 1.05, 0.075 + this.rand() * 0.05, 320, pal.puff, 0.8);
        if (this.place === 2) behind(this.rand() < 0.5 ? -0.3 : 0.3, 0.6, 0.07 + this.rand() * 0.08, 460, pal.stones.gravel, 0);
      } else if (spun) {
        // (from under its bonnet, wherever that points)
        const nose = PLAYER.len * 0.36;
        this.puff(Math.cos(turn) * nose - spun.back + (this.rand() - 0.5) * 0.2, y + Math.sin(turn) * nose + (this.rand() - 0.5) * 0.2, 0.6, (this.rand() - 0.5) * 0.6, 900, 0.12 + this.rand() * 0.09, pal.rockLight);
      }
    }

    if (spun) {
      const w = loseWheel(since, this.hitSide, this.loose);
      this.drawLoose(this.sx(this.cam + PLAYER.len * 0.27 + w.along), this.sy(clamp(this.across + this.hitSide * half + w.across, 0.2, this.cfg!.width - 0.2)), w, () => drawWheel(ctx, pal, cell * 0.17, w.flat));
    }

    ctx.save();
    ctx.translate(x, this.sy(y));
    ctx.rotate(turn);
    const hop = this.marks.hop(now, still) * (1 + (spun?.lift ?? 0) * 0.16);
    const press = (spun?.press ?? 0) * 0.17;
    ctx.scale(hop * (1 + bump * 0.06 - press), hop * (1 + bump * 0.1 + press * 0.6));
    // its shadow on the road, always to the screen's lower right (further off while it is in the air)
    const up = 1 + (spun?.lift ?? 0) * 2.6;
    ctx.save();
    ctx.rotate(-turn); ctx.translate(-cell * 0.1 * up, cell * 0.09 * up); ctx.rotate(turn);
    ctx.fillStyle = pal.roadShade;
    ctx.beginPath(); ctx.roundRect(-L * 0.5, -wid * 0.44, L, wid * 0.88, wid * 0.32); ctx.fill();
    ctx.restore();
    // (while it cannot be lost after a rescue it is see-through, coming and going softly)
    const seen = safe ? (still ? 0.7 : 0.72 + 0.28 * Math.cos(now / 90)) : 1;
    ctx.globalAlpha = seen;
    this.steer += (((live && s.left ? 1 : 0) - (live && s.right ? 1 : 0)) * 0.38 - this.steer) * Math.min(1, dt * 14);
    const { look } = this;
    look.left = live && s.left; look.right = live && s.right;
    look.flick = still ? 1 : 0.88 + 0.14 * Math.sin(now / 38) + 0.07 * Math.sin(now / 13);
    look.steer = still ? 0 : this.steer; look.lean = still ? 0 : -this.steer * 2.4;
    look.dizzy = crashed; look.glad = s.status === 'won'; look.lost = spun ? this.hitSide : 0;
    drawPlayerCar(ctx, L, wid, pal, crashed || hurt > 0 ? rgb(mixRGB(pal.player, pal.danger, crashed ? 0.12 : hurt * 0.6)) : rgb(pal.player), look, this.ink?.face);
    ctx.globalAlpha = 1;
    if (crashed) {
      // three stars go round over him
      ctx.fillStyle = pal.gold; ctx.strokeStyle = pal.goldShade; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1, cell * 0.035);
      for (let k = 0; k < 3; k++) { const a = (still ? 0 : now / 420) + (k * TAU) / 3; ctx.beginPath(); star(ctx, Math.cos(a) * cell * 0.42, Math.sin(a) * cell * 0.42, cell * 0.13); ctx.stroke(); ctx.fill(); }
    }

    // the power-ups it carries while the run lasts: a ring each, emptying as the time goes
    let ring = Math.max(L, wid) * 0.66;
    for (const p of ['shield', 'magnet', 'slow', 'double'] as const) {
      if (!live || !powerOn(s, p)) continue;
      const left = powerLeft(s, p);
      ctx.lineWidth = Math.max(2.5, cell * 0.07);
      ctx.lineCap = 'round';
      ctx.strokeStyle = pal.power[p];
      ctx.globalAlpha = p === 'shield' ? 0.95 : 0.8;
      // the whole ring faintly, so what is left reads as a share of it; it comes and goes softly as it runs out
      const on = ctx.globalAlpha * (left < 0.2 && !still ? 0.65 + 0.35 * Math.cos(now / 95) : 1);
      ctx.globalAlpha = 0.2;
      ctx.beginPath(); ctx.arc(0, 0, ring, 0, TAU); ctx.stroke();
      ctx.globalAlpha = on;
      ctx.beginPath(); ctx.arc(0, 0, ring, 0, TAU * left); ctx.stroke();
      if (p === 'shield') { ctx.globalAlpha = 0.14; ctx.fillStyle = pal.power.shield; ctx.beginPath(); ctx.arc(0, 0, ring, 0, TAU); ctx.fill(); }
      ring += cell * 0.11;
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
}
