import { Particles, ScorePops, Shake, Surface, TAU, clamp, clamp01, easeInOut, easeOutBack, easeOutCubic, lerp, noise, slab, starPath } from '../../kit/canvas';
import { blinkAt, drawFriend, newFace } from '../../kit/cast';
import { CollectibleSprites, glint } from '../../kit/collectibles';
import { inPlace, placeOf, type Place } from '../../kit/place';
import type { Ghost } from '../../kit/duel';
import type { Bleed } from '../../kit/run';
import { StillPicture } from '../../kit/scenery';
import type { StageRenderer } from '../../kit/session';
import { BOOST, goalCount, reaches } from '../engine/game';
import { BIG, BURST, COL, CRATE, GOLD, HOLE, KINDS, RAINBOW, ROW, type GameEvent, type GameState, type Goal } from '../engine/types';
import type { LookId } from '../looks';
import type { Palette } from './palette';

/** The frame round the cells, in cells, and the lip under it. */
const PAD = 0.2;
const LIP = 0.13;
/** Numbers as text, made once (the goals' tokens count down every frame). */
const NUM: string[] = Array.from({ length: 100 }, (_, n) => String(n));

/** A tree's crown as three lobes [x, y, radius] and the fruit in it [x, y], in its own size from its foot. */
const CROWN = [[-0.52, -1.62, 0.62], [0.54, -1.58, 0.6], [0, -2.12, 0.74]] as const;
const APPLES = [[-0.62, -1.5], [0.1, -1.62], [0.64, -1.44], [-0.2, -2.2], [0.36, -2.3]] as const;

/** The double arrow's outline: along it (±2 a tip, ±1 where a head ends) and across it (±2 a head's corner, ±1 the band's side). */
const ARROW = [[-2, 0], [-1, -2], [-1, -1], [1, -1], [1, -2], [2, 0], [1, 2], [1, 1], [-1, 1], [-1, 2]] as const;

/** A picked piece waits its turn (the nearer the first, so a pick runs through the crate), then pops; the ring it leaves; a piece's give as it lands. */
const POP_MS = 150;
const RING_MS = 280;
const LAND_MS = 190;
const LATEST = 95;
const CELLS = 128;
/** What flies over the picture: a kind of fruit (0 to 5), or one of these. */
const FLY_LEAF = 10;
const FLY_CRATE = 11;
const FLY_STAR = 12;
const FLY_MOVE = 13;
/** Two at once: how many fruits the other child's twig has room for, and how much they pick before it is two thirds full (it is never quite full). */
const TWIG = 10;
const TWIG_FILLS = 90;
const twigOf = (picked: number): number => TWIG * (1 - Math.exp(-picked / TWIG_FILLS));
/** The other child's Mimi as she is seen faintly, `r` half her height: her heart and her bow, her eyes and her smile left open. */
function drawOtherMimi(ctx: CanvasRenderingContext2D, r: number, glad: boolean): void {
  ctx.fillStyle = ctx.strokeStyle = '#000';
  ctx.beginPath();
  ctx.moveTo(0, r);
  ctx.bezierCurveTo(-1.6 * r, 0.1 * r, -1.2 * r, -1.1 * r, -0.5 * r, -0.96 * r);
  ctx.bezierCurveTo(-0.2 * r, -0.92 * r, 0, -0.7 * r, 0, -0.6 * r);
  ctx.bezierCurveTo(0, -0.7 * r, 0.2 * r, -0.92 * r, 0.5 * r, -0.96 * r);
  ctx.bezierCurveTo(1.2 * r, -1.1 * r, 1.6 * r, 0.1 * r, 0, r);
  for (const side of [-1, 1]) { ctx.moveTo(0.55 * r, -0.98 * r); ctx.lineTo((0.55 + side * 0.42) * r, -1.3 * r); ctx.lineTo((0.55 + side * 0.42) * r, -0.72 * r); ctx.closePath(); }
  ctx.fill();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  for (const side of [-1, 1]) { ctx.moveTo((side * 0.4 + 0.15) * r, -0.3 * r); ctx.ellipse(side * 0.4 * r, -0.3 * r, 0.15 * r, 0.2 * r, 0, 0, TAU); }
  if (glad) { ctx.moveTo(0.3 * r, 0.12 * r); ctx.arc(0, 0.12 * r, 0.3 * r, 0, Math.PI); }
  ctx.fill();
  if (!glad) { ctx.lineWidth = 0.13 * r; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, -0.05 * r, 0.32 * r, 0.6, Math.PI - 0.6); ctx.stroke(); }
}
interface Flight { on: boolean; what: number; x0: number; y0: number; x1: number; y1: number; goal: number; n: number; born: number; dur: number; bend: number }

interface Blast { on: boolean; fx: number; i: number; born: number }

/**
 * The Orchard's picture: the crate fitted into the board's box as large as it goes and centred, the orchard on to the
 * screen's edges, the goals as tokens above the crate (beside it on a wide screen) and Mimi watching where there is
 * room. The pieces are the kit's collectibles, copied from cached sprites; nothing is made while drawing.
 */
export class MatchRenderer implements StageRenderer<Palette> {
  reducedMotion = false;
  /** A cell's side in pixels, and the top left corner of the cells in the box. */
  unit = 48;
  x0 = 0;
  y0 = 0;
  private cols = 6;
  private rows = 6;
  private wide = false;
  /** The room kept for the goals: a strip above the crate, or a column beside it. */
  private strip = 48;
  private look: LookId = 'crate';
  private readonly surface: Surface;
  /** The orchard behind the crate, painted once for a size, a place and a crate (nothing in it moves). */
  private readonly orchard = new StillPicture();
  private readonly sprites: CollectibleSprites;
  private font = 'system-ui, sans-serif';
  private tokenFont = '';
  private tokenSize = 0;
  private readonly sparks = new Particles(180);
  private readonly pops = new ScorePops(6);
  private readonly shake = new Shake();
  private readonly blasts: Blast[] = Array.from({ length: 8 }, () => ({ on: false, fx: 0, i: 0, born: 0 }));
  /** The leaves as last drawn, so one picked up is seen to go. */
  private readonly leafWas = new Uint8Array(CELLS);
  /** When each cell's piece pops, of which kind it was and the special it runs into (-1: none); when a crate was hit, a leaf laid. */
  private readonly popAt = new Float64Array(CELLS).fill(-1e9);
  private readonly popKind = new Uint8Array(CELLS);
  private readonly pull = new Int16Array(CELLS).fill(-1);
  private readonly hitAt = new Float64Array(CELLS).fill(-1e9);
  private readonly leafAt = new Float64Array(CELLS).fill(-1e9);
  /** Which pieces are in the air, and when each came down. */
  private readonly air = new Uint8Array(CELLS);
  private readonly landAt = new Float64Array(CELLS).fill(-1e9);
  private readonly flights: Flight[] = Array.from({ length: 32 }, () => ({ on: false, what: 0, x0: 0, y0: 0, x1: 0, y1: 0, goal: -1, n: 0, born: 0, dur: 1, bend: 0 }));
  /** A special just made: where and when it shows. */
  private readonly made = Array.from({ length: 3 }, () => ({ at: -1e9, i: 0 }));
  /** The goals' tokens: where each sign stands, when one last took something in, and when it was met (0: not yet). */
  private readonly tokX = [0, 0, 0, 0];
  private readonly tokY = [0, 0, 0, 0];
  private readonly tokAt = [-1e9, -1e9, -1e9, -1e9];
  private readonly doneAt = [0, 0, 0, 0];
  /** The ladder just climbed, and where one in hand reaches from the piece picked up (worked out once for it). */
  private readonly climb = { a: 0, b: 0, at: -1e9 };
  private readonly reach: number[] = [];
  private reachOf = -1;
  private bunting = 0;
  private mimiX = 0;
  private mimiY = 0;
  private wonAt = -1e9;
  private lostAt = -1e9;
  private curX = -1;
  private curY = -1;
  private readonly face = newFace();
  private lastDraw = 0;
  private cheerAt = -1e9;
  private lookAt = 0;
  /** A score goal's count as text, made again only when it changes. */
  private scoreLeft = -1;
  private scoreText = '';
  /** A frame piece's four corners, reused. */
  private readonly radii = [0, 0, 0, 0];

  /** The theme's palette, and the place the run is in: `pal` is the one in the light of the other (D-205). */
  private base: Palette;
  private place: Place = 1;

  constructor(canvas: HTMLCanvasElement, private pal: Palette) {
    this.base = pal;
    this.surface = new Surface(canvas);
    this.sprites = new CollectibleSprites(pal.fruit);
  }

  /** What the harvest lies in (looks.ts). */
  setLook(look: LookId): void { this.look = look; }

  setPalette(pal: Palette, font: string): void {
    this.base = pal;
    this.pal = inPlace(pal, this.place);
    this.font = font;
    this.tokenSize = 0;
    this.sprites.setPalette(pal.fruit);
    this.orchard.forget();
  }

  resize(width: number, height: number, dpr: number, bleed?: Bleed): void {
    this.surface.resize(width, height, dpr, bleed);
    this.sprites.setScale(this.surface.dpr);
    this.layout();
  }

