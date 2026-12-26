import { Particles, Shake, Surface, TAU, clamp, easeOutBack, lerp, noise } from '../../kit/canvas';
import { blinkAt, newFace } from '../../kit/cast';
import type { Bleed } from '../../kit/run';
import type { StageRenderer } from '../../kit/session';
import { FADE_STEPS, ORBIT, targetOf } from '../engine/game';
import { FLIGHT, currentMove, shielded } from '../engine/mud';
import { endlessPlace } from '../engine/rooms';
import { BUSH, POND, WALL, type GameEvent, type GameState, type HeroId, type Mud, type Room, type SkillId } from '../engine/types';
import { blocked, cellAt, gateOf } from '../engine/world';
import { bubbleShape, drawHero, drawLeaf, drawMudling, drawPick, drawSprite, type HeroPose, type MudPose } from './art';
import type * as BossArt from './bossArt';
import type { Garden } from './garden';
import type { Ground, Palette } from './palette';
import type { PlaceArt } from './places';
import type { drawGain as DrawGain } from './skillArt';

type Ctx = CanvasRenderingContext2D;

/**
 * A room is shown whole, with no following, wherever its tiles can be at least this many CSS pixels: every phone the
 * right way round for its room sees all of it at once. Under it (a phone turned in the middle of a trail) the tiles go
 * up to `MIN_UNIT` and the picture follows the hero, with marks at the edge for what is about to come from past it.
 */
export const FIT_UNIT = 25;
export const MIN_UNIT = 38;
const MAX_UNIT = 76;
/** A friend's unit to a tile (its body is two of its units tall), and how much rounder than its touch a Mudling is drawn. */
export const HERO_UNIT = 0.6;
/**
 * The hero's body is 44 pixels tall where its tiles are small, but never over 1.4 of them (at the smallest, 35): any
 * bigger and mud would seem to go through it. A Mudling is never under `SEEN` pixels across, nor a ball of mud under `BALL`.
 */
export const HERO_MIN = 44;
export const HERO_TILES = 1.4;
const SEEN = 28;
const BALL = 22;
/** The fence's width in tiles, and the strip a pill with its words needs beside the room, in CSS pixels. */
const RIM = 0.28;
export const CORNER = 150;
/** The strip a pill needs beside a long, low room when it is its number alone. */
const STRIP = 80;
/** The least a wide room needs past its own rows, in tiles, to be shown whole. */
const TIGHT = 0.3;
/** Tiles from here up leave a wide room its whole fence and some ground round it. */
const ROOMY_UNIT = 40;
const PLUMP = 1.25;
const SPRITE_MS = 950;

interface Sprite { x: number; y: number; r: number; at: number; side: number }

/**
 * Splash Trail's picture (D-198): a room seen from above and a little from the front, to the screen's edges. The room
 * keeps its one shape on every screen; where it does not fit at a readable size (a phone on its side) the picture
 * follows the hero. Ground first, then what is told on it (rings and lines), the walls, everyone by how far down they
 * stand, then what flies. What never moves is kept: the ground round and in the room in one picture made as the room
 * is entered, its walls and bushes in small ones (`stamp`); the rest is few things and drawn each frame.
 */
export class SplashRenderer implements StageRenderer<Palette> {
  reducedMotion = false;
  /** A tile in CSS pixels, and the middle of the picture in tiles. */
  unit = MIN_UNIT;
  /** The hero's body height in CSS pixels on this screen. */
  get heroPx(): number { return Math.max(Math.min(HERO_MIN, this.unit * HERO_TILES), this.unit * HERO_UNIT * 2); }
  /** The board's box in CSS pixels (the room is laid out in it; the picture bleeds past it); 0 until it is measured. */
  get boxW(): number { return this.sized ? this.surface.w : 0; }
  get boxH(): number { return this.sized ? this.surface.h : 0; }
  private sized = false;
  /** Whether the whole room is on screen (no following). */
  whole = false;
  /** The strip beside the room at the screen's left, in CSS pixels (0 where the room reaches under it). */
  cornerPx = CORNER;
  private corner = false;
  /** Keeps the lower left corner beside the room for the screen's own pills, as far as the room leaves room for them. */
  setCorner(on: boolean): void { if (on !== this.corner) this.seenRoom = null; this.corner = on; }
  private cx = 5;
  private cy = 6;
  private seenRoom: Room | null = null;
  readonly surface: Surface;
  private readonly sparks = new Particles(160);
  private readonly shake = new Shake();
  /** When the shut gate was last pushed or tapped. */
  private shutAt = -1e9;
  private readonly sprites: Sprite[] = [];
  private readonly order: Mud[] = [];
  private readonly face = newFace();
  private readonly mudPose: MudPose = { lx: 0, ly: 0, wind: 0, rest: false, wet: false, now: 0, act: 0 };
  private readonly heroPose: HeroPose = { aim: -Math.PI / 2, spraying: false, hat: 'cap', sprayer: 'can', face: this.face, now: 0, big: false };
  private hero: HeroId = 'oac';
  private lastDraw = 0;
  private sprayAt = -1e9;
  private splatAt = -1e9;
  private stick: { x0: number; y0: number; x1: number; y1: number } | null = null;
  private bossArt: typeof BossArt | null = null;
  private bossAsked = false;
  /** A big one here, as the place has it; its name, when it was announced and how often the ground has shaken since; when it was clean. */
  private readonly omen: BossArt.Omen = { dusk: 0, x: 0, y: 0, r: 1, since: -1, glad: -1, gx: 0, gy: 0 };
  private bossName = '';
  private nameAt = -1e9;
  private thumps = 9;
  private gladAt = -1e9;
  private readonly gladOf = { x: 0, y: 0 };
  /** A skill just taken: its picture goes into the hero (render/skillArt.ts), and the first drops after it are gold. */
  private drawGain: typeof DrawGain | null = null;
  private skill: SkillId = 'twin';
  private skillAt = -1e9;
  /** When the hero last stood where mud was to land, and when it has just got away from there. */
  private riskAt = -1e9;
  private dodgeAt = -1e9;
  private dodgeTo = 0;
  /** Told of a dodge, for its sound. */
  onDodge: (() => void) | null = null;
  /** The places' own things (render/places.ts), which come just after the game; plain blocks and tufts until then. */
  private places: PlaceArt | null = null;
  /** What grows where the trail was washed (render/garden.ts); it comes with them. */
  private garden: Garden | null = null;
  private place = 0;
  /** Where the camera may stand in this room, and the picture of its ground (`fresh` once it is made). */
  private range = { x0: 0, x1: 0, y0: 0, y1: 0 };
  private back: HTMLCanvasElement | null = null;
  private fresh = false;
  /** How often that picture was made; its pixels to a tile, and the place of its corner. */
  made = 0;
  private kept: readonly [number, number, number] = [1, 0, 0];
  private canCache = true;
  private readonly stamps = new Map<string, HTMLCanvasElement>();
  private wonAt = -1e9;
  private lostAt = -1e9;
  private jetAt = 0;
  private dash: number[] = [6, 6];
  private readonly none: number[] = [];

  constructor(canvas: HTMLCanvasElement, private pal: Palette) {
    this.surface = new Surface(canvas);
    void import('./places').then((m) => { this.places = m.PLACE_ART; this.garden = new m.Garden(); this.stale(); }, () => { /* the plain ground does */ });
    void import('./skillArt').then((m) => { this.drawGain = m.drawGain; }, () => { /* gold sparks do */ });
  }

  /** The kept pictures no longer fit (another room, size, theme, or the places' things have come). */
  private stale(): void { this.fresh = false; this.stamps.clear(); }
  setPalette(pal: Palette, font = this.font): void { this.pal = pal; this.font = font; this.stale(); }
  private font = 'system-ui, sans-serif';
  /** Who walks, and what it wears. */
  setCrew(hero: HeroId, hat: string, sprayer: string, boots = 'sandals', pack = 'sack', trim?: HeroPose['trim']): void { this.hero = hero; Object.assign(this.heroPose, { hat, sprayer, boots, pack, trim }); }
  /** The floating stick under a thumb, in the box's pixels (null: none). */
  setStick(x0: number, y0: number, x1: number, y1: number): void { this.stick = { x0, y0, x1, y1 }; }
  clearStick(): void { this.stick = null; }

