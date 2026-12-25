import { Particles, Shake, Surface, clamp, clamp01, easeInOut, easeOutBack, easeOutCubic, lerp, noise, slab, TAU } from '../../kit/canvas';
import type { FriendId } from '../../kit/cast';
import { StillPicture } from '../../kit/scenery';
import { drawWatcher, type Feeling } from '../../kit/watchers';
import { NO_BLEED, type Bleed } from '../../kit/run';
import { ENTER_STEPS, TUNE, answer, linesOf, nextLine, offered, ready, tableOf, tableThings } from '../engine/game';
import { FOOD, KINDS, type GameEvent, type GameState, type Line, type Rule, type Table, type Thing, type ThingKind, type ThingSpec } from '../engine/types';
import { Curve } from './curve';
import { BREAK, WORD_LINE_MS, WORD_MS, type Flakes } from './effects';
import { WIDE, layoutFor, type GoodsId, type Layout } from './layout';
import { homeOf, type Hold } from './homes';
import type { Palette } from './palette';
import { CHOICE, IDEAS, Lying, MATES, drawGoods, homeFor, lengthOf, paintPlace, placeOf, restOf, tallOf, thingShadow, wear, type Meal, type Offer, type Stored } from './scene';
import { drawChip, drawHand, drawPip, showing } from './signs';
import { LIGHT, artOf, drawThing, outline, radius, type Body, type Strain } from './brush';

type G = CanvasRenderingContext2D;

/** The break's beat, in ms: held for a blink, thrown, then carried to whoever it is for. */
const HOLD_MS = 35;
const THROW_MS = 300;
const CARRY_MS = 380;
/** How far each half springs from the break at once, in halves of the thing: the gap is seen before anything has flown. */
const KICK = 0.13;
const NONE = [0, 0] as const;
const NONE_OFF: readonly number[] = [];

interface Flying {
  on: boolean; born: number; what: Stored; A: number;
  x: number; y: number; turn: number; vx: number; vy: number; vr: number; curl: number;
  /** Which friend it goes to, or -1: to its place on the table (the `slot`th there). */
  who: number; id: GoodsId; slot: number;
}
/** A place on the table: what it holds, what is due there, how many pieces have set out for it, and when the last came. */
interface Store { held: Stored[]; due: Stored[]; coming: number; landed: number }

/** How the hand that shows the way is held: a finger's, or the one key's. */
export type HandBy = 'touch' | 'keys';

/**
 * Snap!'s picture. The engine says how far the thing is bent; here it is bent, cracks, breaks and is carried off. What
 * happens after the break is only the picture's: the next thing is already on its way while a friend is still eating.
 */
export class SnapRenderer {
  layout: Layout = layoutFor(360, 640);
  private by: HandBy = 'touch';
  /** The word of each material's break. */
  private words = Object.fromEntries(KINDS.map((k) => [k, ''])) as Record<ThingKind, string>;
  /** A finger took hold over the crease: the thing is lifted clear of it. */
  private raised = false;
  private pulled = false;
  /** A piece came to rest, or a friend took its first, second or third bite of it. */
  heard?: (kind: ThingKind, bite: number) => void;
  readonly friends: [FriendId, FriendId] = ['tup', 'martinel'];

  private readonly surface: Surface;
  private readonly place = new StillPicture();
  private bits: Flakes | null = null;
  private readonly shake = new Shake();
  private readonly party = new Particles(64);
  private readonly curve = new Curve();
  private readonly ghost = new Curve();
  private readonly fly: Flying[] = Array.from({ length: 8 }, () => ({ on: false, born: 0, what: { kind: 'grisina', right: false, seed: 1, lines: [0], a: -1, b: 1, fat: 1 }, A: 1, x: 0, y: 0, turn: 0, vx: 0, vy: 0, vr: 0, curl: 0, who: -1, id: 'jar', slot: 0 }));
  private readonly meals: [Meal, Meal] = [{ what: null, at: 0, bites: 0, next: [] }, { what: null, at: 0, bites: 0, next: [] }];
  /** Each place on the table: what it holds, how many pieces have set out for it, and when the last came. */
  private readonly store = new Map<GoodsId, Store>();
  /** Each place's pieces as a picture, and how often what waits there has changed. */
  private readonly lying: Lying[] = [];
  private laid = 0;
  private readonly hold: Hold = { n: 0, now: 0, still: false, bounce: 0, won: false };
  private wanted: GoodsId[] = ['jar'];
  /** The side it was last bent to: the cracks stay on it when it rings after it is let go. */
  private side: -1 | 1 = 1;
  /** The table that is laid, and its number. */
  private table: Table | null = null;
  private wave = 0;
  /** What was snapped at it, in the order it was. */
  private came: { spec: ThingSpec; off: readonly number[] }[] = [];
  /** Which lines of the thing have given, in their turn. */
  private off: number[] = [];
  /** Which friend holds the other end (-1: nobody), and how far it has come to it, 0 to 1. */
  private helper = -1;
  private near = 0;
  /** What lay there to choose from, when it was chosen and which one it was. */
  private offers: Offer[] = [];
  private chosen = -1;
  private chosenAt = -9999;
  private look = '';
  private readonly body: Body = { kind: 'grisina', curve: this.curve, A: 1, H: 1, a: -1, b: 1, brokenA: false, brokenB: false, seed: 1, lines: [0] };
  private readonly asked: Stored = { kind: 'grisina', right: false, seed: 1, lines: [0], a: -1, b: 0, fat: 1 };
  private readonly strain: Strain = { crease: 0, crack: 0, bend: 0, dir: 1, fray: 0, stress: 0, wear: 0 };
  private readonly feeling: Feeling = { now: 0, still: false, joy: 0, gasp: false };
  private font = 'system-ui';
  private still = false;
  private paint = 0;
  private last = 0;
  // the bend as it is seen: with the hand while it is held, swinging back by itself when it is let go
  private seen = 0;
  private speed = 0;
  private sway = 0;
  private swaySpeed = 0;
  private shift = 0;
  private lift = 0;
  private snapAt = -9999;
  private snapX = 0;
  private snapY = 0;
  private snapLife = WORD_MS;
  private snapWord = '';
  private snapInk = '';
  private clean = true;
  private joyAt = -9999;
  private ouchAt = -9999;
  private nudgeAt = -9999;
  private grabAt = -9999;
  private mateTurn = 0;
  private readonly shown = new Set<Rule>();
  private who = 0;
  private demo = 0;