  /** The crate's size in cells (a level's own). */
  setBoard(cols: number, rows: number): void {
    if (cols === this.cols && rows === this.rows) return;
    this.cols = cols;
    this.rows = rows;
    this.layout();
  }

  private layout(): void {
    const sf = this.surface;
    const { cols, rows } = this;
    const tall = rows + PAD * 2 + LIP;
    // wide: the crate takes the box's whole height and the goals stand beside it, where the sides leave them room
    // (its lip a little clear of the screen's edge)
    const byHeight = (sf.h - 10) / tall;
    const side = (sf.w - (cols + PAD * 2) * byHeight) / 2;
    this.wide = side >= 116;
    if (this.wide) {
      this.strip = Math.min(side, 190);
      this.unit = Math.max(8, byHeight);
      this.y0 = (sf.h - tall * this.unit) / 2 + PAD * this.unit;
    } else {
      this.strip = clamp(sf.h * 0.11, 40, 66);
      this.unit = Math.max(8, Math.min((sf.w - 8) / (cols + PAD * 2), (sf.h - this.strip) / tall));
      // what is left over goes under the crate, where Mimi sits, and a little above the goals
      this.y0 = this.strip + PAD * this.unit + (sf.h - this.strip - tall * this.unit) * 0.25;
    }
    this.x0 = (sf.w - cols * this.unit) / 2;
  }

  /** The cell under a point of the box (CSS pixels from its top left corner), or -1 outside the crate. */
  cellAt(px: number, py: number): number {
    const c = Math.floor((px - this.x0) / this.unit);
    const r = Math.floor((py - this.y0) / this.unit);
    return c < 0 || r < 0 || c >= this.cols || r >= this.rows ? -1 : r * this.cols + c;
  }
  /** A cell's middle, for the hand that shows a swap (friend.ts). */
  cellSpot(i: number): { x: number; y: number; r: number } { return { x: this.cx(i), y: this.cy(i), r: this.unit / 2 }; }
  private cx(i: number): number { return this.x0 + ((i % this.cols) + 0.5) * this.unit; }
  private cy(i: number): number { return this.y0 + (Math.floor(i / this.cols) + 0.5) * this.unit; }

  /** A new run: nothing of the last one stays on the picture. */
  reset(s?: GameState): void {
    if (s) this.setBoard(s.w, s.h);
    this.sparks.clear();
    this.pops.clear();
    this.shake.clear();
    for (const b of this.blasts) b.on = false;
    for (const f of this.flights) f.on = false;
    for (const m of this.made) m.at = -1e9;
    this.cheerAt = this.wonAt = this.lostAt = this.climb.at = -1e9;
    this.bunting = 0;
    this.reachOf = -1;
    this.popAt.fill(-1e9); this.hitAt.fill(-1e9); this.leafAt.fill(-1e9); this.landAt.fill(-1e9);
    this.air.fill(0); this.pull.fill(-1);
    this.tokAt.fill(-1e9); this.doneAt.fill(0);
    this.curX = this.curY = -1;
    this.scoreLeft = -1;
    this.leafWas.fill(0);
    if (s) for (let i = 0; i < s.leaf.length; i++) this.leafWas[i] = s.leaf[i]!;
  }

  private fly(what: number, x0: number, y0: number, goal: number, n: number, born: number, dur: number, x1 = 0, y1 = 0): void {
    if (this.reducedMotion) return;
    for (const f of this.flights) {
      if (f.on) continue;
      f.on = true; f.what = what; f.x0 = x0; f.y0 = y0; f.x1 = x1; f.y1 = y1; f.goal = goal; f.n = n; f.born = born; f.dur = dur;
      f.bend = (noise(born * 0.37 + x0) - 0.5) * 2;
      return;
    }
  }

  /** The pieces a clearing picks: when each pops (along a line, out from a burst, or away from the match), what it runs into, and which goal it flies to. */
  private pick(events: readonly GameEvent[], s: GameState, at: number, points: number, now: number): void {
    const { cols } = this;
    const far = (a: number, b: number) => Math.hypot((a % cols) - (b % cols), Math.floor(a / cols) - Math.floor(b / cols));
    for (let i = 0; i < s.clearing.length; i++) {
      if (!s.clearing[i]) continue;
      const k = s.kind[i]!;
      let wait = Math.min(LATEST, far(i, at) * 24);
      for (const e of events) {
        if (e.type !== 'blast') continue;
        const line = (e.fx === ROW && Math.floor(i / cols) === Math.floor(e.i / cols)) || (e.fx === COL && i % cols === e.i % cols);
        wait = Math.min(wait, far(i, e.i) * (line ? 15 : 22));
      }
      this.popAt[i] = now + (this.reducedMotion ? 0 : wait);
      this.popKind[i] = k === RAINBOW || k < 0 || k > 5 ? i % 6 : k;
      this.pull[i] = -1;
      for (const e of events) if (e.type === 'made' && s.kind[e.i] === k && i !== e.i && far(i, e.i) <= 2.3) this.pull[i] = e.i;
      for (let g = 0; g < s.cfg.goals.length; g++) {
        const goal = s.cfg.goals[g]!;
        if (this.doneAt[g]) continue;
        if (goal.type === 'pick' && goal.kind === k) this.fly(k, this.cx(i), this.cy(i), g, 1, this.popAt[i]!, 460);
        else if (goal.type === 'leaves' && s.leaf[i]) this.fly(FLY_LEAF, this.cx(i), this.cy(i), g, 1, now + 230, 480);
        else if (goal.type === 'score' && i === at) this.fly(FLY_STAR, this.cx(i), this.cy(i), g, points, now + 60, 460);
      }
    }
  }

  /** What a step reported, as sparks, numbers, flashes and a shake. */
  onEvents(events: readonly GameEvent[], s: GameState, now: number): void {
    const { unit: u, pal } = this;
    this.setBoard(s.w, s.h);
    for (const e of events) {
      if (e.type === 'clear') {
        this.pick(events, s, e.at, e.points, now);
        this.pops.add(this.cx(e.at), this.cy(e.at) - u * 0.2, e.points, e.cascade >= 2 ? pal.gold : pal.markEdge, now, e.cascade >= 3, u * 1.5);
        this.lookAt = this.cx(e.at);
        if (e.cascade >= 2) this.cheerAt = now;
      } else if (e.type === 'blast') {
        for (const b of this.blasts) {
          if (b.on) continue;
          b.on = true; b.fx = e.fx; b.i = e.i; b.born = now;
          break;
        }
      } else if (e.type === 'made') {
        this.cheerAt = now;
        let m = this.made[0]!;
        for (const o of this.made) if (o.at < m.at) m = o;
        m.at = now; m.i = e.i;
        this.sparks.burst(this.cx(e.i), this.cy(e.i), pal.gold, 8, u * 4, u * 0.09, { life: 520 });
      } else if (e.type === 'crate') {
        this.hitAt[e.i] = now;
        for (let g = 0; g < s.cfg.goals.length; g++) if (s.cfg.goals[g]!.type === 'crates' && !this.doneAt[g]) this.fly(FLY_CRATE, this.cx(e.i), this.cy(e.i), g, 1, now + 60, 480);
        this.sparks.burst(this.cx(e.i), this.cy(e.i), pal.box.face, 7, u * 4.5, u * 0.11, { gravity: u * 20, life: 560, square: true });
        this.sparks.burst(this.cx(e.i), this.cy(e.i), pal.boxBand, 3, u * 4, u * 0.08, { gravity: u * 20, life: 480, square: true });
      } else if (e.type === 'gold') {
        this.sparks.burst(this.cx(e.i), this.cy(e.i), pal.gold, 5, u * 2.6, u * 0.08, { life: 500 });
      } else if (e.type === 'ladder') {
        this.cheerAt = now;
        this.sparks.burst(this.cx(e.i), this.cy(e.i), pal.gold, 16, u * 6, u * 0.1, { life: 700 });
      } else if (e.type === 'climb') {
        this.climb.a = e.a; this.climb.b = e.b; this.climb.at = now;
      } else if (e.type === 'feast') {
        this.cheerAt = now;
        this.confetti();
      } else if (e.type === 'nope') {
        this.shake.kick(u * 0.07);
      } else if (e.type === 'goal') {
        this.cheerAt = now;
      } else if (e.type === 'bonus') {
        const x = this.x0 + ((e.left * 3 + 1) % this.cols + 0.5) * u;
        this.sparks.burst(x, this.y0 + u * 0.5, pal.gold, 6, u * 4, u * 0.09, { life: 420 });
        this.pops.add(x, this.y0 + u * 0.5, e.points, pal.gold, now, false, u * 0.6);
        // (the spare move comes down from the counter)
        this.fly(FLY_MOVE, this.surface.w / 2, -30, -1, 0, now, 260, x, this.y0 + u * 0.5);
      } else if (e.type === 'moves') {
        for (let k = 0; k < Math.min(3, e.n); k++) this.fly(FLY_MOVE, this.lookAt, this.y0 + this.rows * u * 0.5, -1, 0, now + k * 110, 620, this.surface.w / 2, -30);
      } else if (e.type === 'chance') {
        // Mimi throws the new moves up to the counter, one after another
        this.cheerAt = now;
        this.pops.say(this.x0 + (this.cols * u) / 2, this.y0 + this.rows * u * 0.55, `+${BOOST.chance}`, pal.markEdge, now);
        for (let k = 0; k < BOOST.chance; k++) this.fly(FLY_MOVE, this.mimiX, this.mimiY, -1, 0, now + k * 110, 820, this.surface.w / 2, -30);
      } else if (e.type === 'stage') this.cheerAt = now;
      else if (e.type === 'lost') this.lostAt = now;
      else if (e.type === 'won') {
        this.cheerAt = this.wonAt = now;
        this.confetti();
      }
    }
  }