  resize(width: number, height: number, dpr: number, bleed?: Bleed): void {
    this.surface.resize(width, height, dpr, bleed);
    this.sized = true;
    this.seenRoom = null;
  }

  /** A place of the box (CSS pixels from its corner) in the room's tiles. */
  worldX(px: number): number { return this.cx + (px - this.surface.w / 2) / this.unit; }
  worldY(py: number): number { return this.cy + (py - this.surface.h / 2) / this.unit; }
  X(x: number): number { return this.surface.w / 2 + (x - this.cx) * this.unit; }
  Y(y: number): number { return this.surface.h / 2 + (y - this.cy) * this.unit; }

  reset(): void {
    this.sparks.clear();
    this.shake.clear();
    this.shutAt = -1e9;
    this.sprites.length = 0;
    this.seenRoom = null;
    this.sprayAt = this.splatAt = this.wonAt = this.lostAt = this.nameAt = this.gladAt = this.skillAt = this.riskAt = this.dodgeAt = -1e9;
    this.omen.dusk = 0;
  }

  /** A big one is about to rise: its name stands large before it for a moment. False while its picture is still on its way. */
  announce(name: string, now: number): boolean { this.bossName = name; this.nameAt = now; this.thumps = 0; return !!this.bossArt; }

  /** What a step reported, as splashes, sparkles and a small shake. */
  onEvents(events: readonly GameEvent[], now: number): void {
    const { unit: u, pal, sparks } = this;
    this.garden?.told(events, now);
    for (const e of events) {
      switch (e.type) {
        case 'spray': this.sprayAt = now; break;
        case 'shut': this.shutAt = now; break;
        case 'hit': sparks.burst(this.X(e.x), this.Y(e.y), e.blocked ? pal.leaf.light : pal.water.light, 3, u * 2.2, u * 0.07, { life: 260 }); break;
        case 'wash':
          sparks.burst(this.X(e.x), this.Y(e.y), pal.white, e.boss >= 0 ? 26 : 9, u * 4, u * 0.09, { life: 520 });
          sparks.burst(this.X(e.x), this.Y(e.y), pal.water.face, e.boss >= 0 ? 18 : 6, u * 3, u * 0.1, { life: 460 });
          if (this.sprites.length >= 14) this.sprites.shift();
          this.sprites.push({ x: e.x, y: e.y, r: Math.max(0.3, e.r), at: now, side: this.sprites.length % 2 ? 1 : -1 });
          if (e.boss >= 0) {
            // a big one leaves as one great clean sprite and four small ones, hopping off to both sides
            for (let i = 0; i < 4; i++) this.sprites.push({ x: e.x + (i - 1.5) * 0.55, y: e.y + 0.3, r: 0.34, at: now + 90 * i, side: i < 2 ? -1.6 : 1.6 });
            for (let i = 0; i < 6; i++) sparks.burst(this.X(e.x), this.Y(e.y), pal.rainbow[i]!, 8, u * 6, u * 0.16, { life: 1100, gravity: u * 5, square: true });
            this.shake.kick(5);
            this.gladAt = now; this.gladOf.x = e.x; this.gladOf.y = e.y;
          }
          break;
        case 'land': if (!e.water) this.missed(e.x, e.y, e.r, now); sparks.burst(this.X(e.x), this.Y(e.y), e.water ? pal.water.face : pal.mud.face, Math.round(4 + e.r * 6), u * (1.5 + e.r), u * 0.09, { life: 380, gravity: u * 5 }); break;
        case 'splat':
          this.splatAt = now;
          sparks.burst(this.X(e.x), this.Y(e.y), e.saved ? pal.sprite.face : pal.mud.face, 12, u * 3.2, u * 0.12, { life: 520, gravity: u * 6 });
          this.shake.kick(e.saved ? 2 : 6);
          break;
        case 'pick': sparks.burst(this.X(e.x), this.Y(e.y), e.kind === 'heart' ? pal.heart.light : e.kind === 'coin' ? pal.water.light : pal.gold.face, e.kind === 'coin' ? 2 : 10, u * 2.5, u * 0.08, { life: 380 }); break;
        case 'skill': case 'heal': case 'second': {
          const s = this.seenHero;
          if (e.type === 'skill' && this.drawGain) { this.skill = e.skill; this.skillAt = now; break; }
          sparks.burst(this.X(s.x), this.Y(s.y), pal.gold.face, 16, u * 3.5, u * 0.1, { life: 620 });
          break;
        }
        case 'won': this.wonAt = now; break;
        case 'lost': this.lostAt = now; break;
        default:
      }
    }
  }
  private readonly seenHero = { x: 5, y: 10 };
  /** Mud came down beside the hero, who had stood there a moment ago: it is glad of it, with a skip and a puff where it pushed off. (Picture only: a dodge is worth what it saves.) */
  private missed(x: number, y: number, r: number, now: number): void {
    const h = this.seenHero;
    const d = Math.hypot(h.x - x, h.y - y);
    if (now - this.riskAt > 700 || now - this.dodgeAt < 900 || now - this.splatAt < 300 || d < r + 0.2 || d > r + 1.6) return;
    this.dodgeAt = now; this.dodgeTo = Math.atan2(h.y - y, h.x - x); this.onDodge?.();
    const u = this.unit;
    this.sparks.burst(this.X(h.x), this.Y(h.y) + this.heroPx * 0.45, this.pal.white, 7, u * 3, u * 0.1, { life: 420, angle: this.dodgeTo + Math.PI, fan: 0.6 });
  }

  private ground(s: GameState): Ground {
    const place = s.cfg.mode === 'endless' ? endlessPlace(s.room.index) : s.cfg.unit;
    return this.pal.grounds[place % this.pal.grounds.length]!;
  }

  /** Where the picture's middle should be for the hero's place: the room's, or as near the hero as the room's edges let it. */
  private aim(room: Room, hx: number, hy: number): { x: number; y: number } {
    const sf = this.surface;
    const vw = sf.w / this.unit;
    const vh = sf.h / this.unit;
    const edge = 0.7;
    // where the whole width is on screen, the room stands in the middle, or a little to the right of it to leave the
    // lower left corner to the screen's own pills (a phone on its side)
    const free = sf.w - (room.w + RIM * 2) * this.unit;
    const gap = this.corner && free > 0 ? Math.max(free / 2, Math.min(CORNER, free - 6)) : free / 2;
    const middle = room.w / 2 - (gap - free / 2) / this.unit;
    if (room.wide) {
      // on its side: the gate is to the right, so a little more of the room is shown ahead of the hero that way
      const fits = vw >= room.w + RIM * 2;
      const x = fits ? middle : clamp(hx + vw * 0.08, vw / 2 - edge, room.w - vw / 2 + edge * 1.4);
      const y = vh >= room.h + TIGHT - 0.01 ? room.h / 2 : clamp(hy, vh / 2 - edge, room.h - vh / 2 + edge);
      this.whole = fits && vh >= room.h + TIGHT - 0.01;
      this.reachOf(fits ? x : vw / 2 - edge, fits ? x : room.w - vw / 2 + edge * 1.4, this.whole ? y : vh / 2 - edge, this.whole ? y : room.h - vh / 2 + edge);
      this.cornerPx = fits ? gap : 0;
      return { x, y };
    }
    const fits = vw >= room.w + 0.2;
    const x = fits ? middle : clamp(hx, vw / 2 - edge, room.w - vw / 2 + edge);
    // (a little more of the room ahead of the hero than behind it: the gate is up)
    const y = vh >= room.h + 1.29 ? room.h / 2 : clamp(hy - vh * 0.08, vh / 2 - edge * 1.4, room.h - vh / 2 + edge);
    const tall = vh >= room.h + 1.29;
    this.whole = fits && tall;
    this.reachOf(fits ? x : vw / 2 - edge, fits ? x : room.w - vw / 2 + edge, tall ? y : vh / 2 - edge * 1.4, tall ? y : room.h - vh / 2 + edge);
    this.cornerPx = fits ? Math.max(0, gap) : 0;
    return { x, y };
  }