  constructor(canvas: HTMLCanvasElement, private pal: Palette) {
    this.surface = new Surface(canvas);
  }

  set reducedMotion(on: boolean) { this.still = on; this.shake.reduced = on; this.bits = null; this.party.reduced = on; }
  get reducedMotion(): boolean { return this.still; }
  private get crumbs(): Flakes { return this.bits ??= BREAK.crumbs(this.still); }
  setPalette(pal: Palette, font: string): void { this.pal = pal; this.font = font; this.paint++; }
  resize(w: number, h: number, dpr: number, bleed: Bleed = NO_BLEED): void {
    if (this.surface.resize(w, h, dpr, bleed)) this.layout = layoutFor(this.surface.w, this.surface.h);
  }

  /** The art of the level has come: the place is painted again with it. */
  refresh(): void { this.paint++; this.table = null; this.bits = null; }
  /** The cloth the child has chosen (scene.ts, `LOOKS`). */
  setLook(look: string): void { if (look !== this.look) { this.look = look; this.paint++; } }

  /** A new run: an empty table. */
  reset(): void {
    for (const f of this.fly) f.on = false;
    for (const m of this.meals) { m.what = null; m.next = []; }
    this.store.clear(); this.came = []; this.off = []; this.near = 0; this.table = null; this.offers = []; this.chosen = -1;
    this.crumbs.clear(); this.party.clear(); this.shake.clear(); this.shown.clear();
    this.seen = this.speed = this.sway = this.swaySpeed = this.shift = this.lift = 0;
    this.snapAt = this.joyAt = this.ouchAt = this.nudgeAt = this.grabAt = -9999;
    this.who = 0; this.last = 0; this.raised = false;
  }

  /** Which way the hand that shows the way is held, and whether the thing is lifted clear of a finger. */
  private pushed = false;
  private pushAt = -1e6;
  heldBy(by: HandBy): void { this.by = by; }
  raise(on: boolean): void { this.raised = on; }
  say(words: Record<ThingKind, string>): void { this.words = words; }

  /** Whether a finger there would hide the crease. */
  overCrease(x: number, y: number): boolean { const l = this.layout; return Math.abs(x - l.cx) < l.half * 0.42 && Math.abs(y - l.cy) < 60; }

  /** Which of the things to choose from is there (-1: none); each has a place at least as big as a finger. */
  offerAt(s: GameState, x: number, y: number): number {
    const l = this.layout; const at = l.offers(offered(s).length);
    return at.findIndex((o) => Math.abs(x - o.x) < Math.max(26, o.half * 1.18) && Math.abs(y - o.y) < Math.max(56, o.half * 1.3));
  }

  /** Endless: the best score so far is passed; paper of every colour rains on the table. */
  record(now: number): void { const l = this.layout; this.joyAt = now; for (const [i, c] of this.pal.party.entries()) this.party.burst(l.cx + (i - 2.5) * l.half * 0.4, l.back * 0.5, c, 8, l.half * 1.2, clamp(l.half * 0.025, 3, 7), { life: 1200 }); }

  /* ---------------- what happened ---------------- */

  onEvents(events: readonly GameEvent[], s: GameState, now: number): void {
    const l = this.layout;
    for (const e of events) {
      const kind = s.thing.spec.kind;
      const size = l.half * 0.028;
      const [x, y] = this.creasePlace(s);
      switch (e.type) {
        case 'grab': this.grabAt = now; break;
        case 'creak': if (e.level > 0.55) this.crumbs.burst(kind, x, y, 1 + Math.round(e.level * 2), size * 0.7, 70, l.back + 8, l.front - 10, 0, -0.2); break;
        case 'warn': this.crumbs.burst(kind, x, y, 6, size * 0.8, 120, l.back + 8, l.front - 10); break;
        case 'wear': this.crumbs.burst(kind, x, y, 7, size * 0.9, 190, l.back + 8, l.front - 10); this.shake.kick(2); break;
        case 'notyet': this.nudgeAt = now; break;
        case 'slip':
          this.ouchAt = now;
          this.crumbs.burst(kind, x, y, 16, size * 1.15, 260, l.back + 8, l.front - 10);
          this.crumbs.dust(kind, x, y, 5, l.half * 0.07);
          this.shake.kick(3);
          if (!this.still) this.speed += (this.seen > 0 ? -1 : 1) * 9;
          break;
        case 'picked': this.chosen = e.at; this.chosenAt = now; if (e.wished) { const f = l.friends[s.asks]!; this.joyAt = now; this.party.burst(f.x, f.y - f.u * 0.6, this.pal.burst, 9, l.half * 1.1, clamp(l.half * 0.02, 3, 6), { life: 700 }); } break;
        case 'line': this.clean = s.thing.slips === 0; this.give(s, e.at, e.side, now, false); this.off.push(e.at); this.wait(s); if (e.first) this.gold(now); break;
        case 'snap':
          this.clean = e.clean;
          this.shown.add(s.thing.rule);
          this.came.push({ spec: s.thing.spec, off: [...this.off, e.at] }); this.off = [];
          this.give(s, e.at, e.side, now, true);
          if (e.first) this.gold(now);
          break;
        case 'wave': this.table = null; break;
        case 'pick': this.chosen = -1; break;
        case 'enter': if (this.table) this.wait(s); this.seen = 0; this.side = 1; this.speed = this.still ? 0 : -3.2; this.nudgeAt = -9999; this.raised = false; break;
        case 'won':
          this.joyAt = now + 60_000;
          for (let i = 0; i < 6; i++) this.party.burst(l.cx + (i - 2.5) * l.half * 0.34, l.back, this.pal.party[i]!, 9, l.half * 2.6, clamp(l.half * 0.022, 3, 7), { angle: -Math.PI / 2, fan: 0.5, gravity: l.half * 4.2, life: 1500, square: true });
          break;
        default: break;
      }
    }
  }

  /** At the first go: a little gold goes up from the break. */
  private gold(now: number): void { if (now - this.snapAt < 50) this.party.burst(this.snapX, this.snapY, this.pal.burst, 6, this.layout.half * 1.3, clamp(this.layout.half * 0.022, 3, 7), { life: 650 }); }

