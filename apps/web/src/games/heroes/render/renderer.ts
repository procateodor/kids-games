import { Particles, ScorePops, Shake, Surface, TAU, clamp, starPath } from '../../kit/canvas';
import { blinkAt, newFace, type FriendFace } from '../../kit/cast';
import type { Bleed } from '../../kit/run';
import type { StageRenderer } from '../../kit/session';
import { BIG_TELL, BOSSES, HEROES, ROLES, TELL_MIN } from '../engine/data';
import { GONE_STEPS, HERO_X } from '../engine/game';
import type { GameEvent, GameState, HeroId, Unit } from '../engine/types';
import { artVersion, drawBoss, drawGrump, drawHero, famSign, heart, isFriend, life, wantFarArt, wantHeroArt, wantLife, type Ctx, type Mood, type Show } from './art';
import { drawBackdrop, type Box } from './backdrop';
import type { Palette } from './palette';

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
/** Something thrown from one place to another: a ball, a heart, a star. */
/** A ring that grows and fades: a spark that is ready, a boss puffing up, its big sulk. */
interface Ring { on: boolean; x: number; y: number; born: number; ms: number; r: number; color: string }
/** The steps something thrown is in the air: the last ones of a move begun, so it arrives as the move lands. */
const FLY = 10;
const RINGS = 8;
const BANNER_MS = 1150;
/** From a body's feet to the top of the bar over its head, in bodies: the banner of a special keeps above it. */
const OVERHEAD = 1.5;

/**
 * Heroes who cheer the same Grump come to stand almost in one place, and whoever is nearer would hide the one behind
 * (worst on a phone held sideways, where the rows are close). So the picture staggers them sideways: a hero whom
 * someone nearer would cover steps aside toward its own end of the field until its face is clear, so three at one
 * Grump stand in a slanting line. A Grump that another would cover steps the other way, half as far. `STAGGER` is how much of two bodies' width is kept between them, `STAGGER_MOST`
 * how far (in bodies) anyone steps.
 */
export const STAGGER = 0.85;
export const STAGGER_MOST = 1.7;

/**
 * The picture of Heroes of the Meadow (D-197): the land to the screen's edges, and on its ground the field, twelve
 * steps across with three rows, fitted into the part of the board's box the play screen leaves free (`setRooms`: the
 * portraits take the bottom, the grid's card a side while the team is being placed). A hero or a Grump is as tall as
 * the width allows and never under 40 pixels. Each move throws its own sparks from a fixed pool; the numbers rise in
 * the family's colour; a special shows a brief banner with the hero's portrait. Nothing is made while drawing; places
 * between two steps are blended with `alpha`.
 */
export class HeroesRenderer implements StageRenderer<Palette> {
  reducedMotion = false;
  /** How tall a hero or a Grump stands, in pixels; a step across the field; where the field begins; the three rows' ground. */
  size = 48;
  unitX = 32;
  x0 = 0;
  readonly rows: [number, number, number] = [0, 0, 0];
  horizon = 0;
  private gap = 40;
  private bannerH = 40;
  private push = 0;
  private lean = 0;
  private roomL = 0;
  private roomB = 0;
  private readonly surface: Surface;
  font = 'system-ui, sans-serif';
  private readonly sparks = new Particles(200);
  private readonly pops = new ScorePops(10);
  private readonly shake = new Shake();
  private readonly rings: Ring[] = Array.from({ length: RINGS }, () => ({ on: false, x: 0, y: 0, born: 0, ms: 400, r: 10, color: '' }));
  private readonly faces: FriendFace[] = Array.from({ length: 9 }, newFace);
  private readonly order: Unit[] = [];
  /** Where each one of `order` is drawn, across. */
  private readonly at: number[] = [];
  /** How far each one's bar stands over its own place (by its number), and where this picture's bars are: across, down and how wide, by turns. */
  private readonly lift = new Float32Array(64);
  readonly bars: number[] = [];
  /** Where each one (by its number) stood across in the last picture, and how much of a sudden shift it has still to glide. */
  private readonly stood = new Float32Array(64).fill(NaN);
  private readonly late = new Float32Array(64);
  private lastDraw = 0;
  /** How everyone moves beyond their places (render/life.ts): null until it has come, when they only stand and walk. */
  private show: Show | null = null;
  private bannerAt = -1e9;
  private bannerHero: HeroId = 'tup';
  private names: Partial<Record<HeroId, string>> = {};
  private back: HTMLCanvasElement | null = null;
  private backKey = '';
  private canCache = true;
  private palN = 0;
  private readonly box: Box = { l: 0, t: 0, r: 1, b: 1 };