  private confetti(): void {
    const { unit: u, pal } = this;
    for (let k = 0; k < 6; k++) {
      this.sparks.burst(this.x0 + ((k + 0.5) / 6) * this.cols * u, this.y0 + u, pal.kinds[k]!.face, 7, u * 7, u * 0.11, { gravity: u * 14, life: 900, square: true });
    }
  }

  /** The record falls: a fountain of gold from each lower corner of the board. */
  record(now: number): void {
    const { unit: u, x0, y0, pal } = this;
    this.cheerAt = now;
    for (const side of [-1, 1]) this.sparks.burst(side < 0 ? x0 : x0 + this.cols * u, y0 + this.rows * u, pal.gold, 16, u * 16, u * 0.12, { gravity: u * 14, angle: -Math.PI / 2 - side * 0.28, fan: 0.26, life: 1300, square: true });
  }

  draw(s: GameState, alpha: number, now: number, other?: Ghost | null): void {
    const place = placeOf(s.cfg);
    if (place !== this.place) { this.place = place; this.pal = inPlace(this.base, place); }
    const { surface: sf, pal } = this;
    this.setBoard(s.w, s.h);
    const ctx = sf.begin();
    const u = this.unit;
    const dt = Math.min(0.05, Math.max(0, (now - this.lastDraw) / 1000));
    const last = this.lastDraw;
    this.lastDraw = now;
    this.sparks.reduced = this.reducedMotion;
    this.shake.reduced = this.reducedMotion;
    this.shake.step(dt);

    this.backdrop(ctx);
    if (other) this.drawOther(ctx, other);
    this.mimi(ctx, s, now);
    this.tokens(ctx, s, now);
    this.popSparks(s, last, now);
    if (s.status === 'won') for (let k = 1; k < 3; k++) if (last < this.wonAt + k * 480 && now >= this.wonAt + k * 480) this.confetti();

    ctx.save();
    ctx.translate(this.shake.x, this.shake.y);
    this.crate(ctx, s, now);
    this.flags(ctx, s, now, dt);
    this.pieces(ctx, s, alpha, now);
    this.ladder(ctx, now);
    this.flashes(ctx, now);
    this.rings(ctx, s, now, dt);
    ctx.restore();
    this.flying(ctx, now);

    this.sparks.draw(ctx, dt);
    this.pops.draw(ctx, now, clamp(u * 0.46, 14, 30), this.font, pal.white, this.reducedMotion, this.x0, this.x0 + this.cols * u);
  }

  /* ---------------- the orchard ---------------- */

  private backdrop(ctx: CanvasRenderingContext2D): void {
    const { surface: sf } = this;
    this.orchard.draw(ctx, `${this.place} ${this.cols} ${this.rows} ${sf.w} ${sf.h} ${sf.left} ${sf.top}`, sf.fullW, sf.fullH, sf.dpr, sf.left, sf.top, this.trees);
  }