  /** Where the crease is on the screen now. */
  private creasePlace(s: GameState): [number, number] {
    this.pose(s.thing, s.thing.bend);
    const o = this.body;
    const c = o.curve.at(this.strain.crease, -this.strain.dir * radius(o, this.strain.crease) * 0.6);
    return [this.layout.cx + this.shift + c.x, this.layout.cy - this.lift + c.y];
  }

  /** It gives at a line: the pieces are thrown, the crumbs fly, the word pops. */
  private give(s: GameState, at: number, side: -1 | 1, now: number, all: boolean): void {
    const l = this.layout;
    const t = s.thing;
    const kind = t.spec.kind;
    // the thing as it was an instant before: whole up to this line, in the bend that was last seen
    const o = this.body;
    this.pose(t, this.seen, at);
    const { a, b } = o;
    const c0 = o.curve.at(at, -this.strain.dir * radius(o, at) * 0.6);
    const x = l.cx + this.shift + c0.x; const y = l.cy - this.lift + c0.y;
    this.snapAt = now; this.snapLife = all ? WORD_MS : WORD_LINE_MS; this.snapX = x; this.snapY = y; this.snapWord = this.words[kind]; this.snapInk = artOf(kind).ink ?? artOf(kind).s.deep;
    this.joyAt = now;
    const force = s.input.push || s.input.grip ? 1.05 : 0.8;
    const big = t.spec.big ? 1.4 : 1;
    const size = l.half * 0.036 * big;
    const art = artOf(kind);
    if (art.round) this.crumbs.peas(kind, x, y, 5, o.H * art.round, l.back + 12, l.front - 12);
    this.crumbs.burst(kind, x, y, all ? 34 : 20, size, 430 * force, l.back + 8, l.front - 10, 0, -0.75);
    this.crumbs.dust(kind, x, y, 9, l.half * 0.09);
    this.shake.kick((all ? 8 : 5) * big);
    const food = FOOD.has(kind);
    const dir = this.strain.dir;
    const throwOne = (pa: number, pb: number, way: -1 | 1, who: number) => {
      const f = this.fly.find((q) => !q.on);
      if (!f) return;
      const mid = (pa + pb) / 2;
      const c = o.curve.at(mid, 0);
      const id = homeFor(kind, placeOf(tableOf(s).unit));
      f.on = true; f.born = now; f.A = o.A;
      f.what = { kind, right: way > 0, seed: o.seed, lines: o.lines, a: pa, b: pb, fat: o.H / (o.A * art.thick), pile: t.rule === 'pile' };
      f.x = l.cx + this.shift + c.x + way * o.H * 0.3; f.y = l.cy - this.lift + c.y; f.turn = c.turn;
      f.vx = way * l.half * (0.72 + 0.4 * noise(o.seed + mid * 50)) * force; f.vy = -l.half * (1.15 + 0.4 * noise(o.seed + mid * 90 + 3)) - (dir > 0 ? 0 : l.half * 0.2);
      f.vr = -way * dir * (3 + noise(o.seed + mid * 70) * 1.8); f.curl = dir * art.turn * 0.4;
      f.who = who; f.id = id;
      f.slot = who < 0 ? this.at(id).coming++ : 0;
    };
    if (all) {
      // one half is shared at once, the other joins the picnic; the friends take turns
      const mate = food ? this.who++ % 2 : -1;
      throwOne(a, at, -1, mate === 0 ? 0 : -1);
      throwOne(at, b, 1, mate === 1 ? 1 : -1);
    } else throwOne(side < 0 ? a : at, side < 0 ? at : b, side, food ? (side < 0 ? 0 : 1) : -1);
    if (!all) { this.seen = 0; this.speed = this.still ? 0 : -dir * 4; }
  }

  /* ---------------- a frame ---------------- */

  /** Bends the spine to `bend` and sets what is left of the thing to be drawn (with `giving`, before that line gave). */
  private pose(t: Thing, bend: number, giving?: number): void {
    const { body: o, strain: k, layout: l } = this;
    const shape = artOf(t.spec.kind); const from = shape.from ?? -1;
    const [pl, pr] = shape.past ?? NONE; const fat = t.spec.big ? Math.max(shape.thick * 1.15, Math.min(shape.thick * 1.5, 0.35)) : shape.thick;
    o.kind = t.spec.kind; o.A = l.half / (1 + (fat * (pl + pr)) / 2); o.H = o.A * fat;
    o.seed = 5 + (t.spec.lines?.length ?? 0) * 3;
    o.lines = t.lines.map((q) => q.at);
    o.a = from; o.b = 1;
    const line = t.lines.find((q) => q.at === giving) ?? t.lines[Math.max(0, t.at)]!;
    for (const q of t.lines) if (q.done && q !== line) { if (q.at < line.at) o.a = Math.max(o.a, q.at); else o.b = Math.min(o.b, q.at); }
    o.brokenA = o.a > from; o.brokenB = o.b < 1;
    k.crease = line.at; k.crack = t.crack; k.bend = bend; k.dir = this.side;
    k.fray = t.fray; k.stress = t.stress; k.wear = t.rule === 'fro' || t.rule === 'heave' ? t.crack : 0;
    o.curve.bend(o.A, bend * shape.turn, line.at, lerp(shape.hinge[0], shape.hinge[1], t.crack), o.a, o.b);
  }