  constructor(canvas: HTMLCanvasElement, private pal: Palette) {
    this.surface = new Surface(canvas);
    void wantLife();
  }

  setPalette(pal: Palette, font: string): void { this.pal = pal; this.font = font; this.palN++; }
  /** The specials' names in the child's language, for the banner. */
  setNames(names: Partial<Record<HeroId, string>>): void { this.names = names; }

  /** The room the play screen keeps over the picture: a card at the left (the grid), the portraits at the bottom. The field keeps out of both. */
  setRooms(left: number, bottom: number): void {
    if (left === this.roomL && bottom === this.roomB) return;
    this.roomL = left;
    this.roomB = bottom;
    this.layout();
  }

  resize(width: number, height: number, dpr: number, bleed?: Bleed): void {
    this.surface.resize(width, height, dpr, bleed);
    this.layout();
  }

  private layout(): void {
    const sf = this.surface;
    const fw = Math.max(120, sf.w - this.roomL);
    const fh = Math.max(120, sf.h - this.roomB);
    // (a small phone held upright counts as one though the bar and the portraits leave it a field wider than tall)
    const upright = fh > fw * (fw < 480 ? 0.6 : 0.9);
    const size = clamp(Math.min((fw / 12) * (upright ? 1.75 : 1.5), fh / (upright ? 6 : 5)), 40, 96);
    this.size = size;
    this.unitX = Math.min(fw / 12, size * 1.25);
    this.x0 = this.roomL + (fw - this.unitX * 12) / 2;
    // on a narrow field a step is less than a body is wide: the two teams are drawn a little apart, so two who meet stand face to face
    this.push = clamp((size * 0.9 - this.unitX) / 2, 0, size * 0.3);
    // where there is width to spare the rows lean (the lower, the further left), so a bar is not right over the head behind
    this.lean = Math.max(0, Math.min(size * 0.3, (fw - this.unitX * 12) / 2 - size * 0.4));
    // the three rows: as far apart as the height allows, the top one's bar still under the bar of the screen
    const pad = Math.max(size * 0.25, fh * 0.03);
    let low = fh - pad;
    let gap = clamp((low - size * 1.45) / 2, size * 0.5, size * (upright ? 2.3 : 1.5));
    // over the top row's bars stands the banner of a special, wherever the rows need not close up for it
    this.bannerH = clamp(size * 0.9, fh < 300 ? 34 : 40, 64);
    gap = Math.min(gap, Math.max((low - size * OVERHEAD - this.bannerH - 6) / 2, size * 1.25));
    // (an upright screen has height to spare: the land's horizon keeps to its upper third)
    if (upright) low = Math.min(low, Math.max(fh * 0.3, size * 0.9) + size * 0.75 + 2 * gap);
    this.gap = gap;
    this.rows[2] = low; this.rows[1] = low - gap; this.rows[0] = low - 2 * gap;
    this.horizon = Math.max(8, this.rows[0] - size * 0.75);
  }

  /** A place of the field in the box's pixels. */
  px(x: number, y = 1): number { return this.x0 + x * this.unitX - (y - 1) * this.lean; }
  py(y: number): number { return this.rows[0] + y * this.gap; }
  /** Where a hero (side 0) or a Grump (side 1) is drawn. */
  private ux(x: number, y: number, side: number, big = false): number {
    // (whoever the wind pushes to the field's edge is still drawn whole; a big Grump stands a little back, so whoever comes up to it is seen)
    const edge = this.size * (big ? 1.6 : side ? 0.7 : 0.55);
    return clamp(this.px(x, y) + (side ? this.push : -this.push) + (big ? this.size * 0.5 : 0), this.roomL + edge, Math.max(this.roomL + edge, this.surface.w - edge));
  }

  /** A new run: nothing of the last one stays on the picture. */
  reset(): void {
    this.sparks.clear();
    this.pops.clear();
    this.shake.clear();
    this.still();
    this.stood.fill(NaN);
    this.show?.reset();
  }
  /** Whatever is still in the air is put away (a stage has ended). */
  private still(): void {
    for (const r of this.rings) r.on = false;
    this.bannerAt = -1e9;
  }

