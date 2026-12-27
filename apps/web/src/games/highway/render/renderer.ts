import { mixRGB, rgb } from '../../kit/palette';
import { NO_BLEED, mix, type Bleed, type Pose } from '../../kit/run';
import { turnWatch, type Ghost, type Half } from '../../kit/duel';
import { CollectEffects, CollectibleSprites, bob, collectiblePalette, drawGatherable, sway } from '../../kit/collectibles';
import { BLINK_AT, LENGTH, PLAYER, STEP_MS, powerLeft, powerOn } from '../engine/game';
import type { OwnSign, TokenSign } from '../../kit/token';
import { clamp, clamp01, easeOutBack, TAU, noise } from '../../kit/canvas';
import { drawCarrotTruck, drawOtherCar, drawPlant, drawPlayerCar, drawSurface, drawVehicle, star, type CarLook, type Road } from './actors';
import { HORN, shoved, thrown, type Shunt } from './shunt';
import { ALL_POWERS, type GameConfig, type GameState, type HighwayEvent, type Item, type PowerKind, type Vehicle } from '../engine/types';
import type { Palette } from './palette';
import { Trail } from '../../kit/trail';
import { placeOf, type Place } from '../../kit/place';
import { drawMotorway, drawTown, type View } from './scenery';
import { DAISIES, daisyAt, daisyLane, drawBunting, drawDaisies, newFans } from './verge';
import { drawPhew } from '../../kit/phew';
import { drawWatcher, type Feeling, type Watched } from '../../kit/watchers';
import { gains, type KeyRoom, type KeyZones } from '../../kit/overKeys';
import type { FirstKeys, Way } from '../../kit/firstKeys';
import { Milestones, drawFlag } from '../../kit/milestone';

/**
 * The Highway's picture (Canvas 2D), flat as the cast and the icons are: plain shapes in the theme's colours, no
 * outlines, no shading. The road runs from the bottom of the board to its top at every size (D-156; D-153 turned it
 * upright on tall boards only, and a road lying on its side stayed on wide ones): the car's left is the screen's left,
 * and the lanes are as wide as the board's height allows. Everything is drawn once, for a road lying on its side, in
 * a frame `lw` long and `lh` across; that frame is turned a quarter, and what must stay the right way up (numbers,
 * carrots, the verge's plants) is turned back where it stands. The simulation steps 60 times a second; each frame is
 * drawn a part of a step back along every speed (`alpha`), so the road glides at the display's own rate.
 */

const DT = STEP_MS / 1000;