  draw(s: GameState, alpha: number, now: number): void {
    const { surface: sf, layout: l, pal: p } = this;
    const dt = this.last ? clamp((now - this.last) / 1000, 0, 0.05) : 0;
    this.last = now;
    const table = tableOf(s);
    const place = placeOf(table.unit);
    if (this.table !== table || this.wave !== s.wave) this.lay(s, table);
    const g = sf.begin();
    this.place.draw(g, `${this.paint}|${table.unit}|${table.late}|${sf.w}|${sf.h}|${sf.left}|${sf.top}`, sf.fullW, sf.fullH, sf.dpr, sf.left, sf.top, (c) => paintPlace(c, l, p, place, this.look, table.late, sf.left, sf.top, sf.fullW, sf.fullH));
    this.shake.step(dt);
    const t = s.thing;
    this.pulled = s.input.grip;
    const there = s.phase !== 'after' && s.phase !== 'pick' && s.status !== 'won';
    this.settle(s, t, alpha, dt, now);
    // a friend takes the other end of what wants two
    const two = there && t.rule === 'heave';
    if (two) this.helper = this.handAt(t) < 0 ? 1 : 0;
    this.near = clamp01(this.near + (two ? dt : -dt) * (this.still ? 60 : 4)); if (this.near === 0) this.helper = -1;
    if (place.air) { g.save(); g.beginPath(); g.rect(sf.left, sf.top, sf.fullW, l.back - 3 - sf.top); g.clip(); place.air(g, l, p, now, this.still, ready(s) ? clamp01((now - this.snapAt - 500) / 1600) : 0, table.who); g.restore(); }
    // what shines throws its light behind the friends, not over their faces
    for (const id of this.wanted) { const at = l.goods(this.wanted, id); g.save(); g.translate(at.x, at.y); homeOf(id).light?.(g, at.u, p, this.holding(this.at(id), s, now)); g.restore(); }
    this.drawFriends(g, s, now);
    g.save();
    g.translate(this.shake.x, this.shake.y);
    this.drawTable(g, s, now);
    this.drawOffers(g, s, now);
    if (there) this.drawWhole(g, s, t, now);
    this.drawFlying(g, now);
    this.crumbs.drawDust(g, dt);
    this.crumbs.draw(g, dt);
    this.party.draw(g, dt);
    g.restore();
    const since = now - this.snapAt;
    if (since < this.snapLife) {
      // over the break, where the falling halves leave the air free (and over the dots of the lines that are left); on an upright screen between the two friends
      const size = l.low ? 40 : clamp(l.half * 0.3, 44, 96);
      const [x0, x1] = l.upright ? [l.friends[0].x + l.friends[0].u * 0.8, l.friends[1].x - l.friends[1].u * 0.8] : [sf.left, sf.right];
      BREAK.word(g, this.snapWord, l.upright ? l.cx : this.snapX, l.upright ? l.friends[0].y - l.friends[0].u * 0.2 : Math.max(size * 1.25, this.snapY - l.half * (l.low ? 0.42 : 0.5) - (this.snapLife < WORD_MS ? size * 0.4 : 0)), size, since - HOLD_MS * 0.5, this.font, p, this.still, x0, x1, this.snapInk, this.snapLife);
    }
    if (there && s.phase === 'work') this.drawSigns(g, s, t, now);
  }

  /** The bend that is seen, the leaves' swing, the lift: eased by the clock, never by the frame. */
  private settle(s: GameState, t: Thing, alpha: number, dt: number, now: number): void {
    const held = t.idle === 0 && s.phase === 'work' && now - this.ouchAt > 220;
    // (while the hand shows the way, the thing gives a little with it)
    // (each push of the key is seen to land, D-228: what it bends for good is a hair's breadth, and one press showed nothing)
    if (t.pushAge < 0) this.pushed = false; else if (!this.pushed) { this.pushed = true; this.pushAt = now; }
    const nod = Math.sin(clamp01((now - this.pushAt) / 260) * Math.PI) * 0.3 * t.dir;
    const to = lerp(t.was, t.bend, alpha) + (this.still ? 0 : this.demo * 0.16 + nod);
    this.demo = 0;
    const before = this.seen;
    if (this.still) { this.seen = to; this.speed = 0; } else if (held) {
      this.seen += (to - this.seen) * (1 - Math.exp(-dt * 60));
      this.speed = dt > 0 ? lerp(this.speed, (this.seen - before) / dt, 0.4) : this.speed;
    } else {
      // a stiff spring that rings a little
      for (let i = 0, n = Math.max(1, Math.ceil(dt / 0.006)); i < n && dt > 0; i++) { const h = dt / n; this.speed += ((to - this.seen) * 1500 - this.speed * 11) * h; this.seen += this.speed * h; }
      if (Math.abs(this.seen) > 1.05) { this.seen = 1.05 * Math.sign(this.seen); this.speed *= -0.4; }
    }
    this.swaySpeed += (-this.sway * 190 - this.swaySpeed * 7 - clamp(this.speed, -14, 14) * 9) * dt;
    this.sway = this.still ? 0 : clamp(this.sway + this.swaySpeed * dt, -0.7, 0.7);
    if (held && Math.abs(t.drive) > 0.05) this.side = t.drive < 0 ? -1 : 1;
    const o = this.body;
    this.pose(t, this.seen);
    const ease = 1 - Math.exp(-dt * (this.still ? 60 : 13));
    // the middle of what is left of it, leaves and all, is the middle of the screen
    const art = artOf(o.kind); const [pl, pr] = art.past ?? NONE;
    const x0 = o.brokenA ? o.a * o.A : -o.A - pl * o.H; const x1 = o.brokenB ? o.b * o.A : o.A + pr * o.H;
    this.shift += (-(x0 + x1) / 2 - this.shift) * ease;
    // it goes along with a hand that pulls one end, so that end stays near the finger
    const lift = this.raised ? 67 : (t.idle === 0 ? 5 : 0) - (this.pulled ? clamp(this.seen, -1, 1) * this.layout.reach * 0.3 : 0);
    this.lift += (lift - this.lift) * ease;
  }

  /** The end where the hand that shows the way takes hold: the one that is asked for; across from the friend, where one helps. */
  private handAt(t: Thing): -1 | 1 {
    const line = t.lines[nextLine(t)]; const o = this.body;
    if (!line || t.lines.filter((q) => !q.done).length < 2) return t.rule === 'heave' ? -1 : 1;
    return line.at < (o.a + o.b) / 2 ? -1 : 1;
  }

  private at(id: GoodsId): Store {
    let st = this.store.get(id);
    if (!st) this.store.set(id, st = { held: [], due: [], coming: 0, landed: -9999 });
    return st;
  }

  /** What a place is drawn from at this moment. */
  private holding(st: Readonly<Store>, s: GameState, now: number): Hold {
    const h = this.hold; h.n = st.held.length; h.now = now; h.still = this.still; h.bounce = this.still ? 0 : clamp01(1 - (now - st.landed) / 380); h.won = ready(s) && now - this.snapAt > 700;
    return h;
  }

  /** How high a friend of size `u` stands behind the table at `x`, so that its face looks over what is on it. */
  private overGoods(x: number, u: number): number {
    const l = this.layout; let y = l.back - u * 0.78;
    for (const id of this.wanted) { const at = l.goods(this.wanted, id); if (Math.abs(at.x - x) < u * 0.75 + WIDE[id] * at.u * 0.8) y = Math.min(y, at.y - tallOf(id, this.at(id).held.length) * at.u - u * 0.46); }
    return Math.max(y, u * 2.3);
  }