  /** Where the picture has whoever is at a place of the field (`id`, when it is known who): sparks and numbers go to the body that is seen. */
  spot(x: number, y: number, id = -1): number {
    const i = this.order.findIndex((u) => (id < 0 ? (u.x === x || u.px === x) && (u.y === y || u.py === y) : u.id === id));
    return this.at[i] ?? this.px(x, y);
  }
  /** Whoever is pushed, or steps out from behind another, glides there: nobody is suddenly somewhere else. */
  private glide(dt: number): void {
    const { at, stood, late } = this;
    this.order.forEach((u, i) => {
      const k = u.id % 64;
      const by = at[i]! - stood[k]!;
      if (this.reducedMotion || Number.isNaN(by)) late[k] = 0;
      else if (Math.abs(by) > this.size * 0.12) late[k] = late[k]! - by;
      stood[k] = at[i]!;
      // (pushed by a special that is still on its way: when it lands, not before)
      if (!this.show?.holds(u.id)) late[k] = late[k]! * Math.exp(-dt * 12);
      at[i] = at[i]! + late[k]!;
    });
  }
  /** What a hero throws, on its way from the one to the other. */
  private thrown(ctx: Ctx, u: Unit, i: number, alpha: number): void {
    const j = u.side || u.act <= 0 || u.act > FLY || u.role === 'guard' || u.role === 'cheer' ? -1 : this.order.findIndex((o) => o.id === u.target && o.alive);
    if (j < 0) return;
    const { pal, size: S } = this;
    const o = this.order[j]!;
    const k = clamp(1 - (u.act - alpha) / FLY, 0, 1);
    const x = lerp(this.at[i]!, this.at[j]!, k);
    const y = lerp(this.py(lerp(u.py, u.y, alpha)), this.py(lerp(o.py, o.y, alpha)), k) - S * 0.5 - Math.sin(k * Math.PI) * S * 0.7;
    ctx.fillStyle = u.role === 'help' ? pal.pep : u.role === 'toss' ? pal.fam[u.fam]!.face : pal.fam[u.fam]!.light;
    ctx.beginPath();
    if (u.role === 'help') heart(ctx, x, y, S * 0.12); else if (u.role === 'trick') starPath(ctx, x, y, S * 0.14, k * 6); else ctx.arc(x, y, S * 0.1, 0, TAU);
    ctx.fill();
  }
  private ring(x: number, y: number, r: number, color: string, now: number, ms = 450): void {
    for (const g of this.rings) if (!g.on) { g.on = true; g.x = x; g.y = y; g.r = r; g.color = color; g.born = now; g.ms = ms; return; }
  }