  private reachOf(x0: number, x1: number, y0: number, y1: number): void {
    const g = this.range;
    g.x0 = Math.min(x0, x1); g.x1 = Math.max(x0, x1); g.y0 = Math.min(y0, y1); g.y1 = Math.max(y0, y1);
  }

  draw(s: GameState, alpha: number, now: number): void {
    const { surface: sf, pal } = this;
    const ctx = sf.begin();
    const still = this.reducedMotion;
    const dt = Math.min(0.05, Math.max(0, (now - this.lastDraw) / 1000));
    this.lastDraw = now;
    this.sparks.reduced = still;
    this.shake.reduced = still;
    this.shake.step(dt);
    const room = s.room;
    const h = s.hero;
    const hx = lerp(h.px, h.x, alpha);
    const hy = lerp(h.py, h.y, alpha);
    this.seenHero.x = hx;
    this.seenHero.y = hy;

    // the room's size on this screen, and where the picture looks
    if (this.seenRoom !== room) {
      if (room.wide) {
        // (its fence, the gate's posts at the right and the fence's front at the bottom are the margins)
        // where that is a little too much for a short screen, the fence's top and front may lie just past the box
        // (under the bar's lower edge and at the screen's bottom, where nothing is played)
        const across = (sf.w - (this.corner ? STRIP : 0)) / (room.w + RIM * 2 + 0.06);
        const roomy = Math.min(across, sf.h / (room.h + 0.8));
        const fit = roomy >= ROOMY_UNIT ? roomy : Math.min(across, sf.h / (room.h + TIGHT));
        this.unit = fit >= FIT_UNIT ? Math.min(fit, MAX_UNIT) : MIN_UNIT;
      } else {
        const fit = Math.min(sf.w / (room.w + 0.5), sf.h / (room.h + 1.3));
        this.unit = fit >= FIT_UNIT ? Math.min(fit, MAX_UNIT) : MIN_UNIT;
      }
      const at = this.aim(room, hx, hy);
      this.cx = at.x;
      this.cy = at.y;
      this.seenRoom = room;
      this.place = s.cfg.mode === 'endless' ? endlessPlace(room.index) : s.cfg.unit;
      this.stale();
      this.dash = [this.unit * 0.16, this.unit * 0.16];
    } else {
      const at = this.aim(room, hx, hy);
      const k = 1 - Math.pow(0.002, dt);
      this.cx += (at.x - this.cx) * k;
      this.cy += (at.y - this.cy) * k;
    }
    const u = this.unit;
    const g = this.ground(s);
    // (asked for as soon as the trail has one, so it is here long before its room)
    if (!this.bossArt && !this.bossAsked && (s.cfg.rooms ? s.cfg.rooms.some((p) => p.boss >= 0) : true)) {
      this.bossAsked = true;
      void import('./bossArt').then((m) => { this.bossArt = m; }, () => { setTimeout(() => { this.bossAsked = false; }, 10_000); }); // (asked again in a while, not at the next frame)
    }

    // (the room's kept picture covers the screen, a shake's few pixels past it too)
    if (!this.fresh) sf.fill(g.out);
    ctx.save();
    ctx.translate(this.shake.x, this.shake.y);
    this.ground0(ctx, room, g);
    this.garden?.draw(ctx, this, room, this.place, g, pal, now, still);
    if (this.bossArt) this.dusk(ctx, s, this.bossArt, now, dt);
    this.floor(ctx, s, g, now);
    this.told(ctx, s, now);
    this.blocks(ctx, room, g, false);

    // what lies on the ground
    for (const p of s.picks) {
      const x = this.X(lerp(p.px, p.x, alpha));
      const y = this.Y(lerp(p.py, p.y, alpha));
      const r = u * (p.kind === 'coin' ? 0.15 : p.pair ? 0.36 : 0.3);
      const bob = still ? 0 : Math.sin(now / 260 + p.id) * u * 0.05;
      // (one of two gifts lies on a light plate with a gold rim, so both sides of the room are seen to have one)
      if (p.pair) { ctx.fillStyle = pal.white; ctx.strokeStyle = pal.gold.face; ctx.lineWidth = u * 0.08; ctx.beginPath(); ctx.arc(x, y - r * 0.3, u * 0.62, 0, TAU); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = pal.shade;
      ctx.beginPath();
      ctx.ellipse(x, y + r * 1.1, r * 0.8, r * 0.3, 0, 0, TAU);
      ctx.fill();
      ctx.save();
      ctx.translate(x, y - r * 0.3 + bob);
      drawPick(ctx, p.kind, r, pal);
      ctx.restore();
    }

    // everyone, by how far down the room they stand
    const order = this.order;
    order.length = 0;
    for (const m of s.muds) {
      let i = order.length;
      order.push(m);
      while (i > 0 && order[i - 1]!.y > m.y) { order[i] = order[i - 1]!; i--; }
      order[i] = m;
    }
    let heroDrawn = false;
    for (const m of order) {
      if (!heroDrawn && m.y > h.y) { this.heroAt(ctx, s, hx, hy, now); heroDrawn = true; }
      this.mud(ctx, s, m, alpha, now);
    }
    if (!heroDrawn) this.heroAt(ctx, s, hx, hy, now);
    this.blocks(ctx, room, g, true);
    this.drawGain?.(ctx, this.skill, this.X(hx), this.Y(hy), this.heroPx / 2, u, now - this.skillAt, pal, still);
    this.flying(ctx, s, alpha);

    // the clean sprites that hop away
    for (let i = this.sprites.length - 1; i >= 0; i--) {
      const sp = this.sprites[i]!;
      const t = (now - sp.at) / SPRITE_MS;
      if (t >= 1) { this.sprites.splice(i, 1); continue; }
      if (t < 0) continue;
      const hop = still ? 0 : Math.abs(Math.sin(t * Math.PI * 2.5)) * u * 0.5;
      const r = sp.r * u * 0.8 * Math.min(1, easeOutBack(Math.min(1, t * 4)));
      ctx.globalAlpha = t > 0.7 ? (1 - t) / 0.3 : 1;
      ctx.save();
      ctx.translate(this.X(sp.x) + (still ? 0 : sp.side * t * u * 1.3), this.Y(sp.y) - hop - t * u * 0.4);
      drawSprite(ctx, Math.max(2, r), Math.min(1, t * 3), pal);
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    this.garden?.air(ctx, this, pal, now, still);
    this.sparks.draw(ctx, dt);
    if (this.bossArt && now - this.nameAt < 2000) {
      // (under it, on the screen whole)
      const { omen } = this;
      const half = Math.min(sf.w / 2, u * 4);
      this.bossArt.drawName(ctx, this.bossName, clamp(omen.x, half, sf.w - half), clamp(omen.y + omen.r * 2.1, u * 1.4, sf.h - u * 1.2), Math.min(sf.w - 20, u * 11), u, now - this.nameAt, this.font, still);
    }
    ctx.restore();
    if (!this.whole && s.status === 'playing') this.edges(ctx, s, now);

    // the walk to the next room: the picture closes and opens
    if (s.fade > 0) {
      const half = FADE_STEPS / 2;
      ctx.globalAlpha = clamp(1 - Math.abs(s.fade - half) / half, 0, 1);
      sf.fill(g.out);
      ctx.globalAlpha = 1;
    }
    const st = this.stick;
    if (st) {
      // the stick under the thumb: see-through, and only while the thumb is down
      ctx.fillStyle = pal.white;
      ctx.globalAlpha = 0.22;
      ctx.beginPath(); ctx.arc(st.x0, st.y0, 46, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.arc(st.x1, st.y1, 22, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  /** The light a big one takes from its place, and gives back as it is washed (render/bossArt.ts); the ground shakes three times as it pushes up. */
  private dusk(ctx: Ctx, s: GameState, art: typeof BossArt, now: number, dt: number): void {
    const { omen, unit: u, surface: sf } = this;
    const still = this.reducedMotion;
    const big = s.muds.find((m) => m.boss >= 0);
    omen.dusk += ((big ? 0.3 + (0.7 * big.hp) / big.maxHp : 0) - omen.dusk) * (still ? 1 : Math.min(1, dt * 3));
    if (big) { omen.x = this.X(big.x); omen.y = this.Y(big.y); omen.r = big.r * u; }
    omen.since = now - this.nameAt;
    omen.glad = now - this.gladAt < 4000 ? now - this.gladAt : -1; omen.gx = this.X(this.gladOf.x); omen.gy = this.Y(this.gladOf.y);
    if (this.thumps < 3 && omen.since > 250 + this.thumps * 260) { this.thumps++; this.shake.kick(3); }
    art.drawOmen(ctx, sf, u, omen, this.pal, still);
  }

  /** Where the picture follows the hero: a mark at the edge for every ball and every wound-up or running Mudling past it. */
  private edges(ctx: Ctx, s: GameState, now: number): void {
    const beat = this.reducedMotion ? 1 : 1 + 0.12 * Math.sin(now / 110);
    ctx.fillStyle = this.pal.warn;
    for (const b of s.shots) this.edge(ctx, b.x, b.y, b.r, beat * 0.8);
    for (const m of s.muds) if (m.state === 'wind' || m.state === 'act') this.edge(ctx, m.x, m.y, m.r, beat);
  }
  private edge(ctx: Ctx, wx: number, wy: number, r: number, k: number): void {
    const sf = this.surface;
    const x = this.X(wx);
    const y = this.Y(wy);
    const out = r * this.unit * 0.5;
    if (x > -out && x < sf.w + out && y > -out && y < sf.h + out) return;
    const at = 16;
    const ex = clamp(x, at, sf.w - at);
    const ey = clamp(y, at, sf.h - at);
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(Math.atan2(y - ey, x - ex));
    ctx.beginPath(); ctx.moveTo(12 * k, 0); ctx.lineTo(-7 * k, -11 * k); ctx.lineTo(-7 * k, 11 * k); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  /** What never moves in a room's picture, from the picture kept of it: made once a room, as large as the camera may look. */
  private ground0(ctx: Ctx, room: Room, g: Ground): void {
    const { surface: sf, unit: u, range } = this;
    const x0 = range.x0 - (sf.w / 2 - sf.left) / u - 0.3;
    const y0 = range.y0 - (sf.h / 2 - sf.top) / u - 0.3;
    const w = range.x1 + (sf.right - sf.w / 2) / u + 0.3 - x0;
    const h = range.y1 + (sf.bottom - sf.h / 2) / u + 0.3 - y0;
    if (!this.fresh && this.canCache) {
      try {
        const cv = this.back ?? document.createElement('canvas');
        const k = Math.min(sf.dpr, Math.sqrt(5e6 / (w * h * u * u)));
        cv.width = Math.ceil(w * u * k);
        cv.height = Math.ceil(h * u * k);
        const c = cv.getContext('2d');
        if (!c) throw new Error('no second canvas');
        c.setTransform(k, 0, 0, k, (-sf.w / 2 + (this.cx - x0) * u) * k, (-sf.h / 2 + (this.cy - y0) * u) * k);
        c.fillStyle = g.out;
        c.fillRect(this.X(x0) - 2, this.Y(y0) - 2, w * u + 4, h * u + 4);
        this.outside(c, room, g, x0, y0, x0 + w, y0 + h);
        this.base(c, room, g);
        this.back = cv;
        this.fresh = true;
        this.made++; this.kept = [u * k, x0, y0];
      } catch { this.canCache = false; this.back = null; }
    }
    if (this.fresh && this.back) {
      // (on whole pixels of the screen, so it is as sharp as if it were drawn there)
      const px = Math.round(this.X(x0) * sf.dpr) / sf.dpr;
      const py = Math.round(this.Y(y0) * sf.dpr) / sf.dpr;
      // (pixel for pixel, with nothing to work out between them; only a room too large to keep at full size is stretched)
      const cv = this.back;
      const full = cv.width >= w * u * sf.dpr;
      ctx.imageSmoothingEnabled = !full;
      ctx.drawImage(cv, px, py, full ? cv.width / sf.dpr : w * u, full ? cv.height / sf.dpr : h * u);
      ctx.imageSmoothingEnabled = true;
      return;
    }
    this.outside(ctx, room, g, x0, y0, x0 + w, y0 + h);
    this.base(ctx, room, g);
  }

  /** Paints something for good into the room's kept picture, in tiles. False where there is none. */
  bake(paint: (c: Ctx) => void): boolean {
    const c = this.fresh && this.back?.getContext('2d');
    if (!c) return false;
    const [k, x0, y0] = this.kept;
    c.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
    paint(c);
    return true;
  }

  /** A small picture kept: a tile's thing, painted once (`paint` works in tiles, the tile's corner at 0, 0) and stamped. */
  private stamp(ctx: Ctx, key: string, x: number, y: number, paint: (c: Ctx) => void): void {
    const { unit: u, surface: sf } = this;
    let cv = this.stamps.get(key);
    if (!cv && this.canCache) {
      try {
        const made = document.createElement('canvas');
        made.width = made.height = Math.ceil(u * 2 * sf.dpr);
        const c = made.getContext('2d');
        if (!c) throw new Error('no second canvas');
        c.scale(u * sf.dpr, u * sf.dpr);
        c.translate(0.5, 0.7);
        paint(c);
        this.stamps.set(key, cv = made);
      } catch { this.canCache = false; }
    }
    if (cv) { ctx.drawImage(cv, x - u * 0.5, y - u * 0.7, cv.width / sf.dpr, cv.height / sf.dpr); return; }
    ctx.save(); ctx.translate(x, y); ctx.scale(u, u); paint(ctx); ctx.restore();
  }

  /** Round the room: the place's own ground, and what grows there (a tuft here and there until its things have come). */
  private outside(ctx: Ctx, room: Room, g: Ground, x0: number, y0: number, x1: number, y1: number): void {
    const u = this.unit;
    const { places, pal } = this;
    const c0 = Math.floor(x0) - 1;
    const c1 = Math.ceil(x1) + 1;
    const r0 = Math.floor(y0) - 1;
    const r1 = Math.ceil(y1) + 1;
    ctx.fillStyle = g.bush.face;
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        if (c >= -1 && c <= room.w && r >= -1 && r <= room.h) continue;
        const n = noise(c * 7.13 + r * 3.71 + room.index * 0.37);
        if (n < 0.62) continue;
        const x = this.X(c + 0.5 + (n - 0.8) * 1.5);
        const y = this.Y(r + 0.5);
        if (places) {
          // (quieter than what is in the room, and none so near the fence that it hangs over it)
          const k = 0.8 + ((n * 977) % 1) * 0.35;
          if (c > -2 && c < room.w + 1 && r > room.h && r < room.h + 2) continue;
          ctx.save(); ctx.translate(x, y); ctx.scale(u * k, u * k);
          places.round(ctx, this.place, g, pal, Math.floor(n * 4801));
          ctx.restore();
          continue;
        }
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(x, y, u * (0.16 + (n - 0.62) * 0.5), 0, TAU);
        ctx.arc(x + u * 0.22, y + u * 0.06, u * 0.14, 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    if (places) {
      // (a veil of the ground's own colour over all of it)
      ctx.fillStyle = g.out; ctx.globalAlpha = pal.dark ? 0.45 : 0.15;
      ctx.fillRect(this.X(x0) - 2, this.Y(y0) - 2, (x1 - x0) * u + 4, (y1 - y0) * u + 4);
      ctx.globalAlpha = 1;
    }
  }

  /** The room's floor inside its fence, what lies on it, and its ponds. */
  private base(ctx: Ctx, room: Room, g: Ground): void {
    const { pal, places, unit: u } = this;
    const x0 = this.X(0);
    const y0 = this.Y(0);
    const w = room.w * u;
    const hgt = room.h * u;
    const rim = u * 0.28;
    // the fence round it, seen a little from the front
    ctx.fillStyle = g.fence.edge;
    ctx.beginPath(); ctx.roundRect(x0 - rim, y0 - rim, w + rim * 2, hgt + rim * 2 + u * 0.12, u * 0.22); ctx.fill();
    ctx.fillStyle = g.fence.face;
    ctx.beginPath(); ctx.roundRect(x0 - rim, y0 - rim - u * 0.1, w + rim * 2, hgt + rim * 2, u * 0.22); ctx.fill();
    ctx.fillStyle = g.floor;
    ctx.fillRect(x0, y0, w, hgt);
    ctx.fillStyle = g.alt;
    for (let r = 0; r < room.h; r++) for (let c = r % 2; c < room.w; c += 2) ctx.fillRect(x0 + c * u, y0 + r * u, u, u);
    ctx.fillStyle = g.speck;
    for (let r = 0; r < room.h; r++) {
      for (let c = 0; c < room.w; c++) {
        const n = noise(c * 12.9 + r * 78.2 + room.index * 3.1);
        if (n < 0.66) continue;
        ctx.beginPath();
        ctx.ellipse(x0 + (c + 0.2 + n * 0.5) * u, y0 + (r + 0.9 - n * 0.6) * u, u * 0.07, u * 0.045, n * 6, 0, TAU);
        ctx.fill();
      }
    }

    if (places) {
      // a small thing of the place's own on a tile here and there
      for (let r = 0; r < room.h; r++) for (let c = 0; c < room.w; c++) {
        if (room.cells[r * room.w + c] || noise(c * 5.7 + r * 31.3 + room.index * 2.3) < 0.86) continue;
        ctx.save(); ctx.globalAlpha = 0.7; ctx.translate(x0 + (c + 0.5) * u, y0 + (r + 0.5) * u); ctx.scale(u, u);
        places.floor(ctx, this.place, g, pal);
        ctx.restore();
      }
    }

    // ponds: round where they end, joined where they touch
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass ? pal.pond.face : pal.pond.edge;
      const dy = pass ? 0 : u * 0.07;
      for (let r = 0; r < room.h; r++) {
        for (let c = 0; c < room.w; c++) {
          if (room.cells[r * room.w + c] !== POND) continue;
          const x = x0 + (c + 0.5) * u;
          const y = y0 + (r + 0.5) * u + dy;
          ctx.beginPath(); ctx.arc(x, y, u * 0.56, 0, TAU); ctx.fill();
          if (c + 1 < room.w && room.cells[r * room.w + c + 1] === POND) ctx.fillRect(x, y - u * 0.56, u, u * 1.12);
          if (r + 1 < room.h && room.cells[(r + 1) * room.w + c] === POND) ctx.fillRect(x - u * 0.56, y, u * 1.12, u);
        }
      }
    }
    if (places) {
      // a lily pad on the water here and there
      for (let r = 0; r < room.h; r++) for (let c = 0; c < room.w; c++) {
        if (room.cells[r * room.w + c] !== POND || noise(c * 3.3 + r * 17.9 + room.index) < 0.6) continue;
        ctx.save(); ctx.translate(x0 + (c + 0.5) * u, y0 + (r + 0.62) * u); ctx.scale(u * 0.7, u * 0.7);
        places.round(ctx, 3, g, pal, (r + c) % 2 ? 0 : 4);
        ctx.restore();
      }
    }
  }

  /** What changes on the ground: the gate, what was left lying, the light on the water. */
  private floor(ctx: Ctx, s: GameState, g: Ground, now: number): void {
    const { pal, unit: u } = this;
    const room = s.room;
    const x0 = this.X(0);
    const y0 = this.Y(0);
    // the gate: shut while Mudlings are about, open and beckoning after
    // (it rattles along its own width when it is pushed or tapped while shut)
    const since = (now - this.shutAt) / 320;
    const jolt = since < 1 && !this.reducedMotion && !s.clear ? Math.sin(since * 22) * (1 - since) * u * 0.09 : 0;
    ctx.translate(room.wide ? 0 : jolt, room.wide ? jolt : 0);
    if (room.wide) this.sideGate(ctx, s, g, now); else this.topGate(ctx, s, g, now);
    ctx.translate(room.wide ? 0 : -jolt, room.wide ? -jolt : 0);

    // patches of mud and water left on the ground
    for (const p of s.puddles) {
      ctx.fillStyle = p.water ? pal.water.light : pal.mudDeep;
      // (those that stay as long as the room are plainer to see)
      ctx.globalAlpha = (p.t > 999 ? 0.8 : p.water ? 0.5 : 0.55) * Math.min(1, p.t / 40);
      ctx.beginPath();
      ctx.ellipse(this.X(p.x), this.Y(p.y), p.r * u, p.r * u * 0.72, 0, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.strokeStyle = pal.pond.light;
    ctx.lineWidth = u * 0.05;
    ctx.lineCap = 'round';
    for (let r = 0; r < room.h; r++) {
      for (let c = 0; c < room.w; c++) {
        if (room.cells[r * room.w + c] !== POND || (r + c) % 2) continue;
        const sway = this.reducedMotion ? 0 : Math.sin(now / 700 + c + r) * u * 0.06;
        ctx.beginPath();
        ctx.moveTo(x0 + (c + 0.3) * u + sway, y0 + (r + 0.45) * u);
        ctx.lineTo(x0 + (c + 0.62) * u + sway, y0 + (r + 0.45) * u);
        ctx.stroke();
      }
    }
  }

  /** The gate in the fence's top (an upright room). */
  private topGate(ctx: Ctx, s: GameState, g: Ground, now: number): void {
    const { pal, unit: u } = this;
    const room = s.room;
    const y0 = this.Y(0);
    const rim = u * 0.28;
    const gate = gateOf(room);
    const gx = this.X(gate.x);
    const open = s.clear && !s.ending;
    if (open) {
      ctx.fillStyle = g.floor;
      ctx.fillRect(gx - u * 0.9, y0 - rim - u * 0.12, u * 1.8, rim + u * 0.14);
      const beat = this.reducedMotion ? 0 : Math.sin(now / 240) * u * 0.08;
      ctx.strokeStyle = pal.white;
      ctx.lineWidth = u * 0.11;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const k of [0, 1]) {
        ctx.globalAlpha = k ? 0.55 : 0.95;
        ctx.beginPath();
        ctx.moveTo(gx - u * 0.3, y0 + u * (0.62 - k * 0.3) - beat);
        ctx.lineTo(gx, y0 + u * (0.34 - k * 0.3) - beat);
        ctx.lineTo(gx + u * 0.3, y0 + u * (0.62 - k * 0.3) - beat);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = pal.wood.edge;
      ctx.fillRect(gx - u * 0.9, y0 - rim - u * 0.06, u * 1.8, rim + u * 0.1);
      ctx.fillStyle = pal.wood.face;
      for (let i = 0; i < 5; i++) ctx.fillRect(gx - u * 0.86 + i * u * 0.36, y0 - rim - u * 0.14, u * 0.28, rim + u * 0.08);
    }
    for (const side of [-1, 1]) {
      ctx.fillStyle = pal.wood.edge;
      ctx.beginPath(); ctx.roundRect(gx + side * u * 0.98 - u * 0.13, y0 - rim - u * 0.2, u * 0.26, rim + u * 0.3, u * 0.08); ctx.fill();
      ctx.fillStyle = open ? pal.gold.face : pal.wood.light;
      ctx.beginPath(); ctx.arc(gx + side * u * 0.98, y0 - rim - u * 0.2, u * 0.13, 0, TAU); ctx.fill();
    }
  }

  /** The gate in the fence's right side (a room on its side): the same gate, turned with the room. */
  private sideGate(ctx: Ctx, s: GameState, g: Ground, now: number): void {
    const { pal, unit: u } = this;
    const room = s.room;
    const rim = u * 0.28;
    const x1 = this.X(room.w);
    const gy = this.Y(gateOf(room).y);
    const open = s.clear && !s.ending;
    if (open) {
      ctx.fillStyle = g.floor;
      ctx.fillRect(x1 - u * 0.02, gy - u * 0.9, rim + u * 0.04, u * 1.8);
      const beat = this.reducedMotion ? 0 : Math.sin(now / 240) * u * 0.08;
      ctx.strokeStyle = pal.white;
      ctx.lineWidth = u * 0.11;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const k of [0, 1]) {
        ctx.globalAlpha = k ? 0.55 : 0.95;
        ctx.beginPath();
        ctx.moveTo(x1 - u * (0.62 - k * 0.3) + beat, gy - u * 0.3);
        ctx.lineTo(x1 - u * (0.34 - k * 0.3) + beat, gy);
        ctx.lineTo(x1 - u * (0.62 - k * 0.3) + beat, gy + u * 0.3);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = pal.wood.edge;
      ctx.fillRect(x1 - u * 0.04, gy - u * 0.9, rim + u * 0.06, u * 1.8);
      ctx.fillStyle = pal.wood.face;
      for (let i = 0; i < 5; i++) ctx.fillRect(x1 - u * 0.02, gy - u * 0.86 + i * u * 0.36 - u * 0.08, rim + u * 0.02, u * 0.28);
    }
    for (const side of [-1, 1]) {
      const py = gy + side * u * 0.98;
      ctx.fillStyle = pal.wood.edge;
      ctx.beginPath(); ctx.roundRect(x1 - u * 0.02, py - u * 0.3, rim + u * 0.06, u * 0.44, u * 0.08); ctx.fill();
      ctx.fillStyle = open ? pal.gold.face : pal.wood.light;
      ctx.beginPath(); ctx.arc(x1 + rim * 0.5, py - u * 0.3, u * 0.13, 0, TAU); ctx.fill();
    }
  }

  /** What stands in the room: walls as blocks, bushes as leaves. A bush's crown is drawn over whoever stands in it. */
  private blocks(ctx: Ctx, room: Room, g: Ground, crowns: boolean): void {
    const u = this.unit;
    const x0 = this.X(0);
    const y0 = this.Y(0);
    const lip = u * 0.2;
    const { places, pal, place } = this;
    for (let r = 0; r < room.h; r++) {
      for (let c = 0; c < room.w; c++) {
        const cell = room.cells[r * room.w + c];
        const x = x0 + c * u;
        const y = y0 + r * u;
        if (cell === WALL && !crowns && places) {
          const v = Math.floor(noise(c * 3.1 + r * 7.7 + place) * places.walls);
          this.stamp(ctx, `w${v}`, x, y, (k) => places.wall(k, place, g, pal, v));
        } else if (cell === WALL && !crowns) {
          ctx.fillStyle = g.wall.edge;
          ctx.beginPath(); ctx.roundRect(x + 1, y, u - 2, u, u * 0.14); ctx.fill();
          ctx.fillStyle = g.wall.face;
          ctx.beginPath(); ctx.roundRect(x + 1, y - lip, u - 2, u, u * 0.14); ctx.fill();
          ctx.fillStyle = g.wall.light;
          ctx.globalAlpha = 0.45;
          ctx.fillRect(x + u * 0.16, y - lip + u * 0.14, u * 0.4, u * 0.09);
          ctx.globalAlpha = 1;
        } else if (cell === BUSH) {
          if (!crowns) {
            ctx.fillStyle = g.bush.edge;
            ctx.beginPath(); ctx.ellipse(x + u * 0.5, y + u * 0.62, u * 0.56, u * 0.4, 0, 0, TAU); ctx.fill();
          } else {
            ctx.fillStyle = g.bush.face;
            ctx.globalAlpha = 0.86;
            ctx.beginPath();
            ctx.arc(x + u * 0.3, y + u * 0.5, u * 0.36, 0, TAU);
            ctx.arc(x + u * 0.7, y + u * 0.5, u * 0.36, 0, TAU);
            ctx.arc(x + u * 0.5, y + u * 0.28, u * 0.38, 0, TAU);
            ctx.fill();
            ctx.fillStyle = g.bush.light;
            ctx.globalAlpha = 0.5;
            ctx.beginPath(); ctx.arc(x + u * 0.42, y + u * 0.2, u * 0.1, 0, TAU); ctx.fill();
            ctx.globalAlpha = 1;
            if (places) this.stamp(ctx, 'b', x, y, (k) => places.bears(k, place, pal));
          }
        }
      }
    }
  }

  /** What is told on the ground before it comes: a ring where something lands, a line where something flies or runs. */
  private told(ctx: Ctx, s: GameState, now: number): void {
    const { pal, unit: u } = this;
    const pulse = this.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(now / 90);
    for (const k of s.marks) {
      const x = this.X(k.x);
      const y = this.Y(k.y);
      const r = k.r * u;
      const done = 1 - k.t / Math.max(1, k.total);
      const water = k.kind === 'geyser';
      if (!water && Math.hypot(s.hero.x - k.x, s.hero.y - k.y) < k.r) this.riskAt = now;
      ctx.fillStyle = water ? pal.water.light : pal.warn;
      ctx.globalAlpha = water ? 0.3 : 0.16;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      // it fills from the middle as the moment comes
      ctx.globalAlpha = water ? 0.4 : 0.3;
      ctx.beginPath(); ctx.arc(x, y, r * done, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.75 + 0.25 * pulse;
      ctx.strokeStyle = water ? pal.water.face : pal.warn;
      ctx.lineWidth = Math.max(2, u * 0.07);
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    for (const m of s.muds) {
      if (m.state !== 'wind') continue;
      const mv = currentMove(m);
      if (!mv) continue;
      const a = mv.act;
      const x = this.X(m.x);
      const y = this.Y(m.y);
      const done = 1 - m.t / Math.max(1, m.total);
      if (a === 'shot' || a === 'fan') {
        const n = a === 'fan' ? mv.n ?? 3 : 1;
        const w = Math.max(3, u * 0.08);
        for (let i = 0; i < n; i++) {
          const ang = m.aim + (i - (n - 1) / 2) * 0.34;
          const far = this.reach(s.room, m.x, m.y, ang, 0.15, s.room.w + s.room.h) * u; // (as far as the ball flies: to the wall)
          ctx.beginPath();
          ctx.moveTo(x + Math.cos(ang) * m.r * u, y + Math.sin(ang) * m.r * u);
          ctx.lineTo(x + Math.cos(ang) * far, y + Math.sin(ang) * far);
          // (red dashes on a pale band: seen on every place's ground, at night too)
          ctx.strokeStyle = pal.white;
          ctx.lineWidth = w * 1.9;
          ctx.globalAlpha = 0.45;
          ctx.stroke();
          ctx.strokeStyle = pal.warn;
          ctx.lineWidth = w;
          ctx.setLineDash(this.dash);
          ctx.globalAlpha = 0.6 + 0.4 * done;
          ctx.stroke();
          ctx.setLineDash(this.none);
        }
      } else if (a === 'roll' || a === 'dash') {
        // a lane as wide as the one who will come along it
        const far = this.reach(s.room, m.x, m.y, m.aim, m.r, 16) + m.r;
        ctx.strokeStyle = pal.warn;
        ctx.lineCap = 'butt';
        ctx.globalAlpha = 0.14 + 0.2 * done;
        ctx.lineWidth = m.r * 2 * u;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(m.aim) * far * u, y + Math.sin(m.aim) * far * u);
        ctx.stroke();
        ctx.lineCap = 'round';
      } else if (a === 'ring' || a === 'spiral') {
        ctx.strokeStyle = pal.warn;
        ctx.lineWidth = Math.max(2, u * 0.07);
        ctx.setLineDash(this.dash);
        ctx.globalAlpha = 0.4 + 0.4 * done;
        ctx.beginPath(); ctx.arc(x, y, (m.r + 0.5 + done * 0.6) * u, 0, TAU); ctx.stroke();
        ctx.setLineDash(this.none);
      }
      ctx.globalAlpha = 1;
    }
  }

  /** How far from (x, y) a body of radius `r` gets along `angle` before something stops it, in tiles. */
  private reach(room: Room, x: number, y: number, angle: number, r: number, max: number): number {
    const c = Math.cos(angle);
    const sn = Math.sin(angle);
    let d = 0.3;
    for (; d < max; d += 0.3) {
      if (r > 0.2 ? blocked(room, x + c * d, y + sn * d, r, true) : cellAt(room, x + c * d, y + sn * d) === WALL) break;
    }
    return d;
  }

  private mud(ctx: Ctx, s: GameState, m: Mud, alpha: number, now: number): void {
    const { pal, unit: u } = this;
    const big = m.boss >= 0;
    const still = this.reducedMotion;
    let x = this.X(lerp(m.px, m.x, alpha));
    let y = this.Y(lerp(m.py, m.y, alpha));
    const r = big ? m.r * u * 1.1 : Math.max(SEEN / 2, m.r * u * PLUMP);
    const mv = currentMove(m);
    const burrower = m.kind === 'burrow' && !big;
    if (m.state === 'under' || (burrower && m.state === 'wind')) {
      // under the ground: a mound of earth that stirs
      const stir = still ? 0 : Math.sin(now / 70 + m.id) * u * 0.03;
      ctx.fillStyle = pal.mudDeep;
      ctx.beginPath(); ctx.ellipse(x + stir, y + r * 0.3, r * 0.9, r * 0.4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = pal.mud.face;
      ctx.beginPath(); ctx.ellipse(x + stir, y + r * 0.2, r * 0.55, r * 0.26, 0, 0, TAU); ctx.fill();
      return;
    }
    let scale = 1;
    let lift = 0;
    if (m.state === 'spawn') {
      // it rises out of a puddle of mud
      const t = 1 - m.t / Math.max(1, m.total);
      ctx.fillStyle = pal.mudDeep;
      ctx.beginPath(); ctx.ellipse(x, y + r * 0.6, r * (0.5 + t * 0.6), r * (0.2 + t * 0.2), 0, 0, TAU); ctx.fill();
      // (a big one pushes up out of the ground with a wobble at the end)
      scale = 0.15 + 0.85 * (still ? t : easeOutBack(t));
      ctx.globalAlpha = 0.4 + 0.6 * t;
      if (big && !still && now - this.jetAt > 90) {
        this.jetAt = now;
        this.sparks.burst(x + (noise(now) - 0.5) * r * 1.6, y + r * 0.6, pal.mud.face, 4, u * 3, u * 0.11, { life: 480, gravity: u * 7, angle: -Math.PI / 2, fan: 1.1 });
      }
    } else if (m.state === 'act' && mv?.act === 'jump') {
      lift = Math.sin(clamp(1 - m.t / FLIGHT, 0, 1) * Math.PI) * u * 1.3;
    }
    // its shadow stays on the ground
    ctx.fillStyle = pal.shade;
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.82, r * 0.85 * scale * (1 - lift / (u * 4)), r * 0.28 * scale, 0, 0, TAU); ctx.fill();
    if (!still && m.state === 'idle') y += Math.abs(Math.sin(now / 190 + m.id * 1.7)) * -u * 0.05;
    y -= lift;
    const h = s.hero;
    const d = Math.hypot(h.x - m.x, h.y - m.y) || 1;
    const p = this.mudPose;
    p.lx = (h.x - m.x) / d;
    p.ly = (h.y - m.y) / d;
    p.wind = m.state === 'wind' ? clamp(1 - m.t / Math.max(1, m.total), 0.15, 1) : 0;
    p.rest = m.state === 'rest';
    const since = s.step - m.hitAt;
    p.wet = since < 5;
    // (a move is thrown with the whole body: back while it winds up, forward as it goes, and it settles again)
    p.act = m.state === 'act' ? 1 : m.state === 'rest' ? clamp(1 - (m.total - m.t) / 12, 0, 1) : 0;
    if (!still) {
      const push = p.act * 0.2 - p.wind * 0.16;
      x += Math.cos(m.aim) * r * push;
      y += Math.sin(m.aim) * r * push * 0.6;
    }
    const give = still || since >= 9 ? 0 : 1 - since / 9;
    p.now = still ? 0 : now + m.id * 137;
    const leaf = !big && m.kind === 'shieldy';
    const up = shielded(m) ? 1 : 0;
    ctx.save();
    ctx.translate(x, y);
    if (scale !== 1 || give) { ctx.translate(0, r * 0.8 * (1 - scale)); ctx.scale(scale * (1 + give * 0.12), scale * (1 - give * 0.14)); }
    if (leaf && Math.sin(m.face) < 0) drawLeaf(ctx, r, m.face, up, pal);
    if (big) {
      if (this.bossArt) this.bossArt.drawBoss(ctx, m.boss, r, p, pal);
      else drawMudling(ctx, 'biggie', r, p, pal);
    } else drawMudling(ctx, m.kind, r, p, pal);
    if (leaf && Math.sin(m.face) >= 0) drawLeaf(ctx, r, m.face, up, pal);
    ctx.restore();
    ctx.globalAlpha = 1;
    x = this.X(lerp(m.px, m.x, alpha));
    // a move winding up: a mark over its head
    if (m.state === 'wind') {
      ctx.fillStyle = pal.warn;
      const top = y - r * (big ? 1.95 : 1.9);
      ctx.beginPath(); ctx.roundRect(x - u * 0.05, top - u * 0.26, u * 0.1, u * 0.2, u * 0.04); ctx.fill();
      ctx.beginPath(); ctx.arc(x, top + u * 0.02, u * 0.055, 0, TAU); ctx.fill();
    }
    // how much mud is left on it, once some is gone
    if (m.hp < m.maxHp && m.state !== 'spawn') {
      const w = big ? r * 2.2 : Math.max(u * 0.7, r * 1.7);
      const bh = big ? Math.max(6, u * 0.16) : Math.max(4, u * 0.09);
      const top = y + r * 1.05 + lift;
      ctx.fillStyle = pal.shade;
      ctx.beginPath(); ctx.roundRect(x - w / 2, top, w, bh, bh / 2); ctx.fill();
      ctx.fillStyle = big ? pal.gold.face : pal.mud.light;
      ctx.beginPath(); ctx.roundRect(x - w / 2, top, w * clamp(m.hp / m.maxHp, 0, 1), bh, bh / 2); ctx.fill();
      if (big) {
        ctx.fillStyle = pal.inkText;
        ctx.fillRect(x - w / 2 + w / 3 - 1, top, 2, bh);
        ctx.fillRect(x - w / 2 + (w * 2) / 3 - 1, top, 2, bh);
      }
    }
  }

  private heroAt(ctx: Ctx, s: GameState, hx: number, hy: number, now: number): void {
    const { pal, unit: u } = this;
    const h = s.hero;
    const still = this.reducedMotion;
    const x = this.X(hx);
    const y = this.Y(hy);
    const fu = this.heroPx / 2;
    ctx.fillStyle = pal.shade;
    ctx.beginPath(); ctx.ellipse(x, y + fu * 0.98, fu * 0.95, fu * 0.3, 0, 0, TAU); ctx.fill();
    // steady aim: a ring at its feet once it has stood a second
    if (s.skills.focus && h.still > 60) {
      ctx.strokeStyle = pal.gold.face;
      ctx.lineWidth = Math.max(2, u * 0.06);
      ctx.beginPath(); ctx.ellipse(x, y + fu * 0.98, fu * 1.25, fu * 0.42, 0, 0, TAU); ctx.stroke();
    }
    // safe for a moment after a splat: it blinks (a steady paler look where motion is reduced)
    const safe = h.safe > 0 && s.status === 'playing';
    if (safe) ctx.globalAlpha = still ? 0.6 : 0.45 + 0.45 * Math.abs(Math.sin(now / 70));
    const f = this.face;
    const target = s.status === 'playing' ? targetOf(s) : null;
    const hurt = now - this.splatAt < 500;
    f.blink = still ? 0 : blinkAt(now);
    // (glad of a skill, and of having got away)
    const got = clamp((now - this.dodgeAt) / 260, 0, 1);
    f.mood = s.status === 'lost' ? -1 : hurt ? 2 : s.status === 'won' || s.clear || now - this.skillAt < 1200 || now - this.dodgeAt < 700 ? 1 : 0;
    f.lookX = clamp(Math.cos(h.face), -1, 1) * 0.8;
    f.lookY = clamp(Math.sin(h.face), -1, 1) * 0.6;
    const hit = (now - this.splatAt) / 260;
    const won = now - this.wonAt;
    const over = s.status !== 'playing';
    f.stretch = still ? 1 : s.status === 'lost' ? 1 - 0.14 * Math.min(1, (now - this.lostAt) / 300) : hit < 1 ? 1 - 0.24 * Math.sin(Math.max(0, hit) * Math.PI) : h.moving ? 1 + Math.sin(now / 70) * 0.05 : 1 + Math.sin(now / 420) * 0.015;
    const p = this.heroPose;
    p.aim = target && !h.moving ? Math.atan2(target.y - h.y, target.x - h.x) : h.face;
    p.spraying = now - this.sprayAt < 90;
    p.now = now;
    p.big = h.tank > 0;
    let hop = 0;
    if (!still && s.status === 'won') {
      // it hops for joy under a fountain of drops
      hop = Math.abs(Math.sin(won / 150)) * u * 0.55;
      if (now - this.jetAt > 110) {
        this.jetAt = now;
        const c = [pal.water.face, pal.sprite.face, pal.gold.face][Math.floor(now / 110) % 3]!;
        this.sparks.burst(x, y - fu * 1.4, c, 7, u * 5, u * 0.1, { life: 800, gravity: u * 9, angle: -Math.PI / 2, fan: 1.3 });
      }
    } else if (!still && h.moving && !over) hop = Math.abs(Math.sin(now / 90)) * u * 0.07;
    if (!still && !over) hop += Math.sin(got * Math.PI) * u * 0.38;
    // (it leans into its walk, and rocks back a little as the sprayer goes)
    const kick = still || !p.spraying ? 0 : 1 - (now - this.sprayAt) / 90;
    ctx.save();
    ctx.translate(x - Math.cos(p.aim) * kick * fu * 0.12, y - hop - Math.sin(p.aim) * kick * fu * 0.1);
    if (!still && (h.moving || got < 1) && !over) { ctx.translate(0, fu); ctx.rotate((h.moving ? Math.cos(h.face) * 0.07 + Math.sin(now / 90) * 0.05 : 0) + Math.sin(got * Math.PI) * Math.cos(this.dodgeTo) * 0.22); ctx.translate(0, -fu); }
    drawHero(ctx, this.hero, fu, p, pal);
    ctx.restore();
    ctx.globalAlpha = 1;
    if (h.bubble > 0) {
      bubbleShape(ctx, x, y - fu * 0.1, fu * 1.55, pal);
      if (h.bubble > 1) bubbleShape(ctx, x, y - fu * 0.1, fu * 1.75, pal);
    }
    // the rainbow's rings turn round it
    const n = s.skills.rainbow;
    for (let i = 0; i < n; i++) {
      const a = s.step * 0.07 + (i / n) * TAU;
      ctx.strokeStyle = pal.rainbow[(i * 2) % pal.rainbow.length]!;
      ctx.lineWidth = Math.max(2, u * 0.09);
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * ORBIT * u, y + Math.sin(a) * ORBIT * u, u * 0.2, 0, TAU); ctx.stroke();
      ctx.fillStyle = pal.water.light;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * ORBIT * u, y + Math.sin(a) * ORBIT * u, u * 0.1, 0, TAU); ctx.fill();
    }
    if (s.skills.cloud) {
      // the little cloud keeps over its shoulder
      const cy = y - fu * 2.3 + (still ? 0 : Math.sin(now / 500) * u * 0.05);
      ctx.fillStyle = pal.white;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(x + fu * 0.9, cy, fu * 0.3, 0, TAU);
      ctx.arc(x + fu * 1.25, cy - fu * 0.1, fu * 0.36, 0, TAU);
      ctx.arc(x + fu * 1.6, cy, fu * 0.28, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  /** What is in the air: the streams' drops, balls of mud flying straight or lobbed, rain. */
  private flying(ctx: Ctx, s: GameState, alpha: number): void {
    const { pal, unit: u } = this;
    // the drops, each with a short tail (the first after a new skill in gold: this is what it does)
    ctx.lineCap = 'round';
    const fresh = this.lastDraw - this.skillAt < 2200;
    for (const d of s.drops) {
      const x = this.X(lerp(d.px, d.x, alpha));
      const y = this.Y(lerp(d.py, d.y, alpha));
      const r = Math.max(2.5, d.r * u);
      const v = Math.hypot(d.vx, d.vy) || 1;
      ctx.strokeStyle = fresh ? pal.gold.face : d.cold ? pal.sprite.light : pal.water.light;
      ctx.lineWidth = r * 1.3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - (d.vx / v) * r * 3, y - (d.vy / v) * r * 3);
      ctx.stroke();
      ctx.fillStyle = pal.water.face;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }
    for (const b of s.shots) {
      const x = this.X(lerp(b.px, b.x, alpha));
      const y = this.Y(lerp(b.py, b.y, alpha));
      // (drawn plumper than its touch, as everyone here is: never under 22 pixels across, so it is seen coming)
      const r = Math.max(BALL / 2, b.r * u * 1.5);
      ctx.fillStyle = pal.shade;
      ctx.beginPath(); ctx.ellipse(x, y + r * 1.2, r * 0.9, r * 0.36, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = pal.mudBall.edge;
      ctx.beginPath(); ctx.arc(x, y + r * 0.14, r, 0, TAU); ctx.fill();
      ctx.fillStyle = pal.mudBall.face;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      ctx.strokeStyle = pal.mudDeep;
      ctx.lineWidth = Math.max(1.5, r * 0.14);
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
      ctx.fillStyle = pal.mudBall.light;
      ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.22, 0, TAU); ctx.fill();
    }
    for (const k of s.marks) {
      if (k.kind === 'ball' && k.t <= FLIGHT) {
        // a lobbed ball on its arc from the one who threw it to its ring
        const t = 1 - k.t / FLIGHT;
        const x = this.X(lerp(k.fx, k.x, t));
        const gy = this.Y(lerp(k.fy, k.y, t));
        const y = gy - Math.sin(t * Math.PI) * u * 2.2;
        const r = Math.max(SEEN / 2, u * 0.37);
        ctx.fillStyle = pal.shade;
        ctx.beginPath(); ctx.ellipse(x, gy + r * 0.4, r * (0.5 + 0.5 * Math.abs(1 - t * 2)), r * 0.3, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = pal.mudBall.edge;
        ctx.beginPath(); ctx.arc(x, y + r * 0.14, r, 0, TAU); ctx.fill();
        ctx.fillStyle = pal.mudBall.face;
        ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      } else if (k.kind === 'rain' && k.t <= 26) {
        const t = 1 - k.t / 26;
        const x = this.X(k.x);
        const y = this.Y(k.y) - (1 - t) * u * 4;
        ctx.fillStyle = pal.mudBall.face;
        for (const [dx, dy] of [[-0.3, 0], [0.25, -0.5], [0, -1]] as const) {
          ctx.beginPath(); ctx.ellipse(x + dx * k.r * u, y + dy * u * 0.5, u * 0.09, u * 0.17, 0, 0, TAU); ctx.fill();
        }
      } else if (k.kind === 'geyser' && k.t <= 10) {
        const x = this.X(k.x);
        const y = this.Y(k.y);
        ctx.fillStyle = pal.water.face;
        ctx.globalAlpha = 0.8;
        ctx.beginPath(); ctx.roundRect(x - u * 0.3, y - u * (1.6 - k.t * 0.1), u * 0.6, u * (1.6 - k.t * 0.1), u * 0.3); ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }
}