  private readonly trees = (ctx: CanvasRenderingContext2D): void => {
    const { surface: sf, pal, unit: u } = this;
    ctx.fillStyle = pal.sky;
    ctx.fillRect(sf.left, sf.top, sf.fullW, sf.fullH);
    // the trees stand beside the crate where the sides leave them room; on a phone the crate covers the middle of the
    // picture, so the orchard begins above it and goes on below
    const room = this.x0 - sf.left;
    const beside = room > u * 2.4;
    const top = this.y0 - PAD * u;
    const ground = beside ? this.y0 + this.rows * u * 0.6 : top + u * 0.35;
    // a few flat clouds, then the far hill and the meadow, each a rolling band to the screen's edges
    ctx.fillStyle = pal.cloud;
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const x = sf.left + sf.fullW * (0.14 + k * 0.36);
      const y = sf.top + (ground - sf.top) * (0.3 + noise(k + 3) * 0.3);
      ctx.roundRect(x - u * 1.2, y, u * 2.4, u * 0.5, u * 0.25);
      ctx.roundRect(x - u * 0.6, y - u * 0.3, u * 1.3, u * 0.6, u * 0.3);
    }
    ctx.fill();
    this.band(ctx, ground - u * 0.5, u * 0.34, u * 3.1, 0, pal.hill);
    // the far rows, small on the hill
    const far = clamp(u * 0.42, 16, 40);
    const step = far * 3.4;
    const n = Math.ceil(sf.fullW / step);
    for (let k = 0; k <= n; k++) this.tree(ctx, sf.left + (k + 0.1 + noise(k + 31) * 0.4) * step, ground - u * 0.32, far * (0.8 + noise(k + 47) * 0.35));
    if (beside) {
      this.tree(ctx, sf.left + Math.min(room * 0.2, u * 1.1), ground + u * 0.5, u * 1.25);
      this.tree(ctx, sf.right - Math.min(room * 0.2, u * 1.1), ground + u * 0.2, u * 1.05);
    } else {
      this.tree(ctx, sf.left + u * 0.35, ground + u * 0.3, u * 1.02);
      this.tree(ctx, sf.right - u * 0.3, ground + u * 0.2, u * 0.9);
    }
    this.band(ctx, ground + u * 0.1, u * 0.2, u * 3.9, 1.3, pal.grassDark);
    this.band(ctx, ground + u * 0.55, u * 0.16, u * 4.6, 2.6, pal.grass);
    this.meadow(ctx, ground + u * 1.15, beside);
  };

  /** What grows and lies in the grass from `from` down, clear of the crate: tufts, flowers and windfalls, a path a colour. */
  private meadow(ctx: CanvasRenderingContext2D, from: number, beside: boolean): void {
    const { surface: sf, pal, unit: u } = this;
    const step = clamp(u * 0.85, 30, 72);
    const k = step / 46;
    const left = this.x0 - (PAD + 0.3) * u;
    const right = this.x0 + (this.cols + PAD + 0.3) * u;
    const bottom = this.y0 + (this.rows + PAD + LIP + 0.25) * u;
    const autumn = this.place === 3;
    const cols = Math.ceil(sf.fullW / step);
    const start = beside ? from : bottom + step * 0.2;
    const rows = Math.ceil((sf.bottom - start) / step);
    for (let pass = 0; pass < 4; pass++) {
      ctx.fillStyle = pass === 0 ? pal.tuft : pass === 1 ? (autumn ? pal.crown : pal.daisy) : pass === 2 ? pal.blossom : autumn ? pal.crownDark : pal.gold;
      ctx.beginPath();
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const id = r * 37 + c;
        const pick = noise(id + 5);
        const kind = pick < 0.42 ? 0 : pick < 0.62 ? 1 : pick < 0.74 ? 2 : -1;
        if (kind < 0 || (pass === 3 ? kind !== 1 : kind !== pass)) continue;
        const x = sf.left + (c + 0.2 + noise(id + 71) * 0.6) * step;
        const y = start + (r + 0.2 + noise(id + 131) * 0.6) * step;
        if (x > left && x < right && y < bottom) continue;
        if (kind === 0) {
          for (let b = -1; b <= 1; b++) {
            ctx.moveTo(x + (b * 3 - 2.2) * k, y);
            ctx.quadraticCurveTo(x + (b * 4 - 1) * k, y - 6 * k, x + b * 7 * k, y - (b ? 9 : 13) * k);
            ctx.quadraticCurveTo(x + (b * 4 + 2) * k, y - 5 * k, x + (b * 3 + 2.2) * k, y);
          }
        } else if (kind === 1 && autumn) {
          // a leaf come down: its blade, then (pass 3) its rib
          const a = noise(id + 9) * TAU;
          const long = (pass === 3 ? 6 : 8) * k;
          const wide = (pass === 3 ? 0.9 : 4) * k;
          ctx.moveTo(x + Math.cos(a) * long, y + Math.sin(a) * long);
          ctx.ellipse(x, y, long, wide, a, 0, TAU);
        } else if (kind === 1) {
          if (pass === 3) { ctx.moveTo(x + 2.4 * k, y); ctx.arc(x, y, 2.4 * k, 0, TAU); } else {
            for (let q = 0; q < 5; q++) {
              const px = x + Math.cos(q * 1.257) * 4.2 * k;
              const py = y + Math.sin(q * 1.257) * 4.2 * k;
              ctx.moveTo(px + 2.9 * k, py); ctx.arc(px, py, 2.9 * k, 0, TAU);
            }
          }
        } else {
          // a windfall: two lobes and a dip where the stem was
          ctx.moveTo(x + 2.5 * k + 5.4 * k, y); ctx.arc(x + 2.5 * k, y, 5.4 * k, 0, TAU);
          ctx.moveTo(x - 2.5 * k + 5.4 * k, y); ctx.arc(x - 2.5 * k, y, 5.4 * k, 0, TAU);
        }
      }
      ctx.fill();
    }
  }

  private band(ctx: CanvasRenderingContext2D, y: number, wave: number, length: number, phase: number, color: string): void {
    const sf = this.surface;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(sf.left, sf.bottom);
    for (let x = sf.left; x <= sf.right + this.unit; x += this.unit) ctx.lineTo(x, y - Math.sin((x - this.x0) / length + phase) * wave);
    ctx.lineTo(sf.right, sf.bottom);
    ctx.fill();
  }

  private tree(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
    const { pal } = this;
    ctx.fillStyle = pal.trunk;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.28, y + r * 0.1);
    ctx.quadraticCurveTo(x - r * 0.12, y - r * 0.3, x - r * 0.15, y - r * 1.4); ctx.lineTo(x + r * 0.15, y - r * 1.4);
    ctx.quadraticCurveTo(x + r * 0.12, y - r * 0.3, x + r * 0.28, y + r * 0.1);
    ctx.fill();
    ctx.fillStyle = pal.crownDark;
    ctx.beginPath();
    for (const [dx, dy, d] of CROWN) { ctx.moveTo(x + (dx + d) * r, y + dy * r); ctx.arc(x + dx * r, y + dy * r, d * r, 0, TAU); }
    ctx.fill();
    // the lit side, up and to the left as on everything else
    ctx.fillStyle = pal.crown;
    ctx.beginPath();
    for (const [dx, dy, d] of CROWN) { const l = d * 0.8; ctx.moveTo(x + (dx - 0.08 + l) * r, y + (dy - 0.13) * r); ctx.arc(x + (dx - 0.08) * r, y + (dy - 0.13) * r, l * r, 0, TAU); }
    ctx.fill();
    ctx.fillStyle = pal.blossom;
    ctx.beginPath();
    for (const [dx, dy] of APPLES) { ctx.moveTo(x + (dx + 0.14) * r, y + dy * r); ctx.arc(x + dx * r, y + dy * r, r * 0.14, 0, TAU); }
    ctx.fill();
  }

  /**
   * Two at once: what the other child does. A twig over the crate (beside it on a wide screen) with the fruit they have
   * picked, and at its end their Mimi, who hops as they pick and moves on along it. Nothing of it is on the crate: theirs
   * holds other fruit after the first move, and a mark on one's own would read as the hint.
   */
  private drawOther(ctx: CanvasRenderingContext2D, g: Ghost): void {
    const { surface: sf, unit: u } = this;
    const top = this.y0 - PAD * u;
    const goal = clamp(u * 0.82, 30, 58);
    const left = this.wide ? this.x0 - PAD * u - 12 - Math.min(this.strip - 24, 170) : 10;
    // (short of the leaves' token, which stands in the middle of the strip, or over the twig on a wide screen)
    const wide = this.wide ? Math.min(this.strip - 24, 170) : sf.w / 2 - Math.min(this.strip * 0.8, top - 8) * 1.25 - 14 - left;
    const r = Math.min(wide * 0.1, this.wide ? 20 : (top - 6) * 0.22);
    if (r < 5) return;
    const y = this.wide ? top + goal * 1.1 + 24 + r * 3 : Math.max(r * 2.6, top * 0.5 + r * 0.6);
    const [picked, hop] = [g.now[0]!, g.at(1)];
    const n = twigOf(picked);
    const step = (wide - r * 2.4) / TWIG;
    ctx.beginPath();
    ctx.roundRect(left, y - r * 0.14, wide, r * 0.28, r * 0.14);
    for (let k = 0; k < Math.floor(n); k++) ctx.rect(left + (k + 0.8) * step - 0.75, y + r * 0.14, 1.5, r * 0.3);
    g.shape(ctx);
    const white = this.pal.dark ? 0 : 0.5;
    const f = Math.min(r * 0.42, step * 0.4);
    for (let k = 0; k < Math.floor(n); k++) g.figure(ctx, left + (k + 0.8) * step, y + r * 0.44 + f, f * 1.2, 'fruit', (c) => { c.beginPath(); c.arc(0, 0, f, 0, TAU); c.fill(); }, 1, white);
    const up = this.reducedMotion ? 0 : Math.sin(clamp01(hop) * Math.PI);
    g.figure(ctx, left + Math.min(wide - r * 1.2, r * 1.2 + n * step), y - r * (1.15 + up * 0.5), r * 1.6, hop > 0 ? 'glad' : 'mimi', (c) => { drawOtherMimi(c, r, hop > 0); }, 1, white);
  }

  /** Mimi beside the crate (under it on a tall screen), where there is room: she looks at the last pick and hops on a chain. */
  private mimi(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    const { surface: sf, unit: u } = this;
    const right = this.x0 + (this.cols + PAD) * u;
    const bottom = this.y0 + (this.rows + PAD + LIP) * u;
    // beside the crate or under it: wherever she can stand larger
    const sideRoom = sf.right - right;
    const underRoom = sf.bottom - bottom;
    const beside = Math.min(u * 0.7, sideRoom * 0.26);
    const under = Math.min(u * 0.62, underRoom * 0.3);
    const atSide = beside >= under;
    const size = atSide ? beside : under;
    const x = atSide ? right + sideRoom * 0.5 : sf.w * 0.5;
    const feet = atSide ? bottom - u * 0.1 : bottom + Math.min(underRoom * 0.8, size * 2.9);
    this.mimiX = x; this.mimiY = feet - size;
    if (size < 14) return;
    const f = this.face;
    const cheer = clamp01(1 - (now - this.cheerAt) / 900);
    f.blink = blinkAt(now, 0.6);
    // (with the last moves she holds her breath while the pieces fall)
    f.mood = s.status === 'lost' ? 0 : cheer > 0 || s.status === 'won' ? 1 : s.cfg.moves && s.moves <= 3 && s.phase !== 'idle' ? 2 : 0.3;
    f.lookX = clamp((this.lookAt - x) / (u * (atSide ? 5 : 3)), -1, 1);
    f.lookY = atSide ? 0 : -0.8;
    const hop = this.reducedMotion ? 0 : s.status === 'won' ? Math.abs(Math.sin(((now - this.wonAt) / 460) * Math.PI)) : Math.abs(Math.sin(cheer * Math.PI * 2)) * cheer;
    f.stretch = 1 + hop * 0.1;
    drawFriend(ctx, 'mimi', x, feet - size - hop * size * 0.5, size, f, this.reducedMotion ? 0 : now);
  }

  /* ---------------- the goals ---------------- */

  private tokens(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    const { surface: sf, pal, unit: u } = this;
    const goals = s.cfg.goals;
    const n = goals.length || (s.leavesLeft > 0 ? 1 : 0);
    if (!n) return;
    const top = this.y0 - PAD * u;
    let w: number;
    let h: number;
    if (this.wide) {
      h = clamp(u * 0.82, 30, 58);
      w = Math.min(h * 2.5, this.strip - 24);
    } else {
      h = Math.min(this.strip * 0.8, top - 8);
      w = Math.min(h * 2.5, (sf.w - 12) / n - 8);
    }
    const size = Math.round(h * 0.5);
    if (size !== this.tokenSize) { this.tokenSize = size; this.tokenFont = `900 ${size}px ${this.font}`; }
    const lip = Math.max(2, h * 0.09);
    for (let k = 0; k < n; k++) {
      const x = this.wide ? this.x0 - PAD * u - 12 - w : sf.w / 2 + (k - n / 2) * (w + 8) + 4;
      const y = this.wide ? top + k * (h + lip + 10) : top - h - lip - 6;
      const g = goals[k];
      const c = g ? goalCount(s, g) : null;
      // what is still on its way to the token is not counted yet
      let coming = 0;
      for (const f of this.flights) if (f.on && f.goal === k) coming += f.n;
      const raw = !g ? 0 : g.type === 'score' ? s.score : g.type === 'pick' ? s.picked[g.kind]! : g.type === 'crates' ? s.cratesBroken : s.leavesTotal - s.leavesLeft;
      const left = c ? c.max - Math.min(c.max, Math.max(0, raw - coming)) : s.leavesLeft;
      this.tokX[k] = x + h * 0.55; this.tokY[k] = y + h * 0.5;
      if (g && left <= 0 && !this.doneAt[k]) {
        this.doneAt[k] = now;
        if (s.step > 0) this.sparks.burst(x + w / 2, y + h / 2, pal.gold, 12, h * 5, h * 0.12, { life: 620 });
      }
      // it gives as something lands in it, and jumps when it is full
      const since = clamp01((now - this.tokAt[k]!) / 260);
      const full = this.doneAt[k] ? clamp01((now - this.doneAt[k]!) / 520) : 1;
      const grow = this.reducedMotion ? 1 : 1 + Math.sin(since * Math.PI) * 0.1 + Math.sin(full * Math.PI) * 0.22;
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2); ctx.scale(grow, grow); ctx.translate(-x - w / 2, -y - h / 2);
      slab(ctx, x, y, w, h, h * 0.3, pal.token, pal.tokenEdge, lip);
      this.goalSign(ctx, g ?? null, x + h * 0.55, y + h * 0.5, h * 0.3);
      if (left <= 0) {
        // done: a tick
        ctx.strokeStyle = pal.done;
        ctx.lineWidth = Math.max(3, h * 0.12);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        // (drawn in one stroke as the goal is met)
        const p = this.reducedMotion ? 1 : clamp01((now - this.doneAt[k]! - 60) / 260);
        ctx.beginPath();
        ctx.moveTo(x + w * 0.56, y + h * 0.52);
        ctx.lineTo(x + w * lerp(0.56, 0.67, clamp01(p * 3)), y + h * lerp(0.52, 0.68, clamp01(p * 3)));
        if (p > 1 / 3) ctx.lineTo(x + w * lerp(0.67, 0.84, (p - 1 / 3) * 1.5), y + h * lerp(0.68, 0.32, (p - 1 / 3) * 1.5));
        if (p > 0) ctx.stroke();
        ctx.restore();
        continue;
      }
      let text = NUM[left];
      if (text === undefined) {
        if (left !== this.scoreLeft) { this.scoreLeft = left; this.scoreText = String(left); }
        text = this.scoreText;
      }
      ctx.font = this.tokenFont;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = pal.tokenText;
      ctx.fillText(text, x + w * 0.5 + h * 0.5, y + h * 0.54, w - h * 1.1);
      ctx.restore();
    }
  }

  /** The sparks of each piece as its turn to pop comes. */
  private popSparks(s: GameState, last: number, now: number): void {
    const { unit: u, pal } = this;
    for (let i = 0; i < s.kind.length; i++) {
      const at = this.popAt[i]!;
      if (at > now || at <= last) continue;
      const t = pal.kinds[this.popKind[i]!]!;
      this.sparks.burst(this.cx(i), this.cy(i), t.face, 3, u * 3.6, u * 0.09, { life: 420 });
      this.sparks.burst(this.cx(i), this.cy(i), t.light, 1, u * 2.6, u * 0.06, { life: 340 });
    }
  }

  /** What is on its way: fruit to its token, a leaf, a little crate, a star; and moves, golden apples to and from the counter. */
  private flying(ctx: CanvasRenderingContext2D, now: number): void {
    const { unit: u, pal } = this;
    for (const f of this.flights) {
      if (!f.on || now < f.born) continue;
      const t = (now - f.born) / f.dur;
      const x1 = f.goal < 0 ? f.x1 : this.tokX[f.goal]!;
      const y1 = f.goal < 0 ? f.y1 : this.tokY[f.goal]!;
      if (t >= 1) {
        f.on = false;
        if (f.goal >= 0) this.tokAt[f.goal] = now;
        this.sparks.burst(x1, y1, f.what < 6 ? pal.kinds[f.what]!.light : pal.gold, 3, u * 2.4, u * 0.06, { life: 300 });
        continue;
      }
      // it backs off a little, then goes, in an arc of its own
      const k = t * t * (1.8 * t - 0.8);
      const arc = Math.sin(t * Math.PI) * f.bend * u * 0.9;
      const x = lerp(f.x0, x1, k) + arc;
      const y = lerp(f.y0, y1, k);
      const r = u * (f.goal < 0 ? 0.3 : lerp(0.36, 0.24, t));
      if (f.what < 6) this.sprites.draw(ctx, KINDS[f.what]!, 'plain', x, y, r);
      else if (f.what === FLY_LEAF) this.leaf(ctx, x, y, r);
      else if (f.what === FLY_CRATE) this.box(ctx, x - r, y - r, r * 2);
      else if (f.what === FLY_MOVE) {
        this.sprites.draw(ctx, 'apple', 'golden', x, y, r * easeOutBack(clamp01(t * 5)));
        ctx.fillStyle = pal.white;
        glint(ctx, x + r * 0.7, y - r * 0.7, r * 0.4);
      } else { ctx.fillStyle = pal.gold; ctx.beginPath(); starPath(ctx, x, y, r, t * 4); ctx.fill(); }
    }
  }

  /** A goal's sign: the kind to pick, a leaf, a little crate, or a star for points. */
  private goalSign(ctx: CanvasRenderingContext2D, g: Goal | null, x: number, y: number, r: number): void {
    const { pal } = this;
    if (g && g.type === 'pick') this.sprites.draw(ctx, KINDS[g.kind]!, 'plain', x, y, r * 0.95);
    else if (g && g.type === 'crates') this.box(ctx, x - r, y - r, r * 2);
    else if (g && g.type === 'score') {
      ctx.fillStyle = pal.gold;
      ctx.beginPath(); starPath(ctx, x, y, r * 1.15); ctx.fill();
    } else this.leaf(ctx, x, y, r * 1.2);
  }

  /* ---------------- the crate ---------------- */

  private crate(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    const { pal, unit: u, cols } = this;
    const look = pal.looks[this.look];
    const pad = PAD * u;
    const n = s.kind.length;
    // the frame: one shape round every cell there is, on its lip; a corner is round only where the crate ends both ways
    const round = u * 0.34;
    const rad = this.radii;
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass ? look.face : look.edge;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        if (s.kind[i] === HOLE) continue;
        const c = i % cols;
        const left = c > 0 && s.kind[i - 1] !== HOLE;
        const right = c < cols - 1 && s.kind[i + 1] !== HOLE;
        const up = i >= cols && s.kind[i - cols] !== HOLE;
        const down = i + cols < n && s.kind[i + cols] !== HOLE;
        rad[0] = left || up ? 0 : round;
        rad[1] = right || up ? 0 : round;
        rad[2] = right || down ? 0 : round;
        rad[3] = left || down ? 0 : round;
        ctx.roundRect(this.x0 + c * u - pad, this.y0 + Math.floor(i / cols) * u - pad + (pass ? 0 : LIP * u), u + pad * 2, u + pad * 2, rad);
      }
      ctx.fill();
    }
    this.rim(ctx, s, look.detail);
    // the wells, two tones where the look has them (the cloth's squares), and the leaves lying in them
    const gap = Math.max(1, u * 0.04);
    for (let tone = 0; tone < 2; tone++) {
      ctx.fillStyle = tone ? look.wellAlt : look.well;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        if (s.kind[i] === HOLE || ((i % cols) + Math.floor(i / cols)) % 2 !== tone) continue;
        ctx.roundRect(this.x0 + (i % cols) * u + gap, this.y0 + Math.floor(i / cols) * u + gap, u - gap * 2, u - gap * 2, u * 0.2);
      }
      ctx.fill();
    }
    for (let i = 0; i < n; i++) {
      if (this.leafWas[i] && !s.leaf[i]) {
        this.sparks.burst(this.cx(i), this.cy(i), pal.leaf.face, 5, u * 3.6, u * 0.1, { life: 560 });
        this.sparks.burst(this.cx(i), this.cy(i), pal.leaf.light, 2, u * 2.8, u * 0.07, { life: 460 });
      }
      if (!this.leafWas[i] && s.leaf[i] && s.step > 0) this.leafAt[i] = now + noise(i + 17) * 260;
      this.leafWas[i] = s.leaf[i]!;
      if (s.leaf[i]) {
        // (one laid during play sails down into its cell)
        const k = this.reducedMotion ? 1 : clamp01((now - this.leafAt[i]!) / 460);
        ctx.fillStyle = pal.leafTile;
        ctx.globalAlpha = k;
        ctx.beginPath(); ctx.roundRect(this.cx(i) - u / 2 + gap, this.cy(i) - u / 2 + gap, u - gap * 2, u - gap * 2, u * 0.2); ctx.fill();
        this.leaf(ctx, this.cx(i) + Math.sin(k * 7) * (1 - k) * u * 0.5, this.cy(i) - (1 - easeOutCubic(k)) * u * 1.4, u * 0.42);
        ctx.globalAlpha = 1;
      }
      if (s.kind[i] === CRATE) {
        // (hit, it jumps and comes apart)
        const hit = (now - this.hitAt[i]!) / 250;
        if (hit >= 0 && hit < 1 && !this.reducedMotion) {
          ctx.save();
          ctx.globalAlpha = 1 - hit * hit;
          ctx.translate(this.cx(i), this.cy(i)); ctx.rotate((noise(i) - 0.5) * hit); ctx.scale(1 + hit * 0.25, 1 + hit * 0.25);
          this.box(ctx, -u * 0.43, -u * 0.45, u * 0.86);
          ctx.restore();
        } else this.box(ctx, this.cx(i) - u * 0.43, this.cy(i) - u * 0.45, u * 0.86);
      }
    }
  }

  /** The rim's detail along every outer side of the crate: a wooden crate's nails and grain, the cloth's stitches, the tray's sheen, the golden one's beads. */
  private rim(ctx: CanvasRenderingContext2D, s: GameState, color: string): void {
    const { unit: u, cols, look } = this;
    const n = s.kind.length;
    const mid = PAD * u * 0.45;
    const thick = Math.max(1.2, u * (look === 'cloth' ? 0.05 : 0.04));
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      if (s.kind[i] === HOLE) continue;
      const c = i % cols;
      const x = this.x0 + c * u;
      const y = this.y0 + Math.floor(i / cols) * u;
      for (let side = 0; side < 4; side++) {
        const open = side === 0 ? i < cols || s.kind[i - cols] === HOLE : side === 1 ? i + cols >= n || s.kind[i + cols] === HOLE
          : side === 2 ? c === 0 || s.kind[i - 1] === HOLE : c === cols - 1 || s.kind[i + 1] === HOLE;
        if (!open) continue;
        const flat = side < 2;
        const across = side === 0 ? y - mid : side === 1 ? y + u + mid : side === 2 ? x - mid : x + u + mid;
        const along = flat ? x : y;
        const dash = (at: number, long: number) => {
          if (flat) ctx.roundRect(along + (at - long / 2) * u, across - thick / 2, long * u, thick, thick / 2);
          else ctx.roundRect(across - thick / 2, along + (at - long / 2) * u, thick, long * u, thick / 2);
        };
        const dot = (at: number, r: number) => {
          const px = flat ? along + at * u : across;
          const py = flat ? across : along + at * u;
          ctx.moveTo(px + r, py); ctx.arc(px, py, r, 0, TAU);
        };
        if (look === 'cloth') { dash(0.17, 0.18); dash(0.5, 0.18); dash(0.83, 0.18); }
        else if (look === 'gold') { dot(0.25, u * 0.045); dot(0.75, u * 0.045); }
        else if (look === 'tray') { if (side === 0 || side === 2) dash(0.5, 0.8); }
        else { dot(0.12, u * 0.034); dash(0.36 + noise(i + side * 7) * 0.2, 0.3); dot(0.88, u * 0.034); }
      }
    }
    ctx.fill();
  }

  /** A leaf lying aslant about (x, y), `r` to its tips. */
  private leaf(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
    const { pal } = this;
    ctx.fillStyle = pal.leaf.face;
    ctx.beginPath();
    ctx.moveTo(x - r, y + r);
    ctx.quadraticCurveTo(x - r * 0.9, y - r * 0.9, x + r, y - r);
    ctx.quadraticCurveTo(x + r * 0.9, y + r * 0.9, x - r, y + r);
    ctx.fill();
    ctx.strokeStyle = pal.leaf.light;
    ctx.lineWidth = Math.max(1, r * 0.1);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - r * 0.7, y + r * 0.7); ctx.lineTo(x + r * 0.6, y - r * 0.6); ctx.stroke();
  }

  /** A little crate that does not move: planks and two straps, `side` wide from its top left corner. */
  private box(ctx: CanvasRenderingContext2D, x: number, y: number, side: number): void {
    const { pal } = this;
    const lip = side * 0.12;
    slab(ctx, x, y, side, side - lip, side * 0.16, pal.box.face, pal.box.edge, lip);
    ctx.fillStyle = pal.box.edge;
    ctx.fillRect(x + side * 0.08, y + (side - lip) * 0.31, side * 0.84, Math.max(1, side * 0.04));
    ctx.fillRect(x + side * 0.08, y + (side - lip) * 0.65, side * 0.84, Math.max(1, side * 0.04));
    ctx.fillStyle = pal.boxBand;
    ctx.fillRect(x + side * 0.2, y, side * 0.12, side - lip);
    ctx.fillRect(x + side * 0.68, y, side * 0.12, side - lip);
  }

  /* ---------------- the pieces ---------------- */

  private pieces(ctx: CanvasRenderingContext2D, s: GameState, alpha: number, now: number): void {
    const { unit: u, cols } = this;
    const still = this.reducedMotion;
    const t = s.phaseLen > 0 ? clamp01((s.phaseStep + alpha) / s.phaseLen) : 1;
    const falling = s.phase === 'fall';
    const fall = falling ? easeOutCubic(t) : 1;
    // all fall with the same weight: those with a short way land first, the last one as four fifths of the fall are over
    let far = 0;
    if (falling) for (let i = 0; i < s.drop.length; i++) if (s.drop[i]! > far) far = s.drop[i]!;
    const gone = far * (t / 0.8) * (t / 0.8);
    // a swap slides both ways; a swap that is no move goes a third of the way and comes back
    const slide = s.phase === 'swap' ? 1 - (still ? t : easeInOut(t)) : s.phase === 'bump' ? Math.sin(t * Math.PI) * 0.3 * (still ? 0.5 : 1) : 0;
    // the hint: the two pieces lean towards each other for a moment, again and again
    const beat = (now % 1500) / 420;
    const lean = s.hintA >= 0 && s.phase === 'idle' && !still && beat < 1 ? Math.sin(beat * Math.PI * 2) * 0.09 : 0;
    const mix = s.phase === 'shuffle' ? Math.abs(1 - 2 * t) : 1;
    const swirl = s.phase === 'shuffle' && !still;
    const mx = this.x0 + (cols * u) / 2;
    const my = this.y0 + (this.rows * u) / 2;
    // idle life: now and then one piece gives a hop
    const turn = Math.floor(now / 2300);
    const hopT = (now % 2300) / 520;
    const hopper = !still && s.status === 'playing' && s.phase === 'idle' && s.hintA < 0 && hopT < 1 ? Math.floor(noise(turn) * s.kind.length) : -1;
    const won = s.status === 'won' && !still ? now - this.wonAt : -1;
    const lost = s.status === 'lost' && !still ? clamp01((now - this.lostAt) / 900) : 0;
    if (falling) {
      // what drops in comes from behind the crate's upper edge
      ctx.save();
      ctx.beginPath();
      ctx.rect(this.x0 - u, this.y0 - PAD * u * 0.5, (cols + 2) * u, (this.rows + 1) * u);
      ctx.clip();
    }
    const a0 = ctx.globalAlpha;
    for (let pass = 0; pass < 2; pass++) {
      // the pieces being picked are drawn last, over the others
      for (let i = 0; i < s.kind.length; i++) {
        const k = s.kind[i]!;
        const picked = s.phase === 'clear' ? s.clearing[i]! : 0;
        if (k < 0 || k === CRATE || (picked > 0) !== (pass === 1)) continue;
        let x = this.cx(i);
        let y = this.cy(i);
        let sx = 1;
        let sy = 1;
        let rot = 0;
        if (swirl) {
          // the whole crate is stirred: in to the middle and out again
          const a = (1 - mix) * 2.4 * (t < 0.5 ? 1 : -1);
          const d = 0.25 + 0.75 * mix;
          const dx = (x - mx) * d;
          const dy = (y - my) * d;
          x = mx + dx * Math.cos(a) - dy * Math.sin(a);
          y = my + dx * Math.sin(a) + dy * Math.cos(a);
          sx = sy = 0.55 + 0.45 * mix;
          rot = a;
        } else sx = sy = mix;
        if (falling && s.drop[i]) {
          if (still) y -= s.drop[i]! * u * (1 - fall);
          else {
            const over = s.drop[i]! - gone;
            if (over > 0) { this.air[i] = 1; y -= over * u; sy = 1 + Math.min(0.12, t * 0.16); sx = 2 - sy; }
          }
        }
        if (this.air[i] && !(falling && s.drop[i]! - gone > 0)) { this.air[i] = 0; this.landAt[i] = now; }
        const since = (now - this.landAt[i]!) / LAND_MS;
        if (since < 1 && !still && !this.air[i] && !slide) {
          // it gives as it lands, its foot where it stands
          const e = Math.sin(since * Math.PI * 1.5) * (1 - since);
          sx = 1 + 0.17 * e; sy = 1 - 0.24 * e;
          y += u * 0.35 * 0.24 * e;
        }
        if (i === hopper) { const e = Math.sin(hopT * Math.PI); y -= e * u * 0.12; rot = Math.sin(hopT * Math.PI * 4) * 0.14 * (1 - hopT); sy = 1 + 0.06 * e; }
        if (i === s.sel && !still) { sx = sy = 1.08; rot = Math.sin(now / 170) * 0.06; }
        if (won >= 0) {
          // the whole crate hops in a wave that runs across it
          const w = won / 260 - ((i % cols) + Math.floor(i / cols)) * 0.5;
          if (w > 0) { const e = Math.max(0, Math.sin(w)); y -= e * u * 0.2; rot = Math.sin(w * 0.5) * 0.12; }
        } else if (lost) rot = Math.sin(now / 800 + i * 1.7) * 0.07 * lost;
        if (slide && (i === s.swapA || i === s.swapB)) {
          const o = i === s.swapA ? s.swapB : s.swapA;
          x += (this.cx(o) - x) * slide;
          y += (this.cy(o) - y) * slide;
          // (one passes over the other)
          if (!still) sx = sy = 1 + Math.sin(slide * Math.PI) * (i === s.swapA ? -0.14 : 0.16);
        } else if (lean && (i === s.hintA || i === s.hintB)) {
          const o = i === s.hintA ? s.hintB : s.hintA;
          x += (this.cx(o) - x) * lean;
          y += (this.cy(o) - y) * lean;
        }
        if (picked === 1) {
          // a pop, when its turn comes: it swells and is gone, or runs into the special it makes (it only fades under reduced motion)
          const q = (now - this.popAt[i]!) / POP_MS;
          const into = this.pull[i]!;
          if (still) ctx.globalAlpha = a0 * clamp01(1 - t * 2);
          else if (q >= 1) continue;
          else if (q > 0 && into >= 0) {
            const e = q * q;
            x = lerp(x, this.cx(into), e); y = lerp(y, this.cy(into), e);
            sx = sy = 1 - 0.45 * e;
          } else if (q > 0) {
            sx = sy = q < 0.35 ? 1 + 0.26 * (q / 0.35) : 1.26 * (1 - ((q - 0.35) / 0.65) ** 2);
            rot = (noise(i + 3) - 0.5) * q;
          }
        } else if (picked === 2 && !still) { sx = sy = 1 + Math.sin(t * Math.PI) * 0.26; rot = Math.sin(t * Math.PI * 4) * 0.08; }
        if (still && s.phase === 'shuffle') { sx = sy = 1; ctx.globalAlpha = a0 * mix; }
        this.piece(ctx, k, s.special[i]!, x, y, sx, sy, rot, now, i);
        ctx.globalAlpha = a0;
      }
    }
    if (falling) ctx.restore();
  }

  private piece(ctx: CanvasRenderingContext2D, k: number, special: number, x: number, y: number, sx: number, sy: number, rot: number, now: number, i: number): void {
    const u = this.unit;
    if (sx <= 0.02 || sy <= 0.02) return;
    const scaled = sx !== 1 || sy !== 1 || rot !== 0;
    if (scaled) { ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(sx, sy); x = 0; y = 0; }
    if (k === RAINBOW) this.rainbow(ctx, x, y, now);
    else {
      if (special === BURST) this.burstMark(ctx, x, y, now, i);
      else if (special === GOLD) this.goldMark(ctx, x, y, now, i);
      this.sprites.draw(ctx, KINDS[k]!, 'plain', x, y, u * (special === GOLD ? 0.28 : 0.35));
      if (special === GOLD) this.rungs(ctx, x + u * 0.16, y + u * 0.38, x + u * 0.34, y - u * 0.06, u * 0.075, u * 0.13);
      if (special === ROW || special === COL) this.arrow(ctx, x, y, special === COL, this.reducedMotion ? 0 : Math.max(0, Math.sin(now / 260 + i)));
    }
    if (scaled) ctx.restore();
  }

  /** The golden fruit's mark: a golden disc with a wavy rim, and in front of it a little ladder. */
  private goldMark(ctx: CanvasRenderingContext2D, x: number, y: number, now: number, i: number): void {
    const { pal, unit: u } = this;
    const beat = this.reducedMotion ? 0 : Math.sin(now / 300 + i) * 0.012;
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass ? pal.gold : pal.burst.edge;
      ctx.beginPath(); ctx.arc(x, y + (pass ? 0 : u * 0.05), u * (0.435 + beat), 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = pal.mark;
    ctx.lineWidth = Math.max(1, u * 0.03);
    ctx.setLineDash([u * 0.07, u * 0.07]);
    ctx.beginPath(); ctx.arc(x, y, u * 0.385, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
  }

  /** A ladder from one place to another, `w` wide, with a rung every so often. */
  private rungs(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, w: number, gap: number): void {
    const { pal } = this;
    const len = Math.max(1, Math.hypot(x1 - x0, y1 - y0));
    const ax = (x1 - x0) / len;
    const ay = (y1 - y0) / len;
    const n = Math.max(2, Math.round(len / gap));
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const side of [-1, 1]) { ctx.moveTo(x0 - ay * w * side, y0 + ax * w * side); ctx.lineTo(x1 - ay * w * side, y1 + ax * w * side); }
    for (let k = 0; k < n; k++) {
      const d = ((k + 0.5) / n) * len;
      ctx.moveTo(x0 + ax * d - ay * w, y0 + ay * d + ax * w); ctx.lineTo(x0 + ax * d + ay * w, y0 + ay * d - ax * w);
    }
    for (const pass of [0, 1]) { ctx.strokeStyle = pass ? pal.gold : pal.markEdge; ctx.lineWidth = w * (pass ? 0.42 : 0.9); ctx.stroke(); }
  }

  /** The ladder between the two pieces it has just joined; it is taken away as soon as they stand. */
  private ladder(ctx: CanvasRenderingContext2D, now: number): void {
    const { climb, unit: u } = this;
    const age = (now - climb.at) / 620;
    if (age < 0 || age >= 1) return;
    ctx.globalAlpha = age < 0.7 ? 1 : (1 - age) / 0.3;
    this.rungs(ctx, this.cx(climb.a), this.cy(climb.a), this.cx(climb.b), this.cy(climb.b), u * 0.17, u * 0.32);
    ctx.globalAlpha = 1;
  }

  /** Harvest day: little flags strung along the crate's upper edge, for as long as it lasts. */
  private flags(ctx: CanvasRenderingContext2D, s: GameState, now: number, dt: number): void {
    const on = s.feast > 0 || (s.feasting && s.phase !== 'idle');
    this.bunting = this.reducedMotion ? (on ? 1 : 0) : clamp01(this.bunting + (on ? dt : -dt) * 2.5);
    if (this.bunting <= 0) return;
    const { unit: u, pal } = this;
    const w = this.cols * u;
    const n = this.cols * 2;
    const at = (k: number): number => this.y0 - u * 0.3 + Math.sin((((k % 6) / 6)) * Math.PI) * u * 0.14;
    ctx.globalAlpha = this.bunting;
    ctx.strokeStyle = pal.markEdge;
    ctx.lineWidth = Math.max(1.5, u * 0.03);
    ctx.beginPath();
    for (let k = 0; k <= n; k++) { const x = this.x0 + (k / n) * w; if (k) ctx.lineTo(x, at(k)); else ctx.moveTo(x, at(k)); }
    ctx.stroke();
    for (let k = 0; k < n; k++) {
      const x = this.x0 + ((k + 0.5) / n) * w;
      const y = (at(k) + at(k + 1)) / 2;
      const sway = this.reducedMotion ? 0 : Math.sin(now / 260 + k) * u * 0.03;
      ctx.fillStyle = pal.kinds[k % 6]!.face;
      ctx.beginPath(); ctx.moveTo(x - u * 0.13, y); ctx.lineTo(x + u * 0.13, y); ctx.lineTo(x + sway, y + u * 0.27 * this.bunting); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /** The line piece's mark: a white band with an arrow head at each end, across or down, in a dark outline (the wells are nearly white). */
  private arrow(ctx: CanvasRenderingContext2D, x: number, y: number, down: boolean, beat: number): void {
    const { pal, unit: u } = this;
    // (its heads reach out and back)
    const half = u * (0.385 + 0.045 * beat);
    const head = u * 0.15;
    const thick = u * 0.055;
    ctx.beginPath();
    for (let q = 0; q < 10; q++) {
      const [along, across] = ARROW[q]!;
      const a = along === 2 ? half : along === -2 ? -half : along * (half - head);
      const b = across === 2 ? head : across === -2 ? -head : across * thick;
      if (q) ctx.lineTo(down ? x + b : x + a, down ? y + a : y + b); else ctx.moveTo(down ? x + b : x + a, down ? y + a : y + b);
    }
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = pal.markEdge;
    ctx.lineWidth = Math.max(2.5, u * 0.085);
    ctx.stroke();
    ctx.fillStyle = pal.mark;
    ctx.fill();
  }

  /** The burst piece's mark: a golden star of eight points behind the fruit, turning slowly. */
  private burstMark(ctx: CanvasRenderingContext2D, x: number, y: number, now: number, i: number): void {
    const { pal, unit: u } = this;
    const turn = this.reducedMotion ? 0 : now / 1400 + i;
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass ? pal.burst.face : pal.burst.edge;
      ctx.beginPath();
      for (let p = 0; p < 16; p++) {
        const a = turn + (p * Math.PI) / 8;
        const d = u * (p % 2 ? 0.33 : 0.47);
        const px = x + Math.cos(a) * d;
        const py = y + Math.sin(a) * d + (pass ? 0 : u * 0.05);
        if (p) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
  }

  /** The rainbow piece: a ring of the six kinds' colours round a white middle with a star. */
  private rainbow(ctx: CanvasRenderingContext2D, x: number, y: number, now: number): void {
    const { pal, unit: u } = this;
    const r = u * 0.36;
    const turn = this.reducedMotion ? 0 : now / 1800;
    ctx.fillStyle = pal.markEdge;
    ctx.beginPath(); ctx.arc(x, y + u * 0.05, r, 0, TAU); ctx.fill();
    for (let k = 0; k < 6; k++) {
      ctx.fillStyle = pal.kinds[k]!.face;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.arc(x, y, r, turn + (k * TAU) / 6, turn + ((k + 1) * TAU) / 6 + 0.02);
      ctx.fill();
    }
    ctx.fillStyle = pal.mark;
    ctx.beginPath(); ctx.arc(x, y, r * 0.56, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.gold;
    ctx.beginPath(); starPath(ctx, x, y, r * 0.42); ctx.fill();
  }

  /* ---------------- what the specials do, and the rings ---------------- */

  private flashes(ctx: CanvasRenderingContext2D, now: number): void {
    const { pal, unit: u, cols, rows } = this;
    const still = this.reducedMotion;
    // the ring each piece leaves as it pops
    if (!still) {
      ctx.strokeStyle = pal.mark;
      for (let i = 0; i < cols * rows; i++) {
        const q = (now - this.popAt[i]! - 50) / RING_MS;
        if (q <= 0 || q >= 1 || this.pull[i]! >= 0) continue;
        ctx.globalAlpha = 0.9 * (1 - q);
        ctx.lineWidth = Math.max(1, u * 0.1 * (1 - q));
        ctx.beginPath(); ctx.arc(this.cx(i), this.cy(i), u * (0.26 + 0.28 * easeOutCubic(q)), 0, TAU); ctx.stroke();
      }
    }
    // a special just made shines
    for (const m of this.made) {
      const q = (now - m.at - 150) / 520;
      if (q <= 0 || q >= 1) continue;
      const x = this.cx(m.i);
      const y = this.cy(m.i);
      ctx.globalAlpha = 1 - q;
      ctx.strokeStyle = pal.gold;
      ctx.lineWidth = Math.max(1.5, u * 0.12 * (1 - q));
      const k = still ? 0.5 : easeOutCubic(q);
      ctx.beginPath(); ctx.arc(x, y, u * (0.4 + 0.5 * k), 0, TAU); ctx.stroke();
      ctx.fillStyle = pal.gold;
      for (let n = 0; n < 6; n++) glint(ctx, x + Math.cos((n / 6) * TAU + 0.5) * u * (0.45 + 0.55 * k), y + Math.sin((n / 6) * TAU + 0.5) * u * (0.45 + 0.55 * k), u * 0.2 * (1 - q));
    }
    ctx.globalAlpha = 1;
    const life = still ? 160 : 340;
    for (const b of this.blasts) {
      if (!b.on) continue;
      const t = (now - b.born) / life;
      if (t >= 1 || t < 0) { b.on = false; continue; }
      const x = this.cx(b.i);
      const y = this.cy(b.i);
      ctx.fillStyle = pal.mark;
      if (b.fx === ROW || b.fx === COL) {
        // two darts shoot out along the line to the crate's sides, each with its tail
        ctx.save();
        ctx.beginPath(); ctx.rect(this.x0, this.y0, cols * u, rows * u); ctx.clip();
        ctx.translate(x, y);
        if (b.fx === COL) ctx.rotate(Math.PI / 2);
        const to = still ? cols * u : t * 1.7 * Math.max(cols, rows) * u;
        for (let pass = 0; pass < 2; pass++) {
          ctx.fillStyle = pass ? pal.mark : pal.gold;
          ctx.globalAlpha = (pass ? 0.95 : 0.7) * (1 - t * t);
          const w = u * (pass ? 0.15 : 0.3) * (1 - 0.4 * t);
          const tail = Math.max(0, to - u * 3.4);
          ctx.beginPath();
          for (let side = -1; side <= 1; side += 2) { ctx.moveTo(side * (to + u * 0.35), 0); ctx.lineTo(side * to, -w); ctx.lineTo(side * tail, 0); ctx.lineTo(side * to, w); ctx.closePath(); }
          ctx.fill();
        }
        ctx.restore();
      } else if (b.fx === BURST || b.fx === BIG) {
        // a flash in the middle and a ring that runs out over the cells it takes
        const far = u * (b.fx === BIG ? 2.6 : 1.6);
        const r = far * (still ? 1 : 0.25 + 0.75 * easeOutCubic(t));
        ctx.globalAlpha = 0.6 * (1 - t) * (1 - t);
        ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
        for (let ring = 0; ring < (b.fx === BIG ? 2 : 1); ring++) {
          ctx.globalAlpha = 0.95 * (1 - t);
          ctx.strokeStyle = ring ? pal.mark : pal.burst.face;
          ctx.lineWidth = Math.max(2, u * 0.26 * (1 - t));
          ctx.beginPath(); ctx.arc(x, y, r * (1 - ring * 0.35), 0, TAU); ctx.stroke();
        }
      } else if (!still) {
        // the rainbow reaches for every piece it takes
        ctx.lineCap = 'round';
        for (let i = 0; i < cols * rows; i++) {
          const at = this.popAt[i]!;
          if (at < b.born || i === b.i) continue;
          const k = clamp01((now - b.born + 30) / (at - b.born + 60));
          ctx.globalAlpha = 0.85 * (1 - t);
          ctx.strokeStyle = pal.kinds[(i + b.i) % 6]!.face;
          ctx.lineWidth = u * 0.13 * (1 - t);
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(lerp(x, this.cx(i), k), lerp(y, this.cy(i), k)); ctx.stroke();
        }
        ctx.globalAlpha = 0.8 * (1 - t);
        ctx.beginPath(); ctx.arc(x, y, u * (0.4 + 0.5 * easeOutCubic(t)), 0, TAU); ctx.fill();
      } else {
        ctx.globalAlpha = 0.3 * (1 - t);
        ctx.beginPath(); ctx.roundRect(this.x0, this.y0, cols * u, rows * u, u * 0.2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  private rings(ctx: CanvasRenderingContext2D, s: GameState, now: number, dt: number): void {
    const { pal, unit: u } = this;
    if (s.status !== 'playing') return;
    // (the cursor slides from cell to cell)
    const near = this.reducedMotion || !s.cursorOn || this.curX < 0 ? 1 : 1 - Math.exp(-dt * 28);
    this.curX = lerp(this.curX, this.cx(s.cursor), near);
    this.curY = lerp(this.curY, this.cy(s.cursor), near);
    const breath = this.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(now / 220);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (s.hintA >= 0 && s.phase === 'idle') {
      // the hinted pair: a soft golden ring round each
      ctx.strokeStyle = pal.hint;
      ctx.lineWidth = Math.max(2, u * 0.06);
      ctx.globalAlpha = 0.55 + 0.35 * breath;
      ctx.beginPath();
      ctx.roundRect(this.cx(s.hintA) - u * 0.44, this.cy(s.hintA) - u * 0.44, u * 0.88, u * 0.88, u * 0.2);
      ctx.roundRect(this.cx(s.hintB) - u * 0.44, this.cy(s.hintB) - u * 0.44, u * 0.88, u * 0.88, u * 0.2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (s.ladder > 0 && s.sel >= 0 && s.phase === 'idle') {
      // the ladder in hand: every piece it reaches from the one picked up wears a golden ring
      const of = s.sel * 1000 + s.movesMade;
      if (of !== this.reachOf) {
        this.reachOf = of;
        this.reach.length = 0;
        for (let i = 0; i < s.kind.length; i++) if (reaches(s, s.sel, i)) this.reach.push(i);
      }
      for (let pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = pass ? pal.gold : pal.markEdge;
        ctx.lineWidth = pass ? Math.max(2.5, u * 0.07) : Math.max(4, u * 0.12);
        ctx.beginPath();
        for (const i of this.reach) { const r = u * (0.42 + 0.02 * breath); ctx.moveTo(this.cx(i) + r, this.cy(i)); ctx.arc(this.cx(i), this.cy(i), r, 0, TAU); }
        ctx.stroke();
      }
    } else this.reachOf = -1;
    for (let pass = 0; pass < 2; pass++) {
      ctx.strokeStyle = pass ? pal.ring : pal.ringEdge;
      ctx.lineWidth = pass ? Math.max(2.5, u * 0.07) : Math.max(4.5, u * 0.13);
      if (s.sel >= 0) {
        // the piece picked up: a whole ring that breathes
        const half = u * (0.46 + 0.02 * breath);
        ctx.beginPath(); ctx.roundRect(this.cx(s.sel) - half, this.cy(s.sel) - half, half * 2, half * 2, u * 0.22); ctx.stroke();
      }
      if (s.want.a >= 0 && s.phase !== 'idle') {
        // a swap waiting for the crate to come to rest: both its pieces
        const half = u * 0.46;
        ctx.beginPath();
        ctx.roundRect(this.cx(s.want.a) - half, this.cy(s.want.a) - half, half * 2, half * 2, u * 0.22);
        ctx.roundRect(this.cx(s.want.b) - half, this.cy(s.want.b) - half, half * 2, half * 2, u * 0.22);
        ctx.stroke();
      }
      if (s.cursorOn && s.cursor !== s.sel) {
        // the cursor: four corners
        const x = this.curX;
        const y = this.curY;
        const half = u * 0.45;
        const arm = u * 0.2;
        ctx.beginPath();
        for (let q = 0; q < 4; q++) {
          const sx = q % 2 ? 1 : -1;
          const sy = q < 2 ? -1 : 1;
          ctx.moveTo(x + sx * half, y + sy * (half - arm));
          ctx.lineTo(x + sx * half, y + sy * half);
          ctx.lineTo(x + sx * (half - arm), y + sy * half);
        }
        ctx.stroke();
      }
    }
  }
}
