import type { Ghost } from '../../kit/duel';
import { Particles, ScorePops, Shake, Surface, TAU, clamp, clamp01, disc, easeInOut, easeOutBack, lerp, noise, slab, starPath } from '../../kit/canvas';
import { blinkAt, drawFriend, newFace, type FriendId } from '../../kit/cast';
import { inPlace, placeOf, type Place } from '../../kit/place';
import type { Bleed } from '../../kit/run';
import type { StageRenderer } from '../../kit/session';
import { FIELD, FLOOR_H, HOVER, LEANING, MAGNET, MAX_MULT, STEP_MS, TIMING } from '../engine/game';
import type { FloorKind, GameEvent, GameState } from '../engine/types';
import type { LookId } from '../looks';
import { SKY_STEPS, type Palette, type Tone } from './palette';

/** Who rides the tower up: one of the friends, by the run. Martinel builds, so he stays at its foot. */
const RIDERS: readonly FriendId[] = ['tup', 'oac', 'mimi', 'ilinca', 'nori', 'sori'];
/** The camera's height (in units) at which the sky is night. */
const SKY_UNITS = 22;
/** Where the trees stand, in units from the field's left (most of them beside it, seen on wide screens). */
const TREES = [-7.4, -5.2, -3.3, -1.5, 0.35, 9.65, 11.4, 13.2, 15.3, 17.2] as const;

/** A tree's crown as lobes [x, y, radius] in its own size. */
const CROWN = [[-0.5, 0.16, 0.6], [0.52, 0.2, 0.58], [0, -0.28, 0.76]] as const;
/** What there is to see on the way up, one thing every `SIGHT_STEP` units: by day below, among the stars above. */
const SIGHTS = ['birds', 'kite', 'balloon', 'birds', 'balloon', 'planet', 'comet', 'ringed'] as const;
const SIGHT_STEP = 4.4;
/** The floors that slid off: how long they lean before they go, how fast they fall (units a second squared), how long they are seen. */
const SLIDE = { lean: 330, fall: 15, life: 1700 } as const;
/** The shower of stars: where each star hangs across the field, how far down, and how long they take to come and go. */
const STARS = [[0.7, 1.5], [2.1, 0.7], [3.6, 1.8], [5, 0.9], [6.4, 1.9], [7.9, 0.8], [9.3, 1.6]] as const;
const FEAST_MS = 500;
/** How long the friend takes to float down under a leaf when the floor went from under him. */
const FLOAT_MS = 1250;

/** Two at once: the other child's tower in the free strip left of one's own, this much smaller across: with its plank at the end of its way it is 2 units wide, and the signs that count the floors stand at the other side. */
const MINI = 0.16;
const MINI_X = 1.08;

/**
 * The Tower's picture: the field (10 units wide) centred in the board's box, the sky and the meadow on to the screen's
 * edges, the tower as flat slabs on darker lips. The camera follows the tower up and the backdrop slides by more
 * slowly: hills, treetops, clouds, then dusk and the stars. Everything that moves by the rules is read from the
 * state's step counts, so a paused picture stands still; nothing is made while drawing.
 */
export class StackRenderer implements StageRenderer<Palette> {
  reducedMotion = false;
  /** One of two that play at once: the strip left of the tower is kept free for the other child's. */
  two = false;
  /** A unit's size in pixels, and where the field's left edge, the ground and the tower's top stand in the box. */
  unit = 32;
  private x0 = 0;
  private ground = 0;
  private topLine = 0;
  private look: LookId = 'pine';
  private readonly surface: Surface;
  private font = 'system-ui, sans-serif';
  private tagFont = '';
  private readonly labels: string[] = [];
  private readonly sparks = new Particles(140);
  private readonly pops = new ScorePops(5);
  private readonly shake = new Shake();
  private lastDraw = 0;
  /** The camera's height in units, and whether it jumps to its place (a new run, a new size). */
  private cam = 0;
  private snap = true;
  private rider: FriendId = 'tup';
  private riderX = FIELD.mid;
  private riderH = FLOOR_H;
  private bubble = 0;
  private hopAt = -1e9;
  private cheerAt = -1e9;
  private gaspAt = -1e9;
  private startAt = -1;
  private wonAt = -1e9;
  /** When the shower of stars began, and when its last star was laid. */
  private feastAt = -1e9;
  private feastEnd = -1e9;
  /** When the last plank landed, was cut, or missed (by the clock: the steps stand still once the run is over). */
  private landAt = -1e9;
  private cutAt = -1e9;
  private missAt = -1e9;
  private party = 0;
  /** When the tower's top went over, and where the friend stood on it. */
  private toppleAt = -1e9;
  /** (and how many floors were left under it) */
  private left = 1;
  private fromX = 0;
  private fromH = 0;
  /** Where a plank that fell will thud on the meadow, and when. */
  private thudAt = 0;
  private thudX = 0;
  private readonly riderFace = newFace();
  private readonly bearFace = newFace();

  /** The theme's palette, and the place the run is in: `pal` is the one in the light of the other (D-205). */
  private base: Palette;
  private place: Place = 1;

  constructor(canvas: HTMLCanvasElement, private pal: Palette) {
    this.base = pal;
    this.surface = new Surface(canvas);
  }

  /** The wood the child builds with (looks.ts). */
  setLook(look: LookId): void { this.look = look; }

  setPalette(pal: Palette, font: string): void { this.base = pal; this.pal = inPlace(pal, this.place); this.font = font; this.fonts(); }

  private fonts(): void { this.tagFont = `800 ${Math.round(clamp(this.unit * 0.36, 11, 22))}px ${this.font}`; }

  resize(width: number, height: number, dpr: number, bleed?: Bleed): void {
    const sf = this.surface;
    sf.resize(width, height, dpr, bleed);
    // the field's width fills a phone held upright; a wide or low box shows at least 8.6 units of height
    const u = this.unit = Math.max(8, Math.min(sf.w / FIELD.w, sf.h / 8.6));
    this.x0 = (sf.w - FIELD.w * u) / 2;
    // (a tall box keeps a deeper meadow under the tower: room for a thumb, and for the spirit level)
    this.ground = sf.h - clamp(sf.h * 0.3 - 2.2 * u, 1.25 * u, 3 * u);
    this.topLine = clamp(sf.h * 0.54, 3.3 * u, Math.max(3.3 * u, this.ground - 2.2 * u));
    this.snap = true;
    this.fonts();
  }

  /** Floors of the tower the box shows under the plank being laid, once the camera follows. */
  get floorsInView(): number { return (this.ground - this.topLine) / (FLOOR_H * this.unit); }

  /** A new run: nothing of the last one stays on the picture. */
  reset(): void {
    this.sparks.clear();
    this.pops.clear();
    this.shake.clear();
    this.hopAt = this.cheerAt = this.gaspAt = this.wonAt = this.toppleAt = this.landAt = this.cutAt = this.missAt = this.feastAt = this.feastEnd = -1e9;
    this.startAt = -1;
    this.party = this.thudAt = 0;
    this.snap = true;
    this.bubble = 0;
  }

  private sx(x: number): number { return this.x0 + x * this.unit; }
  /** A height above the ground (units) as a place down the box. */
  private sy(h: number): number { return this.ground - (h - this.cam) * this.unit; }

