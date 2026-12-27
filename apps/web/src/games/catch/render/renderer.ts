import { Particles, ScorePops, Shake, Surface, TAU, clamp, clamp01, disc, easeInOut, easeOutBack, easeOutCubic, lerp, noise, slab, starPath } from '../../kit/canvas';
import { blinkAt, drawFriend, newFace } from '../../kit/cast';
import { CollectibleSprites, collectiblePalette, drawGlints, drawRays } from '../../kit/collectibles';
import type { Ghost } from '../../kit/duel';
import { inPlace, placeOf, type Place } from '../../kit/place';
import type { Bleed } from '../../kit/run';
import type { StageRenderer } from '../../kit/session';
import { drawPowerToken } from '../../kit/token';
import { BASKET, FIELD, GROUND_Y, HANG_Y, MORE_SEC, RIM_Y, POWER_STEPS, STEP_MS, STORK, multiplier, rimTime, stepsToRim } from '../engine/game';
import type { GameConfig, GameEvent, GameState, Item, PowerKind } from '../engine/types';
import type { LookId } from '../looks';
import { drawBees, drawBird, drawHedgehog, drawSides, drawSprig, type Seen } from './life';
import { bounceSign, drawMelon, drawStork, drawTrampoline } from './visit';
import type { BasketTone, Palette } from './palette';

/** A fruit's half-height in the picture's own unit, and the trees' spacing across the field. */
const FRUIT_R = 0.42;
const TREE = { first: 1.7, every: 3.3 } as const;
/** How long a caught fruit takes to sink into the basket. */
const SINK_MS = 190;
/** A timed power flickers for its last steps, so its end is no surprise. */
const ENDING = 110;
/** How long the clock that was given more time stays on the sky. */
const MORE_MS = 1500;
const lit = (left: number): boolean => left > ENDING || (left >> 3) % 2 === 0;

/** A fruit out of the game that still moves: missed and hopping on the grass, off the umbrella, up out of the basket at the end. */
interface Loose { on: boolean; x: number; y: number; vx: number; vy: number; turn: number; kind: Item['kind']; look: 'plain' | 'golden' | 'poison'; at: number; life: number }

/** Martinel's paws on the basket's rim: his own brown (kit/cast.ts; the cast's colours do not follow the theme). */
const PAW = '#aa572a';

/**
 * The Harvest's picture: the orchard to the screen's edges (the sky, the hills, the trees' crowns along the top, the
 * grass), and in the board's box the field, stretched to the box: a column of the field is as wide as the box allows
 * and a row as tall, so the same fall plays upright on a phone and wide on a desk. The crowns hold the fruit before it
 * drops, a shadow on the grass shows where each will land, and Martinel carries the basket. Flat shapes on darker
 * lips, as everything in Poiana; nothing is made while drawing. Each unit has its place (kit/place.ts): the green orchard, the
 * golden one of the late summer, the autumn storm; what falls and the basket look the same in all three.
 */
