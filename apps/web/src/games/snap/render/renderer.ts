import { Particles, Shake, Surface, clamp, clamp01, easeInOut, easeOutBack, easeOutCubic, lerp, noise, slab, TAU } from '../../kit/canvas';
import type { FriendId } from '../../kit/cast';
import { StillPicture } from '../../kit/scenery';
import { drawWatcher, type Feeling } from '../../kit/watchers';
import { NO_BLEED, type Bleed } from '../../kit/run';
import { ENTER_STEPS, TUNE, nextLine } from '../engine/game';
import type { GameConfig, GameEvent, GameState, Rule, Thing, ThingKind } from '../engine/types';
import { Curve } from './curve';
import { Crumbs, WORD_MS, crumb, drawBurst, drawWord } from './effects';
import { GOES_TO, layoutFor, type GoodsId, type Layout } from './layout';
import { STUFF, type Palette } from './palette';
import { drawGoods, drawHalf, paintPlace, restOf, thingShadow, type Stored } from './scene';
import { drawChip, drawHand, drawPip, showing } from './signs';
import { SHAPE, drawThing, outline, radius, type Body, type Strain } from './things';

type G = CanvasRenderingContext2D;

/** The break's beat, in ms: held for a blink, thrown, then carried to whoever it is for. */
const HOLD_MS = 55;
const THROW_MS = 300;
const CARRY_MS = 380;
/** A friend's bites, and when it has eaten. */
const BITES = [160, 470, 780] as const;
const EATEN_MS = 1050;