  /** What a step reported, as sparks, numbers and a shake. */
  onEvents(events: readonly GameEvent[], now: number, s: GameState): void {
    const { unit: u, pal } = this;
    for (const e of events) {
      if (e.type === 'drop') {
        this.hopAt = now;
      } else if (e.type === 'land') {
        const x = this.sx(e.x);
        const y = this.sy((e.floor + 1) * FLOOR_H);
        this.landAt = now;
        const wood = this.tone(e.kind, (e.floor - 1) % 6);
        if (e.cut > 0.02) {
          this.cutAt = now;
          // sawdust where the saw went through
          const at = this.sx(s.cut.x - (s.cut.side * s.cut.w) / 2);
          this.sparks.burst(at, y + u * 0.2, wood.light, 7, u * 4, u * 0.08, { gravity: u * 20, life: 480, square: true, angle: -Math.PI / 2, fan: 1.2 });
        }
        // the thud puffs out dust at both ends; a perfect one light, and more of it (and golden) the longer the row of them
        const n = e.perfect ? 4 + Math.min(MAX_MULT, e.streak) : 3;
        const puff = !e.perfect ? pal.cloud : e.streak >= 3 ? pal.gold.face : pal.white;
        for (const side of [-1, 1]) this.sparks.burst(x + (side * e.w * u) / 2, y + u * 0.45, puff, n, u * (e.perfect ? 4 : 2.2), u * 0.08, { angle: side > 0 ? -0.25 : Math.PI + 0.25, fan: 0.8, gravity: u * 3, life: 420 });
        if (e.perfect) {
          this.cheerAt = now;
          if (e.grew) this.sparks.burst(x, y, pal.gold.face, 8, u * 5, u * 0.09, { life: 520 });
        }
        if (this.feastAt > this.feastEnd && s.feast <= 0) this.feastEnd = now;
        if (e.magnet) this.sparks.burst(x, y - u * 0.4, pal.magnet.face, 12, u * 6, u * 0.1, { life: 620 });
        if (e.star) this.sparks.burst(x, y - u * 0.4, pal.gold.face, 12, u * 6, u * 0.1, { life: 620 });
        if (e.fresh) this.sparks.burst(x, y, pal.fresh.light, 8, u * 4, u * 0.09, { life: 480, square: true });
        if (e.slip) { this.gaspAt = now; this.shake.kick(u * 0.18); }
        this.pops.add(x, y - u * 1.9, e.points, e.perfect || e.star ? pal.popGold : pal.inkText, now, e.streak >= 3 || e.star, u * 2);
      } else if (e.type === 'miss') {
        this.gaspAt = now;
        this.shake.kick(u * 0.2);
        this.missAt = now;
        this.thud(now, e.x, s.floors.length, 22, 0);
      } else if (e.type === 'caught') {
        this.sparks.burst(this.sx(e.x), this.sy(s.floors.length * FLOOR_H), pal.rope, 8, u * 4, u * 0.08, { life: 420 });
      } else if (e.type === 'topple') {
        this.gaspAt = this.toppleAt = now;
        this.left = s.floors.length;
        const last = s.fallen[s.fallen.length - 1]!;
        this.fromX = last.x;
        this.fromH = (s.floors.length + s.fallen.length) * FLOOR_H;
        this.shake.kick(u * 0.22);
        this.thud(now, last.x + e.dir * 3, s.floors.length, SLIDE.fall, SLIDE.lean + 60);
        this.sparks.burst(this.sx(s.floors[s.floors.length - 1]!.x), this.sy(s.floors.length * FLOOR_H), pal.wood.pine.light, 10, u * 4, u * 0.09, { gravity: u * 12, life: 620, square: true });
      } else if (e.type === 'marker') {
        this.sparks.burst(this.sx(FIELD.w - 0.75), this.sy((e.floor + 0.5) * FLOOR_H), pal.gold.face, 6, u * 3, u * 0.07, { life: 420 });
      } else if (e.type === 'feast') {
        this.feastAt = this.cheerAt = now;
      } else if (e.type === 'milestone' || e.type === 'won') {
        this.cheerAt = now;
        if (e.type === 'won') { this.wonAt = now; this.party = 4; } else {
          const y = this.sy(s.floors.length * FLOOR_H) - u * 1.5;
          // (a number of its own, over the drop's)
          this.pops.add(this.sx(FIELD.w / 2), y - u * 2.4, e.bonus, pal.popGold, now, true, 0);
          for (let i = 0; i < 6; i++) this.sparks.burst(this.sx(1.4 + i * 1.44), y, pal.hues[i]!.face, 6, u * 7, u * 0.12, { gravity: u * 14, life: 950, square: true });
        }
      }
    }
  }

  /** A plank fell from `floors` up: dust will rise where and when it comes down on the meadow. */
  private thud(now: number, x: number, floors: number, fall: number, wait: number): void {
    this.thudX = x;
    this.thudAt = now + wait + Math.sqrt((floors * FLOOR_H) / fall) * 1000;
  }

  /** The record falls: a fountain of gold from each lower corner of the board. */
  record(now: number): void {
    const { unit: u, pal } = this;
    this.cheerAt = now;
    for (const side of [-1, 1]) this.sparks.burst(side < 0 ? this.x0 + u * 0.4 : this.x0 + (FIELD.w - 0.4) * u, this.surface.h, pal.gold.face, 16, u * 16, u * 0.12, { gravity: u * 14, angle: -Math.PI / 2 - side * 0.28, fan: 0.26, life: 1300, square: true });
  }

  draw(s: GameState, alpha: number, now: number, other?: Ghost | null): void {
    const place = placeOf(s.cfg);
    if (place !== this.place) { this.place = place; this.pal = inPlace(this.base, place); }
    const { surface: sf, pal } = this;
    const ctx = sf.begin();
    const u = this.unit;
    const still = this.reducedMotion;
    const dt = Math.min(0.05, Math.max(0, (now - this.lastDraw) / 1000));
    this.lastDraw = now;
    if (this.startAt < 0) this.startAt = now;
    this.rider = RIDERS[(s.cfg.seed >>> 0) % RIDERS.length]!;
    this.sparks.reduced = still;
    this.shake.reduced = still;
    this.shake.step(dt);

    // the camera keeps the tower's top at one height of the box; it eases there, or steps under reduced motion
    const n = s.floors.length;
    const aim = Math.max(0, n * FLOOR_H - (this.ground - this.topLine) / u);
    const jump = this.snap || still;
    this.cam = jump ? aim : this.cam + (aim - this.cam) * (1 - Math.exp(-dt * 5));
    const top = s.floors[n - 1]!;
    const follow = jump ? 1 : 1 - Math.exp(-dt * 16);
    this.riderX += (top.x - this.riderX) * follow;
    this.riderH += (n * FLOOR_H - this.riderH) * follow;
    this.bubble += (clamp(s.lean, -1, 1) - this.bubble) * (jump ? 1 : 1 - Math.exp(-dt * 8));
    this.snap = false;

    const skyAt = Math.round(clamp01(this.cam / SKY_UNITS) * SKY_STEPS);
    this.backdrop(ctx, s, now, skyAt);

    ctx.save();
    ctx.translate(this.shake.x, this.shake.y);
    if (other) this.drawOther(ctx, other);
    this.markers(ctx, s);
    this.stars(ctx, now);
    this.lane(ctx, s);
    this.tower(ctx, s, now);
    this.loose(ctx, s, alpha, now);
    this.mover(ctx, s, alpha, now);
    this.riding(ctx, s, now);
    ctx.restore();

    this.windSigns(ctx, s, now);
    if (s.cfg.balance) this.level(ctx, s);
    if (this.thudAt && now >= this.thudAt) {
      this.thudAt = 0;
      this.sparks.burst(this.sx(this.thudX), this.sy(0) + u * 0.25, pal.cloud, 9, u * 2.8, u * 0.13, { angle: -Math.PI / 2, fan: 1.5, gravity: u * 5, life: 520 });
    }
    // the tower is finished: rounds of confetti open over it, one after another
    if (this.party > 0 && now - this.wonAt >= (4 - this.party) * 230) {
      const k = 4 - this.party--;
      const x = this.sx(FIELD.mid + [0, -2.7, 2.7, 0][k]!);
      const y = this.sy(n * FLOOR_H) - u * [2.6, 3.3, 3.6, 4.4][k]!;
      for (let i = 0; i < 4; i++) this.sparks.burst(x, y, pal.hues[(k * 2 + i) % 6]!.face, 7, u * (5 + i), u * 0.12, { gravity: u * 7, life: 900, square: i % 2 === 0 });
    }
    this.sparks.draw(ctx, dt);
    this.pops.draw(ctx, now, clamp(u * 0.52, 14, 28), this.font, pal.popRim, still, this.x0, this.x0 + FIELD.w * u);
  }

  /* ---------------- the sky, the meadow and Martinel ---------------- */