  /** A table is laid: its friends, its places, and in each the shapes of the pieces that are due there. */
  private lay(s: GameState, table: Table): void {
    if (this.wave !== s.wave) { this.store.clear(); this.came = []; this.who = 0; for (const f of this.fly) f.on = false; }
    this.table = table; this.wave = s.wave;
    const place = placeOf(table.unit); const things = tableThings(s);
    this.wanted = [...new Set(things.map((t) => homeFor(t.kind, place)))];
    this.friends[0] = table.who[0]; this.friends[1] = table.who[1];
    this.wait(s);
  }

  /** The shapes that wait in each place, in the order the child has chosen: what was snapped, what lies there now, then the rest. */
  private wait(s: GameState): void {
    const place = placeOf(tableOf(s).unit); const { length } = tableThings(s);
    const things = [...this.came, ...(s.phase === 'enter' || s.phase === 'work' ? [{ spec: s.thing.spec, off: this.off }] : []), ...s.left.map((i) => ({ spec: s.cfg.things[i]!, off: NONE_OFF }))].slice(0, length);
    this.laid++;
    for (const id of this.wanted) this.at(id).due = [];
    let who = 0;
    for (const { spec: t, off } of things) {
      // as `give` will share them out
      const art = artOf(t.kind); const food = FOOD.has(t.kind); const lines = linesOf(t); const at = lines.map((q) => q.at);
      let a = art.from ?? -1; let b = 1;
      const due = (pa: number, pb: number, right: boolean) => this.at(homeFor(t.kind, place)).due.push({ kind: t.kind, right, seed: 5, lines: at, a: pa, b: pb, fat: 1, pile: t.rule === 'pile' });
      // (what has given has its turn already, whichever it was)
      const turn = (q: Line) => { const n = off.indexOf(q.at); return n < 0 ? 9 + q.order : n; };
      const inTurn = [...lines].sort((m, n) => turn(m) - turn(n));
      for (const q of inTurn) {
        const last = q === inTurn[inTurn.length - 1]; const left = lines.every((z) => z.at >= q.at || z.at <= a);
        if (last) { const mate = food ? who++ % 2 : -1; if (mate !== 0) due(a, q.at, false); if (mate !== 1) due(q.at, b, true); } else { if (!food) due(left ? a : q.at, left ? q.at : b, !left); if (left) a = q.at; else b = q.at; }
      }
    }
  }

  /** What lies there to choose from; then, for a moment, those that were not chosen. */
  private drawOffers(g: G, s: GameState, now: number): void {
    const { layout: l, pal: p } = this;
    const on = s.phase === 'pick';
    if (on) { const ids = offered(s); const at = l.offers(ids.length); this.offers = ids.map((id, i) => ({ spec: s.cfg.things[id]!, lines: linesOf(s.cfg.things[id]!).map((q) => q.at), ...at[i]! })); this.chosen = -1; } else if (this.chosen < 0 || now - this.chosenAt > 220) return;
    const gone = on ? 0 : clamp01((now - this.chosenAt) / 200);
    g.save(); g.globalAlpha = 1 - gone;
    this.offers.forEach((o, i) => { if (i !== this.chosen) CHOICE.card(g, o, on && s.eye === i && this.by === 'keys', this.still || !on ? 0 : Math.sin(now / 420 + i * 1.7) * 2.5, p); });
    g.restore();
    const w = this.offers[s.wish];
    if (on && w) CHOICE.wish(g, l, s.asks, w, p);
  }

  private drawFriends(g: G, s: GameState, now: number): void {
    const { layout: l, feeling: f, sf } = { layout: this.layout, feeling: this.feeling, sf: this.surface };
    const strain = s.phase === 'work' ? Math.abs(s.thing.bend) : 0;
    const joy = s.status === 'won' ? 1 : clamp01(1 - (now - this.joyAt) / 1100);
    g.save();
    g.beginPath(); g.rect(sf.left, sf.top, sf.fullW, l.back - 2 - sf.top); g.clip();
    // when the last has given, the friends come to the table: the picnic is ready
    const home = ready(s) ? clamp01((now - this.snapAt - 560) / (this.still ? 1 : 620)) : 0;
    const e = easeInOut(home);
    for (let i = 0; i < 2; i++) {
      const own = l.friends[i]!;
      const u = own.u * lerp(1, l.upright ? 1.12 : 1.04, e);
      const by = l.cx + (i ? 1 : -1) * l.half * (l.upright ? 0.44 : 0.5);
      const at = { x: lerp(own.x, by, e), y: lerp(own.y, home ? this.overGoods(by, u) : own.y, e) - Math.sin(home * Math.PI) * own.u * (this.still ? 0 : 1.3), u };
      // the one who helps comes to the other end and leans into its pull
      if (i === this.helper) { const o = this.body; const c = o.curve.at((i ? o.b : o.a) * 0.96, 0); const k2 = easeInOut(this.near); const pull = this.still ? 0 : s.thing.wind; at.x = lerp(at.x, l.cx + this.shift + c.x + (l.upright ? 0 : (i ? 1 : -1) * u * 1.05), k2) + (i ? 1 : -1) * pull * u * 0.1; at.y = lerp(at.y, l.cy - this.lift + c.y - u * (l.upright ? 1.25 : 0.35), k2) + pull * u * 0.12; }
      const meal = this.meals[i]!;
      const eating = meal.what !== null;
      f.now = now; f.still = this.still; f.joy = eating ? 0.35 : joy;
      f.gasp = !eating && (strain > 0.74 && joy < 0.1 || now - this.ouchAt < 420);
      drawWatcher(g, this.friends[i]!, at.x, at.y, at.u, i, f, (l.cx - at.x) / (l.half * 0.7), l.upright ? 0.9 : (l.cy - at.y) / l.half, this.pal.shadow);
      if (eating) {
        // a piece that comes while it eats waits for its turn
        const { kind } = meal.what!;
        if (MATES.meal(g, meal, at.x, at.y, at.u, PAW[this.friends[i]!], now, this.still)) { this.heard?.(kind, meal.bites || 3); this.crumbs.burst(kind, at.x - (i ? 1 : -1) * u * 0.1, at.y + u * 0.2, 5, u * 0.07, 110, at.y + u * 0.8, at.y + u * 1.02, 0, -0.5); }
      } else if (joy > 0) MATES.cheer(g, at.x, at.y, at.u, i ? 1 : -1, PAW[this.friends[i]!], joy, now, this.still);
    }
    g.restore();
  }