  /** What a step reported, as sparks, rings and numbers. */
  onEvents(events: readonly GameEvent[], now: number): void {
    const { pal, sparks, size: S } = this;
    for (const e of this.show?.told(events, now, this.reducedMotion) ?? events) {
      switch (e.type) {
        case 'move': {
          const tx = this.spot(e.tx, e.ty, e.to); const ty = this.py(e.ty) - S * 0.5;
          if (e.role === 'grump') sparks.burst(tx, ty, pal.sulk.grey.face, 3, S * 1.6, S * 0.07, { life: 260 });
          else sparks.burst(tx, ty, e.role === 'help' ? pal.pep : pal.fam[e.fam]![e.role === 'toss' ? 'face' : 'light'], e.role === 'guard' ? 3 : 5, S * 2.2, S * 0.07, { life: 280 });
          break;
        }
        case 'cheer':
          if (e.amount > 0) this.pops.add(this.spot(e.x, e.y, e.to), this.py(e.y) - S * 1.2, e.amount, pal.fam[e.fam]!.face, now, e.edge, S * 1.2);
          if (e.edge) sparks.burst(this.spot(e.x, e.y, e.to), this.py(e.y) - S * 0.6, pal.gold.face, 3, S * 2, S * 0.06, { life: 320 });
          break;
        case 'restore':
          if (e.amount > 0) this.pops.add(this.spot(e.x, e.y, e.to), this.py(e.y) - S * 1.2, e.amount, pal.pep, now, false, S * 1.2);
          sparks.burst(this.spot(e.x, e.y, e.to), this.py(e.y) - S * 0.5, pal.pep, 4, S * 1.4, S * 0.06, { life: 420, angle: -Math.PI / 2, fan: 0.8 });
          break;
        case 'sulk':
          if (e.soaked) sparks.burst(this.spot(e.x, e.y, e.to), this.py(e.y) - S * 0.5, pal.shield, 4, S * 2, S * 0.06, { life: 260 });
          break;
        case 'cloud': {
          const c = e.what === 'shield' ? pal.shield : e.what === 'clean' ? pal.white : e.what === 'push' ? pal.white : pal.cloud[e.what];
          sparks.burst(this.spot(e.x, e.y, e.to), this.py(e.y) - S * 0.9, c, 4, S * 1.5, S * 0.06, { life: 360 });
          break;
        }
        case 'ready': break;
        case 'special': {
          const x = this.spot(e.x, e.y); const y = this.py(e.y) - S * 0.5;
          // (into nothing: no banner, a small grey puff)
          if (e.weak) { this.ring(x, y, S * 0.8, pal.white, now, 380); sparks.burst(x, y, pal.white, 5, S * 1.6, S * 0.07, { life: 380 }); break; }
          // (what its hero does is the show's: render/acts.ts)
          this.bannerAt = now; this.bannerHero = e.hero;
          this.ring(x, y, S * 1.2, pal.gold.face, now, 380);
          break;
        }
        case 'mirror': this.ring(this.spot(e.x, e.y), this.py(e.y) - S * 0.5, S * 1.2, pal.white, now); break;
        case 'tell': this.ring(this.spot(e.x, e.y, e.id), this.py(e.y) - S * 0.9, S * 1.6, pal.cloud.mark, now, 700); break;
        // (softened by a shield in time: a smaller ring in the shield's colour, and no shake)
        case 'pattern':
          if (e.soft) this.ring(this.spot(e.x, e.y), this.py(e.y) - S * 0.9, S * 2.6, pal.shield, now, 600);
          else { this.ring(this.spot(e.x, e.y), this.py(e.y) - S * 0.9, S * 4.5, pal.sulk.storm.face, now, 600); this.shake.kick(S * 0.08); }
          break;
        case 'caught': {
          // well caught: gold stars round the hero
          const x = this.spot(e.x, e.y); const y = this.py(e.y) - S * 0.6;
          this.ring(x, y, S * 1.2, pal.gold.face, now, 600);
          sparks.burst(x, y, pal.gold.face, 10, S * 3.2, S * 0.1, { life: 700, square: true });
          break;
        }
        case 'weak': break;
        case 'hush': sparks.burst(this.spot(e.x, e.y), this.py(e.y) - S * 1.6, pal.gold.face, 12, S * 3, S * 0.09, { life: 600 }); break;
        case 'gone': {
          const x = this.spot(e.x, e.y, e.id); const y = this.py(e.y) - S * 0.5;
          const n = e.boss >= 0 ? 6 : 2;
          for (let i = 0; i < n; i++) sparks.burst(x, y, pal.rainbow[(i * 2 + e.fam) % 6]!, e.boss >= 0 ? 9 : 5, S * (e.boss >= 0 ? 6 : 3.4), S * 0.09, { life: e.boss >= 0 ? 1100 : 620, gravity: S * 5, square: true });
          if (e.boss >= 0) this.show?.cheer(x, y, now);
          break;
        }
        case 'rest': sparks.burst(this.spot(e.x, e.y), this.py(e.y) - S * 0.4, pal.white, 6, S * 1.4, S * 0.09, { life: 420 }); break;
        case 'wake': this.ring(this.spot(e.x, e.y), this.py(e.y) - S * 0.5, S, pal.pep, now); break;
        case 'floor': this.still(); this.stood.fill(NaN); this.show?.come(); break;
        // a stage is over: nothing is left in the air (the last Grump's confetti falls and is gone within a second)
        case 'won': case 'lost': this.still(); this.pops.clear(); this.show?.end(e.type === 'won', this.px(4), this.py(0) - S, now); break;
        default:
      }
    }
  }

  /* ---------------- the picture ---------------- */

  private backdrop(ctx: Ctx, land: number): void {
    const sf = this.surface;
    const { box } = this;
    box.l = sf.left; box.t = sf.top; box.r = sf.right; box.b = sf.bottom; box.low = sf.h - this.roomB;
    const key = `${land}|${sf.fullW}|${sf.fullH}|${sf.dpr}|${Math.round(this.horizon)}|${Math.round(this.size)}|${this.roomB}|${artVersion}|${this.palN}`;
    if (this.canCache && key !== this.backKey) {
      try {
        const cv = this.back ?? document.createElement('canvas');
        cv.width = Math.max(1, Math.round(sf.fullW * sf.dpr));
        cv.height = Math.max(1, Math.round(sf.fullH * sf.dpr));
        const c = cv.getContext('2d');
        if (!c) throw new Error('no second canvas');
        c.setTransform(sf.dpr, 0, 0, sf.dpr, -sf.left * sf.dpr, -sf.top * sf.dpr);
        drawBackdrop(c, land, box, this.horizon, this.size, this.pal);
        this.back = cv;
        this.backKey = key;
      } catch { this.canCache = false; this.back = null; }
    }
    if (this.back) ctx.drawImage(this.back, sf.left, sf.top, sf.fullW, sf.fullH);
    else drawBackdrop(ctx, land, box, this.horizon, this.size, this.pal);
  }