  private backdrop(ctx: CanvasRenderingContext2D, s: GameState, now: number, skyAt: number): void {
    const { surface: sf, pal, unit: u, cam } = this;
    const still = this.reducedMotion;
    sf.fill(pal.sky[skyAt]!);
    const night = clamp01((cam / SKY_UNITS - 0.5) / 0.35);

    // the stars come out with the dusk; the sun stays in its corner until then
    if (night > 0) {
      ctx.fillStyle = pal.star;
      for (let i = 0; i < 28; i++) {
        ctx.globalAlpha = night * (still ? 0.8 : 0.55 + 0.45 * Math.sin(now / 700 + i * 2.1));
        ctx.beginPath();
        ctx.arc(sf.left + noise(i * 3 + 1) * sf.fullW, sf.top + noise(i * 5 + 2) * sf.fullH * 0.9, u * (0.035 + noise(i) * 0.05), 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    if (night < 1) {
      ctx.globalAlpha = 1 - night;
      const r = u * 0.62;
      // (beside the field where the screen is wide; in the other corner from the floors' numbers where it is not)
      const x = this.x0 > u * 2.5 ? Math.min(sf.right - r * 1.9, this.x0 + FIELD.w * u + u * 2.4) : sf.left + r * 2.1 + (this.two ? u * 2 : 0);
      disc(ctx, x, r * 1.7, r * 1.35, pal.sun.light, pal.sun.light, 0);
      disc(ctx, x, r * 1.7, r, pal.sun.face, pal.sun.edge, 0);
      if (pal.dark) {
        // at night it is the moon
        ctx.fillStyle = pal.sun.edge;
        ctx.globalAlpha = 0.35 * (1 - night);
        ctx.beginPath();
        for (const [dx, dy, d] of [[-0.35, -0.3, 0.2], [0.3, 0.1, 0.26], [-0.2, 0.45, 0.14]] as const) { ctx.moveTo(x + (dx + d) * r, r * (1.7 + dy)); ctx.arc(x + dx * r, r * (1.7 + dy), d * r, 0, TAU); }
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // clouds, each at its own height: they pass at a little over half the tower's pace
    const far = cam * 0.6;
    const first = Math.max(0, Math.ceil((far - 7) / 3.1));
    const last = Math.floor((far + (this.ground - sf.top) / u - 3.2) / 3.1);
    ctx.fillStyle = pal.cloud;
    ctx.globalAlpha = 0.92 - night * 0.5;
    for (let k = first; k <= last; k++) {
      const size = u * (0.55 + noise(k + 9) * 0.5);
      const span = sf.fullW + size * 6;
      const drift = still ? 0 : now * 0.0004 * u * (0.4 + noise(k));
      const x = sf.left - size * 3 + ((noise(k * 7 + 3) * span + drift) % span);
      const y = this.ground - (4.2 + k * 3.1 - far) * u;
      ctx.beginPath();
      ctx.arc(x - size * 0.9, y, size * 0.62, 0, TAU);
      ctx.arc(x, y - size * 0.4, size * 0.85, 0, TAU);
      ctx.arc(x + size, y, size * 0.68, 0, TAU);
      ctx.roundRect(x - size * 1.5, y, size * 3.2, size * 0.62, size * 0.31);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    this.sights(ctx, now, far);

    // two rows of hills far off: they sink slowly as the tower rises
    this.ridge(ctx, pal.hillFar, this.ground - u * 1.7 + cam * u * 0.22, u * 0.5, u * 5.2, 0.4);
    this.ridge(ctx, pal.hill, this.ground - u * 0.9 + cam * u * 0.42, u * 0.32, u * 3.4, 2.1);

    const floor = this.sy(0);
    if (floor > sf.bottom + u * 5) return;
    // trees on the meadow, behind the tower
    for (let i = 0; i < TREES.length; i++) {
      const x = this.sx(TREES[i]!);
      if (x < sf.left - u * 2 || x > sf.right + u * 2) continue;
      const tall = u * (2.5 + noise(i + 30) * 1.5);
      const r = u * (0.85 + noise(i + 60) * 0.45);
      ctx.fillStyle = pal.trunk;
      ctx.fillRect(x - u * 0.13, floor - tall, u * 0.26, tall + u * 0.3);
      for (let pass = 0; pass < 3; pass++) {
        // its shade below, its crown, then the lit side up and to the left
        const lift = pass === 0 ? r * 0.15 : pass === 1 ? 0 : -r * 0.13;
        ctx.fillStyle = pass === 0 ? pal.tree.edge : pass === 1 ? pal.tree.face : pal.treeLit;
        ctx.beginPath();
        for (const [dx, dy, d] of CROWN) {
          const q = pass === 2 ? d * 0.72 : d;
          const lx = x + (dx - (pass === 2 ? 0.12 : 0)) * r;
          ctx.moveTo(lx + q * r, floor - tall + dy * r + lift);
          ctx.arc(lx, floor - tall + dy * r + lift, q * r, 0, TAU);
        }
        ctx.fill();
      }
    }
    // the meadow: two rolling bands of grass
    this.ridge(ctx, pal.grassDark, floor - u * 0.1, u * 0.14, u * 2.6, 0);
    this.ridge(ctx, pal.grass, floor + u * 0.34, u * 0.12, u * 3.4, 1);
    this.flowers(ctx, floor + u * 0.62);
    // the planks still to be laid, stacked beside the tower (the first one is wide); where two play at once Martinel stands there
    const lip = Math.max(1.5, u * 0.07);
    const wood = this.look === 'paint' ? pal.wood.pine : pal.wood[this.look];
    for (let i = this.two ? 5 : 0; i < 5; i++) {
      const row = i < 3 ? 0 : 1;
      const col = i < 3 ? i - 1 : i - 3.5;
      slab(ctx, this.sx(8.75) + (col * 0.58 - 0.26) * u, floor - u * (0.3 + row * 0.35), u * 0.52, u * 0.28, u * 0.06, this.look === 'paint' ? pal.hues[i]!.face : wood.face, this.look === 'paint' ? pal.hues[i]!.edge : wood.edge, lip);
    }

    // Martinel at the foot of the tower: he waves as the building starts, then stays below as the camera rises
    const size = u * 0.6;
    const base = s.floors[0]!;
    const bx = this.sx(this.two ? 8.85 : Math.max(-0.4, base.x - base.w / 2 - 1.25));
    const since = now - this.startAt;
    const wave = still || since > 2400 ? 0 : Math.abs(Math.sin(since / 190)) * (1 - since / 2400);
    const f = this.bearFace;
    f.blink = blinkAt(now, 0.8);
    const glad = still || s.status !== 'won' ? 0 : Math.abs(Math.sin(((now - this.wonAt) / 460) * Math.PI));
    const oh = now - this.gaspAt < 900;
    f.mood = oh ? 2 : s.status === 'lost' ? 0.3 : now - this.cheerAt < 900 || s.status === 'won' ? 1 : 0.6;
    f.lookX = clamp((s.mover.x - (this.two ? 9 : 1)) / 6, -1, 1);
    f.lookY = -0.8;
    f.stretch = 1 + wave * 0.08 + glad * 0.08;
    drawFriend(ctx, 'martinel', bx, floor - size - Math.max(wave * 0.35, glad * 0.7) * size, size, f, still ? 0 : now);
  }

  /** Tufts and small flowers in the grass from `from` down to the screen's edge, a path for each colour. */
  private flowers(ctx: CanvasRenderingContext2D, from: number): void {
    const { surface: sf, pal, unit: u } = this;
    const step = u * 0.95;
    const rows = Math.min(8, Math.ceil((sf.bottom - from) / step));
    const cols = Math.ceil(sf.fullW / step);
    const k = u / 40;
    for (let pass = 0; pass < 5; pass++) {
      ctx.fillStyle = pass === 0 ? pal.tuft : pass < 4 ? pal.petals[pass - 1]! : pal.gold.face;
      ctx.beginPath();
      for (let i = 0; i < rows * cols; i++) {
        const pick = noise(i * 3 + 200);
        const kind = pick < 0.44 ? 0 : pick < 0.64 ? 1 + (i % 3) : -1;
        if (kind < 0 || (pass === 4 ? kind < 1 || kind > 2 : kind !== pass)) continue;
        const x = sf.left + ((i % cols) + 0.15 + noise(i + 300) * 0.7) * step;
        const y = from + (Math.floor(i / cols) + 0.15 + noise(i + 400) * 0.7) * step;
        if (kind === 0) {
          for (let b = -1; b <= 1; b++) {
            ctx.moveTo(x + (b * 2.6 - 1.9) * k, y);
            ctx.quadraticCurveTo(x + (b * 3.4 - 1) * k, y - 5 * k, x + b * 6 * k, y - (b ? 8 : 12) * k);
            ctx.quadraticCurveTo(x + (b * 3.4 + 1.8) * k, y - 4 * k, x + (b * 2.6 + 1.9) * k, y);
          }
        } else if (pass === 4) { ctx.moveTo(x + 1.9 * k, y); ctx.arc(x, y, 1.9 * k, 0, TAU); } else {
          for (let q = 0; q < 5; q++) {
            const px = x + Math.cos(q * 1.257) * 3.2 * k;
            const py = y + Math.sin(q * 1.257) * 3.2 * k;
            ctx.moveTo(px + 2.3 * k, py); ctx.arc(px, py, 2.3 * k, 0, TAU);
          }
        }
      }
      ctx.fill();
    }
  }

  /** What passes on the way up, at the clouds' pace and to one side or the other: birds, a kite, a balloon, then the planets. */
  private sights(ctx: CanvasRenderingContext2D, now: number, far: number): void {
    const { surface: sf, pal, unit: u } = this;
    const t = this.reducedMotion ? 0 : now / 1000;
    const first = Math.max(0, Math.floor((far - 8) / SIGHT_STEP));
    const last = Math.floor((far + (this.ground - sf.top) / u - 6.5) / SIGHT_STEP);
    const reach = Math.min(sf.fullW / 2 - u * 1.3, u * 8);
    for (let k = first; k <= last; k++) {
      // (above the last of them the sky's own come round again)
      const what = k < SIGHTS.length ? SIGHTS[k]! : SIGHTS[5 + ((k - 5) % 3)]!;
      const side = k % 2 ? 1 : -1;
      const x = sf.w / 2 + side * reach * (0.74 + noise(k + 77) * 0.26) + Math.sin(t * 0.22 + k * 2) * u * 0.35;
      const y = this.ground - (6.5 + k * SIGHT_STEP - far) * u + Math.sin(t * 0.7 + k) * u * 0.1;
      if (y > this.ground - u * 1.5) continue;
      if (what === 'birds') this.birds(ctx, x, y, t);
      else if (what === 'kite') this.kite(ctx, x, y, t);
      else if (what === 'balloon') this.balloon(ctx, x, y, k);
      else if (what === 'comet') {
        ctx.fillStyle = pal.star;
        ctx.globalAlpha = 0.35;
        ctx.beginPath(); ctx.moveTo(x + u * 0.1, y - u * 0.16); ctx.lineTo(x + u * 1.7, y - u * 0.72); ctx.lineTo(x + u * 0.02, y + u * 0.2); ctx.fill();
        ctx.globalAlpha = 1;
        // (a round head: a star would look like the one a plank carries)
        ctx.beginPath(); ctx.arc(x, y, u * 0.21, 0, TAU); ctx.fill();
      } else {
        // a planet with its bands, one of them in a ring
        const tone = pal.hues[what === 'ringed' ? 1 : 5]!;
        const r = u * 0.48;
        disc(ctx, x, y, r, tone.face, tone.edge, 0);
        ctx.fillStyle = tone.edge;
        ctx.globalAlpha = 0.5;
        ctx.beginPath(); ctx.ellipse(x - r * 0.3, y - r * 0.3, r * 0.22, r * 0.16, 0, 0, TAU); ctx.ellipse(x + r * 0.36, y + r * 0.2, r * 0.26, r * 0.2, 0, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1;
        if (what === 'ringed') {
          ctx.strokeStyle = tone.light;
          ctx.lineWidth = u * 0.11;
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.ellipse(x, y, r * 1.75, r * 0.5, -0.32, Math.PI * -0.08, Math.PI * 1.08); ctx.stroke();
        }
      }
    }
  }

  /** Three birds, their wings beating slowly. */
  private birds(ctx: CanvasRenderingContext2D, x: number, y: number, t: number): void {
    const { pal, unit: u } = this;
    ctx.strokeStyle = pal.dark ? pal.white : pal.grain;
    ctx.lineWidth = Math.max(1.5, u * 0.065);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const bx = x + (i - 1) * u * 0.72;
      const by = y + (i === 1 ? -0.3 : i * 0.08) * u;
      const s = u * (0.3 - i * 0.03);
      const flap = 0.55 + Math.sin(t * 5 + i * 1.7) * 0.3;
      ctx.moveTo(bx - s, by - s * flap * 0.5);
      ctx.quadraticCurveTo(bx - s * 0.45, by - s * flap, bx, by);
      ctx.quadraticCurveTo(bx + s * 0.45, by - s * flap, bx + s, by - s * flap * 0.5);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  /** A kite of two colours with bows down its tail. */
  private kite(ctx: CanvasRenderingContext2D, x: number, y: number, t: number): void {
    const { pal, unit: u } = this;
    const a = pal.hues[0]!;
    const b = pal.hues[2]!;
    const w = u * 0.46;
    const h = u * 0.62;
    ctx.strokeStyle = pal.rope;
    ctx.lineWidth = Math.max(1, u * 0.045);
    ctx.beginPath(); ctx.moveTo(x, y + h);
    ctx.bezierCurveTo(x + u * 0.3 * Math.sin(t * 1.6), y + h + u * 0.4, x - u * 0.4, y + h + u * 0.7, x + u * 0.12 * Math.sin(t * 1.3), y + h + u * 1.2);
    ctx.stroke();
    ctx.fillStyle = a.edge;
    ctx.beginPath(); ctx.moveTo(x, y - h * 0.8 + u * 0.07); ctx.lineTo(x + w, y + u * 0.07); ctx.lineTo(x, y + h + u * 0.07); ctx.lineTo(x - w, y + u * 0.07); ctx.fill();
    ctx.fillStyle = a.face;
    ctx.beginPath(); ctx.moveTo(x, y - h * 0.8); ctx.lineTo(x + w, y); ctx.lineTo(x, y + h); ctx.lineTo(x - w, y); ctx.fill();
    ctx.fillStyle = b.face;
    ctx.beginPath(); ctx.moveTo(x, y - h * 0.8); ctx.lineTo(x + w, y); ctx.lineTo(x, y); ctx.moveTo(x, y); ctx.lineTo(x, y + h); ctx.lineTo(x - w, y); ctx.fill();
    ctx.fillStyle = pal.hues[4]!.face;
    ctx.beginPath();
    for (let i = 0; i < 2; i++) {
      const by = y + h + u * (0.42 + i * 0.42);
      const bx = x + (i ? -0.06 : 0) * u;
      ctx.moveTo(bx, by); ctx.lineTo(bx - u * 0.15, by - u * 0.09); ctx.lineTo(bx - u * 0.15, by + u * 0.09);
      ctx.moveTo(bx, by); ctx.lineTo(bx + u * 0.15, by - u * 0.09); ctx.lineTo(bx + u * 0.15, by + u * 0.09);
    }
    ctx.fill();
  }

  /** A hot-air balloon in gores of two colours, its basket under it. */
  private balloon(ctx: CanvasRenderingContext2D, x: number, y: number, k: number): void {
    const { pal, unit: u } = this;
    const a = pal.hues[k % 4 === 0 ? 5 : 1]!;
    const b = pal.hues[k % 4 === 0 ? 2 : 4]!;
    const r = u * 0.78;
    const gore = (w: number, color: string, dy = 0) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.34, y + r * 1.12 + dy);
      ctx.bezierCurveTo(x - w * 0.62, y + r * 0.7 + dy, x - w * 1.04, y + r * 0.42 + dy, x - w, y - r * 0.08 + dy);
      ctx.bezierCurveTo(x - w * 0.98, y - r * 1.32 + dy, x + w * 0.98, y - r * 1.32 + dy, x + w, y - r * 0.08 + dy);
      ctx.bezierCurveTo(x + w * 1.04, y + r * 0.42 + dy, x + w * 0.62, y + r * 0.7 + dy, x + w * 0.34, y + r * 1.12 + dy);
      ctx.fill();
    };
    ctx.strokeStyle = pal.rope;
    ctx.lineWidth = Math.max(1, u * 0.04);
    ctx.beginPath(); ctx.moveTo(x - r * 0.3, y + r * 1.1); ctx.lineTo(x - r * 0.2, y + r * 1.5); ctx.moveTo(x + r * 0.3, y + r * 1.1); ctx.lineTo(x + r * 0.2, y + r * 1.5); ctx.stroke();
    slab(ctx, x - r * 0.26, y + r * 1.44, r * 0.52, r * 0.32, r * 0.08, pal.level.face, pal.level.edge, Math.max(1.5, u * 0.05));
    gore(r, a.edge, u * 0.06);
    gore(r, a.face);
    gore(r * 0.62, b.face);
    gore(r * 0.24, a.face);
    ctx.fillStyle = pal.white;
    ctx.globalAlpha = 0.4;
    ctx.beginPath(); ctx.ellipse(x - r * 0.52, y - r * 0.44, r * 0.1, r * 0.26, 0.5, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }

  /** A rolling band from a crest down to the screen's bottom. */
  private ridge(ctx: CanvasRenderingContext2D, color: string, y: number, rise: number, run: number, turn: number): void {
    const sf = this.surface;
    if (y - rise > sf.bottom) return;
    const step = this.unit;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(sf.left, sf.bottom);
    for (let x = sf.left; x <= sf.right + step; x += step) ctx.lineTo(x, y + Math.sin((x - this.x0) / run + turn) * rise);
    ctx.lineTo(sf.right, sf.bottom);
    ctx.fill();
  }

  /** A sign every five floors: a dotted line across the field and the floor's number at its right. */
  private markers(ctx: CanvasRenderingContext2D, s: GameState): void {
    const { surface: sf, pal, unit: u } = this;
    const lowest = Math.max(1, Math.ceil((this.cam / FLOOR_H - 1) / 5));
    const highest = Math.floor((this.cam + (this.ground - sf.top) / u) / FLOOR_H / 5);
    if (highest < lowest) return;
    ctx.font = this.tagFont;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(1.5, u * 0.05);
    ctx.lineCap = 'round';
    const tw = u * 0.95;
    const th = u * 0.56;
    const gust = s.wind.dir < 0 && (s.wind.warn > 0 || s.wind.blow > 0) ? this.windY(s) : -1;
    for (let k = lowest; k <= highest; k++) {
      const y = this.sy((k * 5 + 0.5) * FLOOR_H);
      // (the arrow of a gust from the right stands here: the number under it waits)
      if (gust > 0 && Math.abs(y - gust) < u) continue;
      const x = this.sx(FIELD.w - 0.75);
      ctx.strokeStyle = pal.tag;
      ctx.globalAlpha = 0.55;
      ctx.setLineDash([u * 0.02, u * 0.24]);
      ctx.beginPath(); ctx.moveTo(this.sx(0.3), y); ctx.lineTo(x - tw / 2, y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      slab(ctx, x - tw / 2, y - th / 2, tw, th, th / 2, pal.tag, pal.frame, Math.max(1.5, u * 0.05));
      ctx.fillStyle = pal.inkText;
      ctx.fillText(this.labels[k] ??= String(k * 5), x, y + 1);
    }
  }

  /**
   * Two at once: how high the other child has come, and what they do there. A small tower's top at the side of the field, at
   * its true height, with their plank sliding over it as it does now: too small and too far aside to be a plank to land on.
   * One that is out of the picture waits at its edge, with a mark that points to it.
   */
  private drawOther(ctx: CanvasRenderingContext2D, g: Ghost): void {
    const { surface: sf, unit: u } = this;
    const k = u * MINI;
    const h = u * 0.2;
    const x = this.sx(MINI_X);
    const at = this.sy(g.at(0) * FLOOR_H);
    const y = clamp(at, u * 1.5, sf.h - u * 1.7);
    if (Math.abs(at - y) > u * 0.3) g.mark(ctx, x, at < y ? y - u * 1.05 : y + u * 1.05, at < y ? -Math.PI / 2 : Math.PI / 2);
    const [, , wide, top, topWide, shown, fallen] = g.now;
    // (both are painted once for each half unit of their width)
    const row = (n: number) => Math.max(1, Math.round(n * 2)) / 2;
    const slat = (c: CanvasRenderingContext2D, w: number, down: number) => { c.beginPath(); c.roundRect((-w * k) / 2, down, w * k, h, h * 0.3); c.fill(); };
    const reach = 3.6 * k;
    // (by day white with a line of their colour: one filled with it, blue above all, is lost on the pale sky)
    const white = this.pal.dark ? 0 : 0.5;
    const floors = row(topWide!);
    g.figure(ctx, x + (top! - FIELD.mid) * k, y, reach, `tower ${floors}`, (c) => { for (let i = 0; i < 3; i++) slat(c, floors + i * 0.5, i * h * 1.3); }, 1, white);
    if (!shown) return;
    const plank = row(wide!);
    g.figure(ctx, x + (g.at(1) - FIELD.mid) * k, y - h * (3.1 - 1.8 * fallen!), reach, `slat ${plank}`, (c) => slat(c, plank, 0), 1, white);
  }

  /* ---------------- the tower ---------------- */

  private tone(kind: FloorKind, hue: number): Tone {
    const pal = this.pal;
    if (kind === 'log') return pal.log;
    if (kind === 'gift') return pal.gift;
    if (kind === 'base') return pal.base;
    if (kind === 'fresh') return pal.fresh;
    return this.look === 'paint' ? pal.hues[hue % 6]! : pal.wood[this.look];
  }

  /** One plank: its face's top left corner is at (cx - w/2, y); the lip shows under it. */
  private plank(ctx: CanvasRenderingContext2D, kind: FloorKind, hue: number, cx: number, y: number, w: number, n: number, dip = 0): void {
    const { pal, unit: u } = this;
    const lip = Math.max(2, u * 0.14);
    const h = FLOOR_H * u - lip;
    const x = cx - w / 2;
    const t = this.tone(kind, hue);
    const top = y + dip;
    slab(ctx, x, top, w, h, kind === 'log' ? h / 2 : Math.min(u * 0.11, w / 2), t.face, t.edge, lip - dip);
    if (w < u * 0.7) return;
    if (kind === 'log') {
      // the pale sawn ends and two rings of bark
      ctx.fillStyle = pal.logEnd;
      ctx.beginPath();
      ctx.arc(x + h / 2, top + h / 2, h * 0.3, 0, TAU);
      ctx.moveTo(x + w - h / 2 + h * 0.3, top + h / 2);
      ctx.arc(x + w - h / 2, top + h / 2, h * 0.3, 0, TAU);
      ctx.fill();
      ctx.fillStyle = t.edge;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(x + w * 0.3, top, Math.max(2, u * 0.07), h);
      ctx.fillRect(x + w * 0.7, top, Math.max(2, u * 0.07), h);
      ctx.globalAlpha = 1;
      return;
    }
    if (kind === 'gift') {
      ctx.fillStyle = pal.ribbon;
      ctx.fillRect(cx - u * 0.16, top, u * 0.32, h);
      return;
    }
    if (kind === 'base') {
      ctx.fillStyle = t.edge;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) { const px = x + w * (0.14 + i * 0.24); ctx.moveTo(px + h * 0.11, top + h * 0.5); ctx.arc(px, top + h * (i % 2 ? 0.36 : 0.62), h * 0.11, 0, TAU); }
      ctx.fill();
      ctx.globalAlpha = 1;
      return;
    }
    // the grain: two or three short strokes, each plank's its own
    const look = this.look;
    ctx.strokeStyle = look === 'gold' || look === 'paint' ? t.light : pal.grain;
    ctx.globalAlpha = look === 'gold' || look === 'paint' ? 0.7 : look === 'birch' ? 0.5 : 0.24;
    ctx.lineWidth = Math.max(1, u * 0.035);
    ctx.lineCap = 'round';
    ctx.beginPath();
    const strokes = w > u * 2 ? 3 : 2;
    for (let j = 0; j < strokes; j++) {
      const from = x + w * (0.1 + noise(n * 7 + j) * 0.42);
      const len = look === 'birch' ? Math.min(u * 0.22, w * 0.2) : w * (0.16 + noise(n * 11 + j) * 0.26);
      const gy = top + h * (0.26 + j * 0.25);
      ctx.moveTo(from, gy); ctx.lineTo(from + len, gy);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    // a nail at each end
    const inset = Math.min(u * 0.24, w * 0.14);
    ctx.fillStyle = t.edge;
    ctx.beginPath();
    ctx.arc(x + inset, top + h / 2, h * 0.1, 0, TAU);
    ctx.moveTo(x + w - inset + h * 0.1, top + h / 2);
    ctx.arc(x + w - inset, top + h / 2, h * 0.1, 0, TAU);
    ctx.fill();
    if (look === 'birch' && n % 3 === 0) {
      // a sprig of leaves left on the birch
      ctx.fillStyle = pal.leaf;
      ctx.beginPath();
      ctx.ellipse(x + inset * 1.6, top - h * 0.08, h * 0.3, h * 0.14, -0.6, 0, TAU);
      ctx.ellipse(x + inset * 2.5, top - h * 0.02, h * 0.26, h * 0.12, 0.5, 0, TAU);
      ctx.fill();
    }
  }

  private tower(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    const { surface: sf, pal, unit: u } = this;
    const still = this.reducedMotion;
    const floors = s.floors;
    const n = floors.length;
    // what stands above the last braced platform sways a little, as far as the tower leans
    let anchor = n - 1;
    while (anchor > 0 && !floors[anchor]!.anchor) anchor--;
    const sway = still ? 0 : u * 0.014 * s.lean * Math.sin(now / 620);
    const lip = Math.max(2, u * 0.14);
    const h = FLOOR_H * u - lip;
    const hit = now - this.landAt;
    const run = s.streak >= 2 ? Math.min(s.streak, 8) : 0;
    const from = Math.max(0, Math.floor(this.cam / FLOOR_H - (sf.bottom - this.ground) / (FLOOR_H * u)) - 1);
    for (let i = from; i < n; i++) {
      const f = floors[i]!;
      const y = this.sy((i + 1) * FLOOR_H);
      const cx = this.sx(f.x) + (i > anchor ? (i - anchor) * sway : 0);
      const w = f.w * u;
      const since = i === n - 1 ? hit : (s.step - f.at) * STEP_MS;
      if (f.anchor && i > 0) {
        // a platform's braces, where it reaches past the plank under it
        const under = floors[i - 1]!;
        const ul = this.sx(under.x - under.w / 2);
        const ur = this.sx(under.x + under.w / 2);
        ctx.fillStyle = this.tone(f.kind, f.hue).edge;
        ctx.beginPath();
        if (cx - w / 2 < ul - u * 0.3) { ctx.moveTo(ul, y + h * 0.9); ctx.lineTo(ul - Math.min(u * 0.8, ul - cx + w / 2), y + h * 0.9); ctx.lineTo(ul, y + h + lip + u * 0.5); ctx.closePath(); }
        if (cx + w / 2 > ur + u * 0.3) { ctx.moveTo(ur, y + h * 0.9); ctx.lineTo(ur + Math.min(u * 0.8, cx + w / 2 - ur), y + h * 0.9); ctx.lineTo(ur, y + h + lip + u * 0.5); ctx.closePath(); }
        ctx.fill();
      }
      // the thud runs down the tower: each floor gives a little after the one above it, and comes back
      const beat = (hit - (n - 1 - i) * 26) / 170;
      const dip = still || beat < 0 || beat > 1 ? 0 : lip * 0.75 * Math.sin((1 - beat) * Math.PI * 0.5) * (1 - beat) * Math.max(0.15, 1 - (n - 1 - i) * 0.14);
      // (the plank just laid is flattened a hair as it lands)
      const flat = i === n - 1 ? dip * 0.5 : 0;
      this.plank(ctx, f.kind, f.hue, cx, y, w + flat, i, dip);
      if (i >= n - run && s.status !== 'lost') {
        // the row of perfect floors is edged in gold, brighter with each one laid
        ctx.strokeStyle = pal.gold.face;
        ctx.globalAlpha = Math.min(1, 0.35 + run * 0.13) * (still ? 1 : 0.8 + 0.2 * Math.sin(now / 260 - i * 0.9));
        ctx.lineWidth = Math.max(2, u * 0.075);
        ctx.beginPath(); ctx.roundRect(cx - w / 2, y + dip, w, h, f.kind === 'log' ? h / 2 : Math.min(u * 0.11, w / 2)); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (f.star && w > u * 0.7) {
        ctx.fillStyle = pal.gold.face;
        ctx.beginPath(); starPath(ctx, cx, y + dip + h / 2, h * 0.36); ctx.fill();
      }
      if (f.perfect && since < 420) {
        // a perfect drop: the plank flashes white and a rim rings out from it
        const k = since / 420;
        const grow = still ? 0 : k * u * (0.3 + 0.1 * Math.min(MAX_MULT, s.streak));
        if (since < 150) {
          ctx.fillStyle = pal.white;
          ctx.globalAlpha = 0.55 * (1 - since / 150);
          ctx.beginPath(); ctx.roundRect(cx - w / 2, y, w, h, u * 0.11); ctx.fill();
        }
        ctx.strokeStyle = i === n - 1 && s.streak >= 3 ? pal.gold.face : pal.white;
        ctx.globalAlpha = 0.9 * (1 - k);
        ctx.lineWidth = Math.max(2, u * 0.08);
        ctx.beginPath(); ctx.roundRect(cx - w / 2 - grow, y - grow, w + grow * 2, h + lip + grow * 2, u * 0.11 + grow); ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
  }

  /** What has come loose: the piece the saw took, a plank that missed, the floors that slid off. */
  private loose(ctx: CanvasRenderingContext2D, s: GameState, alpha: number, now: number): void {
    const u = this.unit;
    const still = this.reducedMotion;
    const lip = Math.max(2, u * 0.14);
    const h = FLOOR_H * u - lip;

    // the offcut tumbles off the tower's side and drops on the meadow
    const c = s.cut;
    const ct = now - this.cutAt;
    if (ct >= 0 && ct < 800) this.tumble(ctx, 'plain', c.hue, c.floor, c.x, (c.floor + 0.5) * FLOOR_H, c.w, c.side, ct / 1000, 16, 2.2, 1, (800 - ct) / 250);

    // a plank that missed falls past the tower and lies in the grass; one the rope caught swings back up
    const m = s.missed;
    const mt = now - this.missAt;
    if (mt >= 0 && mt < 1000) this.tumble(ctx, m.kind, s.floors.length % 6, s.floors.length, m.x, (s.floors.length + 0.5) * FLOOR_H, m.w, m.side, mt / 1000, 22, 1.5, 1, (1000 - mt) / 300);
    const me = s.step - m.at + alpha;
    if (s.phase === 'miss' && me >= 0 && m.caught) {
      const landY = this.sy((s.floors.length + 1) * FLOOR_H);
      const x = this.sx(m.x);
      ctx.save();
      const k = clamp01(me / TIMING.caught);
      const y = landY + (still ? 0 : Math.sin(k * Math.PI) * u * 0.7) - k * HOVER * u;
      this.ropes(ctx, x, y, m.w * u);
      ctx.translate(x, y + h / 2);
      if (!still) ctx.rotate(Math.sin(k * Math.PI * 3) * 0.08 * (1 - k));
      this.plank(ctx, m.kind, s.floors.length % 6, 0, -h / 2, m.w * u, s.floors.length);
      ctx.restore();
    }
    this.slid(ctx, s, now);
  }

  /**
   * A piece of wood `t` seconds after it came loose at (`x`, `h` above the ground): it falls to `dir`'s side at `fall`
   * units a second squared, turns over so that it comes down flat, hops once and lies there. Reduced motion fades it in place.
   */
  private tumble(ctx: CanvasRenderingContext2D, kind: FloorKind, hue: number, n: number, x: number, h: number, w: number, dir: number, t: number, fall: number, drift: number, turns: number, alpha: number, rest = FLOOR_H * 0.2, from = 0): void {
    const u = this.unit;
    const still = this.reducedMotion;
    const down = Math.sqrt(Math.max(0.02, (h - rest) / fall));
    const k = still ? 0 : Math.min(1, t / down);
    const after = still ? 0 : t - down;
    const hop = after > 0 && after < 0.24 ? Math.sin((after / 0.24) * Math.PI) * 0.2 : 0;
    ctx.save();
    ctx.globalAlpha = clamp01(alpha);
    ctx.translate(this.sx(x + (still ? 0 : dir * drift * (k * down + Math.max(0, after) * 0.35))), this.sy(h - (still ? 0 : fall * Math.min(t, down) ** 2) + hop));
    ctx.rotate(from + (dir * Math.PI * turns - from) * k * (0.35 + 0.65 * k));
    this.plank(ctx, kind, hue, 0, (Math.max(2, u * 0.14) - FLOOR_H * u) / 2, w * u, n);
    ctx.restore();
  }

  /** The floors that slid off: they lean over together about the edge that gave way, go over it one by one and land flat on the meadow. */
  private slid(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    const u = this.unit;
    const age = now - this.toppleAt;
    if (age < 0 || age >= SLIDE.life || !s.fallen.length) return;
    const base = this.left;
    const under = s.floors[base - 1] ?? s.floors[0]!;
    const dir = s.fallenDir;
    if (this.reducedMotion) {
      ctx.globalAlpha = clamp01(1 - age / 700);
      for (let i = 0; i < s.fallen.length; i++) { const f = s.fallen[i]!; this.plank(ctx, f.kind, f.hue, this.sx(f.x), this.sy((base + i + 1) * FLOOR_H), f.w * u, base + i); }
      ctx.globalAlpha = 1;
      return;
    }
    const lean = dir * 0.2 * Math.pow(clamp01(age / SLIDE.lean), 2);
    const px = under.x + (dir * under.w) / 2;
    const ph = base * FLOOR_H;
    const cos = Math.cos(lean);
    const sin = Math.sin(lean);
    for (let i = 0; i < s.fallen.length; i++) {
      const f = s.fallen[i]!;
      // where the lean carries it: a turn about the edge
      const dx = f.x - px;
      const dh = (i + 0.5) * FLOOR_H;
      const x0 = px + dx * cos + dh * sin;
      const h0 = ph + dh * cos - dx * sin;
      const t = Math.max(0, (age - SLIDE.lean - (s.fallen.length - 1 - i) * 28) / 1000);
      this.tumble(ctx, f.kind, f.hue, base + i, x0, h0, f.w, dir, t, SLIDE.fall, 3.6 + (i % 4) * 0.9, 1, (SLIDE.life - age) / 350, FLOOR_H * (0.3 + (i % 3) * 0.55), lean);
    }
  }

  /** The shower of stars: paper stars let down on threads from above, for as long as its planks come. */
  private stars(ctx: CanvasRenderingContext2D, now: number): void {
    const going = this.feastEnd > this.feastAt ? (now - this.feastEnd) / FEAST_MS : 0;
    const k = Math.min(clamp01((now - this.feastAt) / FEAST_MS), 1 - clamp01(going));
    if (this.feastAt < 0 || k <= 0) return;
    const { unit: u, pal } = this;
    const still = this.reducedMotion;
    const top = this.surface.top;
    ctx.globalAlpha = still ? k : 1;
    STARS.forEach(([x, down], i) => {
      const long = (still ? 1 : easeOutBack(k)) * (down * u - top) - (1 - k) * u;
      const swing = still ? 0 : Math.sin(now / 700 + i * 1.7) * u * 0.12;
      const px = this.sx(x) + swing;
      const py = top + long;
      ctx.strokeStyle = pal.rope;
      ctx.lineWidth = Math.max(1, u * 0.03);
      ctx.beginPath(); ctx.moveTo(this.sx(x), top); ctx.lineTo(px, py); ctx.stroke();
      const r = u * (i % 2 ? 0.26 : 0.34);
      const turn = swing / u;
      ctx.fillStyle = pal.gold.edge;
      ctx.beginPath(); starPath(ctx, px, py + Math.max(1.5, u * 0.05), r, turn); ctx.fill();
      ctx.fillStyle = pal.gold.face;
      ctx.beginPath(); starPath(ctx, px, py, r, turn); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  /** While the horseshoe draws: the lane over the tower in which a plank let go comes to the middle. */
  private lane(ctx: CanvasRenderingContext2D, s: GameState): void {
    if (s.pull <= 0 || s.mover.kind === 'log' || (s.phase !== 'moving' && s.phase !== 'falling')) return;
    const { unit: u, pal } = this;
    const top = s.floors[s.floors.length - 1]!;
    const y1 = this.sy(s.floors.length * FLOOR_H);
    const y0 = y1 - (FLOOR_H + HOVER + 0.5) * u;
    const w = MAGNET.reach * u;
    const x = this.sx(top.x);
    const over = Math.abs(s.mover.x - top.x) <= MAGNET.reach;
    ctx.fillStyle = pal.magnet.face;
    ctx.globalAlpha = over ? 0.3 : 0.16;
    ctx.beginPath(); ctx.roundRect(x - w, y0, w * 2, y1 - y0, u * 0.2); ctx.fill();
    // its sides, bent in towards the middle as the lines about a magnet are
    ctx.globalAlpha = over ? 1 : 0.7;
    ctx.strokeStyle = pal.magnet.face;
    ctx.lineWidth = Math.max(2, u * 0.08);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const side of [-1, 1]) { ctx.moveTo(x + side * w, y0); ctx.quadraticCurveTo(x + side * w, y1 - u * 0.6, x + side * w * 0.72, y1 - u * 0.06); }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  /** A horseshoe standing on its bend at (x, y), its two pale ends up, `r` its half-width. */
  private horseshoe(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
    const { magnet, white } = this.pal;
    const t = r * 0.56;
    ctx.lineCap = 'butt';
    for (let pass = 0; pass < 2; pass++) {
      const d = pass ? 0 : Math.max(1.5, r * 0.18);
      ctx.strokeStyle = pass ? magnet.face : magnet.edge;
      ctx.lineWidth = t;
      ctx.beginPath(); ctx.moveTo(x - r * 0.72, y - r * 0.7 + d); ctx.lineTo(x - r * 0.72, y + d); ctx.arc(x, y + d, r * 0.72, Math.PI, 0, true); ctx.lineTo(x + r * 0.72, y - r * 0.7 + d); ctx.stroke();
    }
    ctx.fillStyle = white;
    ctx.fillRect(x - r * 0.72 - t / 2, y - r * 1.02, t, r * 0.4);
    ctx.fillRect(x + r * 0.72 - t / 2, y - r * 1.02, t, r * 0.4);
  }

  private ropes(ctx: CanvasRenderingContext2D, x: number, y: number, w: number): void {
    const u = this.unit;
    ctx.strokeStyle = this.pal.rope;
    ctx.lineWidth = Math.max(2, u * 0.07);
    ctx.lineCap = 'round';
    const inset = Math.min(u * 0.3, w * 0.2);
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + inset, y); ctx.lineTo(x - w / 2 + inset, this.surface.top);
    ctx.moveTo(x + w / 2 - inset, y); ctx.lineTo(x + w / 2 - inset, this.surface.top);
    ctx.stroke();
  }

  /* ---------------- the plank that slides, and its shadow ---------------- */

  private mover(ctx: CanvasRenderingContext2D, s: GameState, alpha: number, now: number): void {
    if (s.phase !== 'moving' && s.phase !== 'falling') return;
    const { unit: u, pal } = this;
    const still = this.reducedMotion;
    const m = s.mover;
    const n = s.floors.length;
    const top = s.floors[n - 1]!;
    const lip = Math.max(2, u * 0.14);
    const h = FLOOR_H * u - lip;
    const mx = s.phase === 'moving' ? lerp(m.px, m.x, alpha) : m.x;
    const landY = this.sy((n + 1) * FLOOR_H);
    const fall = s.phase === 'falling' ? clamp01(1 - (s.wait - alpha) / TIMING.fall) : 0;
    const y = landY - HOVER * u * (1 - fall * fall);
    const w = m.w * u;

    // where it would land: a soft band of shadow on the plank under it, so the eye can judge the drop
    const left = Math.max(mx - m.w / 2, top.x - top.w / 2);
    const right = Math.min(mx + m.w / 2, top.x + top.w / 2);
    if (right > left) {
      ctx.fillStyle = pal.shade;
      ctx.beginPath(); ctx.roundRect(this.sx(left), landY + FLOOR_H * u, (right - left) * u, h, Math.min(u * 0.11, ((right - left) * u) / 2)); ctx.fill();
    }

    if (s.shield > 0) this.ropes(ctx, this.sx(mx), y, w);
    ctx.globalAlpha = still ? 1 : clamp01((m.t + 2) / TIMING.grace);
    this.plank(ctx, m.kind, (n - 1) % 6, this.sx(mx), y, w, n);
    if (m.kind === 'bonus') {
      // the star it carries, bobbing a little
      const r = u * 0.3;
      const sy = y - r * 1.25 + (still ? 0 : Math.sin(now / 260) * u * 0.05);
      ctx.fillStyle = pal.gold.edge;
      ctx.beginPath(); starPath(ctx, this.sx(mx), sy + Math.max(1.5, u * 0.06), r); ctx.fill();
      ctx.fillStyle = pal.gold.face;
      ctx.beginPath(); starPath(ctx, this.sx(mx), sy, r); ctx.fill();
    } else if (m.kind === 'magnet') {
      this.horseshoe(ctx, this.sx(mx), y - u * 0.42 + (still ? 0 : Math.sin(now / 260) * u * 0.05), u * 0.36);
    } else if (m.kind === 'gift') {
      // the bow on the gift
      ctx.fillStyle = pal.ribbon;
      ctx.beginPath();
      ctx.ellipse(this.sx(mx) - u * 0.2, y - u * 0.08, u * 0.2, u * 0.12, -0.5, 0, TAU);
      ctx.ellipse(this.sx(mx) + u * 0.2, y - u * 0.08, u * 0.2, u * 0.12, 0.5, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /** The friend on the top plank: hops as a plank comes down, squashes as it lands, says "oh" at a slip. */
  private riding(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    const u = this.unit;
    const still = this.reducedMotion;
    const size = u * 0.42;
    const won = s.status === 'won';
    if (won) this.flag(ctx, now);
    const k = (now - this.hopAt) / 300;
    const cheer = clamp01(1 - (now - this.cheerAt) / 900);
    let hop = still || k >= 1 || k < 0 ? 0 : Math.sin(k * Math.PI) * u * 0.42;
    const squash = still ? 0 : Math.sin(clamp01((now - this.hopAt - 280) / 200) * Math.PI);
    // (a second little hop of joy when a row of perfect floors goes on; at the top he goes on hopping)
    if (!still && won) hop = Math.abs(Math.sin(((now - this.wonAt) / 420) * Math.PI)) * u * 0.6;
    else if (!still && hop <= 0 && s.streak >= 3 && cheer > 0 && cheer < 0.75) hop = Math.abs(Math.sin((cheer / 0.75) * Math.PI)) * u * 0.22;
    const f = this.riderFace;
    const lean = s.cfg.balance && s.status === 'playing' ? s.lean : 0;
    const afraid = Math.abs(lean) > 0.7;
    f.blink = blinkAt(now, 0);
    f.mood = won ? 1 : now - this.gaspAt < 1100 || afraid ? 2 : s.status === 'lost' ? 0.1 : cheer > 0 ? 1 : 0.4;
    f.lookX = afraid ? Math.sign(lean) : s.phase === 'moving' ? clamp((s.mover.x - this.riderX) / 3, -1, 1) : 0;
    f.lookY = afraid ? 0.8 : s.phase === 'moving' ? -0.7 : 0;
    f.stretch = 1 - squash * 0.16 + (hop > 0 ? 0.06 : 0);
    let x = this.sx(this.riderX);
    let y = this.sy(this.riderH) - size * 1.06 - hop;
    // the floor went from under him: he floats down to what still stands under a leaf
    const t = (now - this.toppleAt) / FLOAT_MS;
    if (t >= 0 && t < 1 && !still) {
      const e = easeInOut(clamp01((t - 0.16) / 0.84));
      const swing = Math.sin(t * 9) * (1 - t);
      const open = easeOutBack(clamp01((t - 0.1) / 0.16)) * (t > 0.94 ? (1 - t) / 0.06 : 1);
      x = this.sx(lerp(this.fromX, this.riderX, e) + swing * 0.35);
      y = this.sy(lerp(this.fromH, this.riderH, e)) - size * 1.06 - Math.sin(clamp01(t / 0.3) * Math.PI) * u * 0.3;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(swing * 0.16);
      if (open > 0.02) this.parasol(ctx, size, open);
      drawFriend(ctx, this.rider, 0, 0, size, f, now);
      ctx.restore();
      return;
    }
    // he leans against the tower's lean to keep his feet
    const tip = still ? 0 : -lean * 0.24 + (afraid ? Math.sin(now / 90) * 0.05 : 0);
    ctx.save();
    ctx.translate(x, y + size);
    ctx.rotate(tip);
    drawFriend(ctx, this.rider, 0, -size, size, f, still ? 0 : now);
    ctx.restore();
  }

  /** The leaf held over the friend who floats: its stalk, its dome and the ribs. */
  private parasol(ctx: CanvasRenderingContext2D, size: number, open: number): void {
    const { pal } = this;
    const r = size * 1.75 * open;
    const top = -size * 1.35;
    ctx.strokeStyle = pal.tree.edge;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(2, size * 0.14);
    ctx.beginPath(); ctx.moveTo(size * 0.75, size * 0.2); ctx.lineTo(size * 0.3, top); ctx.stroke();
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass ? pal.leaf : pal.tree.edge;
      ctx.beginPath(); ctx.ellipse(0, top + (pass ? 0 : size * 0.13), r, r * 0.6, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = pal.tree.light;
    ctx.lineWidth = Math.max(1.5, size * 0.08);
    ctx.beginPath();
    ctx.moveTo(0, top - r * 0.54); ctx.lineTo(0, top - r * 0.04);
    for (const w of [-1, 1]) { ctx.moveTo(w * r * 0.5, top - r * 0.4); ctx.lineTo(w * r * 0.34, top - r * 0.04); }
    ctx.stroke();
  }

  /** The finished tower's flag: it runs up its pole beside the friend and waves. */
  private flag(ctx: CanvasRenderingContext2D, now: number): void {
    const { unit: u, pal } = this;
    const still = this.reducedMotion;
    const t = still ? 1 : clamp01((now - this.wonAt) / 420);
    const x = this.sx(this.riderX) + u * 0.75;
    const foot = this.sy(this.riderH);
    const tall = u * 2.3 * easeOutBack(clamp01(t * 1.6));
    ctx.strokeStyle = pal.trunk;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(3, u * 0.12);
    ctx.beginPath(); ctx.moveTo(x, foot); ctx.lineTo(x, foot - tall); ctx.stroke();
    ctx.fillStyle = pal.gold.face;
    ctx.beginPath(); ctx.arc(x, foot - tall, u * 0.13, 0, TAU); ctx.fill();
    const y = foot - tall + u * 0.16 + (1 - t) * tall * 0.6;
    const w = u * 1.35 * (0.3 + 0.7 * t);
    const h = u * 0.85;
    const wave = (k: number) => (still ? 0 : Math.sin(now / 130 - k * 4.4) * u * 0.1 * k);
    for (let pass = 0; pass < 2; pass++) {
      const dy = pass ? 0 : u * 0.08;
      ctx.fillStyle = pass ? pal.hues[0]!.face : pal.hues[0]!.edge;
      ctx.beginPath();
      ctx.moveTo(x, y + dy);
      ctx.quadraticCurveTo(x + w * 0.5, y + dy + wave(0.5) * 2, x + w, y + dy + wave(1));
      ctx.lineTo(x + w * 0.8, y + dy + h / 2 + wave(0.8));
      ctx.lineTo(x + w, y + dy + h + wave(1));
      ctx.quadraticCurveTo(x + w * 0.5, y + dy + h + wave(0.5) * 2, x, y + dy + h);
      ctx.fill();
    }
    ctx.fillStyle = pal.gold.face;
    ctx.beginPath(); starPath(ctx, x + w * 0.4, y + h / 2 + wave(0.4), h * 0.28); ctx.fill();
  }

  /* ---------------- the wind, and the spirit level ---------------- */

  /** How high on the screen a gust blows: at the plank that hangs over the tower. */
  private windY(s: GameState): number {
    return this.sy((s.floors.length + 1) * FLOOR_H) - HOVER * this.unit + FLOOR_H * this.unit * 0.4;
  }

  private windSigns(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    const w = s.wind;
    if (w.warn <= 0 && w.blow <= 0) return;
    const { surface: sf, pal, unit: u } = this;
    const still = this.reducedMotion;
    const y = this.windY(s);
    // the arrow, on the side the gust comes from: it blinks before the gust and stays while it blows
    const x = this.sx(w.dir > 0 ? 0.8 : FIELD.w - 0.8);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const line = Math.max(3, u * 0.14);
    const show = w.blow > 0 || still ? 1 : 0.45 + 0.55 * Math.abs(Math.sin(now / 130));
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const ax = x + w.dir * (i - 1) * u * 0.4;
      ctx.moveTo(ax - w.dir * u * 0.17, y - u * 0.3); ctx.lineTo(ax + w.dir * u * 0.17, y); ctx.lineTo(ax - w.dir * u * 0.17, y + u * 0.3);
    }
    // (white on a dark rim: the sky behind it is pale by day and dark high up)
    ctx.strokeStyle = pal.arrowRim; ctx.lineWidth = line * 2.1; ctx.globalAlpha = show * 0.55; ctx.stroke();
    ctx.strokeStyle = pal.white; ctx.lineWidth = line; ctx.globalAlpha = show; ctx.stroke();
    ctx.globalAlpha = 1;
    if (w.blow <= 0 || still) return;
    // leaves on the gust
    ctx.fillStyle = pal.leaf;
    for (let i = 0; i < 7; i++) {
      const p = (now * 0.0007 * (0.8 + noise(i) * 0.6) + noise(i + 20)) % 1;
      const lx = w.dir > 0 ? sf.left + p * sf.fullW : sf.right - p * sf.fullW;
      const ly = y - u * 1.4 + noise(i + 40) * u * 3.4 + Math.sin(p * 14 + i) * u * 0.3;
      ctx.globalAlpha = 0.85 * Math.sin(p * Math.PI);
      ctx.beginPath(); ctx.ellipse(lx, ly, u * 0.17, u * 0.08, p * 9 + i, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /**
   * The balance, as a carpenter's level: the bubble goes the way the tower leans. It lies beside the tower on a wide
   * screen, and at the foot of the box where there is no room beside it.
   */
  private level(ctx: CanvasRenderingContext2D, s: GameState): void {
    const { surface: sf, pal, unit: u } = this;
    const w = Math.min(u * 4, sf.w * 0.56);
    const h = u * 0.46;
    const mid = this.x0 >= w + u * 0.6 ? this.x0 - w / 2 - u * 0.2 : sf.w / 2;
    const x = mid - w / 2;
    const y = sf.h - h - Math.max(6, u * 0.2);
    slab(ctx, x, y, w, h, h * 0.3, pal.level.face, pal.level.edge, Math.max(2, u * 0.09));
    const tw = w * 0.62;
    const tx = mid - tw / 2;
    ctx.fillStyle = pal.glass;
    ctx.beginPath(); ctx.roundRect(tx, y + h * 0.2, tw, h * 0.6, h * 0.3); ctx.fill();
    // the two marks the bubble should stay between
    const half = tw / 2 - h * 0.3;
    ctx.fillStyle = pal.level.edge;
    ctx.fillRect(mid - half * LEANING - 1.5, y + h * 0.2, 3, h * 0.6);
    ctx.fillRect(mid + half * LEANING - 1.5, y + h * 0.2, 3, h * 0.6);
    const lean = Math.abs(s.lean);
    disc(ctx, mid + this.bubble * half, y + h / 2, h * 0.22, lean > 0.7 ? pal.danger : lean > LEANING ? pal.gold.edge : pal.ok, pal.level.edge, 0);
    ctx.fillStyle = pal.glass;
    ctx.beginPath(); ctx.arc(mid + this.bubble * half - h * 0.07, y + h * 0.43, h * 0.06, 0, TAU); ctx.fill();
  }
}