  private drawTable(g: G, s: GameState, now: number): void {
    const { layout: l, pal: p, wanted, surface: sf } = this;
    const show = s.status === 'won' && !this.still ? 1 : 0;
    // crumbs of the slips stay on the cloth: how near it is to too many is seen, not only counted
    const { crumbs } = artOf(s.thing.spec.kind).s;
    for (let i = 0; i < Math.min(60, s.slips * 6); i++) this.crumbs.one(g, l.cx + (noise(i * 3 + 7) - 0.5) * l.half * 1.9, lerp(l.back + 10, l.front - 6, noise(i * 3 + 8)), l.half * (0.012 + 0.016 * noise(i * 3 + 9)), 1.2, i, noise(i), crumbs[i % crumbs.length]!);
    if (s.phase !== 'after' && s.phase !== 'pick') { const c = this.body.curve; const x0 = c.at(this.body.a, 0).x; const x1 = c.at(this.body.b, 0).x; thingShadow(g, l, p, (x1 - x0) / 2, this.lift / 60); }
    for (let i = 0; i < wanted.length; i++) {
      const id = wanted[i]!;
      const at = l.goods(wanted, id);
      const st = this.at(id);
      const hop = show ? Math.abs(Math.sin(now / 190 + i)) * at.u * 0.07 : 0;
      drawGoods(g, id, { x: at.x, y: at.y - hop, u: at.u }, st.held, st.due, p, this.holding(st, s, now), this.lying[i] ??= new Lying(), `${this.paint}|${this.laid}|${st.held.length}|${at.u}|${at.x}|${at.y}|${sf.dpr}`, sf.dpr, sf.left, sf.top);
    }
  }

  /** The thing itself, come to the table and held over it. */
  private drawWhole(g: G, s: GameState, t: Thing, now: number): void {
    const { layout: l, body: o, strain: k } = this;
    const came = s.phase === 'enter' ? clamp01(1 - (s.wait - 0.5) / ENTER_STEPS) : 1;
    const a = Math.abs(t.drive);
    // it trembles when it is near to giving, and more when it is going wrong
    const near = this.still ? 0 : Math.max(clamp01((k.crack - 0.72) / 0.28) * clamp01(a * 2), t.stress * 0.9, t.fray * 0.6 * clamp01(a * 2), t.rule === 'spring' ? clamp01((a - 0.6) * 1.6) : 0);
    const wob = near * l.half * 0.012;
    const bob = this.still ? 0 : Math.sin(now / 520) * 2.2 * (t.idle > 0 ? 1 : 0);
    g.save();
    g.translate(l.cx + this.shift + Math.sin(now * 0.12) * wob, l.cy - this.lift + bob + Math.cos(now * 0.151) * wob);
    const from = came < 1 && now - this.chosenAt < 500 ? this.offers[this.chosen] : undefined;
    if (from) {
      // it comes from where it lay
      const e = this.still ? 1 : easeInOut(came); const k = lerp(from.half / l.half, 1, e);
      g.translate((from.x - l.cx) * (1 - e), (from.y + Math.max(56, from.half * 1.3) * 0.26 - l.cy) * (1 - e)); g.scale(k, k);
    } else if (came < 1) {
      g.globalAlpha = clamp01(came * 3.2);
      const e = this.still ? 1 : easeOutBack(came);
      g.translate(0, (e - 1) * l.half * 0.5);
      g.scale(0.72 + 0.28 * Math.min(1, e), 0.72 + 0.28 * e);
    }
    if (t.rule === 'hold' && s.phase === 'work' && t.stay < 1) this.drawGhost(g, t, now);
    if (t.rule === 'pile') IDEAS.bundle(g, o, k, this.sway, t.wear, 5); else drawThing(g, o, k, this.sway);
    if (this.helper >= 0 && this.near > 0.6) IDEAS.paws(g, o, this.helper ? 1 : -1, t.wind, PAW[this.friends[this.helper]!]);
    if (t.rule === 'beat' && s.phase === 'work') LIGHT.draw(g, o, k.crease, t, now, this.still);
    g.restore();
  }

  /** hold: the pose to bend it to, as a dashed outline that fills with light while it stays there. */
  private drawGhost(g: G, t: Thing, now: number): void {
    const o = this.body;
    const art = artOf(t.spec.kind);
    // (as the rule itself measured it, with a level's own patience)
    const at = t.last === 1;
    const keep = o.curve;
    // (the mark is on the side it is being bent to)
    const bend = answer(t, t.mark);
    this.ghost.bend(o.A, (t.drive < -0.05 ? -1 : 1) * bend * art.turn, this.strain.crease, lerp(art.hinge[0], art.hinge[1], t.crack), o.a, o.b);
    o.curve = this.ghost;
    outline(g, o, o.H * 0.24);
    g.globalAlpha = at ? 0.5 : 0.22; g.fillStyle = at ? this.pal.burst : this.pal.hint; g.fill(); g.globalAlpha = 1;
    g.strokeStyle = at ? this.pal.burst : this.pal.hint; g.lineWidth = Math.max(2.5, o.H * 0.075); g.lineCap = 'round';
    g.setLineDash([o.H * 0.22, o.H * 0.26]); g.lineDashOffset = this.still ? 0 : -now / 40;
    g.stroke(); g.setLineDash([]);
    o.curve = keep;
  }