/** The siren's sign: a beacon on its foot, with three rays. */
const sirenSign: OwnSign = (ctx, r, ink) => {
  ctx.beginPath(); ctx.moveTo(-r * 0.3, r * 0.26); ctx.lineTo(-r * 0.3, 0); ctx.arc(0, 0, r * 0.3, Math.PI, 0); ctx.lineTo(r * 0.3, r * 0.26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = ink;
  ctx.beginPath(); ctx.roundRect(-r * 0.46, r * 0.33, r * 0.92, r * 0.18, r * 0.07); ctx.fill();
  ctx.lineWidth = r * 0.13;
  ctx.beginPath(); for (const a of [-0.9, 0, 0.9]) { ctx.moveTo(Math.sin(a) * r * 0.46, -Math.cos(a) * r * 0.46); ctx.lineTo(Math.sin(a) * r * 0.63, -Math.cos(a) * r * 0.63); } ctx.stroke();
};
/** The sign on a power's token. */
const signOf = (p: PowerKind): TokenSign => (p === 'siren' ? sirenSign : p);
const MAX_PARTICLES = 90;
const MAX_POPUPS = 4;
/**
 * The points for what is gathered (D-170): beside the car and a little behind it, on the side it is not steering to
 * (else the nearer verge), drifting back down the road and outwards, so they never cover the car or the road ahead of
 * it. A run gathered close together is one number that grows (+10, +20 …) rather than a stack, and each is gone soon.
 */
const POP_MS = 650;
const POP_MERGE_MS = 450;
/** Where a number sits from the car's middle, in cells: behind it along the road, clear of its side across, and how far it drifts back and out. */
const POP = { back: 0.15, gap: PLAYER.wid / 2 + 0.12, drift: 0.7, out: 0.22 } as const;
/** The least the board shows along the road, in cells (a taller board shows more), and how far from its bottom the car sits. */
const VIEW = { cells: 9, at: 1.5 } as const;
/** How wide a lane is drawn, in cells: wider than the cars by a good margin (D-154; one cell before, which a car all but filled). The engine's lanes are whole numbers either way. */
const LANE = 1.22;
/** Where two play at once: how far behind its place the other's car is drawn, in cells, and how much of a lane beside one's own in the same lane. */
const OTHER = { behind: 0.6, beside: 0.2 } as const;

/** Where the road lies in its box: a lane's cell, the road's left edge from the box's left, and how many cells from the box's bottom the car sits. */
export interface RoadLayout { cell: number; roadTop: number; at: number }

/**
 * The road in a box of `w` × `h` (the road runs up the box, D-156). A lane is as wide as the box allows: at least the
 * view's cells along the road, and a little grass on each side.
 *
 * `clear` (D-195): the on-screen keys lie over the box's two lower corners. The road then runs between them, so no lane
 * is ever under a key (the corners hold grass alone), and the car sits high enough for its tail to be above the keys'
 * tops, so a thumb on a key is beside nothing that drives. A car that sits higher has less road ahead of it, so the
 * lanes are also no wider than leaves the car the road ahead it always had (the view's cells, less where it sat).
 */
export function roadLayout(lanes: number, w: number, h: number, clear?: KeyZones | null): RoadLayout {
  if (!clear) {
    const cell = Math.max(8, Math.min(h / VIEW.cells, w / (lanes * LANE + 1.1)));
    return { cell, roadTop: (w - cell * LANE * lanes) / 2, at: VIEW.at };
  }
  const free = w - clear.left.w - clear.right.w;
  const keys = Math.max(clear.left.h, clear.right.h);
  // the car's middle from the keys' tops, in cells: half its length and a little air
  const lift = PLAYER.len / 2 + 0.1;
  const cell = Math.max(8, Math.min(h / VIEW.cells, (h - keys) / (VIEW.cells - VIEW.at + lift), w / (lanes * LANE + 1.1), free / (lanes * LANE)));
  return { cell, roadTop: clear.left.w + Math.max(0, (free - cell * LANE * lanes) / 2), at: Math.max(VIEW.at, keys / cell + lift) };
}

/**
 * Whether the keys may lie over this road at this size (kit/overKeys.ts): the road fits between them with lanes as
 * wide as with the keys outside the board (3% at the most narrower) and at least 5% more of it on the screen.
 * On a screen held sideways the lanes are as wide as its height allows either way, so nothing is gained and the keys
 * stay where they were; so do a phone's on the wider roads, which fill its width.
 */
export function roadTakesKeys(lanes: number, room: KeyRoom): boolean {
  const over = roadLayout(lanes, room.w, room.h, room.zones);
  const split = roadLayout(lanes, room.split.w, room.split.h);
  if (over.cell * LANE * lanes > room.w - room.zones.left.w - room.zones.right.w + 0.001) return false;
  return gains([over.cell, split.cell], [over.cell * room.h, split.cell * room.split.h]);
}

interface Particle { on: boolean; x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; paper: boolean; keep: number }
/** A number beside the car: `side` −1 left, 1 right; it moves with the car (its place is kept from the car, not the road). */
interface Popup { on: boolean; side: number; value: number; text: string; color: string; born: number; big: boolean }

/** Where the last endless run of each difficulty ended, as long as the app is open: a friend waits there in the next one. A run shorter than `WAITS_FROM` leaves him where he was. */
const lastEnd = new Map<string, number>();
const WAITS_FROM = 40;

export class HighwayRenderer {
  /** Where the things were at the step before (kit/trail.ts, D-175), and how far between the two steps this frame is. */
  private readonly trail = new Trail();
  private share = 1;
  reducedMotion = false;
  /** One lane's width in CSS pixels. */
  cell = 40;
  private readonly ctx: CanvasRenderingContext2D;
  private pal: Palette;
  private font = 'system-ui, sans-serif';
  private cfg: GameConfig | null = null;
  /** Where the road is (kit/place.ts, D-205): the country, the town or the motorway; and what of it is on screen. */
  private place: Place = 1;
  /** Where the last endless run ended a friend waits in this one (0: nobody), and when he was passed. */
  private waits = 0;
  private metAt = -Infinity;
  private readonly feel: Feeling = { now: 0, still: false, joy: 0, gasp: false };
  /** How far a long run has come (kit/milestone.ts). */
  readonly marks = new Milestones(500);
  private readonly view: View = { x0: 0, x1: 0, y0: 0, y1: 0, left: 0, right: 0, zero: 0, cell: 0 };
  private cssW = 0;
  private cssH = 0;
  /** The road's own frame: how long it is on the screen and how far across, whichever way it lies. */
  private lw = 0;
  private lh = 0;
  /** The road runs bottom to top: always (D-156). */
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
  /** The lower corners the on-screen keys lie over, when they lie over the board (D-195): the road keeps out of them. */
  private clear: KeyZones | null = null;
  private roadTop = 0;
  /** Where two play at once: the child's own colour, down the car's middle (kit/duel.ts, `Half.ink`); and how the other's car leans. */
  stripe: Half['ink'] | null = null;
  private otherTilt = 0;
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
  /** After a crash (shunt.ts): the side the other car is on, whether it was beside or ahead, and how far on it can be shoved. */
  private side: -1 | 1 = 1;
  private sideways = false;
  private roomOn = 0;
  private readonly mine: Shunt = { press: 0, along: 0, across: 0, turn: 0, lift: 0 };
  private readonly other: Shunt = { press: 0, along: 0, across: 0, turn: 0, lift: 0 };
  /** The front wheels' turn, eased towards where the car is going. */
  private steer = 0;
  private readonly look: CarLook = { steer: 0, flap: 0, dizzy: false, glad: false };
  private readonly road: Road = { u0: 0, u1: 0, top: 0, lane: 0, lanes: 0, zero: 0, cell: 1 };
  private puffAt = 0;
  private readonly fans = newFans();
  private readonly mood: Watched = { now: 0, still: false, x: 0, y: 0, cheer: 0, gasp: false, won: false, near: 0 };
  /** The lane the car was last heading for, and when it changed: the friends beside the road hop for it. */
  private lane = -1;
  private steerAt = -1e9;
  /** The chalk daisies driven over (render/verge.ts), and what tells the game's sound of one. */
  private readonly daisies: number[] = [];
  onDaisy: ((i: number) => void) | null = null;
  /** A near miss: a small sign beside the car and a soft sound (`onNear`), worth nothing. The least room there was to the cars beside it, and on which side. */
  onNear: (() => void) | null = null;
  private nearAt = -1e9;
  private nearSide = 1;
  private beside = false;
  private closest = 1;
  private closeSide = 1;
  private seed = 1;
  /** The camera's place along the road at this frame. */
  private cam = 0;
  /** The carrots as the app's stickers, drawn once per size (kit/collectibles.ts, D-179), and their pop when gathered. */
  private readonly sprites: CollectibleSprites;
  private readonly pops: CollectEffects;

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
    this.bumpAt = this.hurtAt = this.crashAt = this.nearAt = this.steerAt = -1e9;
    this.lane = -1;
    this.beside = false;
    this.daisies.length = 0;
    this.tilt = 0;
    this.layout();
  }

  /** The corners the keys lie over (null: the keys are outside the board, or there are none). */
  setClear(clear: KeyZones | null) {
    this.clear = clear;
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
    const l = roadLayout(this.cfg.lanes, this.lh, this.lw, this.clear);
    this.at = l.at;
    this.cell = l.cell;
    this.roadTop = l.roadTop;
  }

  private rand() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0;
    return (this.seed >>> 0) / 4294967296;
  }
  /** A place along the road, on the screen (sparks and numbers keep theirs from the camera: see `burst`). */
  private sx(x: number) { return this.cell * this.at + (x - this.cam) * this.cell; }
  private sy(lane: number) { return this.roadTop + (lane + 0.5) * this.cell * LANE; }
  /** A lane's middle across the road, in CSS pixels from the canvas's left: for a tap, which side of the car? */
  laneAt(lane: number) { return this.sy(lane); }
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
  /** One puff, at (x, y) in cells ahead of the car and across the road. */
  private puff(x: number, y: number, vx: number, vy: number, life: number, size: number, color: string) {
    for (const p of this.particles) {
      if (p.on) continue;
      p.on = true; p.paper = false; p.keep = 0.3; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.max = p.life = life; p.size = size; p.color = color;
      return;
    }
  }
  /** Coloured paper thrown from both sides of the road at the finish. */
  private confetti(lanes: number) {
    const { pal } = this;
    let left = this.reducedMotion ? 12 : 56;
    for (const p of this.particles) {
      if (p.on) continue;
      if (left-- <= 0) return;
      const side = left % 2 ? 1 : -1; const v = 2 + this.rand() * 4;
      p.on = true; p.paper = true; p.keep = 0.2; p.x = 0.2 + this.rand() * 2.2; p.y = side > 0 ? -0.5 : lanes - 0.5; p.vx = (this.rand() - 0.4) * 3.5; p.vy = side * v;
      p.max = p.life = 1200 + this.rand() * 900; p.size = 0.1 + this.rand() * 0.06;
      p.color = [pal.fruit, pal.gold, pal.power.shield, pal.leaf, pal.power.slow][left % 5]!;
    }
  }
  /** A lane asked for past the road's edge (`dir`): the car leans that way and stays; tapped itself (0) it gives a little jump. */
  nudge(dir: number, now: number) { if (dir) this.tilt = dir * 0.16; else this.bumpAt = now; }

  private popup(points: number, color: string, now: number, big: boolean, s: GameState) {
    let slot: Popup | null = null;
    let newest: Popup | null = null;
    for (const p of this.popups) {
      if (!p.on) slot ??= p;
      else if (!newest || p.born > newest.born) newest = p;
    }
    // a carrot soon after another adds to the number already showing, which pops again
    if (newest && now - newest.born < POP_MERGE_MS) {
      newest.value += points; newest.text = `+${newest.value}`; newest.born = now;
      if (big) newest.big = true;
      if (color !== this.pal.text) newest.color = color;
      return;
    }
    slot ??= newest!;
    const mid = (this.cfg!.lanes - 1) / 2;
    // away from where the car is steering; else towards the nearer verge (the left from the middle lane); and the
    // other side where this one has no room for the number between the car and the board's edge
    let side = s.vy > 0.05 ? -1 : s.vy < -0.05 ? 1 : s.y > mid ? 1 : -1;
    const room = side > 0 ? this.lh - this.sy(s.y) : this.sy(s.y);
    if (room < (POP.gap + POP.out + 0.9) * this.cell) side = -side;
    slot.side = side;
    slot.on = true; slot.value = points; slot.text = `+${points}`; slot.color = color; slot.born = now; slot.big = big;
  }

  /** What the simulation reported since the last frame: the sparks, the numbers that rise, the shake. */
  onEvents(events: readonly HighwayEvent[], s: GameState, now: number) {
    const { pal, cell } = this;
    for (const e of events) {
      switch (e.type) {
        case 'carrot':
          this.bumpAt = now;
          // the carrot pops where it was (D-179), kept from the camera as the sparks are; in the box's own frame, the
          // road being drawn a quarter turn round (see `draw`)
          this.pops.spawn(this.sy(e.y), this.cssH - this.sx(e.x), cell * (e.golden ? 0.36 : 0.31), 'carrot', e.golden ? 'golden' : 'plain', now, this.reducedMotion);
          this.popup(e.points, e.multiplier > 1 || e.golden ? pal.goldShade : pal.text, now, e.multiplier > 2 || e.golden, s);
          break;
        case 'power':
          this.bumpAt = now;
          this.burst(e.x, e.y, pal.power[e.power], 14, 3.6, 0.11);
          break;
        case 'shieldBreak':
          this.hurtAt = now;
          if (!this.reducedMotion) this.shake = Math.max(this.shake, cell * 0.2);
          this.burst(e.x, e.y, pal.power.shield, 20, 5, 0.12);
          break;
        case 'crash':
          this.crashAt = now;
          if (!this.reducedMotion) this.shake = Math.max(this.shake, cell * 0.34);
          this.met(s);
          this.burst(e.x, e.y, pal.white, 12, 5.5, 0.12, true);
          this.burst(e.x, e.y, pal.gold, 10, 4, 0.1, true);
          break;
        case 'win':
          this.confetti(this.cfg!.lanes);
          break;
        default:
      }
    }
  }

  /** Where the car it ran into is, and what is free ahead of that one; splinters of its paint fly. */
  private met(s: GameState) {
    const v = s.vehicles.find((c) => c.id === s.crashId);
    if (!v) return;
    const dy = v.y - s.y;
    this.side = dy > 0.02 ? 1 : dy < -0.02 ? -1 : v.id % 2 ? 1 : -1;
    this.sideways = Math.abs(v.x - s.dist) < (v.len + PLAYER.len) / 2 - 0.34;
    this.roomOn = 9;
    for (const c of s.vehicles) if (c.x > v.x && Math.abs(c.y - v.y) < PLAYER.wid) this.roomOn = Math.min(this.roomOn, c.x - v.x - (c.len + v.len) / 2 - 0.1);
    this.roomOn = Math.max(0, this.roomOn);
    this.burst((v.x + s.dist) / 2, (v.y + s.y) / 2, this.pal.paints[v.paint % this.pal.paints.length]!.body, 14, 5, 0.12, true);
  }

  /** Draws the state as it was `1 − alpha` of a step ago. `now` is wall-clock ms. `other`: the child who drives the same road in the other half (kit/duel.ts): how far, in which lane, and which way across. */
  draw(s: GameState, alpha: number, now: number, prev?: Pose, other?: Ghost | null) {
    const { ctx, pal, cell } = this;
    const cfg = this.cfg;
    if (!cfg) return;
    const dt = Math.min(0.05, Math.max(0, (now - this.lastNow) / 1000));
    this.lastNow = now;
    const live = s.status === 'playing';
    const back = live ? (1 - clamp01(alpha)) * DT : 0;
    // the car between where it was a step ago and where it is (kit/run.ts `Pose`): along the road and across it
    const share = live && prev ? clamp01(alpha) : 1;
    this.share = share;
    this.cam = prev ? mix(prev.x, s.dist, share) : s.dist;
    this.across = prev ? mix(prev.y, s.y, share) : s.y;
    const drift = s.speed * cfg.ratio * back;

    if (live) this.watch(s, now);
    const { mood } = this;
    mood.now = now; mood.still = this.reducedMotion; mood.x = this.sy(this.across); mood.y = this.cssH - this.sx(this.cam); mood.near = this.cell * 2.6;
    mood.cheer = clamp01(1 - (now - this.steerAt) / 1000); mood.won = s.status === 'won'; mood.gasp = s.status === 'lost' || now - this.hurtAt < 900;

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
    // an upright road: the same picture a quarter turn round, its start at the bottom and lane 1 at the left
    ctx.translate(0, this.cssH); ctx.rotate(-Math.PI / 2);

    const roadH = cell * LANE * cfg.lanes;
    const top = this.roadTop;
    const v = this.lay(top, roadH);
    this.fans.lay(v, v.zero, cell);
    if (this.place === 1) this.drawVerge(top, roadH); else this.drawPlace(top, roadH);

    // the road, its edge lines and its lane marks (one path each, so nothing seams); full screen, from the screen's
    // bottom to its top, under the keys and the bar, and a cell past each so a shake shows no end to it
    const { u0, u1 } = this;
    const runs = this.bleeds ? cell : 0;
    ctx.fillStyle = pal.roads[this.place];
    ctx.fillRect(u0 - runs, top, u1 - u0 + runs * 2, roadH);
    const { road } = this;
    road.u0 = u0 - runs; road.u1 = u1 + runs; road.top = top; road.lane = cell * LANE; road.lanes = cfg.lanes; road.zero = this.sx(0); road.cell = cell;
    drawSurface(ctx, pal, road, this.place);
    ctx.fillStyle = pal.mark;
    const edge = Math.max(2, cell * 0.06);
    ctx.fillRect(u0 - runs, top + edge * 1.2, u1 - u0 + runs * 2, edge);
    ctx.fillRect(u0 - runs, top + roadH - edge * 2.2, u1 - u0 + runs * 2, edge);
    const dash = 1.1; const period = 2.6;
    const first = Math.floor((this.cam - this.at + u0 / cell) / period) - 1;
    ctx.beginPath();
    for (let l = 1; l < cfg.lanes; l++) {
      const y = top + l * cell * LANE - edge / 2;
      for (let k = first; ; k++) {
        const x = this.sx(k * period);
        if (x > u1) break;
        ctx.roundRect(x, y, dash * cell, edge, edge / 2);
      }
    }
    ctx.fill();

    this.box(() => { drawDaisies(ctx, pal, this.lay(top, roadH), cfg.lanes, this.daisies); if (this.place < 3) this.fans.draw(ctx, mood, pal.roadShade); });
    this.drawMark(top, roadH, now);
    this.drawWaiting(top, roadH, now);
    // the finish line, where the road has one
    if (cfg.goal?.kind === 'distance') {
      const fx = this.sx(cfg.goal.cells + PLAYER.len / 2);
      if (fx < u1 + cell && fx > u0 - cell * 2) {
        const sq = roadH / (cfg.lanes * 2);
        for (let col = 0; col < 2; col++) for (let row = 0; row < cfg.lanes * 2; row++) {
          ctx.fillStyle = pal.check[(col + row) % 2]!;
          ctx.fillRect(fx + col * sq, top + row * sq, sq + 0.5, sq + 0.5);
        }
      }
    }

    if (other) this.box(() => this.drawOther(other, dt));
    // what lies on the road, then what drives on it
    this.trail.note(s.tick, s.items);
    for (const it of s.items) this.drawItem(it, drift, now);
    for (const v of s.vehicles) this.drawTraffic(v, s, drift, now);
    if (s.visit && s.visit.phase !== 'soon') this.drawVisit(s, now);
    if (live && powerOn(s, 'siren')) this.drawSiren(s, now);
    this.drawPlayer(s, now, dt);
    if (live && powerOn(s, 'siren')) this.drawBeacon(now);
    if (this.cam < this.at + 6) this.box(() => drawBunting(ctx, pal, this.lay(top, roadH), now, this.reducedMotion));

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

    // the gathered carrots' pops, in the box's frame (the road's quarter turn undone), under the numbers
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
      drawPhew(ctx, this.nearSide > 0 ? 0 : Math.PI, PLAYER.wid * cell * 0.5, cell * 0.36, near, this.reducedMotion, this.nearSide > 0 ? -1 : 1, pal.white, pal.paints[0]!.body, pal.white);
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

  /** What the picture itself takes note of, and the rules know nothing of: a turn of the wheel, a daisy driven over, and how close the car came to those beside it. */
  private watch(s: GameState, now: number) {
    const cfg = this.cfg!;
    if (this.lane >= 0 && this.lane !== s.lane) this.steerAt = now;
    this.lane = s.lane;
    for (let i = 0; i < DAISIES; i++) {
      if (this.daisies[i] !== undefined || Math.abs(s.dist - daisyAt(i)) > 0.45 || Math.abs(s.y - daisyLane(i, cfg.lanes)) > 0.4) continue;
      this.daisies[i] = now;
      // its petals, in the air behind the car
      for (let k = this.reducedMotion ? 3 : 9; k > 0; k--) this.petal(daisyAt(i) - s.dist, daisyLane(i, cfg.lanes));
      this.onDaisy?.(i);
    }
    let beside = false;
    for (const v of s.vehicles) {
      const along = Math.abs(v.x - s.dist) - (v.len + PLAYER.len) / 2;
      const room = Math.max(along, Math.abs(v.y - s.y) - PLAYER.wid);
      if (along > 0.5 || room > 0.5) continue;
      if (!this.beside) { this.closest = 1; this.beside = true; }
      beside = true;
      if (room < this.closest) { this.closest = room; this.closeSide = v.y > s.y ? 1 : v.y < s.y ? -1 : s.vy > 0 ? -1 : 1; }
    }
    if (beside || !this.beside) return;
    this.beside = false;
    // (a car driven past in the next lane is 0.3 away: only one dodged at the last moment comes under this)
    if (this.closest > 0.17 || now - this.nearAt < 1500 || now - this.hurtAt < 900) return;
    this.nearAt = now; this.nearSide = this.closeSide;
    this.onNear?.();
  }
  private petal(x: number, y: number) {
    for (const p of this.particles) {
      if (p.on) continue;
      p.on = true; p.paper = true; p.keep = 0.12; p.x = x; p.y = y + (this.rand() - 0.5) * 0.4; p.vx = -1.2 - this.rand() * 2.2; p.vy = (this.rand() - 0.5) * 4.4;
      p.max = p.life = 600 + this.rand() * 500; p.size = 0.11; p.color = this.pal.white;
      return;
    }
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

  /** The first key (kit/firstKeys.ts): out of the lane where a car is near, or to a carrot in the next one, drawn behind the player's car, where nothing comes. */
  first(keys: FirstKeys, s: GameState, now: number) {
    if (!keys.on) return;
    const near = (lane: number) => {
      let best = Infinity;
      for (const v of s.vehicles) if (!v.passed && Math.abs(v.y - lane) < 0.85) best = Math.min(best, v.x - s.dist);
      return best;
    };
    let way: Way | null = null;
    const here = near(s.lane);
    if (s.status === 'playing' && here < s.speed * (1 - s.cfg.ratio) * 3.5) {
      const left = s.lane > 0 ? near(s.lane - 1) : 0;
      const right = s.lane < s.cfg.lanes - 1 ? near(s.lane + 1) : 0;
      if (Math.max(left, right) > here + 1) way = left > right ? 'left' : 'right';
    } else if (s.status === 'playing') {
      // nothing in the way: to the carrot that lies in the next lane, when that lane is free
      let far = 6.5;
      for (const it of s.items) {
        const side = Math.round(it.y) - s.lane; const d = it.x - s.dist;
        if (d > 0.5 && d < far && (side === 0 || (Math.abs(side) === 1 && near(s.lane + side) > 4))) { far = d; way = side < 0 ? 'left' : side > 0 ? 'right' : null; }
      }
    }
    const size = clamp(this.cell * 0.9, 44, 64);
    keys.draw(this.ctx, way, this.sy(this.across), Math.min(this.cssH - this.sx(this.cam - PLAYER.len / 2) + size * 0.8, this.cssH - size * 0.7), size, now, this.reducedMotion);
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

  /** The town or the motorway beside the road (render/scenery.ts), in the box's own frame: the quarter turn undone. */
  private drawPlace(top: number, roadH: number) {
    const v = this.lay(top, roadH);
    this.box(() => (this.place === 2 ? drawTown(this.ctx, this.pal, v, this.fans) : drawMotorway(this.ctx, this.pal, v)));
  }
  /** What is on screen, for what is drawn in the box's own frame. */
  private lay(top: number, roadH: number): View {
    const { view: v } = this;
    v.x0 = this.v0; v.x1 = this.v1; v.y0 = this.cssH - this.u1; v.y1 = this.cssH - this.u0;
    v.left = top; v.right = top + roadH; v.zero = this.cssH - this.sx(0); v.cell = this.cell;
    return v;
  }
  /** Draws in the box's own frame, the road's quarter turn undone. */
  private box(draw: () => void) {
    const { ctx } = this;
    ctx.save();
    ctx.rotate(Math.PI / 2); ctx.translate(0, -this.cssH);
    draw();
    ctx.restore();
  }

  /**
   * Grass on both sides: bushes, trees and flowers that stand where their place along the road says (no state). Full
   * screen, they stand on to the screen's sides and from its bottom to its top (D-177).
   */
  private drawVerge(top: number, roadH: number) {
    const { ctx, pal, cell, u0, u1 } = this;
    const step = 1.9;
    const first = Math.floor((this.cam - this.at + u0 / cell) / step) - 2;
    for (let side = 0; side < 2; side++) {
      const room = side ? this.v1 - (top + roadH) : top - this.v0;
      if (room < cell * 0.3) continue;
      const rows = Math.max(1, Math.round(room / (cell * 1.5)));
      for (let row = 0; row < rows; row++) for (let k = first; ; k++) {
        const key = k * 7 + side * 3 + row * 101;
        const px = this.sx(k * step + noise(key) * step * 0.8);
        if (px > u1 + cell) break;
        const kind = noise(key + 1);
        const depth = (row + 0.25 + noise(key + 2) * 0.55) / rows;
        const py = side ? top + roadH + room * depth + cell * 0.1 : top - room * depth - cell * 0.1;
        const size = cell * (0.22 + noise(key + 3) * 0.2);
        // (no tree behind a friend who watches: a green one could not be seen there)
        if (kind < 0.42 && !this.fans.free(py, this.cssH - px, size * 1.6)) continue;
        // each plant is drawn at its own origin, the right way up whichever way the road lies
        ctx.save();
        ctx.translate(px, py);
        this.level();
        drawPlant(ctx, pal, kind, size, key, cell);
        ctx.restore();
      }
    }
  }

  private drawItem(it: Item, drift: number, now: number) {
    const { ctx, pal, cell } = this;
    const x = this.sx(this.trail.x(it, this.share) - drift);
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
      this.sprites.drawToken(ctx, 0, 0, cell * (it.power === 'siren' ? 0.36 : 0.33), signOf(it.power!), pal.power[it.power!], '#ffffff');
    } else {
      ctx.rotate(sway(now, it.id, still));
      const golden = it.kind === 'golden';
      drawGatherable(ctx, this.sprites, 'carrot', golden ? 'golden' : 'plain', 0, 0, cell * (golden ? 0.36 : 0.31), now, it.id, still);
    }
    ctx.restore();
  }

  private drawTraffic(v: Vehicle, s: GameState, drift: number, now: number) {
    const { ctx, pal, cell } = this;
    // (the one it ran into is shoved on, and rocks)
    const since = s.status === 'lost' && v.id === s.crashId ? (now - this.crashAt) / 1000 : -1;
    const hit = since >= 0 && !this.reducedMotion ? shoved(since, this.side, this.sideways, this.roomOn, this.other) : null;
    const x = this.sx(v.x - drift + (hit?.along ?? 0));
    const L = v.len * cell;
    if (x < this.u0 - L || x > this.u1 + L) return;
    const paint = pal.paints[v.paint % pal.paints.length]!;
    const wid = cell * PLAYER.wid;
    ctx.save();
    ctx.translate(x, this.sy(v.y + (hit?.across ?? 0)));
    if (hit) { const near = 1 + hit.lift * 0.12; ctx.rotate(hit.turn); ctx.scale(near, near); }
    else if (v.vy !== 0 && !this.reducedMotion) ctx.rotate(v.vy * 0.1);
    drawVehicle(ctx, L, wid, paint, pal, v.kind, v.id);
    if (since >= 0) this.drawWarned(L, wid, since);
    // a mover's indicator: on from a way off, on the side it is going to
    const lit = this.reducedMotion ? 1 : clamp01(0.5 + 1.1 * Math.sin(now / 75));
    if (v.to >= 0 && v.x - s.dist < BLINK_AT && lit > 0) {
      ctx.globalAlpha = lit;
      const side = v.to > v.y ? 1 : -1;
      ctx.fillStyle = pal.blink;
      const d = wid * 0.13;
      ctx.beginPath();
      ctx.arc(L * 0.4, side * wid * 0.47, d, 0, TAU);
      ctx.moveTo(-L * 0.4 + d, side * wid * 0.47);
      ctx.arc(-L * 0.4, side * wid * 0.47, d, 0, TAU);
      ctx.fill();
      // and an arrow beside it, for the youngest
      ctx.beginPath();
      const ay = side * wid * 0.92;
      ctx.moveTo(-wid * 0.22, ay - side * wid * 0.12); ctx.lineTo(0, ay + side * wid * 0.14); ctx.lineTo(wid * 0.22, ay - side * wid * 0.12);
      ctx.lineWidth = Math.max(2, wid * 0.11);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = pal.blink;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  /** The carrot truck (engine `Visit`): it drives ahead of the player, so its place is the player's own and more. */
  private drawVisit(s: GameState, now: number) {
    const { ctx, cell, pal } = this;
    const v = s.visit!;
    const L = LENGTH.truck * cell;
    const x = this.sx(this.cam + v.ahead);
    if (x > this.u1 + L) return;
    ctx.save();
    ctx.translate(x, this.sy(v.y));
    if (!this.reducedMotion) ctx.rotate(clamp(v.lane - v.y, -1, 1) * 0.1);
    drawCarrotTruck(ctx, L, cell * PLAYER.wid * 1.06, pal, this.reducedMotion ? 0 : now);
    ctx.restore();
  }

  /** The siren's reach: the player's lane ahead lit softly, with arrows to both sides where the cars will go. No flashing. */
  private drawSiren(s: GameState, now: number) {
    const { ctx, cell, pal } = this;
    const fade = clamp01(powerLeft(s, 'siren') * 8);
    const from = this.sx(this.cam + PLAYER.len * 0.6); const y = this.sy(this.across);
    const w = cell * LANE * 0.5;
    ctx.save();
    ctx.fillStyle = ctx.strokeStyle = pal.power.siren;
    ctx.globalAlpha = 0.22 * fade;
    ctx.beginPath(); ctx.moveTo(from, y - w * 0.45); ctx.lineTo(this.u1 + cell, y - w); ctx.lineTo(this.u1 + cell, y + w); ctx.lineTo(from, y + w * 0.45); ctx.fill();
    ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2, cell * 0.07);
    const run = this.reducedMotion ? 0.5 : (now / 900) % 1;
    for (let i = 0; i < 3; i++) {
      const k = (i + run) / 3;
      const x = from + cell * (0.6 + k * 5.4);
      ctx.globalAlpha = 0.85 * fade * Math.sin(k * Math.PI);
      ctx.beginPath();
      for (const side of [-1, 1]) { const t = y + side * w * 0.72; const d = cell * 0.13; ctx.moveTo(x - d, t - side * d); ctx.lineTo(x, t); ctx.lineTo(x + d, t - side * d); }
      ctx.stroke();
    }
    ctx.restore();
  }
  /** The beacon on the car's tail deck, its light going slowly round. */
  private drawBeacon(now: number) {
    const { ctx, cell, pal } = this;
    const r = cell * 0.13;
    const a = this.reducedMotion ? 0 : (now / 1100) * TAU;
    ctx.save();
    ctx.translate(this.sx(this.cam - PLAYER.len * 0.36), this.sy(this.across));
    ctx.fillStyle = pal.power.siren;
    ctx.globalAlpha = 0.3;
    ctx.beginPath(); for (let i = 0; i < 2; i++) { const b = a + i * Math.PI; ctx.moveTo(0, 0); ctx.arc(0, 0, cell * 0.8, b - 0.32, b + 0.32); ctx.closePath(); } ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = pal.wheel; ctx.beginPath(); ctx.arc(0, 0, r * 1.35, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.power.siren; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4, r * 0.38, 0, TAU); ctx.fill();
    ctx.restore();
  }

  /** The other driver after a crash: all four warning lights, on and off together, and two short toots of his horn. */
  private drawWarned(L: number, wid: number, since: number) {
    const { ctx, pal } = this;
    const still = this.reducedMotion;
    if (still || (since > 0.2 && Math.sin((since - 0.2) * 16) > -0.2)) {
      ctx.fillStyle = pal.blink;
      ctx.beginPath();
      for (let a = -1; a <= 1; a += 2) for (let b = -1; b <= 1; b += 2) { ctx.moveTo(a * L * 0.4 + wid * 0.13, b * wid * 0.47); ctx.arc(a * L * 0.4, b * wid * 0.47, wid * 0.13, 0, TAU); }
      ctx.fill();
    }
    if (still) return;
    for (const at of HORN) {
      const k = (since - at) / 0.14;
      if (k < 0 || k > 1) continue;
      ctx.strokeStyle = pal.white; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(2, wid * 0.08);
      ctx.beginPath();
      for (let i = -1; i <= 1; i++) { const a = i * 0.5; const r = L * 0.5 + wid * (0.18 + 0.16 * k); ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r * 0.8); ctx.lineTo(Math.cos(a) * (r + wid * 0.2), Math.sin(a) * (r + wid * 0.2) * 0.8); }
      ctx.stroke();
    }
  }

  /**
   * The other child's car, a soft shape on the road's own side of all that is gathered or met. The two drive side by side the
   * whole round, so it is drawn a little behind: nothing of it is ever ahead of one's own car, where a child looks for what
   * is to be avoided. (In the box's own frame, the right way up.)
   */
  private drawOther(g: Ghost, dt: number) {
    const lane = g.at(1);
    const mid = (this.cfg!.lanes - 1) / 2;
    // (in one's own lane also a little to the side, towards the road's middle)
    const beside = OTHER.beside * clamp01(1.4 - Math.abs(lane - this.across) * 2) * (this.across > mid ? -1 : 1);
    this.otherTilt += (g.at(2) * 0.16 - this.otherTilt) * Math.min(1, dt * 18);
    const lean = this.reducedMotion ? 0 : Math.round(this.otherTilt / 0.04);
    const L = PLAYER.len * this.cell; const wid = PLAYER.wid * this.cell;
    g.figure(this.ctx, this.sy(lane + beside), this.cssH - this.sx(g.at(0) - OTHER.behind), L * 0.62, `car ${lean}`, (c) => { c.rotate(lean * 0.04 - Math.PI / 2); drawOtherCar(c, L, wid); });
  }

  private drawPlayer(s: GameState, now: number, dt: number) {
    const { ctx, pal, cell } = this;
    // (thrown back from the car it ran into)
    const mine = s.status === 'lost' && s.cause === 'traffic' && !this.reducedMotion ? thrown((now - this.crashAt) / 1000, this.side, this.sideways, this.mine) : null;
    const half = PLAYER.wid / 2;
    const y = mine ? clamp(this.across + mine.across, half - 0.5, this.cfg!.lanes - 0.5 - half) : this.across;
    const x = this.sx(this.cam + (mine?.along ?? 0));
    const L = PLAYER.len * cell;
    const wid = PLAYER.wid * cell;
    // the car leans into a lane change and settles
    this.tilt += (s.vy * 0.16 - this.tilt) * Math.min(1, dt * 18);
    const crashed = s.status === 'lost' && s.cause === 'traffic';
    const hurt = clamp01(1 - (now - this.hurtAt) / 500);
    const bump = this.reducedMotion ? 0 : clamp01(1 - (now - this.bumpAt) / 200);
    const still = this.reducedMotion;
    const live = s.status === 'playing';
    const safe = live && s.timeMs < s.safeUntilMs;

    // a puff behind the car now and then, two off its wheels in a lane change; smoke after a crash
    if (!still && now > this.puffAt) {
      const turning = Math.abs(this.tilt) > 0.06;
      this.puffAt = now + (crashed ? 190 : turning ? 45 : 110);
      if (live) this.puff(-PLAYER.len * 0.55, y + (turning ? (this.rand() < 0.5 ? -0.22 : 0.22) : (this.rand() - 0.5) * 0.2), -2.6 - this.rand() * 1.6, (this.rand() - 0.5) * 0.5, 380, turning ? 0.09 : 0.07, pal.puff);
      else if (mine) {
        // (from under its bonnet, wherever that points)
        const nose = PLAYER.len * 0.36; const a = this.tilt + mine.turn;
        this.puff(mine.along + Math.cos(a) * nose + (this.rand() - 0.5) * 0.2, y + Math.sin(a) * nose + (this.rand() - 0.5) * 0.2, 0.6, (this.rand() - 0.5) * 0.6, 900, 0.12 + this.rand() * 0.09, pal.stone);
      }
    }

    const turn = still ? 0 : this.tilt + (mine?.turn ?? 0);
    ctx.save();
    ctx.translate(x, this.sy(y));
    ctx.rotate(turn);
    const hop = this.marks.hop(now, still) * (1 + (mine?.lift ?? 0) * 0.15);
    const press = (mine?.press ?? 0) * 0.17;
    ctx.scale(hop * (1 + bump * 0.06 - press), hop * (1 + bump * 0.1 + press * 0.6));
    // its shadow on the road, always to the screen's lower right (further off while it is in the air)
    const up = 1 + (mine?.lift ?? 0) * 2.4;
    ctx.save();
    ctx.rotate(-turn); ctx.translate(-wid * 0.12 * up, wid * 0.14 * up); ctx.rotate(turn);
    ctx.fillStyle = pal.roadShade;
    ctx.beginPath(); ctx.roundRect(-L / 2, -wid / 2, L, wid, wid * 0.36); ctx.fill();
    ctx.restore();
    // while it cannot be lost after a rescue it is see-through, coming and going softly
    ctx.globalAlpha = safe ? (still ? 0.7 : 0.72 + 0.28 * Math.cos(now / 90)) : 1;
    this.steer += ((live ? clamp(s.vy * 0.4, -0.4, 0.4) : 0) - this.steer) * Math.min(1, dt * 16);
    const { look } = this;
    look.steer = still ? 0 : this.steer;
    look.flap = still || !live ? 0 : Math.sin(now / 95) * 0.07;
    look.dizzy = crashed; look.glad = s.status === 'won';
    drawPlayerCar(ctx, L, wid, pal, crashed || hurt > 0 ? rgb(mixRGB(pal.player, pal.danger, crashed ? 0.12 : hurt * 0.6)) : rgb(pal.player), look, this.stripe?.face);
    ctx.globalAlpha = 1;
    if (crashed) {
      // three stars go round over him
      ctx.fillStyle = pal.gold; ctx.strokeStyle = pal.goldShade; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1, cell * 0.035);
      for (let k = 0; k < 3; k++) { const a = (still ? 0 : now / 420) + (k * TAU) / 3; ctx.beginPath(); star(ctx, Math.cos(a) * cell * 0.4, Math.sin(a) * cell * 0.4, cell * 0.12); ctx.stroke(); ctx.fill(); }
    }

    // the power-ups it carries while the run lasts: a ring each, emptying as the time goes
    let ring = Math.max(L, wid) * 0.62;
    for (const p of ALL_POWERS) {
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