  private bar(ctx: Ctx, x: number, y: number, w: number, share: number, color: string, shield: number, fam: number, spark: number): void {
    const { pal, size: S } = this;
    const h = Math.max(4, S * 0.1);
    ctx.fillStyle = pal.barBack;
    ctx.beginPath(); ctx.roundRect(x - w / 2 - 1, y - 1, w + 2, h + 2, h / 2 + 1); ctx.fill();
    if (share > 0) { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x - w / 2, y, Math.max(h, w * share), h, h / 2); ctx.fill(); }
    if (shield > 0) { ctx.fillStyle = pal.shield; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 1, Math.max(h, w * Math.min(1, shield)), Math.max(2, h * 0.45), h / 4); ctx.fill(); }
    if (spark >= 0) {
      // a hero's spark, under its pep
      ctx.fillStyle = pal.barBack; ctx.fillRect(x - w / 2, y + h + 1, w, Math.max(2, h * 0.4));
      ctx.fillStyle = pal.spark; ctx.fillRect(x - w / 2, y + h + 1, w * spark, Math.max(2, h * 0.4));
    }
    famSign(ctx, fam as 0, x - w / 2 - S * 0.13, y + h / 2, Math.max(5, S * 0.13), pal);
  }

  /**
   * Where a bar goes that would lie over one of a nearer row: just above it. Asked from the front row to the back; it
   * glides there and back, so no bar jumps.
   */
  clear(id: number, x: number, top: number, w: number, dt: number): number {
    const { bars, lift, size: S } = this;
    let y = top;
    for (let round = 0; round < 4; round++) {
      let hit = false;
      for (let i = 0; i < bars.length; i += 3) if (Math.abs(bars[i]! - x) < (bars[i + 2]! + w) / 2 + S * 0.12 && Math.abs(bars[i + 1]! - y) < S * 0.2) { y = bars[i + 1]! - S * 0.21; hit = true; }
      if (!hit) break;
    }
    bars.push(x, y, w);
    const k = id % 64;
    lift[k] = lift[k]! + (top - y - lift[k]!) * Math.min(1, dt * 9);
    return top - lift[k]!;
  }

  private clouds(ctx: Ctx, u: Unit, x: number, top: number, now: number): void {
    const { pal, size: S } = this;
    const r = S * 0.09;
    if (u.dazeT > 0) {
      ctx.fillStyle = pal.cloud.daze;
      ctx.beginPath();
      for (let i = 0; i < 3; i++) { const a = (this.reducedMotion ? 0 : now / 260) + (i / 3) * TAU; starPath(ctx, x + Math.cos(a) * S * 0.34, top - S * 0.02 + Math.sin(a) * S * 0.09, r * 1.3, a); }
      ctx.fill();
    }
    let at = x + S * 0.5;
    const sign = (color: string): void => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(at, top + S * 0.3, r, 0, TAU); ctx.fill(); at -= r * 2.4; };
    if (u.slowT > 0) sign(pal.cloud.slow);
    if (u.gloomT > 0) sign(pal.cloud.gloom);
    if (u.markT > 0) sign(pal.cloud.mark);
    if (u.boostT > 0) sign(pal.cloud.boost);
    if (u.hasteT > 0) sign(pal.cloud.haste);
  }

  /**
   * Where each one of `order` is drawn (`at`, by its place in the order): its own place, and for one whom those
   * drawn after it (nearer rows) would cover, a step aside: a hero to the left, a Grump to the right. From the front to
   * the back, so whoever stepped aside is where the one behind it sees it. Smooth in the places: nobody jumps.
   * While the team is being placed (`own`) all stand in their own columns: there the picture tells who stands where.
   */
  stagger(order: readonly Unit[], alpha: number, own = false): readonly number[] {
    const { at, size: S } = this;
    at.length = order.length;
    for (let i = 0; i < order.length; i++) {
      const u = order[i]!;
      at[i] = this.ux(lerp(u.px, u.x, alpha), lerp(u.py, u.y, alpha), u.side, u.boss >= 0);
    }
    if (own) return at;
    const least = this.roomL + S * 0.45;
    const most = this.surface.w - S * 0.6;
    for (let i = order.length - 2; i >= 0; i--) {
      const u = order[i]!;
      if (!u.alive || u.boss >= 0) continue;
      const own = at[i]!;
      const way = u.side ? 1 : -1;
      const y = lerp(u.py, u.y, alpha) * this.gap;
      // (a few rounds: whoever steps clear of one may now stand behind the next)
      for (let round = 0; round < 3; round++) {
        let moved = false;
        for (let j = order.length - 1; j > i; j--) {
          const o = order[j]!;
          if (o.side === 1 && (!o.alive || o.hideT > 0)) continue;
          // how much of the hero the other covers: across, by their widths; down, by how much nearer it stands
          const reach = S * STAGGER * (o.side === 0 ? 0.8 : o.boss >= 0 ? 1.45 : o.grump === 'mini' ? 0.74 : 0.95);
          const dx = (at[i]! - at[j]!) * way;
          const kx = 1 - Math.abs(dx) / reach;
          const ky = 1 - (lerp(o.py, o.y, alpha) * this.gap - y) / (S * (o.boss >= 0 ? 1.6 : 1));
          if (kx <= 0.02 || ky <= 0) continue;
          at[i] = at[i]! + way * (reach - dx) * Math.min(1, kx * 3) * Math.min(1, ky * 2);
          moved = true;
        }
        if (!moved) break;
      }
      at[i] = u.side ? Math.min(Math.max(most, own), own + 0.5 * STAGGER_MOST * S, at[i]!) : Math.max(Math.min(least, own), own - STAGGER_MOST * S, at[i]!);
    }
    return at;
  }

  /**
   * A Grump that tells its move: a ring round it that closes as the move comes (the moment to catch), thicker for a
   * boss and for a great move, in the shield's colour once a shield has gone up in time; and an exclamation mark.
   */
  private telling(ctx: Ctx, u: Unit, x: number, y: number, tall: number, step: number): void {
    const { pal, size: S } = this;
    const all = u.boss >= 0 ? Math.max(BOSSES[u.boss]?.tell ?? TELL_MIN, TELL_MIN) : BIG_TELL;
    const left = clamp((u.tell - (step - Math.floor(step))) / all, 0, 1);
    const great = u.boss >= 0 || u.great;
    const r = tall * 0.62 + S * (great ? 1.1 : 0.7) * left;
    ctx.strokeStyle = u.soft < 1 ? pal.shield : great ? pal.sulk.storm.face : pal.cloud.mark;
    ctx.lineWidth = Math.max(2, S * (great ? 0.09 : 0.06));
    ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
    // (what is left of the telling, as an arc: it reads with the motion off too)
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = Math.max(3, S * 0.14);
    ctx.beginPath(); ctx.arc(x, y, tall * 0.62, -Math.PI / 2, -Math.PI / 2 + TAU * left); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = pal.inkText;
    ctx.font = `900 ${Math.round(S * (great ? 0.5 : 0.38))}px ${this.font}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!', x, y - tall * 0.62 - S * 0.42);
  }

  private hero(ctx: Ctx, id: HeroId, slot: number, x: number, feet: number, now: number, u: Unit | null, alpha: number, step: number, gear: readonly number[]): void {
    const { pal, size: S, reducedMotion: calm } = this;
    const f = this.faces[Math.max(0, slot) % this.faces.length]!;
    const resting = !!u && !u.alive;
    f.blink = resting ? 1 : blinkAt(now, slot * 0.7);
    f.mood = resting ? -0.2 : u && u.dazeT > 0 ? 2 : 0.7;
    f.lookX = resting ? 0 : 0.6;
    f.lookY = 0;
    let stretch = 1;
    const p = u && !resting ? this.show?.hero(u, step + alpha, slot, S) : null;
    if (p) { x += p.dx; feet += p.row; stretch = p.k; if (p.mood !== null) f.mood = p.mood; }
    f.stretch = resting ? 0.78 : stretch;
    ctx.fillStyle = pal.shade;
    ctx.beginPath(); ctx.ellipse(x, feet, S * 0.4, S * 0.1, 0, 0, TAU); ctx.fill();
    if (u && u.shield > 0 && !resting) {
      ctx.fillStyle = pal.shield; ctx.globalAlpha = 0.28;
      ctx.beginPath(); ctx.arc(x, feet - S * 0.48, S * 0.66, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // what the camp gave its role, at its side (at the very edge of the screen tucked further behind the hero, not cut)
    if (life) { const role = ROLES.indexOf(HEROES[id].role); const tier = gear[role]!; if (tier > 0) life.worn(ctx, role, tier, Math.max(x, S * 0.67), feet, S, pal); }
    if (p) feet -= p.dy;
    ctx.save();
    if (p?.turn) { ctx.translate(x, feet - S * 0.5); ctx.rotate(p.turn); ctx.translate(-x, S * 0.5 - feet); }
    drawHero(ctx, id, x, feet, S, f, now, pal);
    ctx.restore();
    if (resting) {
      // it has sat down for a breather
      ctx.fillStyle = pal.inkText;
      ctx.font = `800 ${Math.round(S * 0.26)}px ${this.font}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const k = calm ? 0.5 : (now / 1400) % 1;
      ctx.globalAlpha = 1 - k * 0.7;
      ctx.fillText('z', x + S * (0.34 + k * 0.14), feet - S * (0.9 + k * 0.3));
      ctx.globalAlpha = 1;
    }
  }

  private grump(ctx: Ctx, u: Unit, x: number, feet: number, now: number, alpha: number, step: number): number {
    const { pal, size: S, reducedMotion: calm } = this;
    const big = u.boss >= 0 ? 1.9 : u.grump === 'mini' ? 0.62 : u.grump === 'ghem' ? 1.15 : 1;
    let r = (S / 1.8) * big;
    let mood: Mood = 0;
    let a = 1;
    const ground = feet;
    const p = this.show?.grump(u, step + alpha, S);
    if (p) x += p.dx;
    if (!u.alive) {
      // cheered up: bright, and dancing off (once what cheered it up has landed)
      mood = p?.mood === 0 ? 0 : 1;
      a = clamp(u.goneT / (GONE_STEPS * 0.7), 0, 1);
    } else if (u.tell > 0) { mood = 2; if (!calm) r *= 1 + 0.1 * Math.abs(Math.sin(now / 110)); }
    if (u.hideT > 0) a *= 0.3;
    ctx.globalAlpha = a;
    ctx.fillStyle = pal.shade;
    ctx.beginPath(); ctx.ellipse(x, ground, r * 0.8, r * 0.2, 0, 0, TAU); ctx.fill();
    ctx.save();
    ctx.translate(x, feet);
    if (p) { ctx.translate(0, -p.dy); ctx.scale(1 / Math.sqrt(p.k), p.k); }
    ctx.translate(0, -0.84 * r);
    if (u.boss >= 0) drawBoss(ctx, u.boss, r, mood, pal, now);
    else drawGrump(ctx, u.grump || 'mof', r, mood, pal, now, u.alive ? blinkAt(now, u.id * 0.37) : 0);
    ctx.restore();
    if (u.alive && u.shield > 0) {
      ctx.fillStyle = pal.shield; ctx.globalAlpha = a * 0.28;
      ctx.beginPath(); ctx.arc(x, feet - r * 0.8, r * 1.2, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    return x;
  }

  draw(s: GameState, alpha: number, now: number): void {
    const dt = Math.min(0.05, Math.max(0, (now - this.lastDraw) / 1000));
    this.lastDraw = now;
    if (!this.show && life) this.show = new life.Show(this);
    this.show?.frame(s, dt, now, this.reducedMotion);
    const { pal, sparks, size: S } = this;
    sparks.reduced = this.shake.reduced = this.reducedMotion;
    this.shake.step(dt);
    const ctx = this.surface.begin();
    const land = s.cfg.land;
    if (land > 0 || s.cfg.boss >= 0) void wantFarArt();
    ctx.save();
    ctx.translate(this.shake.x, this.shake.y);
    this.backdrop(ctx, land);
    this.show?.under(ctx, pal, this.surface);

    if (s.stage === 'place') {
      // the grid's nine places on the ground, and whoever stands on them already
      for (let i = 0; i < 9; i++) {
        const x = this.ux(HERO_X[i % 3]!, Math.floor(i / 3), 0);
        const y = this.rows[Math.floor(i / 3)]!;
        ctx.fillStyle = pal.white; ctx.globalAlpha = 0.32;
        ctx.beginPath(); ctx.ellipse(x, y, S * 0.42, S * 0.13, 0, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1;
      }
      let slot = 0;
      for (let lane = 0; lane < 3; lane++) for (let col = 0; col < 3; col++) {
        const id = s.grid[lane * 3 + col];
        if (!id) continue;
        if (!isFriend(id)) void wantHeroArt();
        this.hero(ctx, id, slot++, this.ux(HERO_X[col]!, lane, 0), this.rows[lane]!, now, null, alpha, 0, s.cfg.team.gear);
      }
    }

    if (this.show?.landed()) this.shake.kick(S * 0.1);
    // everyone on the field, the back rows first
    const order = this.order;
    order.length = 0;
    for (const u of s.units) {
      if (!u.alive && u.side === 1 && u.goneT <= 0) continue;
      let i = order.length;
      order.push(u);
      // (row by row from the back; in a row the Grumps first, so a hero who has come up to one is not hidden by it)
      while (i > 0 && (order[i - 1]!.y > u.y || (order[i - 1]!.y === u.y && order[i - 1]!.side < u.side))) { order[i] = order[i - 1]!; i--; }
      order[i] = u;
    }
    this.stagger(order, alpha, s.stage === 'place');
    this.glide(dt);
    for (let i = 0; i < order.length; i++) {
      const u = order[i]!;
      const x = this.at[i]!;
      const feet = this.py(lerp(u.py, u.y, alpha));
      if (u.side === 0) {
        if (u.hero && !isFriend(u.hero)) void wantHeroArt();
        this.hero(ctx, u.hero as HeroId, u.slot, x, feet, now, u, alpha, s.step, s.cfg.team.gear);
      } else this.at[i] = this.grump(ctx, u, x, feet, now, alpha, s.step); // (its bar goes with it)
    }
    if (s.stage === 'place') {
      // whom the team will meet: each rival's family over its head
      order.forEach((u, i) => { if (u.side === 1) famSign(ctx, u.fam, this.at[i]!, this.py(u.y) - (S / 1.8) * (u.boss >= 0 ? 1.9 : 1) * 1.9 - S * 0.2, Math.max(6, S * 0.16), pal); });
    }
    // the bars and the little signs over the heads, above everyone (while the match is on: once it is over the picture is only who is there)
    if (s.stage === 'match' && s.status === 'playing') {
      this.bars.length = 0;
      for (let i = order.length - 1; i >= 0; i--) {
        const u = order[i]!;
        if (!u.alive) continue;
        const x = this.at[i]!;
        const feet = this.py(lerp(u.py, u.y, alpha));
        const tall = u.side === 1 ? (S / 1.8) * (u.boss >= 0 ? 1.9 : u.grump === 'mini' ? 0.62 : 1) * 1.9 : S * 1.16;
        const w = S * (u.boss >= 0 ? 1.7 : 0.86);
        const top = u.hideT > 0 ? feet - tall - S * 0.26 : this.clear(u.id, x, feet - tall - S * 0.26, w, dt);
        const share = this.show?.share(u) ?? clamp(u.hp / u.max, 0, 1);
        if (share < 0) continue;
        if (u.hideT <= 0) this.bar(ctx, x, top, w, share, u.side ? pal.sulkBar : share < 0.35 ? pal.pepLow : pal.pep, u.shield / u.max, u.fam, u.side ? -1 : u.spark / 100);
        this.clouds(ctx, u, x, top, now);
        if (u.side === 1 && u.tell > 0) this.telling(ctx, u, x, feet - tall * 0.5, tall, s.step + alpha);
      }
    }

    // what is in the air
    if (s.status === 'playing') order.forEach((u, i) => this.thrown(ctx, u, i, alpha));
    for (const g of this.rings) {
      if (!g.on) continue;
      const k = (now - g.born) / g.ms;
      if (k >= 1) { g.on = false; continue; }
      ctx.strokeStyle = g.color;
      ctx.lineWidth = Math.max(2, S * 0.08 * (1 - k));
      ctx.globalAlpha = 1 - k;
      ctx.beginPath(); ctx.arc(g.x, g.y, g.r * (this.reducedMotion ? 0.8 : 0.3 + 0.7 * k), 0, TAU); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    this.show?.air(ctx, sparks, pal, S);
    sparks.draw(ctx, dt);
    this.pops.draw(ctx, now, Math.max(13, S * 0.36), this.font, pal.board, this.reducedMotion, this.roomL + 16, this.surface.w - 16);
    ctx.restore();
    const k = (now - this.bannerAt) / BANNER_MS;
    if (life && k >= 0 && k < 1) {
      // (clear of the top row's heads and bars)
      const y = clamp(this.rows[0] - S * OVERHEAD - this.bannerH - 4, 2, this.surface.h * 0.12);
      life.banner(ctx, this.bannerHero, this.names[this.bannerHero] ?? '', this.roomL, this.surface.w, y, this.bannerH, this.reducedMotion ? -1 : k, this.font, now, pal);
    }
  }
}