  private drawFlying(g: G, now: number): void {
    const { layout: l, pal: p } = this;
    const since = now - this.snapAt;
    BREAK.burst(g, this.snapX, this.snapY, l.half * 0.4, this.clean ? since : -1, p, this.still);
    for (const f of this.fly) {
      if (!f.on) continue;
      const age = now - f.born;
      const goods = l.goods(this.wanted, f.id);
      const rest = f.who < 0 ? restOf(f.id, f.slot, f.what.right) : null;
      const mate = f.who < 0 ? null : l.friends[f.who]!;
      const tx = rest ? goods.x + rest.x * goods.u : mate!.x;
      const ty = rest ? goods.y + rest.y * goods.u : mate!.y + mate!.u * 0.46;
      const tA = lengthOf(f.what, rest ? rest.long * goods.u : mate!.u * 1.5);
      const tTurn = rest ? rest.turn : f.what.right ? 0.12 : -0.12;
      const T = this.still ? 0 : clamp(age - HOLD_MS, 0, THROW_MS) / 1000;
      const kick = Math.sign(f.vx) * l.half * KICK * (1 - Math.exp(-T * 45));
      const G2 = l.half * 7;
      let x = f.x + kick + f.vx * T; let y = f.y + f.vy * T + (G2 * T * T) / 2;
      let turn = f.turn + f.vr * T; let A = f.A;
      const k = clamp01((age - (this.still ? 40 : HOLD_MS + THROW_MS)) / CARRY_MS);
      if (k > 0) {
        const e = easeInOut(k);
        // the short way round
        let d = (tTurn - turn) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
        x = lerp(x, tx, e); y = lerp(y, ty, e) - (this.still ? 0 : Math.sin(e * Math.PI) * l.half * 0.28); turn += d * e; A = lerp(A, tA, e);
      }
      if (k >= 1) { this.arrive(f, now); continue; }
      x += this.inside(f.what, x, turn, A);
      // the piece rings straight again as it flies
      const ring = this.still ? 0 : f.curl * Math.exp(-T * 9) * Math.cos(T * 46);
      const mid = (f.what.a + f.what.b) / 2;
      const o = this.body;
      const keep = { ...o };
      wear(o, f.what, A).curve = this.ghost;
      this.ghost.bend(A, ring, mid, 0, o.a, o.b).at(mid, 0);
      g.save();
      g.translate(x, y); g.rotate(turn - this.ghost.turn); g.translate(-this.ghost.x, -this.ghost.y);
      { const sway = this.still ? 0 : clamp(-f.vr * 0.12 * Math.exp(-T * 3), -0.5, 0.5); if (f.what.pile) IDEAS.bundle(g, o, null, sway, 0, 5); else drawThing(g, o, null, sway); }
      g.restore();
      Object.assign(o, keep);
    }
  }

  /** How far a piece in the air must step aside to be whole on the screen: on a phone its far end would swing past the edge. */
  private inside(w: Readonly<Stored>, x: number, turn: number, A: number): number {
    const { surface: sf } = this;
    const art = artOf(w.kind); const [pl, pr] = art.past ?? NONE; const H = A * art.thick * w.fat; const from = art.from ?? -1;
    // (past its own end a thing has its leaves, or its hook; past a break, its splinters)
    const more = (from + 1) * A; const span = ((w.b - w.a) / 2) * A; const c = Math.cos(turn); const wide = Math.abs(Math.sin(turn)) * Math.max(H, w.a <= from ? more : 0) + 4;
    const l = -(span + (w.a <= from ? pl * H + more : H * 0.4)) * c; const r = (span + H * (w.b >= 1 ? pr : 0.4)) * c;
    return Math.max(0, sf.left + wide - x - Math.min(l, r)) - Math.max(0, x + Math.max(l, r) + wide - sf.right);
  }

  private arrive(f: Flying, now: number): void {
    f.on = false;
    if (f.who >= 0) { const m = this.meals[f.who]!; if (m.what) m.next.push({ ...f.what }); else { m.what = { ...f.what }; m.at = now; m.bites = 0; } return; }
    const st = this.at(f.id);
    st.held.push(f.what);
    st.landed = now;
    this.heard?.(f.what.kind, 0);
    const at = this.layout.goods(this.wanted, f.id);
    this.crumbs.burst(f.what.kind, at.x, at.y - at.u * 0.7, 4, at.u * 0.05, 90, at.y - 2, at.y + at.u * 0.2);
  }

  /* ---------------- signs ---------------- */