interface Flying {
  on: boolean; born: number; what: Stored; A: number;
  x: number; y: number; turn: number; vx: number; vy: number; vr: number; curl: number;
  /** Which friend it goes to, or -1: to its place on the table (the `slot`th there). */
  who: number; id: GoodsId; slot: number;
}
interface Meal { what: Stored | null; at: number; bites: number }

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
  private words: Record<ThingKind, string> = { grisina: '', ciocolata: '', turture: '', creanga: '', verde: '', nuia: '' };
  /** A finger took hold over the crease: the thing is lifted clear of it. */
  private raised = false;
  readonly friends: [FriendId, FriendId] = ['tup', 'martinel'];

  private readonly surface: Surface;
  private readonly place = new StillPicture();
  private readonly crumbs = new Crumbs();
  private readonly shake = new Shake();
  private readonly party = new Particles(64);
  private readonly curve = new Curve();
  private readonly ghost = new Curve();
  private readonly fly: Flying[] = Array.from({ length: 8 }, () => ({ on: false, born: 0, what: { kind: 'grisina', right: false, seed: 1, lines: [0], a: -1, b: 1 }, A: 1, x: 0, y: 0, turn: 0, vx: 0, vy: 0, vr: 0, curl: 0, who: -1, id: 'jar', slot: 0 }));
  private readonly meals: [Meal, Meal] = [{ what: null, at: 0, bites: 0 }, { what: null, at: 0, bites: 0 }];
  private readonly store: Record<GoodsId, Stored[]> = { jar: [], plate: [], jug: [], nest: [] };
  private readonly coming: Record<GoodsId, number> = { jar: 0, plate: 0, jug: 0, nest: 0 };
  private readonly landed: Record<GoodsId, number> = { jar: -9999, plate: -9999, jug: -9999, nest: -9999 };
  private wanted: GoodsId[] = ['jar'];
  private cfg: GameConfig | null = null;
  private readonly body: Body = { kind: 'grisina', curve: this.curve, A: 1, H: 1, a: -1, b: 1, brokenA: false, brokenB: false, seed: 1, lines: [0] };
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
  private snapWord = '';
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

  set reducedMotion(on: boolean) { this.still = on; this.shake.reduced = on; this.crumbs.still = on; this.party.reduced = on; }
  get reducedMotion(): boolean { return this.still; }
  setPalette(pal: Palette, font: string): void { this.pal = pal; this.font = font; this.paint++; }
  resize(w: number, h: number, dpr: number, bleed: Bleed = NO_BLEED): void {
    if (this.surface.resize(w, h, dpr, bleed)) this.layout = layoutFor(this.surface.w, this.surface.h);
  }

  /** A new run: an empty picnic, and two friends of its own. */
  reset(friends?: readonly [FriendId, FriendId]): void {
    for (const f of this.fly) f.on = false;
    for (const m of this.meals) m.what = null;
    for (const id of ['jar', 'plate', 'jug', 'nest'] as const) { this.store[id].length = 0; this.coming[id] = 0; this.landed[id] = -9999; }
    if (friends) { this.friends[0] = friends[0]; this.friends[1] = friends[1]; }
    this.crumbs.clear(); this.party.clear(); this.shake.clear(); this.shown.clear();
    this.seen = this.speed = this.sway = this.swaySpeed = this.shift = this.lift = 0;
    this.snapAt = this.joyAt = this.ouchAt = this.nudgeAt = this.grabAt = -9999;
    this.who = 0; this.last = 0; this.raised = false;
  }

  /** Which way the hand that shows the way is held, and whether the thing is lifted clear of a finger. */
  heldBy(by: HandBy): void { this.by = by; }
  raise(on: boolean): void { this.raised = on; }
  say(words: Record<ThingKind, string>): void { this.words = words; }

  /** Whether a finger there would hide the crease. */
  overCrease(x: number, y: number): boolean { const l = this.layout; return Math.abs(x - l.cx) < l.half * 0.42 && Math.abs(y - l.cy) < 60; }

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
        case 'line': this.give(s, e.at, e.side, now, false); break;
        case 'snap':
          this.clean = e.clean;
          this.shown.add(s.thing.spec.rule);
          this.give(s, e.at, e.side, now, true);
          break;
        case 'enter': this.seen = 0; this.speed = this.still ? 0 : -3.2; this.shift = 0; this.nudgeAt = -9999; this.raised = false; break;
        case 'won':
          this.joyAt = now + 60_000;
          for (let i = 0; i < 6; i++) this.party.burst(l.cx + (i - 2.5) * l.half * 0.34, l.back, this.pal.party[i]!, 9, l.half * 2.6, clamp(l.half * 0.022, 3, 7), { angle: -Math.PI / 2, fan: 0.5, gravity: l.half * 4.2, life: 1500, square: true });
          break;
        default: break;
      }
    }
  }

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
    this.snapAt = now; this.snapX = x; this.snapY = y; this.snapWord = all || kind === 'ciocolata' ? this.words[kind] : '';
    this.joyAt = now;
    const force = clamp(0.8 + (s.input.push || s.input.grip ? 0.25 : 0), 0.8, 1.2);
    const size = l.half * 0.036;
    this.crumbs.burst(kind, x, y, all ? 34 : 20, size, 430 * force, l.back + 8, l.front - 10, 0, -0.75);
    this.crumbs.dust(kind, x, y, 9, l.half * 0.09);
    this.shake.kick(all ? 8 : 5);
    const food = kind === 'grisina' || kind === 'ciocolata';
    const dir = this.strain.dir;
    const throwOne = (pa: number, pb: number, way: -1 | 1, who: number) => {
      const f = this.fly.find((q) => !q.on);
      if (!f) return;
      const mid = (pa + pb) / 2;
      const c = o.curve.at(mid, 0);
      const id = GOES_TO[kind];
      f.on = true; f.born = now; f.A = o.A;
      f.what = { kind, right: way > 0, seed: o.seed, lines: o.lines, a: pa, b: pb };
      f.x = l.cx + this.shift + c.x + way * o.H * 0.3; f.y = l.cy - this.lift + c.y; f.turn = c.turn;
      f.vx = way * l.half * (0.72 + 0.4 * noise(o.seed + mid * 50)) * force; f.vy = -l.half * (1.15 + 0.4 * noise(o.seed + mid * 90 + 3)) - (dir > 0 ? 0 : l.half * 0.2);
      f.vr = -way * dir * (3 + noise(o.seed + mid * 70) * 1.8); f.curl = dir * SHAPE[kind].turn * 0.4;
      f.who = who; f.id = id;
      f.slot = who < 0 ? this.coming[id]++ : 0;
    };
    if (all) {
      // one half is shared at once, the other joins the picnic; the friends take turns
      const mate = food && kind === 'grisina' ? this.who++ % 2 : -1;
      throwOne(a, at, -1, mate === 0 ? 0 : -1);
      throwOne(at, b, 1, mate === 1 ? 1 : -1);
    } else throwOne(side < 0 ? a : at, side < 0 ? at : b, side, food ? (side < 0 ? 0 : 1) : -1);
    if (!all) { this.seen = 0; this.speed = this.still ? 0 : -dir * 4; }
  }

  /* ---------------- a frame ---------------- */

  /** Bends the spine to `bend` and sets what is left of the thing to be drawn (with `giving`, before that line gave). */
  private pose(t: Thing, bend: number, giving?: number): void {
    const { body: o, strain: k, layout: l } = this;
    const shape = SHAPE[t.spec.kind];
    o.kind = t.spec.kind; o.A = l.half; o.H = l.half * shape.thick;
    o.seed = 5 + (t.spec.lines?.length ?? 0) * 3;
    o.lines = t.lines.map((q) => q.at);
    o.a = -1; o.b = 1;
    const line = t.lines.find((q) => q.at === giving) ?? t.lines[Math.max(0, t.at)]!;
    for (const q of t.lines) if (q.done && q !== line) { if (q.at < line.at) o.a = Math.max(o.a, q.at); else o.b = Math.min(o.b, q.at); }
    o.brokenA = o.a > -1; o.brokenB = o.b < 1;
    k.crease = line.at; k.crack = t.crack; k.bend = bend; k.dir = bend < 0 ? -1 : 1;
    k.fray = t.fray; k.stress = t.stress; k.wear = t.spec.rule === 'fro' ? t.crack : 0;
    o.curve.bend(o.A, bend * shape.turn, line.at, lerp(shape.hinge[0], shape.hinge[1], t.crack), o.a, o.b);
  }

  draw(s: GameState, alpha: number, now: number): void {
    const { surface: sf, layout: l, pal: p } = this;
    const dt = this.last ? clamp((now - this.last) / 1000, 0, 0.05) : 0;
    this.last = now;
    if (this.cfg !== s.cfg) { this.cfg = s.cfg; this.wanted = [...new Set(s.cfg.things.map((t) => GOES_TO[t.kind]))]; }
    const g = sf.begin();
    this.place.draw(g, `${this.paint}|${sf.w}|${sf.h}|${sf.left}|${sf.top}`, sf.fullW, sf.fullH, sf.dpr, sf.left, sf.top, (c) => paintPlace(c, l, p, sf.left, sf.top, sf.fullW, sf.fullH));
    this.shake.step(dt);
    const t = s.thing;
    const there = s.phase !== 'after' && s.status !== 'won';
    this.settle(s, t, alpha, dt, now);
    this.drawFriends(g, s, now);
    g.save();
    g.translate(this.shake.x, this.shake.y);
    this.drawTable(g, s, now);
    if (there) this.drawWhole(g, s, t, now);
    this.drawFlying(g, now);
    this.crumbs.drawDust(g, dt);
    this.crumbs.draw(g, dt);
    this.party.draw(g, dt);
    g.restore();
    const since = now - this.snapAt;
    if (since < WORD_MS) drawWord(g, this.clean ? this.snapWord : '', l.cx, l.upright || l.low ? l.cy + l.half * 0.55 : this.snapY - l.half * 0.46, clamp(l.half * 0.3, 40, 92), since - HOLD_MS * 0.5, this.font, p, this.still, sf.left, sf.right);
    if (there && s.phase === 'work') this.drawSigns(g, s, t, now);
  }

  /** The bend that is seen, the leaves' swing, the lift: eased by the clock, never by the frame. */
  private settle(s: GameState, t: Thing, alpha: number, dt: number, now: number): void {
    const held = t.idle === 0 && s.phase === 'work' && now - this.ouchAt > 220;
    // (while the hand shows the way, the thing gives a little with it)
    const to = lerp(t.was, t.bend, alpha) + (this.still ? 0 : this.demo * 0.16);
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
    const o = this.body;
    this.pose(t, this.seen);
    const ease = 1 - Math.exp(-dt * (this.still ? 60 : 13));
    this.shift += (-((o.a + o.b) / 2) * o.A - this.shift) * ease;
    const lift = (this.raised ? 62 : 0) + (t.idle === 0 ? 5 : 0);
    this.lift += (lift - this.lift) * ease;
  }

  private drawFriends(g: G, s: GameState, now: number): void {
    const { layout: l, feeling: f, sf } = { layout: this.layout, feeling: this.feeling, sf: this.surface };
    const strain = s.phase === 'work' ? Math.abs(s.thing.bend) : 0;
    const joy = s.status === 'won' ? 1 : clamp01(1 - (now - this.joyAt) / 1100);
    g.save();
    g.beginPath(); g.rect(sf.left, sf.top, sf.fullW, l.back - 2 - sf.top); g.clip();
    // when the last has given, the friends come to the table: the picnic is ready
    const home = s.done >= s.cfg.things.length ? clamp01((now - this.snapAt - 560) / (this.still ? 1 : 620)) : 0;
    const e = easeInOut(home);
    for (let i = 0; i < 2; i++) {
      const own = l.friends[i]!;
      const u = own.u * lerp(1, l.upright ? 1.12 : 1.04, e);
      const at = { x: lerp(own.x, l.cx + (i ? 1 : -1) * l.half * (l.upright ? 0.44 : 0.5), e), y: lerp(own.y, l.back - u * 0.78, e) - Math.sin(home * Math.PI) * own.u * (this.still ? 0 : 1.3), u };
      const meal = this.meals[i]!;
      const eating = meal.what !== null;
      f.now = now; f.still = this.still; f.joy = eating ? 0.35 : joy;
      f.gasp = !eating && (strain > 0.74 && joy < 0.1 || now - this.ouchAt < 420);
      drawWatcher(g, this.friends[i]!, at.x, at.y, at.u, i, f, (l.cx - at.x) / (l.half * 0.7), l.upright ? 0.9 : (l.cy - at.y) / l.half, this.pal.shadow);
      if (eating) this.drawMeal(g, meal, at.x, at.y, at.u, i, now); else if (joy > 0) this.drawCheer(g, at.x, at.y, at.u, i, joy, now);
    }
    g.restore();
  }

  /** Both paws up and waving: the friend's joy, seen from afar as well. */
  private drawCheer(g: G, x: number, y: number, u: number, i: number, joy: number, now: number): void {
    const up = this.still ? 1 : Math.min(1, joy * 3);
    g.fillStyle = PAW[this.friends[i]!];
    g.beginPath();
    for (const k of [-1, 1]) {
      const wave = this.still ? 0 : Math.sin(now / 70 + i * 2 + (k > 0 ? 1.4 : 0)) * 0.13;
      const px = x + k * u * (0.98 + wave * 0.6); const py = y + u * (0.35 - up * 0.72) - Math.abs(wave) * u * 0.4;
      g.moveTo(px + u * 0.18, py); g.ellipse(px, py, u * 0.17, u * 0.25, k * 0.5, 0, TAU);
    }
    g.fill();
  }

  /** A friend with a piece in its paws: it goes in three bites. */
  private drawMeal(g: G, m: Meal, x: number, y: number, u: number, i: number, now: number): void {
    const w = m.what!;
    const age = now - m.at;
    let bites = 0;
    for (const b of BITES) if (age > b) bites++;
    if (bites > m.bites) { m.bites = bites; this.crumbs.burst(w.kind, x + (i ? -1 : 1) * u * 0.1, y + u * 0.2, 5, u * 0.07, 110, y + u * 0.8, y + u * 1.02, 0, -0.5); }
    if (age > EATEN_MS || bites >= 3) { if (age > EATEN_MS) { m.what = null; } return; }
    const left = 1 - bites / 3;
    const span = w.b - w.a;
    const near = clamp01((BITES[bites]! - age) / 120);
    const A = (u * 1.5) / span;
    const a = w.right ? w.a + span * (1 - left) : w.a;
    const b = w.right ? w.b : w.b - span * (1 - left);
    const bob = this.still ? 0 : (1 - near) * u * 0.14;
    drawHalf(g, w.kind, x, y + u * 0.46 - bob, A, (w.right ? 1 : -1) * 0.12, w.right, w.seed, w.lines, a, Math.max(a + 0.02, b));
    // its two paws, over the ends
    g.fillStyle = PAW[this.friends[i]!];
    g.beginPath();
    for (const k of [-1, 1]) { const px = x + k * u * 0.62 * Math.max(0.35, left); const py = y + u * 0.56 - bob; g.moveTo(px + u * 0.2, py); g.ellipse(px, py, u * 0.2, u * 0.17, 0, 0, TAU); }
    g.fill();
  }

  private drawTable(g: G, s: GameState, now: number): void {
    const { layout: l, pal: p, wanted } = this;
    const show = s.status === 'won' && !this.still ? 1 : 0;
    // crumbs of the slips stay on the cloth: how near it is to too many is seen, not only counted
    const kind = s.thing.spec.kind;
    for (let i = 0; i < Math.min(60, s.slips * 6); i++) crumb(g, l.cx + (noise(i * 3 + 7) - 0.5) * l.half * 1.9, lerp(l.back + 10, l.front - 6, noise(i * 3 + 8)), l.half * (0.012 + 0.016 * noise(i * 3 + 9)), 1.2, i, noise(i), STUFF[kind].crumbs[i % 4]!);
    if (s.phase !== 'after') { const c = this.body.curve; const x0 = c.at(this.body.a, 0).x; const x1 = c.at(this.body.b, 0).x; thingShadow(g, l, p, (x1 - x0) / 2, this.lift / 60); }
    for (let i = 0; i < wanted.length; i++) {
      const id = wanted[i]!;
      const at = l.goods(wanted, id);
      const since = now - this.landed[id];
      const hop = show ? Math.abs(Math.sin(now / 190 + i)) * at.u * 0.07 : 0;
      drawGoods(g, id, { x: at.x, y: at.y - hop, u: at.u }, this.store[id], p, this.still ? 0 : clamp01(1 - since / 380), now, this.still);
    }
  }

  /** The thing itself, come to the table and held over it. */
  private drawWhole(g: G, s: GameState, t: Thing, now: number): void {
    const { layout: l, body: o, strain: k } = this;
    const came = s.phase === 'enter' ? clamp01(1 - (s.wait - 0.5) / ENTER_STEPS) : 1;
    const a = Math.abs(t.drive);
    // it trembles when it is near to giving, and more when it is going wrong
    const near = this.still ? 0 : Math.max(clamp01((k.crack - 0.72) / 0.28) * clamp01(a * 2), t.stress * 0.9, t.fray * 0.6 * clamp01(a * 2), t.spec.rule === 'spring' ? clamp01((a - 0.6) * 1.6) : 0);
    const wob = near * l.half * 0.012;
    const bob = this.still ? 0 : Math.sin(now / 520) * 2.2 * (t.idle > 0 ? 1 : 0);
    g.save();
    g.translate(l.cx + this.shift + Math.sin(now * 0.12) * wob, l.cy - this.lift + bob + Math.cos(now * 0.151) * wob);
    if (came < 1) {
      g.globalAlpha = clamp01(came * 3.2);
      const e = this.still ? 1 : easeOutBack(came);
      g.translate(0, (e - 1) * l.half * 0.5);
      g.scale(0.72 + 0.28 * Math.min(1, e), 0.72 + 0.28 * e);
    }
    if (t.spec.rule === 'hold' && s.phase === 'work' && t.stay < 1) this.drawGhost(g, t, now);
    drawThing(g, o, k, this.sway);
    if (t.spec.rule === 'beat' && s.phase === 'work') this.drawFirefly(g, t, now);
    g.restore();
  }

  /** hold: the pose to bend it to, as a dashed outline that fills with light while it stays there. */
  private drawGhost(g: G, t: Thing, now: number): void {
    const o = this.body;
    const kind = t.spec.kind;
    const at = Math.abs(t.drive) >= TUNE.hold.low && Math.abs(t.drive) <= TUNE.hold.high;
    const keep = o.curve;
    // (the mark is on the side it is being bent to)
    const bend = TUNE.hold.low + (TUNE.hold.pose - TUNE.hold.low) * 0.5;
    this.ghost.bend(o.A, (t.drive < -0.05 ? -1 : 1) * bend * SHAPE[kind].turn, this.strain.crease, lerp(SHAPE[kind].hinge[0], SHAPE[kind].hinge[1], t.crack), o.a, o.b);
    o.curve = this.ghost;
    outline(g, o, o.H * 0.24);
    g.globalAlpha = at ? 0.5 : 0.22; g.fillStyle = at ? this.pal.burst : this.pal.hint; g.fill(); g.globalAlpha = 1;
    g.strokeStyle = at ? this.pal.burst : this.pal.hint; g.lineWidth = Math.max(2.5, o.H * 0.075); g.lineCap = 'round';
    g.setLineDash([o.H * 0.22, o.H * 0.26]); g.lineDashOffset = this.still ? 0 : -now / 40;
    g.stroke(); g.setLineDash([]);
    o.curve = keep;
  }

  /** beat: the firefly that flies along the thing, its light on the skin under it. */
  private drawFirefly(g: G, t: Thing, now: number): void {
    const o = this.body;
    const u = t.light;
    const gone = clamp01((1.4 - Math.abs(u)) / 0.2);
    const c = o.curve.at(clamp(u, -1.35, 1.35), -o.H * 2.1);
    const r = o.H * 0.44;
    const y = c.y + (this.still ? 0 : Math.sin(now / 90) * r * 0.25);
    const x = c.x;
    const spot = o.curve.at(clamp(u, -1, 1), -o.H * 0.2);
    g.fillStyle = '#fff3a0';
    if (Math.abs(u) < 1.02) for (const [size, al] of [[1.5, 0.16], [1.0, 0.2], [0.6, 0.24]] as const) { g.globalAlpha = al * (t.lit ? 1.7 : 1); g.beginPath(); g.ellipse(spot.x, spot.y, o.H * size, o.H * size * 0.86, spot.turn, 0, TAU); g.fill(); }
    for (const [size, al] of [[3.2, 0.14], [2.2, 0.2], [1.45, 0.32]] as const) { g.globalAlpha = al * gone * (t.lit ? 1.5 : 1); g.beginPath(); g.arc(x, y + r * 0.4, r * size, 0, TAU); g.fill(); }
    g.globalAlpha = gone;
    const flap = this.still ? 0.3 : Math.sin(now / 24) * 0.5;
    g.fillStyle = 'rgb(255 255 255 / 0.85)';
    g.beginPath(); g.ellipse(x - r * 0.62, y - r * 0.5, r * 0.72, r * 0.32, 0.5 + flap, 0, TAU); g.ellipse(x + r * 0.62, y - r * 0.5, r * 0.72, r * 0.32, -0.5 - flap, 0, TAU); g.fill();
    g.fillStyle = '#5b3a1c'; g.beginPath(); g.ellipse(x, y - r * 0.1, r * 0.42, r * 0.62, 0, 0, TAU); g.fill();
    g.fillStyle = '#ffd900'; g.beginPath(); g.ellipse(x, y + r * 0.46, r * 0.42, r * 0.5, 0, 0, TAU); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - r * 0.15, y - r * 0.36, r * 0.13, 0, TAU); g.arc(x + r * 0.17, y - r * 0.36, r * 0.13, 0, TAU); g.fill();
    g.fillStyle = '#1d1a22'; g.beginPath(); g.arc(x - r * 0.13, y - r * 0.34, r * 0.07, 0, TAU); g.arc(x + r * 0.19, y - r * 0.34, r * 0.07, 0, TAU); g.fill();
    g.globalAlpha = 1;
  }

  private drawFlying(g: G, now: number): void {
    const { layout: l, pal: p } = this;
    const since = now - this.snapAt;
    drawBurst(g, this.snapX, this.snapY, l.half * 0.4, this.clean ? since : -1, p, this.still);
    for (const f of this.fly) {
      if (!f.on) continue;
      const age = now - f.born;
      const span = f.what.b - f.what.a;
      const goods = l.goods(this.wanted, f.id);
      const rest = f.who < 0 ? restOf(f.id, f.slot) : null;
      const mate = f.who < 0 ? null : l.friends[f.who]!;
      const tx = rest ? goods.x + rest.x * goods.u : mate!.x;
      const ty = rest ? goods.y + rest.y * goods.u : mate!.y + mate!.u * 0.46;
      const tA = rest ? (rest.long * goods.u) / span : (mate!.u * 1.5) / span;
      const tTurn = rest ? (f.id === 'jar' ? rest.turn + (f.what.right ? 0 : Math.PI) : rest.turn) : f.what.right ? 0.12 : -0.12;
      const T = this.still ? 0 : clamp(age - HOLD_MS, 0, THROW_MS) / 1000;
      const G2 = l.half * 7;
      let x = f.x + f.vx * T; let y = f.y + f.vy * T + (G2 * T * T) / 2;
      let turn = f.turn + f.vr * T; let A = f.A;
      const k = clamp01((age - (this.still ? 40 : HOLD_MS + THROW_MS)) / CARRY_MS);
      if (k > 0) {
        const e = easeInOut(k);
        // the short way round
        let d = (tTurn - turn) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
        x = lerp(x, tx, e); y = lerp(y, ty, e) - (this.still ? 0 : Math.sin(e * Math.PI) * l.half * 0.28); turn += d * e; A = lerp(A, tA, e);
      }
      if (k >= 1) { this.arrive(f, now); continue; }
      // the piece rings straight again as it flies
      const ring = this.still ? 0 : f.curl * Math.exp(-T * 9) * Math.cos(T * 46);
      const mid = (f.what.a + f.what.b) / 2;
      const o = this.body;
      const keep = { kind: o.kind, A: o.A, H: o.H, a: o.a, b: o.b, brokenA: o.brokenA, brokenB: o.brokenB, seed: o.seed, lines: o.lines, curve: o.curve };
      o.kind = f.what.kind; o.A = A; o.H = A * SHAPE[f.what.kind].thick; o.a = f.what.a; o.b = f.what.b; o.brokenA = o.a > -1; o.brokenB = o.b < 1; o.seed = f.what.seed; o.lines = f.what.lines; o.curve = this.ghost;
      this.ghost.bend(A, ring, mid, 0, o.a, o.b).at(mid, 0);
      g.save();
      g.translate(x, y); g.rotate(turn - this.ghost.turn); g.translate(-this.ghost.x, -this.ghost.y);
      drawThing(g, o, null, this.still ? 0 : clamp(-f.vr * 0.12 * Math.exp(-T * 3), -0.5, 0.5));
      g.restore();
      Object.assign(o, keep);
    }
  }

  private arrive(f: Flying, now: number): void {
    f.on = false;
    if (f.who >= 0) { const m = this.meals[f.who]!; m.what = f.what; m.at = now; m.bites = 0; return; }
    this.store[f.id].push(f.what);
    this.landed[f.id] = now;
    const at = this.layout.goods(this.wanted, f.id);
    if (f.id !== 'jug') this.crumbs.burst(f.what.kind, at.x, at.y - at.u * 0.7, 4, at.u * 0.05, 90, at.y - 2, at.y + at.u * 0.2);
  }

  /* ---------------- signs ---------------- */

  private drawSigns(g: G, s: GameState, t: Thing, now: number): void {
    const { layout: l, body: o, strain: k, pal: p } = this;
    const rule = t.spec.rule;
    const cx = l.cx + this.shift; const cy = l.cy - this.lift;
    const wait = t.idle;
    // the marks at the crease: two small wedges that point at it, gone while it is bent
    const calm = clamp01(1 - Math.abs(this.seen) * 2.2);
    const lit = rule === 'beat' && t.lit;
    const r = radius(o, k.crease);
    const next = rule === 'order' ? nextLine(t) : t.at;
    const beatIt = this.still ? 0 : Math.sin(now / 260) * 2;
    if (calm > 0 && rule !== 'order') {
      g.globalAlpha = calm;
      for (const side of [-1, 1]) {
        const c = o.curve.at(k.crease, side * (r + 9 + beatIt + (o.kind === 'ciocolata' && side > 0 ? o.H * 0.17 : 0)));
        const w = clamp(l.half * 0.042, 7, 13);
        g.beginPath(); g.moveTo(cx + c.x, cy + c.y); g.lineTo(cx + c.x - w, cy + c.y + side * w * 1.35); g.lineTo(cx + c.x + w, cy + c.y + side * w * 1.35); g.closePath();
        g.lineJoin = 'round'; g.lineWidth = w * 0.7; g.strokeStyle = p.chipLip; g.stroke(); g.fillStyle = lit ? p.burst : p.chip; g.strokeStyle = g.fillStyle; g.lineWidth = w * 0.3; g.stroke(); g.fill();
      }
      g.globalAlpha = 1;
    }
    if (rule === 'order') {
      const left = t.lines.filter((q) => !q.done).length;
      for (let i = 0; i < t.lines.length; i++) {
        const q = t.lines[i]!;
        if (q.done || left < 1) continue;
        const now1 = i === next;
        const hop = now1 && !this.still ? Math.abs(Math.sin(now / (now - this.nudgeAt < 900 ? 90 : 300))) * (now - this.nudgeAt < 900 ? 12 : 4) : 0;
        const c = o.curve.at(q.at, -(o.H + clamp(l.half * 0.1, 15, 26) + 7));
        drawPip(g, cx + c.x, cy + c.y - hop, clamp(l.half * 0.085, 13, 24) * (now1 ? 1.12 : 0.9), q.order - t.lines.filter((z) => z.done).length, now1, p);
      }
    }
    // the chip, high over the crease, clear of the bend
    if (rule !== 'order') {
      const cr = clamp(l.half * 0.135, 21, 38);
      const alarm = Math.max(t.stress, t.fray * 0.8, rule === 'spring' ? clamp01(t.strain / TUNE.spring.time) : 0);
      const full = rule === 'hold' ? t.stay : rule === 'fro' ? t.crack : rule === 'gentle' ? clamp01(Math.abs(t.drive)) : -1;
      const pop = easeOutCubic(clamp01((now - this.snapAt) / 1200));
      const up = o.H + cr + (rule === 'beat' ? o.H * 1.9 : 24) + l.half * 0.17;
      const jig = this.still ? 0 : alarm > 0.35 ? Math.sin(now / 22) * 2.4 : lit ? Math.sin(now / 60) * 2 : 0;
      drawChip(g, rule, cx + k.crease * o.A + jig, l.low ? cy + o.H + cr + 20 : cy - up, cr * (lit ? 1.12 : 1) * lerp(0.9, 1, pop), full, alarm, p);
    }
    // nobody has touched it for a while (at once, for a rule that has not been done yet): the way is shown
    const patience = this.shown.has(rule) ? 260 : 34;
    if (wait > patience && s.status === 'playing') this.drawHow(g, t, (wait - patience) / 60, next);
  }

  /** The way, shown by a hand at the thing's end, or by a key that goes down as it should. */
  private drawHow(g: G, t: Thing, sec: number, next: number): void {
    const { layout: l, body: o } = this;
    const rule = t.spec.rule;
    const round = rule === 'gentle' ? 3.4 : 2.3;
    const k = this.still ? 0.45 : (sec % round) / round;
    const show = showing(rule, k, t);
    this.demo = show.bend * clamp01(sec * 2);
    const fade = clamp01(sec * 4) * (this.still || rule === 'beat' ? 1 : clamp01((1 - k) * 9) * clamp01(k * 12 + 0.2));
    const cx = l.cx + this.shift; const cy = l.cy - this.lift;
    const line = t.lines[next]!;
    const side = rule === 'order' && line.at < (o.a + o.b) / 2 && t.lines.filter((q) => !q.done).length > 1 ? -1 : 1;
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