export class CatchRenderer implements StageRenderer<Palette> {
  reducedMotion = false;
  private look: LookId = 'wicker';
  /** A field unit across and down in pixels, and the unit the fruit, the friend and the basket's height are drawn by. */
  ux = 32;
  uy = 32;
  u = 32;
  /** The field's left edge and width in the box, the grass line, the basket's rim and its height. */
  x0 = 0;
  fw = 320;
  ground = 320;
  rim = 290;
  bh = 30;
  private readonly surface: Surface;
  private font = 'system-ui, sans-serif';
  private readonly sprites: CollectibleSprites;
  /** The fruit just caught, sinking into the basket and going along with it: `x` from the basket's middle. */
  private readonly sinking = Array.from({ length: 6 }, () => ({ on: false, x: 0, kind: 'apple' as Item['kind'], golden: false, at: 0 }));
  private readonly loose: Loose[] = Array.from({ length: 14 }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, turn: 0, kind: 'apple', look: 'plain', at: 0, life: 1 }));
  /** Where the basket was drawn last, how fast it goes (a field a second), and how far it leans into its run. */
  private bx = 0;
  private lastX = -1;
  private run = 0;
  private lean = 0;
  private readonly sparks = new Particles(140);
  private readonly points = new ScorePops(6);
  private readonly shake = new Shake();
  private readonly face = newFace();
  private lastDraw = 0;
  /** When the basket last caught (it squashes), when Martinel last cheered or gasped, when the umbrella last saved him. */
  private catchAt = -1e9;
  private cheerAt = -1e9;
  private gaspAt = -1e9;
  private shieldAt = -1e9;
  private goalAt = -1e9;
  private moreAt = -1e9;
  /** Where fruit last struck the trampoline, and when. */
  private readonly struck = Array.from({ length: 5 }, () => ({ x: 0, at: -1e9 }));
  private wonAt = -1e9;
  /** When the umbrella opened. */
  private openAt = -1e9;
  private hadShield = false;
  /** The basket's width as drawn: it springs to its real one. */
  private shownW = 0;
  private wideV = 0;

  /** Whose basket it is, where two play at once: a ribbon round it in the child's colour. */
  ribbon: { face: string; edge: string } | null = null;

  /** What those who live in the orchard see. */
  private readonly seen: Seen = { now: 0, still: false, x: 0, y: 0, joy: 0, gasp: false };

  /** The run whose place is drawn, that place, and the theme's palette as it is there. */
  private cfg: GameConfig | null = null;
  private place: Place = 1;
  private pal: Palette;

  constructor(canvas: HTMLCanvasElement, private theme: Palette) {
    const pal = this.pal = theme;
    this.surface = new Surface(canvas);
    this.sprites = new CollectibleSprites(collectiblePalette(pal, this.font));
  }

  /** The basket the child plays with (looks.ts). */
  setLook(look: LookId): void { this.look = look; }

  setPalette(pal: Palette, font: string): void {
    this.theme = pal;
    this.pal = inPlace(pal, this.place);
    this.font = font;
    this.sprites.setPalette(collectiblePalette(pal, font));
  }

  resize(width: number, height: number, dpr: number, bleed?: Bleed): void {
    const sf = this.surface;
    sf.resize(width, height, dpr, bleed);
    this.sprites.setScale(sf.dpr);
    const { w, h } = sf;
    // on a tall screen the grass under the basket is the thumb's: a finger slides there without hiding the catch
    const foot = h > w * 1.25 ? clamp(h * 0.13, 40, 110) : clamp(h * 0.06, 10, 40);
    this.ground = h - foot;
    // the field takes the box's width up to a little wider than it is tall; a low, wide box gets a wider field still,
    // so the basket is never small under a finger (and a hair's room at the sides for the basket's rim)
    this.fw = Math.min(w - 8, Math.max(this.ground * 1.15, 620));
    this.x0 = (w - this.fw) / 2;
    this.ux = this.fw / FIELD.w;
    const tall = this.ground / GROUND_Y;
    this.u = Math.max(6, Math.min(this.ux, tall * 1.35, Math.sqrt(this.ux * tall)));
    this.bh = this.u * 0.9;
    this.rim = this.ground - this.bh;
    this.uy = this.rim / RIM_Y;
    this.shownW = 0;
  }

  /** A place across the box (CSS pixels from its left) in field units from the field's left. */
  fieldX(px: number): number { return (px - this.x0) / this.ux; }
  private sx(x: number): number { return this.x0 + x * this.ux; }
  /** A height of the field in pixels: to the basket's rim by the field's own scale, from there to the grass by the basket's height. */
  private sy(y: number): number { return y <= RIM_Y ? y * this.uy : this.rim + ((y - RIM_Y) / (GROUND_Y - RIM_Y)) * this.bh; }

  /** A new run: nothing of the last one stays on the picture. */
  reset(): void {
    this.sparks.clear();
    this.points.clear();
    for (const g of this.sinking) g.on = false;
    for (const g of this.loose) g.on = false;
    this.shake.clear();
    this.catchAt = this.cheerAt = this.gaspAt = this.shieldAt = this.goalAt = this.moreAt = this.wonAt = this.openAt = -1e9;
    this.hadShield = false;
    this.shownW = this.wideV = this.run = this.lean = 0;
    this.lastX = -1;
  }

  /** A fruit let loose at (x, y) in pixels, its speeds in the drawing unit a second. */
  private fling(x: number, y: number, vx: number, vy: number, kind: Item['kind'], look: Loose['look'], at: number, life: number): void {
    let g = this.loose[0]!;
    for (const o of this.loose) { if (!o.on) { g = o; break; } if (o.at < g.at) g = o; }
    g.on = true; g.x = x; g.y = y; g.vx = vx; g.vy = vy; g.turn = 0; g.kind = kind; g.look = look; g.at = at; g.life = life;
  }

  /** Where points gathered at `x` show: beside the basket and never over the bear in it (D-170), behind his run, or on the fruit's side while he stands; at the field's edge, on the other side. */
  private beside(x: number): number {
    const side = Math.abs(this.run) > 0.1 ? -Math.sign(this.run) : x < this.bx ? -1 : 1;
    const at = this.bx + side * (this.shownW * 0.5 + this.u * 0.9);
    return at > this.x0 + this.u * 0.6 && at < this.x0 + this.fw - this.u * 0.6 ? at : this.bx * 2 - at;
  }

  /** What a step reported, as sparks, numbers, a squash and a shake. */
  onEvents(events: readonly GameEvent[], now: number): void {
    const { u, pal } = this;
    for (const e of events) {
      if (e.type === 'spawn') {
        // a leaf or two shaken loose where the fruit shows
        this.sparks.burst(this.sx(e.x), this.sy(HANG_Y) + u * 0.3, pal.leaf.light, 2, u * 2, u * 0.08, { gravity: u * 9, life: 620, square: true });
      } else if (e.type === 'catch') {
        const x = this.sx(e.x);
        this.catchAt = now;
        let g = this.sinking[0]!;
        for (const o of this.sinking) { if (!o.on) { g = o; break; } if (o.at < g.at) g = o; }
        const reach = Math.max(0, this.shownW * 0.5 - FRUIT_R * u);
        g.on = true; g.x = clamp(x - this.bx, -reach, reach); g.kind = e.kind; g.golden = e.golden; g.at = now;
        // (the longer the run of fruit, the more jumps out with each)
        this.sparks.burst(x, this.rim, e.golden ? pal.golden : pal.fruit[e.kind], e.golden ? 12 : 5 + Math.min(5, e.combo >> 1), u * 5, u * 0.1, { angle: -Math.PI / 2, fan: 1.1, gravity: u * 14, life: 520 });
        const hot = e.golden || e.combo >= 6;
        this.points.add(this.beside(x), this.rim - u * 1.1, e.points, hot ? pal.golden : pal.inkText, now, hot, u * 1.6);
        if (e.golden || (e.counted && e.combo % 5 === 0)) this.cheerAt = now;
      } else if (e.type === 'gift') {
        const x = this.sx(e.x);
        this.catchAt = now;
        this.cheerAt = now;
        this.sparks.burst(x, this.rim, pal.power[e.power].face, 12, u * 6, u * 0.11, { angle: -Math.PI / 2, fan: 1.4, life: 560 });
        this.sparks.burst(x, this.rim, pal.white, 5, u * 4, u * 0.08, { angle: -Math.PI / 2, fan: 1.4, life: 420 });
        this.points.add(this.beside(x), this.rim - u * 1.1, e.points, pal.inkText, now, false, u * 1.6);
      } else if (e.type === 'rotten') {
        const x = this.sx(e.x);
        if (e.shielded) {
          this.shieldAt = now;
          this.fling(x, this.rim - u * 2.2, x < this.x0 + this.fw / 2 ? 4 : -4, -9, 'apple', 'poison', now, 760);
          this.sparks.burst(x, this.rim - u * 1.8, pal.umbrella.face, 10, u * 5, u * 0.11, { gravity: u * 10, life: 640, square: true });
        } else {
          this.gaspAt = now;
          this.catchAt = now;
          this.shake.kick(u * 0.28);
          this.sparks.burst(x, this.rim, pal.rotten, 9, u * 4.5, u * 0.11, { angle: -Math.PI / 2, fan: 1.3, gravity: u * 12, life: 560 });
        }
      } else if (e.type === 'bounce') {
        const x = this.sx(e.x);
        const g = this.struck.reduce((a, b) => (b.at < a.at ? b : a));
        g.x = x; g.at = now;
        this.sparks.burst(x, this.ground - u * 0.3, pal.power.bounce.light, 5, u * 4, u * 0.09, { angle: -Math.PI / 2, fan: 1.2, gravity: u * 14, life: 420 });
      } else if (e.type === 'melon') {
        const x = this.sx(e.x);
        this.catchAt = this.cheerAt = now;
        this.shake.kick(u * 0.12);
        this.sparks.burst(x, this.rim, pal.fruit.berry, 12, u * 7, u * 0.13, { angle: -Math.PI / 2, fan: 1.3, gravity: u * 13, life: 700 });
        this.sparks.burst(x, this.rim, pal.golden, 10, u * 6, u * 0.11, { angle: -Math.PI / 2, fan: 1.5, gravity: u * 11, life: 760 });
        this.points.add(this.beside(x), this.rim - u * 1.1, e.points, pal.golden, now, true, u * 1.6);
      } else if (e.type === 'miss') {
        this.gaspAt = now - 350;
        if (e.counted) this.shake.kick(u * 0.14);
        // it hops on the grass and rolls off, away from the basket
        this.fling(this.sx(e.x), this.ground - u * 0.3, this.sx(e.x) < this.bx ? -1.6 : 1.6, -5.2, e.kind, 'plain', now, 720);
        this.sparks.burst(this.sx(e.x), this.ground, pal.grassDark, 5, u * 3, u * 0.08, { angle: -Math.PI / 2, fan: 1.2, gravity: u * 16, life: 380, square: true });
      } else if (e.type === 'gone') {
        if (e.variant === 'rotten') this.sparks.burst(this.sx(e.x), this.ground, pal.rotten, 4, u * 2.5, u * 0.08, { angle: -Math.PI / 2, fan: 1.2, gravity: u * 16, life: 380, square: true });
      } else if (e.type === 'goal' || e.type === 'wave') {
        this.cheerAt = now;
        if (e.type === 'goal') this.goalAt = now;
        this.sparks.burst(this.bx, this.rim - u * 0.6, pal.golden, 14, u * 7, u * 0.11, { angle: -Math.PI / 2, fan: 1.5, gravity: u * 9, life: 760 });
      } else if (e.type === 'more') {
        this.moreAt = now;
        this.cheerAt = now;
        this.points.say(this.x0 + this.fw / 2, this.sy(5) - u * (this.reducedMotion ? 2.5 : 1.9), `+${MORE_SEC} s`, pal.golden, now);
      } else if (e.type === 'won') {
        this.cheerAt = this.wonAt = now;
        // the harvest jumps up out of the basket for joy
        const kinds = this.cfg?.rules.kinds ?? ['apple'];
        const wanted = this.cfg?.goal?.type === 'kind' ? this.cfg.goal.kind : undefined;
        if (!this.reducedMotion) for (let i = 0; i < 9; i++) this.fling(this.bx + (i % 3 - 1) * u * 0.4, this.rim, ((i * 5) % 9 - 4) * 1.15, -14.5 - (i % 3) * 2.2, wanted ?? kinds[i % kinds.length]!, i % 4 === 1 ? 'golden' : 'plain', now + 60 + i * 65, 1250);
        const colors = pal.fruit;
        for (let i = 0; i < 6; i++) this.sparks.burst(this.sx(0.8 + i * 1.7), this.sy(3.2), i % 3 === 0 ? pal.golden : i % 3 === 1 ? colors.apple : pal.leaf.light, 7, u * 7, u * 0.12, { gravity: u * 14, life: 900, square: true });
      } else if (e.type === 'lost') {
        this.gaspAt = now;
      }
    }
  }

  /** The record falls: a fountain of gold from each lower corner of the board. */
  record(now: number): void {
    const { u, pal } = this;
    this.cheerAt = now;
    for (const side of [-1, 1]) this.sparks.burst(side < 0 ? this.x0 + u * 0.4 : this.x0 + this.fw - u * 0.4, this.ground, pal.golden, 16, u * 16, u * 0.12, { gravity: u * 14, angle: -Math.PI / 2 - side * 0.28, fan: 0.26, life: 1300, square: true });
  }

  /** `other`: the child who plays in the other half of the screen (kit/duel.ts): where their basket is, and how wide. */
  draw(s: GameState, alpha: number, now: number, other?: Ghost | null): void {
    if (s.cfg !== this.cfg) {
      this.cfg = s.cfg;
      this.place = placeOf(s.cfg);
      this.pal = inPlace(this.theme, this.place);
    }
    const { surface: sf, pal, u } = this;
    const ctx = sf.begin();
    const dt = Math.min(0.05, Math.max(0, (now - this.lastDraw) / 1000));
    this.lastDraw = now;
    this.sparks.reduced = this.reducedMotion;
    this.shake.reduced = this.reducedMotion;
    this.shake.step(dt);

    this.watch(s, now);
    this.backdrop(ctx, s, now);
    drawSides(ctx, pal, sf.left, this.x0, this.x0 + this.fw, sf.right, this.ground, u, this.seen, this.place);

    ctx.save();
    ctx.translate(this.shake.x, this.shake.y);
    if (other) this.drawOther(ctx, other, lerp(s.basket.px, s.basket.x, alpha));
    this.shadows(ctx, s, alpha);
    if (s.power.bounce > 0) this.trampoline(ctx, s.power.bounce, now);
    if (s.stork) this.stork(ctx, s.stork, now);
    const bx = this.sx(lerp(s.basket.px, s.basket.x, alpha));
    // the basket's width comes to its real one over a moment
    const full = s.basket.w * this.ux;
    if (this.reducedMotion || this.shownW <= 0) { this.shownW = full; this.wideV = 0; } else {
      this.wideV += ((full - this.shownW) * 420 - this.wideV * 24) * dt;
      this.shownW += this.wideV * dt;
    }
    // he leans into his run, and the other way for a moment as he stops; quick turns kick up grass
    if (this.lastX >= 0 && dt > 0 && !this.reducedMotion) {
      const v = clamp((bx - this.lastX) / dt / (this.ux * BASKET.speed), -1, 1);
      if (Math.abs(v - this.run) > 0.7 && Math.abs(v) > 0.4) this.sparks.burst(bx - Math.sign(v) * this.shownW * 0.3, this.ground, pal.grassDark, 3, u * 2.4, u * 0.08, { angle: -Math.PI / 2 - Math.sign(v) * 0.7, fan: 0.5, gravity: u * 14, life: 320, square: true });
      this.run = v;
      this.lean += (v * 0.11 * Math.min(1, (u * 2.6) / this.shownW) - this.lean) * Math.min(1, dt * 14);
    }
    this.lastX = bx;
    this.scattered(ctx, now, dt);
    // after the last fruit the two go on hopping
    const won = s.status === 'won' && !this.reducedMotion ? Math.abs(Math.sin(((now - this.wonAt) / 480) * Math.PI)) : 0;
    ctx.save();
    ctx.translate(bx, this.ground - won * u * 0.55);
    ctx.rotate(this.lean);
    ctx.translate(-bx, -this.ground);
    this.friend(ctx, s, bx, now);
    ctx.restore();
    this.items(ctx, s, alpha, now);
    this.bx = bx;
    ctx.save();
    ctx.translate(bx, this.ground - won * u * 0.55);
    ctx.rotate(this.lean);
    ctx.translate(-bx, -this.ground);
    // a fruit just caught goes in behind the basket's front
    for (const g of this.sinking) {
      if (!g.on) continue;
      const t = (now - g.at) / SINK_MS;
      if (t >= 1) { g.on = false; continue; }
      const k = this.reducedMotion ? 0.4 : clamp01(t);
      const r = FRUIT_R * u * (g.golden ? 1.08 : 1) * (1 - 0.14 * k);
      this.sprites.draw(ctx, g.kind, g.golden ? 'golden' : 'plain', bx + g.x, this.rim - r * 0.5 + k * k * r * 1.4, r);
    }
    this.basket(ctx, s, bx, now);
    ctx.restore();
    if (now - this.moreAt < MORE_MS) this.clock(ctx, now - this.moreAt);
    ctx.restore();

    this.sparks.draw(ctx, dt);
    this.points.draw(ctx, now, clamp(u * 0.5, 13, 26), this.font, pal.popEdge, this.reducedMotion, this.x0, this.x0 + this.fw);
  }

  /** The other child's basket, with the top of the bear's head over it: on the grass, under all that falls and under the child's own. */
  private drawOther(ctx: CanvasRenderingContext2D, g: Ghost, mine: number): void {
    const { u, bh } = this;
    const at = g.at(0);
    const wide = g.now[1]!;
    // (right behind the child's own it would not be seen: there it stands a little beside, towards the field's middle; and always a step further back, so that the two never look like one wide basket)
    const beside = 0.55 * clamp01(1.3 - Math.abs(at - mine)) * clamp((FIELD.w / 2 - mine) * 3, -1, 1);
    const w = wide * this.ux;
    g.figure(ctx, this.sx(at + beside), this.rim - u * 0.3, w / 2 + u * 0.2, `basket ${wide.toFixed(2)}`, (c) => {
      const rimH = Math.max(5, u * 0.24);
      const foot = w * 0.4;
      c.beginPath();
      c.moveTo(-w / 2, 0); c.lineTo(w / 2, 0); c.lineTo(foot, bh * 0.75); c.quadraticCurveTo(foot, bh, foot - bh * 0.25, bh);
      c.lineTo(-foot + bh * 0.25, bh); c.quadraticCurveTo(-foot, bh, -foot, bh * 0.75); c.closePath();
      c.roundRect(-w / 2 - u * 0.07, -rimH * 0.45, w + u * 0.14, rimH, rimH / 2);
      c.fill();
      // (all of him would be the largest thing on the grass: he peeps out)
      c.beginPath();
      c.ellipse(0, 0, u * 0.68, u * 0.62, 0, Math.PI, 0);
      for (const side of [-1, 1]) { c.moveTo(side * u * 0.52 + u * 0.24, -u * 0.52); c.arc(side * u * 0.52, -u * 0.52, u * 0.24, 0, TAU); }
      c.fill();
    });
  }

  /** The fruit out of the game: they fly, hop on the grass and fade (with reduced motion they lie where they fell). */
  private scattered(ctx: CanvasRenderingContext2D, now: number, dt: number): void {
    const { u } = this;
    for (const g of this.loose) {
      if (!g.on || now < g.at) continue;
      const t = (now - g.at) / g.life;
      if (t >= 1) { g.on = false; continue; }
      const r = FRUIT_R * u * 0.94;
      let flat = 0;
      if (!this.reducedMotion) {
        g.vy += 30 * dt;
        g.x += g.vx * u * dt;
        g.y += g.vy * u * dt;
        g.turn += g.vx * dt * 1.6;
        const floor = this.ground - r * 0.5;
        if (g.y > floor && g.vy > 0) { g.y = floor; g.vy *= -0.42; g.vx *= 0.7; }
        flat = clamp01(1 - (floor - g.y) / (r * 0.5)) * 0.14;
      }
      ctx.save();
      ctx.globalAlpha = Math.min(1, (1 - t) * 3);
      ctx.translate(g.x, g.y);
      ctx.scale(1 + flat, 1 - flat);
      ctx.rotate(g.turn);
      this.sprites.draw(ctx, g.kind, g.look, 0, 0, r);
      ctx.restore();
    }
  }

  /** More time: a round clock comes up on the sky, its hand runs back and the time won fills in behind it. */
  private clock(ctx: CanvasRenderingContext2D, age: number): void {
    const { u, pal } = this;
    const still = this.reducedMotion;
    const t = age / MORE_MS;
    const r = u * 1.35 * (still ? 1 : easeOutBack(clamp01(t * 5)) * (1 - 0.3 * clamp01((t - 0.85) / 0.15)));
    const back = still ? 1 : easeInOut(clamp01((t - 0.18) / 0.45));
    if (r <= 0) return;
    ctx.save();
    ctx.globalAlpha = 1 - clamp01((t - 0.85) / 0.15);
    ctx.translate(this.x0 + this.fw / 2, this.sy(5));
    ctx.fillStyle = pal.power.slow.edge;
    ctx.beginPath(); ctx.roundRect(-r * 0.16, -r * 1.36, r * 0.32, r * 0.4, r * 0.08); ctx.fill();
    disc(ctx, 0, 0, r * 1.14, pal.power.slow.face, pal.power.slow.edge, Math.max(2, r * 0.1), pal.power.slow.light);
    ctx.fillStyle = pal.white;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.88, 0, TAU); ctx.fill();
    const top = -Math.PI / 2;
    ctx.fillStyle = pal.golden;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r * 0.88, top - back * Math.PI * 1.25, top); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = pal.power.slow.edge;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(2, r * 0.07);
    ctx.beginPath();
    for (let i = 0; i < 12; i += 3) { const a = (i / 12) * TAU; ctx.moveTo(Math.cos(a) * r * 0.74, Math.sin(a) * r * 0.74); ctx.lineTo(Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.66); }
    ctx.stroke();
    ctx.lineWidth = Math.max(3, r * 0.13);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r * 0.42);
    const a = top - back * Math.PI * 1.25;
    ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r * 0.64, Math.sin(a) * r * 0.64);
    ctx.stroke();
    ctx.restore();
  }

  /* ---------------- the orchard ---------------- */

  private backdrop(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    const { surface: sf, pal, u, ux, uy, ground, place } = this;
    const time = this.reducedMotion ? 0 : now;
    sf.fill(pal.sky);

    // clouds that drift, each a few round shapes on a flat foot
    ctx.fillStyle = pal.cloud;
    const span = sf.fullW + u * 6;
    for (let i = 0; i < 3; i++) {
      const x = sf.left - u * 3 + ((noise(i + 11) * span + time * 0.004 * (1 + i * 0.4)) % span);
      const y = (3.3 + i * 1.7) * uy;
      const k = u * (0.9 - i * 0.14) * (place === 3 ? 1.5 : 1);
      ctx.beginPath();
      ctx.arc(x - k * 0.7, y, k * 0.42, 0, TAU);
      ctx.arc(x, y - k * 0.22, k * 0.6, 0, TAU);
      ctx.arc(x + k * 0.75, y, k * 0.46, 0, TAU);
      ctx.roundRect(x - k * 1.1, y - k * 0.04, k * 2.3, k * 0.46, k * 0.23);
      ctx.fill();
    }

    // far hills
    ctx.fillStyle = pal.hill;
    ctx.beginPath();
    const wide = Math.max(this.fw * 0.62, u * 5);
    for (let i = Math.floor((sf.left - this.x0) / wide) - 1, x = this.x0 + i * wide; x < sf.right + wide; i++, x += wide) {
      ctx.moveTo(x + wide * 0.75, ground);
      ctx.ellipse(x, ground, wide * 0.75, uy * (1.5 + noise(i + 40) * 1.3), 0, 0, Math.PI, true);
    }
    ctx.fill();
    if (place === 2) this.hayBales(ctx, wide);
    if (place === 3) this.blownLeaves(ctx, time / 1000);

    // the trees: a trunk under each crown, as far as the screen goes
    const first = Math.floor((sf.left - this.sx(TREE.first)) / (TREE.every * ux)) - 1;
    const last = Math.ceil((sf.right - this.sx(TREE.first)) / (TREE.every * ux)) + 1;
    const band = (HANG_Y - 0.35) * uy;
    // (pale, so a falling fruit is never lost against one; wider at the root)
    const tw = u * 0.34;
    const root = u * 0.62;
    const flare = Math.min(u * 2.2, (ground - band) * 0.4);
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass ? pal.trunk.light : pal.trunk.face;
      ctx.beginPath();
      for (let k = first; k <= last; k++) {
        const x = this.sx(TREE.first + TREE.every * k);
        if (pass) {
          // the bark's light side
          ctx.rect(x - tw * 0.62, band, tw * 0.5, ground - flare - band);
        } else {
          ctx.moveTo(x - tw, band);
          ctx.lineTo(x + tw, band);
          ctx.lineTo(x + tw, ground - flare);
          ctx.quadraticCurveTo(x + tw, ground - flare * 0.2, x + root * 1.5, ground);
          ctx.lineTo(x - root * 1.5, ground);
          ctx.quadraticCurveTo(x - tw, ground - flare * 0.2, x - tw, ground - flare);
          ctx.closePath();
        }
      }
      ctx.fill();
    }
    this.underTrees(ctx, first, last);
    // the crowns: one leafy band along the top, fuller over each trunk, on its darker lip
    const lip = Math.max(2, u * 0.13);
    const each = (TREE.every * ux) / 4;
    for (let pass = 0; pass < 2; pass++) {
      const dy = pass ? 0 : lip;
      ctx.fillStyle = pass ? pal.leaf.face : pal.leaf.edge;
      ctx.beginPath();
      ctx.rect(sf.left, sf.top, sf.fullW, band - sf.top + dy);
      for (let k = first; k <= last; k++) {
        const x = this.sx(TREE.first + TREE.every * k);
        for (let j = 0; j < 4; j++) {
          const cx = x + (j - 1.5) * each;
          const ry = uy * ((j === 1 || j === 2 ? 1.6 : 1.1) + noise(k * 4 + j) * 0.3);
          ctx.moveTo(cx + each * 0.72, band + dy);
          ctx.ellipse(cx, band + dy, each * 0.72, ry, 0, 0, TAU);
        }
      }
      ctx.fill();
    }
    // light on the leaves: each round of them has its lit side, and a few single leaves show
    ctx.fillStyle = pal.leaf.light;
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    for (let k = first; k <= last; k++) {
      const x = this.sx(TREE.first + TREE.every * k);
      for (let j = 0; j < 4; j++) {
        const cx = x + (j - 1.5) * each - each * 0.08;
        const ry = uy * ((j === 1 || j === 2 ? 1.6 : 1.1) + noise(k * 4 + j) * 0.3) * 0.62;
        ctx.moveTo(cx + each * 0.46, band - uy * 0.12);
        ctx.ellipse(cx, band - uy * 0.12, each * 0.46, ry, 0, 0, TAU);
      }
    }
    ctx.fill();
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    for (let k = first; k <= last; k++) {
      const x = this.sx(TREE.first + TREE.every * k);
      for (let j = 0; j < 3; j++) {
        const cx = x + (noise(k * 7 + j) - 0.5) * each * 3.2;
        const cy = band + uy * (0.1 + noise(k * 5 + j + 3) * 0.9);
        const l = u * 0.2;
        for (const way of [-1, 1]) {
          // a pair of pointed leaves from one stalk
          ctx.moveTo(cx, cy);
          ctx.quadraticCurveTo(cx + way * l * 0.4, cy - l * 0.9, cx + way * l * 1.5, cy - l * 0.35);
          ctx.quadraticCurveTo(cx + way * l * 0.9, cy + l * 0.5, cx, cy);
        }
      }
    }
    ctx.fill();
    ctx.globalAlpha = 1;

    // the grass, to the screen's bottom: a sunlit edge, tufts and a few flowers
    const top = ground - u * 0.32;
    ctx.fillStyle = pal.grass;
    ctx.fillRect(sf.left, top, sf.fullW, sf.bottom - top);
    ctx.fillStyle = pal.grassLight;
    ctx.fillRect(sf.left, top, sf.fullW, Math.max(2, u * 0.1));
    const gap = u * 1.15;
    const depth = sf.bottom - ground;
    ctx.fillStyle = pal.grassDark;
    ctx.beginPath();
    for (let i = Math.floor((sf.left - this.x0) / gap), x = this.x0 + i * gap; x < sf.right; i++, x += gap) {
      const tx = x + noise(i) * gap * 0.7;
      const ty = ground + u * 0.3 + noise(i + 90) * Math.max(0, depth - u * 0.5);
      const t = u * 0.13;
      ctx.moveTo(tx - t * 1.6, ty); ctx.lineTo(tx - t * 0.9, ty - t * 1.7); ctx.lineTo(tx - t * 0.3, ty);
      ctx.lineTo(tx + t * 0.2, ty - t * 2.3); ctx.lineTo(tx + t * 0.8, ty); ctx.lineTo(tx + t * 1.3, ty - t * 1.5); ctx.lineTo(tx + t * 1.8, ty);
    }
    ctx.fill();
    if (depth > u * 1.2) {
      for (let i = Math.floor((sf.left - this.x0) / (gap * 2.3)), x = this.x0 + i * gap * 2.3; x < sf.right; i++, x += gap * 2.3) {
        const fx = x + noise(i + 200) * gap * 1.6;
        const fy = ground + u * 0.7 + noise(i + 300) * (depth - u * 1.1);
        ctx.fillStyle = pal.flowers[((i % 3) + 3) % 3]!;
        ctx.beginPath();
        for (let p = 0; p < 5; p++) {
          const px = fx + Math.cos(p * 1.257) * u * 0.1;
          const py = fy + Math.sin(p * 1.257) * u * 0.1;
          ctx.moveTo(px + u * 0.075, py); ctx.arc(px, py, u * 0.075, 0, TAU);
        }
        ctx.fill();
        ctx.fillStyle = pal.golden;
        ctx.beginPath(); ctx.arc(fx, fy, u * 0.055, 0, TAU); ctx.fill();
      }
    }

    // the wind: a few strokes that run its way, each with a small arrow's head (they stand still under reduced motion)
    const blow = clamp01(Math.abs(s.wind) / 0.5);
    if (blow > 0.05) {
      const dir = s.wind > 0 ? 1 : -1;
      ctx.strokeStyle = pal.wind;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(2, u * 0.07);
      ctx.globalAlpha = 0.6 * blow;
      ctx.beginPath();
      const run = this.fw + u * 4;
      for (let i = 0; i < 5; i++) {
        const along = (noise(i + 60) + (time / 1000) * (0.16 + i * 0.03)) % 1;
        const x = this.x0 - u * 2 + (dir > 0 ? along : 1 - along) * run;
        const y = (3 + i * 1.45) * uy;
        const len = u * (0.9 + noise(i + 70) * 0.7);
        ctx.moveTo(x - dir * len, y);
        ctx.lineTo(x, y);
        ctx.moveTo(x - dir * u * 0.22, y - u * 0.17);
        ctx.lineTo(x, y);
        ctx.lineTo(x - dir * u * 0.22, y + u * 0.17);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  /** What the orchard sees at this moment: the lowest fruit that falls, a catch to be glad of, a fright. */
  private watch(s: GameState, now: number): void {
    const { seen } = this;
    let low = 0;
    seen.x = this.bx; seen.y = this.rim;
    for (const it of s.items) if (it.y > low && it.y < RIM_Y) { low = it.y; seen.x = this.sx(it.x); seen.y = this.sy(it.y); }
    seen.now = now; seen.still = this.reducedMotion;
    seen.gasp = s.status === 'lost' || (now >= this.gaspAt && now - this.gaspAt < 900);
    seen.joy = seen.gasp ? 0 : s.status === 'won' ? 1 : clamp01(1 - (now - this.cheerAt) / 1100);
  }

  /** Round bales of hay on the hills, pale and far away. */
  private hayBales(ctx: CanvasRenderingContext2D, wide: number): void {
    const { surface: sf, pal, u, uy, ground } = this;
    const r = u * 0.52;
    for (let pass = 0; pass < 3; pass++) {
      ctx.fillStyle = pass === 1 ? pal.hay.light : pal.hay.face;
      ctx.beginPath();
      for (let i = Math.floor((sf.left - this.x0) / wide) - 1, x = this.x0 + i * wide; x < sf.right + wide; i++, x += wide) {
        const cx = x + wide * (noise(i + 41) * 0.1 - 0.38);
        const cy = ground - uy * (1.5 + noise(i + 40) * 1.3) * 0.72;
        if (!pass) { ctx.roundRect(cx - r * 0.4, cy - r, r * 2, r * 2, r); continue; }
        // its round end, and the turns of the straw on it
        const d = pass === 1 ? r : r * 0.3;
        ctx.moveTo(cx + d * 0.9, cy);
        ctx.ellipse(cx, cy, d * 0.9, d, 0, 0, TAU);
      }
      ctx.fill();
    }
  }

  /** What stands by the trunks: a nesting box and bushes in flower in the spring, hives and a ladder in the late summer, heaps of leaves in the autumn. */
  private underTrees(ctx: CanvasRenderingContext2D, first: number, last: number): void {
    const { pal, u, ux, uy, ground, seen } = this;
    for (let k = first; k <= last; k++) {
      const x = this.sx(TREE.first + TREE.every * k);
      if (this.place === 1 && k % 2) {
        // a nesting box on the trunk: its roof, its door and the perch
        const w = u * 0.86;
        const y = ground - Math.min(ground - uy * 5.2, u * 4.6);
        ctx.fillStyle = pal.hay.face;
        ctx.beginPath(); ctx.roundRect(x - w * 0.42, y, w * 0.84, w, w * 0.08); ctx.fill();
        ctx.fillStyle = pal.trunk.edge;
        ctx.beginPath();
        ctx.moveTo(x - w * 0.62, y + w * 0.1); ctx.lineTo(x, y - w * 0.42); ctx.lineTo(x + w * 0.62, y + w * 0.1); ctx.closePath();
        ctx.moveTo(x + w * 0.19, y + w * 0.44); ctx.arc(x, y + w * 0.44, w * 0.19, 0, TAU);
        ctx.roundRect(x - w * 0.05, y + w * 0.74, w * 0.1, w * 0.12, w * 0.04);
        ctx.fill();
        drawBird(ctx, pal, x, y - w * 0.36, u, seen, k);
      } else if (this.place === 1) {
        // a bush with a few blossoms
        const bx = x + Math.min(ux * 1.1, u * 1.75);
        ctx.fillStyle = pal.bush;
        ctx.beginPath();
        ctx.ellipse(bx - u * 0.55, ground, u * 0.62, u * 0.72, 0, Math.PI, 0);
        ctx.ellipse(bx + u * 0.6, ground, u * 0.6, u * 0.62, 0, Math.PI, 0);
        ctx.ellipse(bx, ground, u * 0.72, u * 1.12, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = pal.flowers[0]!;
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const px = bx + (-0.72 + i * 0.36) * u;
          const py = ground - u * (0.42 + noise(k * 3 + i + 9) * 0.36 + (i === 2 ? 0.25 : 0));
          ctx.moveTo(px + u * 0.075, py); ctx.arc(px, py, u * 0.075, 0, TAU);
        }
        ctx.fill();
      } else if (this.place === 3) {
        ctx.fillStyle = pal.blown;
        ctx.beginPath();
        ctx.ellipse(x + u * 0.7, ground, u * (0.9 + noise(k + 5) * 0.4), u * 0.55, 0, Math.PI, 0);
        ctx.ellipse(x - u * 0.6, ground, u * 0.7, u * 0.42, 0, Math.PI, 0);
        ctx.fill();
        // (beside the field the friends sit)
        if (k % 2 && x > this.x0 && x + u * 2 < this.x0 + this.fw) drawHedgehog(ctx, pal, x + u * 1.35, ground - u * 0.3, u, seen, k);
      } else if (k % 2) {
        // a ladder against the tree: its two rails and its rungs in one stroke
        const foot = x + Math.min(ux * 1.05, u * 2);
        const head = x + u * 0.15;
        const tall = Math.min(ground - uy * 4.4, u * 6);
        ctx.strokeStyle = pal.trunk.edge;
        ctx.lineWidth = Math.max(2, u * 0.12);
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (const side of [-0.3, 0.3]) { ctx.moveTo(foot + side * u, ground); ctx.lineTo(head + side * u * 0.75, ground - tall); }
        const rungs = Math.round(tall / (u * 0.75));
        for (let i = 1; i < rungs; i++) {
          const at = i / rungs;
          const rx = lerp(foot, head, at);
          const half = u * lerp(0.3, 0.225, at);
          ctx.moveTo(rx - half, ground - tall * at); ctx.lineTo(rx + half, ground - tall * at);
        }
        ctx.stroke();
      } else {
        // a straw hive on its bench: four rings, narrower to the top, and its door
        const hx = x + Math.min(ux * 1.1, u * 1.7);
        const ring = u * 0.34;
        const seat = ground - u * 0.72;
        ctx.fillStyle = pal.trunk.edge;
        ctx.beginPath();
        ctx.roundRect(hx - u * 0.85, seat, u * 1.7, u * 0.16, u * 0.05);
        ctx.rect(hx - u * 0.62, seat, u * 0.14, u * 0.72);
        ctx.rect(hx + u * 0.48, seat, u * 0.14, u * 0.72);
        ctx.fill();
        for (let i = 0; i < 4; i++) {
          const half = u * (0.7 - i * i * 0.05);
          ctx.fillStyle = i % 2 ? pal.hay.light : pal.hay.face;
          ctx.beginPath(); ctx.roundRect(hx - half, seat - ring * (i + 1), half * 2, ring + 1, ring * 0.45); ctx.fill();
        }
        ctx.fillStyle = pal.trunk.edge;
        ctx.beginPath(); ctx.arc(hx, seat - ring * 0.45, u * 0.13, 0, TAU); ctx.fill();
        drawBees(ctx, pal, hx, seat - ring * 2, u, seen, k);
      }
    }
  }

  /** A few small leaves the storm carries by, far behind the trees (still with reduced motion). */
  private blownLeaves(ctx: CanvasRenderingContext2D, t: number): void {
    const { surface: sf, pal, u, uy } = this;
    const span = sf.fullW + u * 2;
    ctx.fillStyle = pal.blown;
    ctx.beginPath();
    for (let i = 0; i < 9; i++) {
      const x = sf.left - u + ((noise(i + 120) * span + t * u * (1.1 + (i % 3) * 0.3)) % span);
      const y = (2.8 + noise(i + 130) * 5.5 + Math.sin(t * 1.3 + i) * 0.25) * uy;
      const a = noise(i + 140) * TAU + t * 1.4;
      const dx = Math.cos(a) * u * 0.16;
      const dy = Math.sin(a) * u * 0.16;
      ctx.moveTo(x - dx, y - dy);
      ctx.quadraticCurveTo(x - dy, y + dx, x + dx, y + dy);
      ctx.quadraticCurveTo(x + dy, y - dx, x - dx, y - dy);
    }
    ctx.fill();
  }

  /* ---------------- what falls ---------------- */

  /** Where each thing will land, on the grass: a small faint shadow at first, larger and darker as the thing comes down. */
  private shadows(ctx: CanvasRenderingContext2D, s: GameState, alpha: number): void {
    const { u, pal } = this;
    const y = this.ground + u * 0.1;
    for (const it of s.items) {
      const iy = lerp(it.py, it.y, alpha);
      if (iy > RIM_Y + 0.2) continue;
      const lx = it.melonX ?? clamp(lerp(it.px, it.x, alpha) + (s.status === 'won' ? 0 : s.wind * rimTime(it, iy)), 0.5, FIELD.w - 0.5);
      const near = it.vy! < 0 ? 0.3 : clamp01((iy - HANG_Y) / (RIM_Y - HANG_Y));
      const rx = FRUIT_R * u * (0.62 + 0.6 * near);
      ctx.fillStyle = it.variant === 'rotten' ? pal.rottenShade : pal.shade;
      ctx.globalAlpha = 0.24 + 0.3 * near;
      ctx.beginPath(); ctx.ellipse(this.sx(lx), y, rx, rx * 0.32, 0, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /** The trampoline runs along the whole field; it unfolds and folds away, and gives where a fruit struck it. */
  private trampoline(ctx: CanvasRenderingContext2D, left: number, now: number): void {
    const { u, fw, x0 } = this;
    const still = this.reducedMotion;
    const open = still ? 1 : easeOutCubic(clamp01(Math.min(POWER_STEPS.bounce - left, left) / 16));
    ctx.save();
    ctx.globalAlpha = lit(left) ? 1 : 0.5;
    const dents = this.struck.map((g) => { const t = (now - g.at) / 420; return { x: g.x, d: t < 0 || t > 1 || still ? 0 : u * 0.42 * Math.cos(t * Math.PI * 2.5) * (1 - t) }; });
    drawTrampoline(ctx, this.pal, x0 + fw * 0.5 - fw * 0.49 * open, x0 + fw * 0.5 + fw * 0.49 * open, this.ground - u * 0.34, u, dents);
    ctx.restore();
  }

  /** The stork on its way across, under the crowns. */
  private stork(ctx: CanvasRenderingContext2D, k: NonNullable<GameState['stork']>, now: number): void {
    const { u } = this;
    const still = this.reducedMotion;
    ctx.save();
    ctx.translate(this.sx(k.x) - k.dir * u * 1.75, this.sy(STORK.y) - u * 0.85 + (still ? 0 : Math.sin(now / 190) * u * 0.08));
    ctx.scale(k.dir, 1);
    drawStork(ctx, this.pal, u, still ? 0.2 : 0.5 + 0.5 * Math.sin(now / 150), k.drop !== null);
    ctx.restore();
  }

  /** The harvest is in: what was still in the air comes down and lies on the meadow (it hung there, still, over his joy). */
  private landed(s: GameState, it: Item, y: number, now: number): number {
    if (s.status !== 'won' || it.hang > 0) return y;
    const t = this.reducedMotion ? 9 : (now - this.wonAt) / 1000;
    return Math.max(y, Math.min(this.ground - this.u * 0.12, y + this.u * (4 * t + 14 * t * t)));
  }

  private items(ctx: CanvasRenderingContext2D, s: GameState, alpha: number, now: number): void {
    const { u, pal } = this;
    const still = this.reducedMotion;
    const whole = Math.max(1, s.cfg.rules.hang * 60);
    const slow = s.power.slow > 0 && lit(s.power.slow);
    if (s.power.magnet > 0 && lit(s.power.magnet)) {
      // the magnet's hold: a dotted line from the basket to each fruit it draws, that runs down to it
      ctx.strokeStyle = pal.power.magnet.face;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(2, u * 0.09);
      ctx.globalAlpha = 0.55;
      ctx.setLineDash([0.01, u * 0.3]);
      ctx.lineDashOffset = still ? 0 : (-now / 1000) * u * 2.4;
      ctx.beginPath();
      for (const it of s.items) {
        const x = this.sx(it.x);
        if (it.hang > 0 || it.variant === 'rotten' || it.y < 4 || it.y > RIM_Y || Math.abs(x - this.bx) < u * 0.6) continue;
        const y = this.sy(it.y);
        ctx.moveTo(x, y); ctx.quadraticCurveTo(x, lerp(y, this.rim, 0.6), this.bx, this.rim);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
    for (const it of s.items) {
      const x = this.sx(lerp(it.px, it.x, alpha));
      const y = this.landed(s, it, this.sy(lerp(it.py, it.y, alpha)), now);
      const golden = it.variant === 'golden';
      const r = FRUIT_R * u * (golden ? 1.08 : 1);
      ctx.save();
      if (it.hang > 0) {
        // it pops out among the leaves and wobbles on its stalk, harder as the drop nears
        const shown = clamp01(((whole - it.hang) * STEP_MS) / 180);
        const k = still ? 1 : easeOutBack(shown);
        ctx.translate(x, y - r);
        if (!still) ctx.rotate(Math.sin(now / 75 + it.id * 2.1) * (0.07 + 0.2 * (1 - it.hang / whole)));
        ctx.scale(k, k);
        ctx.translate(0, r);
      } else {
        ctx.translate(x, y);
        if (!still) {
          // the faster it falls the longer it is drawn; it leaves the branch with a little stretch
          const k = Math.min(0.09, it.speed * 0.014);
          ctx.scale(1 - k * 0.6, 1 + k);
          ctx.rotate(Math.sin((s.status === 'won' ? this.wonAt : now) / 260 + it.id * 1.7) * 0.14);
        }
        if (slow) {
          // slow time: each thing comes down in a bubble of it
          ctx.globalAlpha = 0.2;
          ctx.fillStyle = pal.power.slow.face;
          ctx.beginPath(); ctx.arc(0, 0, r * (1.42 + (still ? 0 : 0.08 * Math.sin(now / 210 + it.id))), 0, TAU); ctx.fill();
          ctx.globalAlpha = 0.7;
          ctx.strokeStyle = pal.power.slow.light;
          ctx.lineWidth = Math.max(1.5, r * 0.09);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
      if (it.melonX !== undefined) drawMelon(ctx, pal, r * 1.4, still ? 0 : clamp((it.x - it.px) * 7, -0.3, 0.3), true);
      else if (it.power) this.token(ctx, it.power, r * 0.95);
      else {
        if (golden) drawRays(ctx, 0, 0, r, now, still, pal.golden);
        this.sprites.draw(ctx, it.kind, it.variant === 'rotten' ? 'poison' : it.variant, 0, 0, r);
        if (golden) drawGlints(ctx, 0, 0, r, now, it.id, still, pal.white);
      }
      ctx.restore();
      // the leaves it hangs from tremble with it, and spring back as it goes
      const gone = it.hang > 0 ? 0 : clamp01((it.y - HANG_Y) / 1.6);
      if (gone < 1 && it.vy === undefined && it.melonX === undefined) drawSprig(ctx, pal, x, this.sy(HANG_Y) - r, u, 1 - it.hang / whole, gone, still, now, it.id);
    }
  }

  /** A gift: a round token in its power's colour with a white sign (the kit's for the magnet and the clock, its own for the others). */
  private token(ctx: CanvasRenderingContext2D, power: PowerKind, r: number): void {
    const { pal } = this;
    const t = pal.power[power];
    if (power === 'magnet' || power === 'slow' || power === 'bounce') { drawPowerToken(ctx, r * (power === 'bounce' ? 1.1 : 1), power === 'bounce' ? bounceSign : power, t.face, pal.white, this.font); return; }
    disc(ctx, 0, 0, r, t.face, t.edge, Math.max(1, r * 0.14), t.light);
    ctx.fillStyle = pal.white;
    ctx.strokeStyle = pal.white;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(2, r * 0.2);
    ctx.beginPath();
    if (power === 'wide') {
      // a line with an arrow's head at each end: wider
      ctx.moveTo(-r * 0.55, 0); ctx.lineTo(r * 0.55, 0);
      ctx.moveTo(-r * 0.3, -r * 0.26); ctx.lineTo(-r * 0.56, 0); ctx.lineTo(-r * 0.3, r * 0.26);
      ctx.moveTo(r * 0.3, -r * 0.26); ctx.lineTo(r * 0.56, 0); ctx.lineTo(r * 0.3, r * 0.26);
      ctx.stroke();
    } else {
      // an umbrella: its dome and its stick
      ctx.arc(0, -r * 0.05, r * 0.56, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.05); ctx.lineTo(0, r * 0.42);
      ctx.arc(r * 0.13, r * 0.42, r * 0.13, Math.PI, 0, true);
      ctx.stroke();
    }
  }

  /* ---------------- Martinel and the basket ---------------- */

  private friend(ctx: CanvasRenderingContext2D, s: GameState, bx: number, now: number): void {
    const { u, pal, face } = this;
    const still = this.reducedMotion;
    const fu = u * 0.85;
    const cheer = clamp01(1 - (now - this.cheerAt) / 800);
    const gasp = now - this.gaspAt < 900 && now >= this.gaspAt;
    const hop = still || s.status === 'won' ? 0 : Math.abs(Math.sin(cheer * Math.PI * 2)) * cheer;
    // his steps show as he runs
    const bob = still ? 0 : Math.abs(Math.sin(bx / (u * 0.55))) * Math.min(1, Math.abs(this.run) * 1.6) * 0.09;
    const cy = this.rim - fu * (0.72 + bob) - hop * fu * 0.35;

    // he watches the thing that will land next
    let next: Item | null = null;
    let soonest = Infinity;
    for (const it of s.items) {
      if (it.y > RIM_Y) continue;
      const t = stepsToRim(it);
      if (t < soonest) { soonest = t; next = it; }
    }
    face.blink = blinkAt(now);
    // a good fruit nearly down and still out of reach: he holds his breath
    const far = next !== null && next.variant !== 'rotten' && soonest < 34 && s.status === 'playing' && Math.abs(this.sx(next.x) - bx) > this.shownW * 0.5 + u * 0.9;
    face.mood = s.status === 'won' ? 1 : gasp || far ? 2 : cheer > 0 ? 1 : s.status === 'lost' ? -0.2 : s.combo >= 6 ? 0.75 : 0.35;
    face.lookX = next ? clamp((this.sx(next.x) - bx) / (u * 3), -1, 1) : 0;
    face.lookY = next ? clamp((this.sy(next.y) - cy) / (u * 5), -1, 0.2) : 0;
    face.stretch = still ? 1 : 1 + hop * 0.1 - clamp01(1 - (now - this.catchAt) / 150) * 0.07;

    // the leaf umbrella over his head while it holds, and for a blink after it has saved him
    const saved = clamp01(1 - (now - this.shieldAt) / 380);
    if (s.shield > 0 && !this.hadShield) this.openAt = now;
    this.hadShield = s.shield > 0;
    if (s.shield > 0 || saved > 0) {
      // (it opens with a spring, gives as it saves him and flies up)
      const open = still ? 1 : easeOutBack(clamp01((now - this.openAt) / 300));
      const top = cy - fu * 1.55 - (still || s.shield > 0 || saved <= 0 ? 0 : (easeOutCubic(1 - saved) * 1.6 - Math.sin(saved * Math.PI) * 0.25) * fu);
      const r = Math.max(0, fu * 1.5 * open);
      const lip = Math.max(2, fu * 0.12);
      ctx.globalAlpha = s.shield > 0 ? 1 : saved;
      ctx.strokeStyle = pal.stick;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(2, fu * 0.13);
      ctx.beginPath(); ctx.moveTo(bx + fu * 1.02, top); ctx.lineTo(bx + fu * 1.02, this.rim - fu * 0.2); ctx.stroke();
      for (let pass = 0; pass < 2; pass++) {
        ctx.fillStyle = pass ? pal.umbrella.face : pal.umbrella.edge;
        ctx.beginPath();
        ctx.ellipse(bx, top + (pass ? 0 : lip), r, r * 0.62, 0, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
      }
      // the leaf's ribs
      ctx.strokeStyle = pal.umbrella.light;
      ctx.lineWidth = Math.max(1.5, fu * 0.08);
      ctx.beginPath();
      ctx.moveTo(bx, top - r * 0.56); ctx.lineTo(bx, top - lip * 0.4);
      ctx.moveTo(bx - r * 0.5, top - r * 0.4); ctx.lineTo(bx - r * 0.36, top - lip * 0.4);
      ctx.moveTo(bx + r * 0.5, top - r * 0.4); ctx.lineTo(bx + r * 0.36, top - lip * 0.4);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // a goal met, or the harvest won: a round of light behind him
    const glad = s.status === 'won' ? clamp01((now - this.wonAt) / 200) : Math.min(clamp01((now - this.goalAt) / 150), clamp01((1500 - now + this.goalAt) / 300));
    if (glad > 0) drawRays(ctx, bx, cy, fu * 1.5 * glad, now, still, pal.golden);
    drawFriend(ctx, 'martinel', bx, cy, fu, face, still ? 0 : now);
  }

  private basket(ctx: CanvasRenderingContext2D, s: GameState, bx: number, now: number): void {
    const { u, pal, bh } = this;
    const t: BasketTone = pal.looks[this.look];
    const w = this.shownW;
    // it gives under the fruit and springs back a little past its shape
    const since = (now - this.catchAt) / 340;
    const squash = this.reducedMotion || since > 1 ? 0 : Math.cos(since * Math.PI * 2.2) * (1 - since) * (1 - since);
    const mult = multiplier(s);
    const lip = Math.max(2, u * 0.11);
    const rimH = Math.max(5, u * 0.24);
    const r = FRUIT_R * u * 0.82;

    // the magnet's pull: two arcs over the basket
    if (s.power.magnet > 0 && lit(s.power.magnet)) {
      ctx.strokeStyle = pal.power.magnet.face;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(2, u * 0.08);
      const beat = this.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(now / 170);
      for (let i = 0; i < 2; i++) {
        ctx.globalAlpha = 0.22 + 0.3 * (i ? 1 - beat : beat);
        ctx.beginPath(); ctx.ellipse(bx, this.rim, w * (0.62 + i * 0.22), u * (1.5 + i * 0.6), 0, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    ctx.save();
    ctx.translate(bx, this.ground);
    ctx.scale(1 + squash * 0.07, 1 - squash * 0.14);

    // what has been gathered shows over the rim, more of it as the basket fills
    const kinds = s.cfg.rules.kinds;
    const wanted = s.cfg.goal?.type === 'kind' ? s.cfg.goal.kind : undefined;
    const n = Math.min(Math.max(1, Math.floor((w - r) / (r * 1.5))), Math.ceil(s.caught / 2), 7);
    for (let i = 0; i < n; i++) {
      // (they hop as another lands on them)
      const hop = squash > 0 ? squash * r * (0.25 + (i % 3) * 0.12) : 0;
      this.sprites.draw(ctx, wanted ?? kinds[i % kinds.length] ?? 'apple', 'plain', (i - (n - 1) / 2) * r * 1.5, -bh + r * (0.55 - (i % 2) * 0.2) - hop, r);
    }

    // the body, narrower at its foot, on its lip
    const foot = w * 0.4;
    const round = Math.min(bh * 0.3, foot * 0.5);
    for (let pass = 0; pass < 2; pass++) {
      const dy = pass ? -lip : 0;
      ctx.fillStyle = pass ? t.face : t.edge;
      ctx.beginPath();
      ctx.moveTo(-w / 2, -bh);
      ctx.lineTo(w / 2, -bh);
      ctx.lineTo(foot, dy - round);
      ctx.quadraticCurveTo(foot, dy, foot - round, dy);
      ctx.lineTo(-foot + round, dy);
      ctx.quadraticCurveTo(-foot, dy, -foot, dy - round);
      ctx.closePath();
      ctx.fill();
    }
    const mid = -lip - (bh - lip) * 0.46;
    if (this.look === 'flowers') {
      for (let i = -1; i <= 1; i++) {
        const fx = i * w * 0.24;
        ctx.fillStyle = t.mark;
        ctx.beginPath();
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * TAU - Math.PI / 2;
          const px = fx + Math.cos(a) * bh * 0.13;
          const py = mid + Math.sin(a) * bh * 0.13;
          ctx.moveTo(px + bh * 0.1, py);
          ctx.arc(px, py, bh * 0.1, 0, TAU);
        }
        ctx.fill();
        ctx.fillStyle = pal.golden;
        ctx.beginPath(); ctx.arc(fx, mid, bh * 0.08, 0, TAU); ctx.fill();
      }
    } else if (this.look === 'gold') {
      ctx.fillStyle = t.mark;
      ctx.beginPath(); starPath(ctx, 0, mid, bh * 0.26); ctx.fill();
    } else if (this.look === 'bucket') {
      ctx.fillStyle = t.mark;
      ctx.globalAlpha = 0.7;
      ctx.fillRect(-w * 0.445, mid - bh * 0.07, w * 0.89, bh * 0.14);
      ctx.globalAlpha = 1;
    } else {
      // the weave: two bands across and the stakes between them
      ctx.strokeStyle = t.mark;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(1.5, u * 0.05);
      ctx.beginPath();
      ctx.moveTo(-w * 0.455, mid - bh * 0.14); ctx.lineTo(w * 0.455, mid - bh * 0.14);
      ctx.moveTo(-w * 0.43, mid + bh * 0.16); ctx.lineTo(w * 0.43, mid + bh * 0.16);
      const stakes = Math.max(3, Math.round(w / (u * 0.5)));
      for (let i = 1; i < stakes; i++) {
        const px = (i / stakes - 0.5) * w * 0.86;
        ctx.moveTo(px, mid - bh * 0.14); ctx.lineTo(px * 0.97, mid + bh * 0.16);
      }
      ctx.stroke();
    }
    if (this.ribbon) {
      const wide = bh * 0.26;
      const at = (y: number) => w / 2 - (w / 2 - foot) * ((y + bh) / bh);
      const top = mid - wide / 2;
      ctx.fillStyle = this.ribbon.face;
      ctx.strokeStyle = this.ribbon.edge;
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(1, u * 0.05);
      ctx.beginPath(); ctx.moveTo(-at(top), top); ctx.lineTo(at(top), top); ctx.lineTo(at(top + wide), top + wide); ctx.lineTo(-at(top + wide), top + wide); ctx.closePath(); ctx.fill(); ctx.stroke();
      // its bow
      const k = bh * 0.34;
      ctx.beginPath();
      for (const side of [-1, 1]) { ctx.moveTo(0, mid); ctx.lineTo(side * k * 1.25, mid - k * 0.85); ctx.quadraticCurveTo(side * k * 1.6, mid, side * k * 1.25, mid + k * 0.85); ctx.closePath(); }
      ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, mid, k * 0.36, 0, TAU); ctx.fill(); ctx.stroke();
    }
    // the rim, and Martinel's paws on it
    slab(ctx, -w / 2 - u * 0.07, -bh - rimH * 0.45, w + u * 0.14, rimH, rimH / 2, t.rim.face, t.rim.edge, Math.max(1.5, rimH * 0.28));
    ctx.fillStyle = t.rim.light;
    ctx.globalAlpha = 0.6;
    ctx.beginPath(); ctx.roundRect(-w * 0.4, -bh - rimH * 0.28, w * 0.34, Math.max(1.5, rimH * 0.22), rimH * 0.11); ctx.fill();
    ctx.globalAlpha = 1;
    // the run of fruit gilds the rim, from its middle out to both ends as the multiplier grows
    if (mult > 1) {
      const long = (w + u * 0.14) * ((mult - 1) / 4);
      ctx.fillStyle = pal.golden;
      ctx.beginPath(); ctx.roundRect(-long / 2, -bh - rimH * 0.45, long, rimH * 0.72, rimH * 0.36); ctx.fill();
      if (mult >= 4) drawGlints(ctx, 0, -bh, w * 0.5, now, 3, this.reducedMotion, pal.white);
    }
    if (s.power.wide > 0) {
      // the wider basket's light round its rim
      ctx.strokeStyle = pal.power.wide.face;
      ctx.globalAlpha = lit(s.power.wide) ? 0.85 : 0.2;
      ctx.lineWidth = Math.max(2, u * 0.08);
      ctx.beginPath(); ctx.roundRect(-w / 2 - u * 0.17, -bh - rimH * 0.45 - u * 0.1, w + u * 0.34, rimH * 1.28 + u * 0.2, rimH); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    const paw = Math.min(u * 0.85 * 0.84, w / 2 - u * 0.2);
    ctx.fillStyle = PAW;
    ctx.beginPath();
    ctx.ellipse(-paw, -bh - rimH * 0.2, u * 0.21, u * 0.16, 0, 0, TAU);
    ctx.moveTo(paw + u * 0.21, -bh - rimH * 0.2);
    ctx.ellipse(paw, -bh - rimH * 0.2, u * 0.21, u * 0.16, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}