  private drawSigns(g: G, s: GameState, t: Thing, now: number): void {
    const { layout: l, body: o, strain: k, pal: p } = this;
    const { rule } = t; const many = t.lines.length > 1;
    const cx = l.cx + this.shift; const cy = l.cy - this.lift;
    const wait = t.idle;
    // the marks at the crease: two small wedges that point at it, gone while it is bent
    const calm = clamp01(1 - Math.abs(this.seen) * 2.2);
    const lit = rule === 'beat' && t.lit;
    const r = radius(o, k.crease);
    const next = nextLine(t);
    const beatIt = this.still ? 0 : Math.sin(now / 260) * 2;
    if (calm > 0 && !many) {
      g.globalAlpha = calm;
      for (const side of [-1, 1]) {
        const c = o.curve.at(k.crease, side * (r + 9 + beatIt + (side > 0 ? o.H * (artOf(o.kind).lip ?? 0) : 0)));
        const w = clamp(l.half * 0.042, 7, 13);
        g.beginPath(); g.moveTo(cx + c.x, cy + c.y); g.lineTo(cx + c.x - w, cy + c.y + side * w * 1.35); g.lineTo(cx + c.x + w, cy + c.y + side * w * 1.35); g.closePath();
        g.lineJoin = 'round'; g.lineWidth = w * 0.7; g.strokeStyle = p.chipLip; g.stroke(); g.fillStyle = lit ? p.burst : p.chip; g.strokeStyle = g.fillStyle; g.lineWidth = w * 0.3; g.stroke(); g.fill();
      }
      g.globalAlpha = 1;
    }
    const pip = clamp(l.half * 0.085, 13, 24);
    const open = t.lines.filter((q) => !q.done);
    let corner: readonly [number, number] | null = null;
    // (while the word of the last break is there, the next sign, or the piece that is asked for, waits for its place)
    const after = clamp01((now - this.snapAt - this.snapLife) / 140);
    if (t.spec.sizes && open.length > 1) {
      // the piece that is asked for, as long as it is
      const right = this.handAt(t) > 0; const at = t.lines[next]!.at;
      // (as long as it is; only as thick as there is room for over the thing: the cloud never lies on it)
      const foot = l.cy - o.H - (l.low ? 10 : 22); const thin = clamp(((foot - 6) / 2.48 - 6) / 1.1 / o.H, 0.3, 0.9);
      const w = this.asked; w.kind = o.kind; w.right = right; w.seed = o.seed; w.lines = o.lines; w.a = right ? at : o.a; w.b = right ? o.b : at; w.fat = (thin * o.H) / (o.A * artOf(o.kind).thick);
      g.save(); g.globalAlpha = after;
      corner = IDEAS.want(g, w, cx + ((o.a + o.b) / 2) * o.A, foot, o.A, o.H * thin, p);
      g.restore();
    }
    if (many && !t.spec.sizes) {
      const any = open.length > 1 && open.every((q) => q.order === open[0]!.order);
      const left = open.length;
      for (let i = 0; i < t.lines.length; i++) {
        const q = t.lines[i]!;
        if (q.done || left < 1) continue;
        const now1 = (i === next || any) && !t.veiled;
        const hop = now1 && !this.still ? Math.abs(Math.sin(now / (now - this.nudgeAt < 900 ? 90 : 300))) * (now - this.nudgeAt < 900 ? 12 : 4) : 0;
        const c = o.curve.at(q.at, -(o.H + clamp(l.half * 0.1, 15, 26) + 7));
        drawPip(g, cx + c.x, cy + c.y - hop, pip * (now1 ? 1.12 : 0.9), any || t.veiled ? 0 : q.order - t.lines.length + left, now1, p);
      }
    }
    // the chip, high over the crease, clear of the bend
    const nextLineNow = t.lines[next];
    const asked = many ? nextLineNow?.rule ?? 'plain' : rule;
    if (!many || asked !== 'plain' || t.spec.each) {
      const cr = clamp(l.half * 0.135, 21, 38) * (many ? 0.86 : 1);
      const alarm = Math.max(t.stress, t.fray * 0.8, rule === 'spring' ? clamp01(t.strain / TUNE.spring.time) : 0);
      const full = rule === 'hold' ? t.stay : rule === 'fro' ? t.crack : rule === 'gentle' ? clamp01(Math.abs(t.drive)) : rule === 'heave' || rule === 'pile' ? t.crack : -1;
      const pop = easeOutCubic(clamp01((now - this.snapAt) / 1200));
      // it keeps clear of the crease, that rises as the ends go down
      const top = o.curve.at(k.crease, -o.H).y;
      const up = Math.max(o.H + cr + (l.low ? 14 : 26 + l.half * 0.08), cr + 16 - top) + (rule === 'beat' ? o.H * 1.9 : 0);
      // with several lines it stands over the dots of the line whose turn it is
      const over = many && nextLineNow ? o.curve.at(nextLineNow.at, -(o.H + clamp(l.half * 0.1, 15, 26) + 7)) : null;
      // (and never up in the haze under the bar of the screen)
      const chipX = corner ? corner[0] : over ? cx + over.x : cx + k.crease * o.A; const chipY = Math.max(cr + (l.low ? 2 : 30), corner ? corner[1] : over ? cy + over.y - pip - cr - 6 - (rule === 'beat' ? o.H * 1.2 : 0) : cy - up);
      g.save(); g.globalAlpha = after;
      const jig = this.still ? 0 : alarm > 0.35 ? Math.sin(now / 22) * 2.4 : lit ? Math.sin(now / 60) * 2 : 0;
      drawChip(g, asked, chipX + jig, chipY, cr * (lit ? 1.12 : 1) * lerp(0.9, 1, pop), full, alarm, p);
      g.restore();
    }
    // nobody has touched it for a while (at once, for a rule that has not been done yet): the way is shown
    const patience = this.shown.has(rule) ? 260 : 34;
    if (wait > patience && s.status === 'playing') this.drawHow(g, t, asked, (wait - patience) / 60);
  }

  /** The way, shown by a hand at the thing's end, or by a key that goes down as it should. */
  private drawHow(g: G, t: Thing, rule: Rule, sec: number): void {
    const { layout: l, body: o } = this;
    const round = rule === 'gentle' ? 3.4 : 2.3;
    const k = this.still ? 0.45 : (sec % round) / round;
    const show = showing(rule, k, t);
    this.demo = show.bend * clamp01(sec * 2);
    const fade = clamp01(sec * 4) * (this.still || rule === 'beat' ? 1 : clamp01((1 - k) * 9) * clamp01(k * 12 + 0.2));
    const cx = l.cx + this.shift; const cy = l.cy - this.lift;
    const side = this.handAt(t);
    const end = side < 0 ? o.a : o.b;
    g.save();
    g.globalAlpha = fade;
    if (this.by === 'keys') {
      const size = clamp(l.half * 0.17, 38, 58);
      const x = l.upright ? cx : cx + size * 2.4; const y = cy + o.H + size * 0.95 + 14;
      const lip = size * 0.14; const down = show.key ? lip * 0.85 : 0;
      slab(g, x - size * 1.25, y - size / 2 + down, size * 2.5, size, size * 0.26, '#ffffff', '#8fa3b5', lip - down);
      g.strokeStyle = '#1568a0'; g.lineWidth = size * 0.09; g.lineCap = g.lineJoin = 'round';
      g.beginPath(); g.moveTo(x - size * 0.5, y + down); g.lineTo(x - size * 0.5, y + size * 0.16 + down); g.lineTo(x + size * 0.5, y + size * 0.16 + down); g.lineTo(x + size * 0.5, y + down); g.stroke();
    } else {
      const c = o.curve.at(end * 0.93, 0);
      const x = cx + c.x; const y0 = cy + c.y;
      const far = l.reach * 0.86;
      const y = y0 + show.bend * far;
      // the way it goes: a soft arc from where the hand takes hold
      g.strokeStyle = this.pal.hint; g.lineWidth = Math.max(4, l.half * 0.022); g.lineCap = 'round';
      g.setLineDash([1, l.half * 0.05]);
      g.beginPath(); if (rule === 'fro') g.moveTo(x, y0 - far * 0.8); else g.moveTo(x, y0); g.lineTo(x, y0 + far * (rule === 'spring' ? 1.35 : rule === 'fro' ? 0.8 : 1)); g.stroke(); g.setLineDash([]);
      g.lineWidth = Math.max(2.5, l.half * 0.012); g.beginPath(); g.arc(x, y, clamp(l.half * 0.09, 16, 28) * (show.bend ? 0.85 : 1), 0, TAU); g.stroke();
      drawHand(g, x, y, clamp(l.half * 0.3, 46, 82));
    }
    g.restore();
  }
}

/** The colour of each friend's paws, a shade under its body (kit/cast.ts). */
const PAW: Record<FriendId, string> = { tup: '#e6c9a2', martinel: '#aa6a33', ilinca: '#58b80a', oac: '#5fb81f', mimi: '#f0559f', nori: '#48b4ea', sori: '#ffb900' };
