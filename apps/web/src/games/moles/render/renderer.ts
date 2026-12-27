import type { Ghost } from '../../kit/duel';
import { Particles, ScorePops, Shake, Surface, TAU, clamp, clamp01, disc, easeInOut, easeOutBack, easeOutCubic, lerp, noise, slab, starPath } from '../../kit/canvas';
import { blinkAt, drawFriend, newFace, type FriendId } from '../../kit/cast';
import { FirstKeys } from '../../kit/firstKeys';
import { inPlace, placeOf, type Place } from '../../kit/place';
import type { Bleed } from '../../kit/run';
import type { StageRenderer } from '../../kit/session';
import { drawPowerToken } from '../../kit/token';
import { MAX_COMBO, MORE_SEC, RISE_STEPS, isGift, isMole, keyOf } from '../engine/game';
import { FRIENDS, type GameEvent, type GameState, type GiftKind, type Hole } from '../engine/types';
import type { LookId } from '../looks';
import { StillPicture } from '../../kit/scenery';
import { sparrow } from './birds';
import { LaughShow, gladEyes, laughingMouth } from './laugh';
import type { Palette, Tone } from './palette';

/** The room the barrow of laughter takes beside a garden. */
const BARROW_SIDE = 92;

const WHO: readonly FriendId[] = FRIENDS;
const MAX_CARROTS = 8;
const MAX_HOLES = 12;
/** Two at once: how long the print of the other child's tickle stays, in steps. */
export const PRINT_STEPS = 48;
/** A carrot's flight to the burrow of the mole that takes it, a pot's off a mole's head, the clock's stay when time is given. */
const TAKE_MS = 230;
const POT_MS = 760;
const MORE_MS = 1500;
/** The big feather's way round the burrow tapped. */
const BRUSH_MS = 420;
/** A timed gift flickers for its last steps, so its end is no surprise. */
const ENDING = 110;
const lit = (left: number): boolean => left > 0 && (left > ENDING || (left >> 3) % 2 === 0);

/** A ring that opens round a tap, with a star for every mole tickled in a row. */
interface Ring { on: boolean; x: number; y: number; r: number; color: string; stars: number; born: number }

function oval(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, turn = 0): void {
  ctx.moveTo(x + rx * Math.cos(turn), y + rx * Math.sin(turn));
  ctx.ellipse(x, y, rx, ry, turn, 0, TAU);
}

/**
 * The garden's picture: the bed to the screen's edges (rows of soil, a fence along the top, the carrots along the
 * bottom), the burrows as a grid that fills the board's box, and what rises out of them. A burrow is a mound with a
 * dark hole; what comes out is cut off at the hole's front edge and the mound's front is drawn over it, so it rises
 * out of the ground. Flat shapes on darker lips, as everything in Poiana; nothing is made while drawing.
 */
export class MolesRenderer implements StageRenderer<Palette> {
  reducedMotion = false;
  private look: LookId = 'plain';
  private readonly surface: Surface;
  private font = 'system-ui, sans-serif';
  private keyFont = '';
  private keySize = 0;
  private cols = 3;
  private rows = 3;
  /** A burrow's cell (the whole of it takes a tap), the grid's corner, and half a burrow's width. */
  cellW = 64;
  cellH = 64;
  private gx = 0;
  private gy = 0;
  rx = 30;
  /** The fence's foot and the carrots' row. */
  private fenceY = 0;
  private stripY = 0;
  private stripH = 0;
  private keys = false;
  private cursorOn = false;
  private readonly sparks = new Particles(140);
  private readonly pops = new ScorePops(6);
  private readonly shake = new Shake();
  private lastDraw = 0;
  private cheerAt = -1e9;
  private gaspAt = -1e9;
  private wonAt = -1e9;
  private lostAt = -1e9;
  private moreAt = -1e9;
  private fenceAt = -1e9;
  /** When the carrots hop one after another (a goal met, a new wave), and when the last one grew. */
  private danceAt = -1e9;
  private grownAt = -1e9;
  /** When each burrow was last tapped, and whether something was there. */
  private readonly tapped = new Float64Array(MAX_HOLES).fill(-1e9);
  private readonly rings: Ring[] = Array.from({ length: 6 }, () => ({ on: false, x: 0, y: 0, r: 1, color: '', stars: 0, born: 0 }));
  /** A carrot on its way to a mole: from which place, to which burrow (or `back` from it). */
  private readonly take = { at: -1e9, from: 0, hole: 0, back: false };
  private readonly brush = { at: -1e9, hole: 0 };
  /** The colours of the timed gifts that run now. */
  private readonly glows: string[] = [];
  private readonly potsOff = Array.from({ length: 4 }, () => ({ at: -1e9, x: 0, y: 0, dir: 1 }));
  /** Laughter that catches (D-284): the barrow and all that flies to it and out of it, and whether this garden has it. */
  private readonly laugh = new LaughShow();
  private laughs = false;
  /** The key that lets the ball go, while a keyboard is in use. */
  private ballKey = '';
  private readonly box = { l: 0, t: 0, r: 0, b: 0, w: 0, rows: 1, cell: 1 };
  /** The cursor as drawn: it slides to its burrow. */
  private curX = -1;
  private curY = -1;
  /** The one who comes out of a burrow at the end of a round (the picture's own: the rules have stopped by then). */
  private readonly guest: Hole = { kind: 'mole', phase: 'down', t: 0, len: 1, hp: 1, who: 0, stage: 0, safe: false, march: 0, how: 'tickled', hitAt: -1000 };
  /** How far out of the soil each carrot is, 0 to 1. */
  private readonly carrotUp = new Float32Array(MAX_CARROTS);
  private readonly face = newFace();
  private readonly host = newFace();

  /** The theme's palette, and the garden the run is in: `pal` is the one with the other's soil, hedge and crop (D-205). */
  private base: Palette;
  /** All of the garden that never moves, painted once for its size, place, grid and theme (its plants are some 1,400 curves). */
  private readonly still = new StillPicture();
  private place: Place = 1;

  constructor(canvas: HTMLCanvasElement, private pal: Palette) {
    this.base = pal;
    this.surface = new Surface(canvas);
    this.carrotUp.fill(1);
  }

  /** What the moles wear (looks.ts). */
  setLook(look: LookId): void { this.look = look; }
  /** The burrows' letters are shown while a keyboard is in use, the cursor while the arrows or a gamepad are. */
  showKeys(on: boolean): void { this.keys = on; }
  showCursor(on: boolean): void { this.cursorOn = on; }

  setPalette(pal: Palette, font: string): void { this.base = pal; this.pal = inPlace(pal, this.place); this.font = font; this.keySize = 0; this.still.forget(); }

  resize(width: number, height: number, dpr: number, bleed?: Bleed): void {
    this.surface.resize(width, height, dpr, bleed);
    this.layout();
  }

  /** The garden's size, from the run, and whether the barrow stands in it. */
  setGrid(cols: number, rows: number, laughs = this.laughs, carrots = this.planted): void {
    if (cols === this.cols && rows === this.rows && laughs === this.laughs && carrots === this.planted) return;
    this.planted = carrots;
    this.cols = cols;
    this.rows = rows;
    this.laughs = laughs;
    this.layout();
  }

  private layout(): void {
    const { w, h } = this.surface;
    this.fenceY = clamp(h * 0.05, 10, 26);
    this.stripH = clamp(h * 0.15, 40, 84);
    this.grid();
    // the barrow: beside the garden's last row where the screen is wide, else at the end of the carrots' row, which is
    // then high enough for the barrow and who waits in it to stand wholly under the burrows
    const room = this.gx - this.surface.left;
    this.barrowIn = room < BARROW_SIDE;
    if (this.laughs && this.barrowIn) { this.stripH = clamp(h * 0.19, 40, 112); this.grid(); }
    const u = this.barrowIn ? Math.min((this.stripH * 0.94 - 4) / 2.3, w * 0.125) : clamp(Math.min(this.rx * 0.8, room / 2.9), 30, 64);
    this.laugh.u = u;
    const right = this.gx + this.cellW * this.cols;
    const end = this.barrowIn ? this.carrotX(this.planted - 1, this.planted) + this.carrotGap(this.planted) * 0.5 + u * 1.15 : right + Math.min(room - u * 1.4, u * 1.7);
    this.laugh.place(end, this.stripY + this.stripH * (this.barrowIn ? 0.94 : 0.86), u);
    const b = this.box;
    b.l = this.gx; b.t = this.fenceY; b.r = right; b.b = this.stripY; b.w = this.surface.right; b.rows = this.rows; b.cell = this.cellH;
  }

  /** The burrows' grid, between the fence and the carrots. */
  private grid(): void {
    const { w, h } = this.surface;
    this.stripY = h - this.stripH;
    const areaH = this.stripY - this.fenceY;
    // the cells fill the box; on a wide or a tall screen they keep a burrow's shape and the grid stands in the middle
    let cw = w / this.cols;
    let ch = areaH / this.rows;
    // (a phone on its side has short rows and so small burrows: their cells are wider there, for a finger)
    cw = Math.min(cw, ch * (h < 420 ? 2 : 1.45));
    // (and the carrots' row is too low there for the barrow, which would stand before a burrow: it gets its place beside them)
    if (this.laughs && h < 420 && w > h) cw = Math.min(cw, (w - 2 * BARROW_SIDE) / this.cols);
    ch = Math.min(ch, cw * 1.6);
    this.cellW = cw;
    this.cellH = ch;
    this.gx = (w - cw * this.cols) / 2;
    this.gy = this.fenceY + (areaH - ch * this.rows) / 2;
    this.rx = Math.max(8, Math.min(cw * 0.43, ch / 2.3, 120));
  }
  private barrowIn = false;
  /** The carrots the garden starts with: the barrow stands after them. */
  private planted = 5;

  /**
   * Whether a finger is on the barrow: all of it, who waits in it and a little round them, never less than a finger's width.
   * The place is its own, whether anybody waits there or not: it begins where the burrows end, so neither takes the other's taps.
   */
  onBarrow(x: number, y: number): boolean {
    if (!this.laughs) return false;
    const { x: at, y: foot, u } = this.laugh;
    if (Math.abs(x - at - u * 0.12) > Math.max(24, u * 1.32) || y > foot + 40) return false;
    return this.barrowIn ? y >= this.stripY : x >= this.box.r && y >= foot - Math.max(48, u * 2.5);
  }
  /** Where the barrow stands (the friend's hand points there). */
  get barrowAt(): { x: number; y: number } { return { x: this.laugh.x, y: this.laugh.y - this.laugh.u * 1.5 }; }
  /** The hand that shows the first ball's way out: on until the child has let one go. */
  private readonly pointer = new FirstKeys(true);
  private pointing = false;
  showHand(on: boolean): void { this.pointing = on; }
  /** A tap on the barrow with nobody in it: it rocks. */
  nudge(): void { this.laugh.nudge(); }
  /** The barrow's foot and half its tray's width, and half a mound's. */
  get barrowBox(): { x: number; y: number; u: number } { return this.laugh; }
  get burrowRx(): number { return this.rx; }
  /** The key written on the barrow while someone waits in it („”: none, for a finger or a gamepad). */
  showBallKey(key: string): void { this.ballKey = key; }

  /** The burrow under a point of the box (CSS pixels from its top left corner), half a cell past the grid's edge included; -1: none (nor on the barrow). */
  holeAt(x: number, y: number): number {
    if (this.onBarrow(x, y)) return -1;
    const c = (x - this.gx) / this.cellW;
    const r = (y - this.gy) / this.cellH;
    if (c < -0.5 || c > this.cols + 0.5 || r < -0.5 || r > this.rows + 0.5) return -1;
    return clamp(Math.floor(r), 0, this.rows - 1) * this.cols + clamp(Math.floor(c), 0, this.cols - 1);
  }

  /** The middle of a burrow's hole: where things rise from. */
  holeX(i: number): number { return this.gx + ((i % this.cols) + 0.5) * this.cellW; }
  holeY(i: number): number { return this.gy + Math.floor(i / this.cols) * this.cellH + (this.cellH - this.rx * 2.25) / 2 + this.rx * 1.75; }

  /** The height of the points' numbers. */
  private popSize(): number { return clamp(this.rx * 0.5, 15, 30); }

  /** From one carrot to the next: the barrow, where it stands in their row, leaves them the rest of it. */
  private carrotGap(n: number): number {
    const { w } = this.surface;
    return Math.min(this.stripH * 0.95, (w * 0.86 - this.barrowRoom()) / n);
  }
  private barrowRoom(): number { return this.laughs && this.barrowIn ? this.laugh.u * 2.45 : 0; }
  private carrotX(i: number, n: number): number {
    return (this.surface.w - this.barrowRoom()) / 2 + (i - (n - 1) / 2) * this.carrotGap(n);
  }

  /** A new run: nothing of the last one stays on the picture. */
  reset(s?: GameState): void {
    this.sparks.clear();
    this.pops.clear();
    this.shake.clear();
    this.cheerAt = this.gaspAt = this.wonAt = this.lostAt = this.moreAt = this.fenceAt = this.danceAt = this.grownAt = this.take.at = -1e9;
    for (const p of this.potsOff) p.at = -1e9;
    this.laugh.reset();
    this.tapped.fill(-1e9);
    for (const g of this.rings) g.on = false;
    this.curX = this.curY = -1;
    this.carrotUp.fill(1);
    if (s) this.setGrid(s.cfg.grid.cols, s.cfg.grid.rows, !!s.cfg.laugh, Math.min(MAX_CARROTS, s.cfg.carrots));
  }

  private ring(x: number, y: number, r: number, color: string, stars: number, now: number): void {
    let g = this.rings[0]!;
    for (const o of this.rings) { if (!o.on) { g = o; break; } if (o.born < g.born) g = o; }
    g.on = true; g.x = x; g.y = y; g.r = r; g.color = color; g.stars = stars; g.born = now;
  }

  /** What a step reported, as crumbs, sparks, numbers and a shake. */
  onEvents(events: readonly GameEvent[], s: GameState, now: number): void {
    const { pal, rx } = this;
    const R = rx * 0.7;
    for (const e of events) {
      if (e.type === 'won' || e.type === 'goal') {
        this.cheerAt = this.danceAt = now;
        if (e.type === 'won') this.wonAt = now;
        const n = e.type === 'won' ? 7 : 3;
        for (let i = 0; i < n; i++) this.sparks.burst(this.surface.w * ((i + 0.5) / n), this.gy + this.cellH * 0.6, pal.petals[i % pal.petals.length]!, 6, rx * 7, rx * 0.1, { gravity: rx * 12, life: 900, square: true });
        continue;
      }
      if (e.type === 'lost') { this.gaspAt = this.lostAt = now; continue; }
      if (e.type === 'wave' || e.type === 'parade') { this.cheerAt = this.danceAt = now; continue; }
      if (e.type === 'more') {
        this.moreAt = this.cheerAt = now;
        this.pops.say(this.surface.w / 2, this.clockY() - rx * 1.45, `+${MORE_SEC} s`, pal.gold.face, now);
        continue;
      }
      if (e.type === 'roll') { this.cheerAt = this.danceAt = now; this.laugh.roll(e.big, now); continue; }
      if (e.type === 'rolled') { if (!e.n) this.laugh.home(now); continue; }
      if (e.type === 'replant') { this.cheerAt = this.danceAt = now; continue; }
      if (e.type === 'grown') {
        this.cheerAt = this.grownAt = now;
        this.sparks.burst(this.carrotX(e.carrots - 1, s.cfg.carrots), this.stripY + this.stripH * 0.5, pal.leaf.face, 8, rx * 4, rx * 0.08, { angle: -Math.PI / 2, fan: 1.2 });
        continue;
      }
      const x = this.holeX(e.hole);
      const y = this.holeY(e.hole);
      if (e.type === 'laugh') { this.laugh.caught(x, y - R * 1.1, e.n, e.need, now); continue; }
      if (e.type === 'ball') {
        this.laugh.made(e.from.length, now);
        this.cheerAt = now;
        continue;
      }
      if (e.type !== 'up' && e.type !== 'tell' && e.type !== 'stolen' && e.type !== 'puff') this.tapped[e.hole] = now;
      if (e.type === 'up') {
        this.sparks.burst(x, y, pal.crumb, 5, rx * 4, rx * 0.07, { gravity: rx * 20, angle: -Math.PI / 2, fan: 1.1, life: 380, square: true });
      } else if (e.type === 'tickle' || e.type === 'yawn') {
        const big = e.combo >= 3;
        this.ring(x, y - R * 0.9, R * (1.05 + Math.min(MAX_COMBO, e.combo) * 0.09), big ? pal.gold.face : pal.white, Math.min(MAX_COMBO, e.combo), now);
        this.sparks.burst(x, y - R, e.type === 'tickle' && e.kind === 'gold' ? pal.gold.face : pal.white, 6, rx * 5, rx * 0.07, { life: 420 });
        this.sparks.burst(x, y - R, pal.gold.face, big ? 6 : 3, rx * 4, rx * 0.06, { life: 520 });
        // (a number rises as it fades: it starts low enough to stay in the box, under the bar, even from the top row)
        this.pops.add(x, Math.max(this.popSize() * 2.3, y - R * 2.3), e.points, big ? pal.gold.face : pal.white, now, e.combo >= 5, rx);
        if (big) this.cheerAt = now;
        if (e.type === 'yawn') {
          // the way it tunnels: crumbs from the burrow it left to the one it comes to
          const tx = this.holeX(e.to);
          const ty = this.holeY(e.to);
          for (let k = 1; k <= 5; k++) this.sparks.emit(x + ((tx - x) * k) / 6, y + ((ty - y) * k) / 6, 0, -rx * 0.6, pal.crumb, rx * 0.08, 380 + k * 90);
        }
      } else if (e.type === 'pot') {
        let p = this.potsOff[0]!;
        for (const o of this.potsOff) if (o.at < p.at) p = o;
        p.at = now; p.x = x; p.y = y - R * 2; p.dir = x < this.surface.w / 2 ? 1 : -1;
        this.ring(x, y - R * 1.8, R * 0.9, pal.pot.light, 0, now);
        this.sparks.burst(x, y - R * 2, pal.pot.face, 6, rx * 6, rx * 0.09, { gravity: rx * 22, angle: -Math.PI / 2, fan: 1, life: 520, square: true });
      } else if (e.type === 'oops') {
        this.gaspAt = now;
        this.shake.kick(rx * 0.12);
        this.sparks.burst(x, y - R, pal.white, 4, rx * 3, rx * 0.06, { life: 300 });
      } else if (e.type === 'miss' || e.type === 'puff') {
        this.sparks.burst(x, y, pal.crumb, e.type === 'miss' ? 4 : 2, rx * 2.4, rx * 0.06, { angle: -Math.PI / 2, fan: 1.3, life: 260 });
      } else if (e.type === 'brush') {
        this.brush.at = now; this.brush.hole = e.hole;
      } else if (e.type === 'back') {
        this.cheerAt = now;
        if (e.full) this.danceAt = now;
        else {
          const to = e.carrots - 1;
          this.grownAt = now + TAKE_MS;
          this.take.at = now; this.take.from = to; this.take.hole = e.hole; this.take.back = true;
          this.carrotUp[to] = -1.5;
        }
        this.sparks.burst(x, y - R, pal.carrot.face, 10, rx * 5, rx * 0.08, { gravity: rx * 10, life: 560 });
      } else if (e.type === 'gift') {
        this.cheerAt = now;
        this.ring(x, y - R, R * 1.7, pal.power[e.kind], 0, now);
        this.sparks.burst(x, y - R, pal.power[e.kind], 12, rx * 6, rx * 0.09, { life: 560 });
      } else if (e.type === 'stolen') {
        if (e.saved) {
          // the fence shakes, or the carrot is held on to: it slips half out and springs back
          if (e.saved === 'fence') this.fenceAt = now; else this.carrotUp[Math.max(0, s.carrots - 1)] = 0.2;
          this.sparks.burst(this.surface.w / 2, this.stripY, pal.fence.face, 8, rx * 4, rx * 0.08, { angle: -Math.PI / 2, fan: 1.3 });
        } else {
          this.gaspAt = now;
          this.take.at = now; this.take.from = s.carrots; this.take.hole = e.hole; this.take.back = false;
          this.carrotUp[s.carrots] = 0;
          this.shake.kick(rx * 0.12);
          this.sparks.burst(x, y, pal.carrot.face, 5, rx * 3, rx * 0.07, { gravity: rx * 16, life: 420, square: true });
        }
      }
    }
  }

  /** The record falls: a fountain of gold from each lower corner of the board. */
  record(now: number): void {
    const { rx, pal } = this;
    this.cheerAt = this.danceAt = now;
    for (const side of [-1, 1]) this.sparks.burst(side < 0 ? rx * 0.3 : this.surface.w - rx * 0.3, this.surface.h, pal.gold.face, 16, rx * 16, rx * 0.12, { gravity: rx * 14, angle: -Math.PI / 2 - side * 0.28, fan: 0.26, life: 1300, square: true });
  }

  draw(s: GameState, alpha: number, now: number, other?: Ghost | null): void {
    const place = placeOf(s.cfg);
    if (place !== this.place) { this.place = place; this.pal = inPlace(this.base, place); }
    const { surface: sf, pal, rx } = this;
    this.setGrid(s.cfg.grid.cols, s.cfg.grid.rows, !!s.cfg.laugh, Math.min(MAX_CARROTS, s.cfg.carrots));
    this.laugh.still = this.reducedMotion;
    const ctx = sf.begin();
    const dt = Math.min(0.05, Math.max(0, (now - this.lastDraw) / 1000));
    this.lastDraw = now;
    this.sparks.reduced = this.reducedMotion;
    this.shake.reduced = this.reducedMotion;
    this.shake.step(dt);

    this.backdrop(ctx, s, now);

    ctx.save();
    ctx.translate(this.shake.x, this.shake.y);
    const slow = s.power.slow > 0;
    // at the end those still out go in; then the whole garden comes up to dance, or one mole brings a carrot back
    const over = s.status === 'playing' ? 0 : now - (s.status === 'won' ? this.wonAt : this.lostAt);
    const glows = this.glows;
    glows.length = 0;
    if (lit(s.power.slow)) glows.push(pal.power.slow);
    if (lit(s.power.double)) glows.push(pal.power.sun);
    if (lit(s.power.feather)) glows.push(pal.power.feather);
    if (other) {
      this.drawOther(ctx, other);
      const n = this.cols * this.rows;
      if (this.laughs) this.laugh.other(ctx, pal, other, other.now[n] ?? 0, (other.now[n + 1] ?? 0) > 0, this.box);
    }
    for (let i = 0; i < s.holes.length; i++) {
      const h = s.holes[i]!;
      const x = this.holeX(i);
      const y = this.holeY(i);
      const telling = h.kind !== null && h.phase === 'tell';
      this.mound(ctx, x, y, telling ? i + 1 : 0, now);
      if (glows.length) this.aura(ctx, x, y, glows[i % glows.length]!, now + i * 90);
      if (h.kind !== null && !telling) this.dweller(ctx, h, i, x, y, this.out(h, alpha, slow) - (over > 0 ? clamp01(over / 220) * 1.1 : 0), now, s);
      if (over > 0) this.ending(ctx, s, i, x, y, over, now);
      this.rim(ctx, x, y);
      if (telling) this.crumbs(ctx, x, y, h, i, now);
      if (this.laughs && over <= 0) this.laugh.marks(ctx, pal, s, i, x, y, rx, now);
      if (this.keys) this.keyCap(ctx, x, y, i, now);
    }
    if (this.cursorOn && s.status === 'playing') this.cursor(ctx, s.cursor, now, dt);
    this.carrots(ctx, s, now, dt);
    if (this.laughs) this.barrow(ctx, s, now);
    this.taken(ctx, s, now);
    this.sweep(ctx, now);
    this.popRings(ctx, now);
    if (this.laughs) { this.laugh.flying(ctx, pal, now); this.laugh.rolling(ctx, pal, now, this.box); }
    ctx.restore();
    if (now - this.moreAt < MORE_MS) this.clock(ctx, now - this.moreAt);

    this.sparks.draw(ctx, dt);
    this.pops.draw(ctx, now, this.popSize(), this.font, pal.hole, this.reducedMotion, 0, sf.w);
  }

  /**
   * Two at once: where the other child has just tickled, a ring on the earth round that burrow which soon fades. Under the
   * mounds and all that comes out of them: it says where they were, never where to tap.
   */
  private drawOther(ctx: CanvasRenderingContext2D, g: Ghost): void {
    const { rx } = this;
    for (let i = 0; i < this.cols * this.rows; i++) {
      const left = 1 - (g.now[i] ?? PRINT_STEPS) / PRINT_STEPS;
      if (left <= 0) continue;
      ctx.beginPath(); oval(ctx, this.holeX(i), this.holeY(i) + rx * 0.1, rx * 1.08, rx * 0.53);
      g.band(ctx, rx * 0.4, Math.min(1, left * 1.6));
    }
  }

  /** The barrow with its balls of laughter, and the key that lets them go. */
  private barrow(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    let out = 0;
    for (const h of s.holes) if (h.phase === 'up' && isMole(h.kind)) out++;
    this.laugh.barrow(ctx, this.pal, s, now, out);
    if (this.pointing && !this.ballKey && s.balls > 0 && out > 1 && this.laugh.sits(now)) { this.pointer.on = true; this.pointer.by = 'touch'; this.pointer.draw(ctx, 'up', this.laugh.x + this.laugh.u * 0.3, this.laugh.y - this.laugh.u * 0.86, 46, now, this.reducedMotion); }
    if (this.ballKey && s.balls > 0) this.cap(ctx, this.laugh.x + this.laugh.u * 0.1, this.laugh.y - this.laugh.u * 0.98, this.ballKey, 0);
  }

  /* ---------------- moments ---------------- */

  /** A soft light round the mounds while a timed gift holds: the clock's colour, the sunflower's, the feather's, or by turns. */
  private aura(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, now: number): void {
    const { rx } = this;
    const k = this.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(now / 300);
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.55 + 0.35 * k;
    ctx.lineWidth = Math.max(2, rx * 0.07);
    ctx.beginPath(); ctx.ellipse(x, y + rx * 0.09, rx * (1.05 + 0.03 * k), rx * (0.49 + 0.03 * k), 0, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  /** The end of a round, `over` ms on: burrow by burrow all come out and sway, or the middle one holds a carrot out. */
  private ending(ctx: CanvasRenderingContext2D, s: GameState, i: number, x: number, y: number, over: number, now: number): void {
    const g = this.guest;
    const still = this.reducedMotion;
    const won = s.status === 'won';
    const mid = Math.floor(s.cfg.grid.rows / 2) * s.cfg.grid.cols + Math.floor(s.cfg.grid.cols / 2);
    if (!won && i !== mid) return;
    const t = (over - (won ? 60 + (i % s.cfg.grid.cols) * 45 + Math.floor(i / s.cfg.grid.cols) * 70 : 420)) / 280;
    if (t <= 0) return;
    g.kind = won && i % 3 === 1 && s.cfg.friends ? 'friend' : won && i === mid && s.golds > 0 ? 'gold' : 'mole';
    g.who = (i + s.cfg.seed) % WHO.length;
    g.how = won ? 'tickled' : 'took';
    g.t = 0;
    ctx.save();
    if (!still && won) {
      ctx.translate(x, y); ctx.rotate(Math.sin(now / 150 + (i % 2) * Math.PI) * 0.1 * clamp01(t)); ctx.translate(-x, -y);
    }
    this.dweller(ctx, g, i, x, y, still ? 1 : easeOutBack(clamp01(t)), now);
    ctx.restore();
  }

  /** The carrot a mole pulled over to its burrow, and the pot knocked off a head: it turns over in the air and is gone. */
  private taken(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    if (this.reducedMotion) return;
    const { rx } = this;
    const R = rx * 0.7;
    const t = (now - this.take.at) / TAKE_MS;
    if (t >= 0 && t < 1) {
      const n = Math.min(MAX_CARROTS, s.cfg.carrots);
      const x0 = this.carrotX(this.take.from, n);
      const y0 = this.stripY + this.stripH * 0.6;
      const x1 = this.holeX(this.take.hole) + R * 0.62;
      const y1 = this.holeY(this.take.hole) - R * 0.5;
      const k = easeInOut(this.take.back ? 1 - t : t);
      const size = Math.min(this.stripH * 0.42, this.carrotGap(n) / 2.1);
      this.carrot(ctx, lerp(x0, x1, k), lerp(y0, y1, k) - Math.sin(t * Math.PI) * rx * 0.9, lerp(size, R * 0.62, k), 1, (x1 < x0 ? -1 : 1) * t * 5.5);
    }
    for (const o of this.potsOff) {
      const p = (now - o.at) / POT_MS;
      if (p < 0 || p >= 1) continue;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (1 - p) * 3);
      ctx.translate(o.x + o.dir * p * rx * 1.7, o.y - Math.sin(p * Math.PI) * rx * 0.7 + p * p * rx * 1.9);
      ctx.rotate(o.dir * p * 6);
      this.potHat(ctx, R, 0);
      ctx.restore();
    }
  }

  /** The big feather going round the burrow tapped, over the ones next door. */
  private sweep(ctx: CanvasRenderingContext2D, now: number): void {
    const t = (now - this.brush.at) / BRUSH_MS;
    if (this.reducedMotion || t < 0 || t >= 1) return;
    const { rx } = this;
    const a = -Math.PI * 0.9 + easeInOut(t) * TAU;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - t) * 4, t * 8);
    ctx.translate(this.holeX(this.brush.hole) + Math.cos(a) * this.cellW * 0.8, this.holeY(this.brush.hole) - rx * 0.7 + Math.sin(a) * this.cellH * 0.7);
    ctx.rotate(a + Math.PI * 0.75);
    this.quill(ctx, rx * 1.7);
    ctx.restore();
  }

  /** A big feather standing on its quill about (0, 0), `L` long: two vanes, a pale spine, a few parted barbs. */
  private quill(ctx: CanvasRenderingContext2D, L: number): void {
    const { feather, white } = this.pal;
    const w = L * 0.3;
    for (let side = -1; side <= 1; side += 2) {
      ctx.fillStyle = side < 0 ? feather.edge : feather.face;
      ctx.beginPath();
      ctx.moveTo(0, -L * 0.52);
      ctx.bezierCurveTo(side * w * 1.1, -L * 0.42, side * w * 1.25, L * 0.02, side * w * 0.8, L * 0.2);
      // (the barbs part twice down the side)
      ctx.lineTo(side * w * 0.36, L * 0.14);
      ctx.lineTo(side * w * 0.56, L * 0.3);
      ctx.lineTo(0, L * 0.3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = feather.light;
    ctx.beginPath(); oval(ctx, w * 0.5, -L * 0.14, L * 0.05, L * 0.17, 0.12); ctx.fill();
    ctx.strokeStyle = white;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1.5, L * 0.045);
    ctx.beginPath(); ctx.moveTo(0, -L * 0.4); ctx.lineTo(0, L * 0.5); ctx.stroke();
  }

  /** The rings round the last taps; their stars, one for each mole in a row, fly out with them. */
  private popRings(ctx: CanvasRenderingContext2D, now: number): void {
    const { pal, rx } = this;
    const still = this.reducedMotion;
    for (const g of this.rings) {
      if (!g.on) continue;
      const t = (now - g.born) / (g.stars > 1 ? 520 : 340);
      if (t >= 1 || t < 0) { g.on = false; continue; }
      const k = still ? 0.6 : easeOutCubic(t);
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = g.color;
      ctx.lineWidth = Math.max(2, rx * 0.12 * (1 - t));
      ctx.beginPath(); ctx.arc(g.x, g.y, g.r * (0.98 + 0.45 * k), 0, TAU); ctx.stroke();
      if (g.stars > 1) {
        const size = rx * 0.15;
        for (let pass = 0; pass < 2; pass++) {
          ctx.fillStyle = pass ? pal.gold.light : pal.gold.edge;
          ctx.beginPath();
          for (let n = 0; n < g.stars; n++) {
            const a = -Math.PI / 2 + (n - (g.stars - 1) / 2) * 0.62;
            const d = g.r * (1 + 0.7 * k);
            starPath(ctx, g.x + Math.cos(a) * d, g.y + Math.sin(a) * d + (pass ? 0 : size * 0.18), size * (pass ? 0.92 : 1.12), still ? 0 : t * 2);
          }
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  private clockY(): number { return this.gy + (this.cellH * this.rows) / 2; }

  /** More time: a round clock comes up over the garden, its hand runs back and the time won fills in behind it. */
  private clock(ctx: CanvasRenderingContext2D, age: number): void {
    const { pal, rx } = this;
    const still = this.reducedMotion;
    const t = age / MORE_MS;
    const r = Math.min(rx, 64) * (still ? 1 : easeOutBack(clamp01(t * 5)) * (1 - 0.3 * clamp01((t - 0.85) / 0.15)));
    if (r <= 0) return;
    const back = still ? 1 : easeInOut(clamp01((t - 0.18) / 0.45));
    const top = -Math.PI / 2;
    const a = top - back * Math.PI * 1.25;
    const dark = pal.cap.edge;
    ctx.save();
    ctx.globalAlpha = 1 - clamp01((t - 0.85) / 0.15);
    ctx.translate(this.surface.w / 2, this.clockY());
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.roundRect(-r * 0.16, -r * 1.36, r * 0.32, r * 0.4, r * 0.08); ctx.fill();
    disc(ctx, 0, 0, r * 1.14, pal.power.slow, dark, Math.max(2, r * 0.1));
    ctx.fillStyle = pal.white;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.88, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.gold.face;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r * 0.88, a, top); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = dark;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(3, r * 0.13);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r * 0.42); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r * 0.64, Math.sin(a) * r * 0.64); ctx.stroke();
    ctx.restore();
  }

  /* ---------------- the bed, the fence and who watches ---------------- */

  private backdrop(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    const { surface: sf, pal, rx } = this;
    this.still.draw(ctx, `${this.place} ${this.cols} ${this.rows} ${this.laughs} ${sf.w} ${sf.h} ${sf.left} ${sf.top}`, sf.fullW, sf.fullH, sf.dpr, sf.left, sf.top, this.garden);

    // Ilinca, whose garden it is: beside the beds where the screen is wide, else in front of the fence
    const still = this.reducedMotion;
    const room = this.gx - sf.left;
    const wide = room >= 96;
    const { pw, ph, foot, pitch, first } = this.fence();
    const gasp = now - this.gaspAt;
    const f = this.host;
    const cheer = clamp01(1 - (now - this.cheerAt) / 900);
    f.blink = blinkAt(now);
    f.mood = gasp < 900 ? 2 : cheer > 0 || s.status === 'won' ? 1 : s.status === 'lost' ? 0.1 : 0.4;
    const hop = still ? 0 : s.status === 'won' ? Math.abs(Math.sin(((now - this.wonAt) / 460) * Math.PI)) : Math.abs(Math.sin(cheer * Math.PI * 2)) * cheer;
    f.stretch = 1 + hop * 0.1;
    const u = wide ? Math.min(room * 0.26, rx * 0.95) : pw * 1.45;
    const x = wide ? this.gx - room * 0.5 : sf.w * 0.6;
    // (she looks to whoever is out)
    f.lookX = 0.7; f.lookY = wide ? 0 : 0.8;
    let nearest = -1;
    for (let i = 0; i < s.holes.length; i++) { const h = s.holes[i]!; if (h.kind !== null && h.phase === 'up' && (nearest < 0 || h.t < s.holes[nearest]!.t)) nearest = i; }
    if (nearest >= 0) {
      const dx = this.holeX(nearest) - x;
      const dy = this.holeY(nearest) - (wide ? this.stripY - u * 1.3 : foot - u);
      const d = Math.max(1, Math.hypot(dx, dy));
      f.lookX = dx / d; f.lookY = dy / d;
    }
    const feet = wide ? this.stripY - u * 0.3 : foot + pw * 0.45;
    ctx.fillStyle = pal.lane[1];
    ctx.beginPath(); oval(ctx, x + u * 0.25, feet, u * 1.5, u * 0.26); ctx.fill();
    drawFriend(ctx, 'ilinca', x, feet - u - hop * u * 0.5, u, f, still ? 0 : now);
    // the sparrows, each on a picket of its own
    for (let n = 0; n < 2; n++) {
      const at = first + Math.round(((n ? 0.86 : 0.3) * sf.w - first) / pitch) * pitch;
      const scare = gasp / 1100 - n * 0.06;
      const up = still || scare <= 0 || scare >= 1 ? 0 : Math.sin(scare * Math.PI);
      const joy = still ? 0 : Math.abs(Math.sin(cheer * Math.PI * 2 + n)) * cheer;
      sparrow(ctx, pal.bird, at, foot - ph + 2, pw * 0.62, n ? -1 : 1, joy, up, now + n * 700, n, still);
    }
  }

  /** The fence's measures: a picket's width and height, its foot, the pitch, and the first picket's middle at the screen's left. */
  private fence() {
    const { surface: sf } = this;
    const m = this.fenceBox;
    m.pw = clamp(sf.w / 26, 11, 24);
    m.ph = m.pw * 2.5;
    m.foot = this.fenceY;
    m.pitch = m.pw * 1.5;
    m.first = sf.w / 2 - Math.ceil((sf.w / 2 - sf.left) / m.pitch) * m.pitch;
    return m;
  }
  private readonly fenceBox = { pw: 1, ph: 1, foot: 0, pitch: 1, first: 0 };

  /** The rails and the pickets from the picket at `from` to `to`. */
  private pickets(ctx: CanvasRenderingContext2D, from: number, to: number): void {
    const { pal } = this;
    const { pw, ph, foot, pitch } = this.fence();
    ctx.fillStyle = pal.fence.edge;
    ctx.fillRect(from, foot - ph * 0.78, to - from, pw * 0.3);
    ctx.fillRect(from, foot - ph * 0.36, to - from, pw * 0.3);
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass ? pal.fence.face : pal.fence.edge;
      ctx.beginPath();
      for (let x = from; x < to; x += pitch) ctx.roundRect(x - pw / 2, foot - ph + (pass ? 0 : 3), pw, ph, [pw * 0.5, pw * 0.5, 2, 2]);
      ctx.fill();
    }
  }

  /** What never moves: grass between beds of dug earth, the crops, the hedge and the fence. */
  private readonly garden = (ctx: CanvasRenderingContext2D): void => {
    const { surface: sf, pal, rx } = this;
    ctx.fillStyle = pal.lane[0];
    ctx.fillRect(sf.left, sf.top, sf.fullW, sf.fullH);
    // the grass of the paths: darker rounds, tufts and small flowers, where their number says
    const deep = sf.bottom - this.fenceY;
    const many = Math.min(150, Math.round((sf.fullW * deep) / 7000));
    for (let pass = 0; pass < 3; pass++) {
      ctx.fillStyle = pass === 0 ? pal.lane[1] : pass === 1 ? pal.lane[2] : pal.bloom.light;
      ctx.beginPath();
      for (let n = 0; n < many; n++) {
        const x = sf.left + noise(n * 5 + 401) * sf.fullW;
        const y = this.fenceY + noise(n * 5 + 402) * deep;
        const kind = noise(n * 5 + 403);
        const k = 0.8 + noise(n * 5 + 404) * 0.7;
        if (pass === 0 && kind < 0.3) oval(ctx, x, y, 26 * k, 8 * k);
        else if (pass === 1 && kind >= 0.3 && kind < 0.75) for (let b = -1; b <= 1; b++) { ctx.moveTo(x + b * 3 * k - 1.8, y); ctx.lineTo(x + b * 6 * k, y - (b ? 7 : 10) * k); ctx.lineTo(x + b * 3 * k + 1.8, y); }
        else if (pass === 2 && kind >= 0.75) for (let p = 0; p < 5; p++) oval(ctx, x + Math.cos((p / 5) * TAU) * 3.4 * k, y + Math.sin((p / 5) * TAU) * 3.4 * k, 2.1 * k, 2.1 * k);
      }
      ctx.fill();
    }
    // the beds the burrows stand in, across the whole screen, their edges raked in waves over a darker lip
    const lip = Math.max(3, rx * 0.09);
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass ? pal.soilRow : pal.furrow;
      ctx.beginPath();
      const d = pass ? 0 : lip;
      for (let r = 0; r < this.rows; r++) this.bed(ctx, this.holeY(r * this.cols) - rx * 0.58 + d, rx * 1.34, r * 1.7);
      this.bed(ctx, this.stripY + this.stripH * 0.22 + d, this.stripH * 0.66, 5);
      ctx.fill();
    }
    // pebbles and clods in them
    ctx.fillStyle = pal.pebble;
    ctx.beginPath();
    for (let n = 0; n < 12 * (this.rows + 1); n++) {
      const r = n % (this.rows + 1);
      const mid = r < this.rows ? this.holeY(r * this.cols) + rx * 0.08 : this.stripY + this.stripH * 0.55;
      const half = r < this.rows ? rx * 0.52 : this.stripH * 0.24;
      oval(ctx, sf.left + noise(n * 3 + 1) * sf.fullW, mid + (noise(n * 3 + 2) * 2 - 1) * half, 2 + noise(n * 3) * 3, 1.5 + noise(n * 3) * 1.6);
    }
    ctx.fill();

    for (let r = 0; r <= this.rows; r++) this.furrow(ctx, r);
    if (this.cellW - rx * 2 > rx * 0.6) for (let r = 0; r < this.rows; r++) this.between(ctx, r);

    // the grass behind the garden, a hedge in bloom and the fence along it
    const { pw, ph, foot, first } = this.fence();
    ctx.fillStyle = pal.grassDark;
    ctx.fillRect(sf.left, sf.top, sf.fullW, foot - ph * 0.3 - sf.top);
    ctx.fillStyle = pal.grass;
    ctx.fillRect(sf.left, sf.top, sf.fullW, foot - ph * 0.55 - sf.top);
    this.hedge(ctx, foot - ph * 0.5, pw);
    this.pickets(ctx, first, sf.right + pw);

    // the garden's biggest plants down its sides, where the screen is wide
    const room = this.gx - sf.left;
    if (room < 96) return;
    const u = Math.min(room * 0.26, rx * 0.95);
    for (let n = 0; n < 4; n++) {
      const x = n < 3 ? this.gx + this.cellW * this.cols + room * (0.42 + 0.16 * noise(n + 40)) : this.gx - room * 0.5;
      const y = n < 3 ? this.gy + this.cellH * this.rows * (0.2 + n * 0.3) : this.gy + this.cellH * 0.5;
      const k = u * (0.62 + 0.2 * noise(n + 50));
      // (the barrow stands there)
      if (this.laughs && n === 2) continue;
      if (this.place === 1) { this.cabbage(ctx, x, y, k); continue; }
      for (let pass = 0; pass < 4; pass++) {
        ctx.fillStyle = pass === 0 ? pal.crop.edge : pass === 1 ? pal.crop.face : pass === 2 ? pal.bloom.edge : pal.bloom.face;
        ctx.beginPath();
        if (this.place === 2) for (let d = -1; d <= 1; d++) this.plant(ctx, x + d * k * 0.8, y + k * (d ? 0.75 : 0.5), k * 0.85, pass);
        else this.plant(ctx, x, y + k * 0.5, k * 1.1, pass);
        ctx.fill();
      }
    }
  };

  /** A bed's outline, added to the path: a band across the screen with waves along both edges. */
  private bed(ctx: CanvasRenderingContext2D, top: number, h: number, seed: number): void {
    const { surface: sf } = this;
    const step = 22;
    const wave = Math.min(3.5, h * 0.09);
    ctx.moveTo(sf.left, top);
    for (let x = sf.left; x < sf.right; x += step) ctx.quadraticCurveTo(x + step / 2, top - wave * (1.2 + Math.sin(x * 0.03 + seed)), x + step, top);
    ctx.lineTo(sf.right + step, top + h);
    for (let x = sf.right + step; x > sf.left; x -= step) ctx.quadraticCurveTo(x - step / 2, top + h + wave * (1.2 + Math.cos(x * 0.025 + seed)), x - step, top + h);
    ctx.closePath();
  }

  /** The furrow behind a row of burrows and what grows in it, over the heads that rise in front: as tall as the free soil lets it be. */
  private furrow(ctx: CanvasRenderingContext2D, row: number): void {
    const { surface: sf, pal, rx } = this;
    const heads = row < this.rows ? this.holeY(row * this.cols) - rx * 1.5 : this.stripY + 2;
    const above = row ? this.holeY((row - 1) * this.cols) + rx * 0.64 : this.fenceY + 6;
    const free = heads - above;
    if (free < 24) return;
    const k = Math.min(free * 0.42, rx * 0.36, 26);
    if (k < rx * 0.2) return;
    const y = above + free * 0.5 + k * 0.5;
    ctx.fillStyle = pal.furrow;
    ctx.beginPath(); this.bed(ctx, y - k * 0.28, k * 0.6, row * 2.3 + 1); ctx.fill();
    const gap = k * 3.1;
    const n = Math.ceil((sf.w / 2 - sf.left) / gap);
    // (one colour at a time over the whole row: a row is four fills, however many plants stand in it)
    for (let pass = 0; pass < 4; pass++) {
      ctx.fillStyle = pass === 0 ? pal.crop.edge : pass === 1 ? pal.crop.face : pass === 2 ? pal.bloom.edge : pal.bloom.face;
      ctx.beginPath();
      for (let i = -n; i <= n; i++) this.plant(ctx, sf.w / 2 + (i + (row % 2 ? 0.5 : 0) + (noise(i * 7 + row * 31 + 900) - 0.5) * 0.24) * gap, y, k * (0.86 + noise(i * 5 + row * 17 + 950) * 0.28), pass);
      ctx.fill();
    }
  }

  /** On a wide screen the burrows stand apart: the crop grows between them, and past them to the garden's sides. */
  private between(ctx: CanvasRenderingContext2D, row: number): void {
    const { surface: sf, pal, rx } = this;
    const y = this.holeY(row * this.cols) + rx * 0.3;
    const free = this.cellW - rx * 2;
    const k = Math.min(free * 0.26, rx * 0.4);
    const more = this.gx - sf.left < 96 ? 0 : 0.35;
    for (let pass = 0; pass < 4; pass++) {
      ctx.fillStyle = pass === 0 ? pal.crop.edge : pass === 1 ? pal.crop.face : pass === 2 ? pal.bloom.edge : pal.bloom.face;
      ctx.beginPath();
      for (let c = 0; c <= this.cols; c++) {
        const x = this.gx + c * this.cellW + (noise(c * 7 + row * 13 + 860) - 0.5) * k * 0.7;
        const side = c === 0 ? -1 : c === this.cols ? 1 : 0;
        // (nothing cut at the screen's edge, nothing behind Ilinca)
        if (side && (this.gx - sf.left + free / 2 < k * 1.2 || (side < 0 && more && row === this.rows - 1))) continue;
        this.plant(ctx, x + side * more * k, y, k, pass);
        if (free > k * 3.4) this.plant(ctx, x + k * (c % 2 ? 1.25 : -1.25), y - k * 0.75, k * 0.72, pass);
      }
      ctx.fill();
    }
  }

  /** One plant of the unit's crop, `pass` by `pass` (leaves behind, leaves, what it bears, its light side): a lettuce, a tulip, a pumpkin. */
  private plant(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, pass: number): void {
    if (this.place === 1) {
      if (pass === 0) { oval(ctx, x - k * 0.62, y - k * 0.16, k * 0.5, k * 0.4, 0.3); oval(ctx, x + k * 0.62, y - k * 0.16, k * 0.5, k * 0.4, -0.3); oval(ctx, x, y - k * 0.5, k * 0.6, k * 0.46); }
      else if (pass === 1) { oval(ctx, x - k * 0.34, y - k * 0.2, k * 0.44, k * 0.4, 0.2); oval(ctx, x + k * 0.34, y - k * 0.2, k * 0.44, k * 0.4, -0.2); }
      else if (pass === 3) { oval(ctx, x, y - k * 0.3, k * 0.36, k * 0.32); }
    } else if (this.place === 2) {
      if (pass === 0) { ctx.rect(x - k * 0.05, y - k * 1.1, k * 0.1, k * 1.1); oval(ctx, x - k * 0.26, y - k * 0.3, k * 0.4, k * 0.12, 1.1); }
      else if (pass === 1) { oval(ctx, x + k * 0.26, y - k * 0.34, k * 0.42, k * 0.12, -1.1); }
      else {
        // a tulip: a cup with three points, its light side over it
        const t = y - k * 1.5; const w = pass === 2 ? k * 0.36 : k * 0.27; const d = pass === 2 ? 0 : -k * 0.07;
        ctx.moveTo(x + d - w, t); ctx.lineTo(x + d - w * 0.5, t + k * 0.2); ctx.lineTo(x + d, t - k * 0.06); ctx.lineTo(x + d + w * 0.5, t + k * 0.2); ctx.lineTo(x + d + w, t);
        ctx.quadraticCurveTo(x + d + w * 1.15, t + k * 0.62, x + d, t + k * 0.64); ctx.quadraticCurveTo(x + d - w * 1.15, t + k * 0.62, x + d - w, t);
      }
    } else if (pass === 0) {
      oval(ctx, x + k * 0.72, y - k * 0.14, k * 0.4, k * 0.26, 0.3); ctx.rect(x - k * 0.08, y - k * 1.06, k * 0.16, k * 0.34);
    } else if (pass === 1) {
      oval(ctx, x - k * 0.74, y - k * 0.1, k * 0.38, k * 0.24, -0.3);
    } else if (pass === 2) {
      oval(ctx, x - k * 0.34, y - k * 0.36, k * 0.36, k * 0.42); oval(ctx, x + k * 0.34, y - k * 0.36, k * 0.36, k * 0.42);
    } else {
      oval(ctx, x, y - k * 0.36, k * 0.28, k * 0.44);
    }
  }

  /** The hedge behind the fence: round bushes with flowers on them, up into the margin over the box. */
  private hedge(ctx: CanvasRenderingContext2D, y: number, pw: number): void {
    const { surface: sf, pal } = this;
    const r = pw * 1.7;
    const gap = r * 1.35;
    const n = Math.ceil((sf.w / 2 - sf.left) / gap) + 1;
    for (let pass = 0; pass < 3; pass++) {
      ctx.fillStyle = pass === 0 ? pal.bush.edge : pass === 1 ? pal.bush.face : pal.bloom.light;
      ctx.beginPath();
      for (let i = -n; i <= n; i++) {
        const x = sf.w / 2 + i * gap;
        const k = r * (0.85 + noise(i + 700) * 0.4);
        const top = y - r * 0.55;
        if (pass === 0) oval(ctx, x, top, k, k);
        else if (pass === 1) oval(ctx, x - k * 0.08, top + k * 0.14, k * 0.92, k * 0.9);
        else for (let f = 0; f < 3; f++) oval(ctx, x + (noise(i * 3 + f + 720) - 0.5) * k * 1.3, top - k * (0.62 - noise(i * 3 + f + 760) * 0.6), pw * 0.16, pw * 0.16);
      }
      ctx.fill();
    }
  }

  /** A cabbage seen from above: outer leaves round a pale heart. */
  private cabbage(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
    const { leaf } = this.pal;
    ctx.fillStyle = leaf.edge;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU + 0.5;
      oval(ctx, x + Math.cos(a) * r * 0.56, y + Math.sin(a) * r * 0.44 + r * 0.1, r * 0.52, r * 0.42);
    }
    ctx.fill();
    ctx.fillStyle = leaf.face;
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU - 0.4;
      oval(ctx, x + Math.cos(a) * r * 0.36, y + Math.sin(a) * r * 0.28, r * 0.46, r * 0.37);
    }
    ctx.fill();
    ctx.fillStyle = leaf.light;
    ctx.beginPath(); oval(ctx, x, y - r * 0.03, r * 0.4, r * 0.31); ctx.fill();
    ctx.fillStyle = leaf.face;
    ctx.beginPath(); oval(ctx, x + r * 0.05, y, r * 0.16, r * 0.12); ctx.fill();
  }

  /* ---------------- a burrow ---------------- */

  /** The mound and its hole. While the crumbs wiggle (`stir` > 0) the soil in the hole stirs too. */
  private mound(ctx: CanvasRenderingContext2D, x: number, y: number, stir: number, now: number): void {
    const { pal, rx } = this;
    const lip = Math.max(2, rx * 0.09);
    ctx.fillStyle = pal.mound.edge;
    ctx.beginPath(); oval(ctx, x, y + rx * 0.06 + lip, rx, rx * 0.42); ctx.fill();
    ctx.fillStyle = pal.mound.face;
    ctx.beginPath(); oval(ctx, x, y + rx * 0.06, rx, rx * 0.42); ctx.fill();
    ctx.fillStyle = pal.hole;
    ctx.beginPath(); oval(ctx, x, y, rx * 0.76, rx * 0.28); ctx.fill();
    if (stir) {
      const k = this.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(now / 70 + stir);
      ctx.fillStyle = pal.mound.edge;
      ctx.beginPath(); oval(ctx, x + (k - 0.5) * rx * 0.2, y + rx * 0.1, rx * 0.4, rx * (0.1 + 0.06 * k)); ctx.fill();
    }
  }

  /** The mound's front, over whatever stands in the hole. */
  private rim(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const { pal, rx } = this;
    ctx.fillStyle = pal.mound.face;
    ctx.beginPath();
    ctx.ellipse(x, y + rx * 0.06, rx, rx * 0.42, 0, 0, Math.PI);
    ctx.ellipse(x, y, rx * 0.76, rx * 0.28, 0, Math.PI, 0, true);
    ctx.fill();
  }

  /** The tell before something rises: crumbs hop at the hole's edge. */
  private crumbs(ctx: CanvasRenderingContext2D, x: number, y: number, h: Hole, i: number, now: number): void {
    const { pal, rx } = this;
    const grow = clamp01(h.t / Math.max(1, h.len));
    ctx.fillStyle = pal.crumb;
    ctx.beginPath();
    for (let n = 0; n < 5; n++) {
      const a = (n - 2) * 0.42;
      const hop = this.reducedMotion ? 0.6 : Math.abs(Math.sin(now / 90 + n * 1.9 + i));
      const cx = x + Math.sin(a) * rx * 0.62;
      const cy = y - rx * 0.05 - hop * rx * (0.16 + 0.22 * grow);
      const r = rx * (0.06 + 0.02 * (n % 2));
      ctx.moveTo(cx + r, cy);
      ctx.arc(cx, cy, r, 0, TAU);
    }
    ctx.fill();
  }

  private keyCap(ctx: CanvasRenderingContext2D, x: number, y: number, i: number, now: number): void {
    const { rx } = this;
    const size = clamp(rx * 0.4, 16, 28);
    // (the key goes down with the tap)
    const lip = Math.max(2, size * 0.12);
    const dip = now - this.tapped[i]! < 110 ? lip * 0.8 : 0;
    this.cap(ctx, x, y + rx * 0.2 + dip, keyOf(i, this.cols).toUpperCase(), dip);
  }

  private cap(ctx: CanvasRenderingContext2D, x: number, top: number, text: string, dip: number): void {
    const { pal, rx } = this;
    const size = clamp(rx * 0.4, 16, 28);
    if (size !== this.keySize) { this.keySize = size; this.keyFont = `800 ${Math.round(size * 0.62)}px ${this.font}`; }
    const lip = Math.max(2, size * 0.12);
    slab(ctx, x - size / 2, top, size, size * 0.9, size * 0.26, pal.key.face, pal.key.edge, lip - dip);
    ctx.fillStyle = pal.keyText;
    ctx.font = this.keyFont;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, top + size * 0.48);
  }

  /** The cursor of the arrow keys and the gamepad: four corners round the burrow's cell. */
  private cursor(ctx: CanvasRenderingContext2D, i: number, now: number, dt: number): void {
    const { pal, rx } = this;
    // (it slides to the next burrow and closes in on a tap)
    const near = this.reducedMotion || this.curX < 0 ? 1 : 1 - Math.exp(-dt * 26);
    this.curX = this.curX < 0 ? this.holeX(i) : lerp(this.curX, this.holeX(i), near);
    this.curY = this.curY < 0 ? this.holeY(i) : lerp(this.curY, this.holeY(i), near);
    const k = this.reducedMotion ? 0 : Math.sin(now / 220) * rx * 0.04 - clamp01(1 - (now - this.tapped[i]!) / 180) * rx * 0.16;
    const hw = Math.min(this.cellW / 2 - 3, rx * 1.2) + k;
    const x = this.curX;
    const top = this.curY - rx * 1.7 - k;
    const bottom = this.curY + rx * 0.55 + k;
    const arm = rx * 0.34;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let pass = 0; pass < 2; pass++) {
      ctx.strokeStyle = pass ? pal.cursor : pal.cursorEdge;
      ctx.lineWidth = Math.max(3, rx * 0.09) + (pass ? 0 : 4);
      ctx.beginPath();
      for (let c = 0; c < 4; c++) {
        const sx = c % 2 ? 1 : -1;
        const cy = c < 2 ? top : bottom;
        const sy = c < 2 ? 1 : -1;
        ctx.moveTo(x + sx * (hw - arm), cy);
        ctx.lineTo(x + sx * hw, cy);
        ctx.lineTo(x + sx * hw, cy + sy * arm);
      }
      ctx.stroke();
    }
  }

  /* ---------------- what rises out of a burrow ---------------- */

  /** How far out a thing is, 0 to 1 (a little past 1 as it pops out). */
  private out(h: Hole, alpha: number, slow: boolean): number {
    const t = h.t + alpha * (h.phase === 'up' && slow ? 0.5 : 1);
    if (h.phase === 'up') {
      const p = clamp01(t / RISE_STEPS);
      // it sinks a little when its time is nearly up: a last call
      const late = clamp01(1 - (h.len - t) / 20) * 0.12;
      return (this.reducedMotion ? easeOutCubic(p) : easeOutBack(p)) - late;
    }
    const p = clamp01(t / Math.max(1, h.len));
    if (h.how === 'tickled') { const q = clamp01((p - 0.4) / 0.6); return 1 - q * q; }
    return (h.how === 'took' || h.how === 'left' ? 0.88 : 1) * (1 - p * p);
  }

  /** What stands in a burrow, `k` (0 to 1) of it out. */
  private dweller(ctx: CanvasRenderingContext2D, h: Hole, i: number, x: number, y: number, k: number, now: number, s?: GameState): void {
    const { rx } = this;
    const R = rx * 0.7;
    if (k <= 0.01) return;
    ctx.save();
    ctx.translate(x, y);
    // cut off at the hole's front edge: all of it above the hole's middle shows, and what stands inside the hole's front half
    ctx.beginPath();
    ctx.rect(-this.cellW, -this.cellH * 3, this.cellW * 2, this.cellH * 3);
    ctx.ellipse(0, 0, rx * 0.76, rx * 0.28, 0, 0, Math.PI);
    ctx.clip();
    // it is long as it shoots up; a tap squashes it and it springs back past its shape; a tickled mole wiggles as it giggles
    const since = (now - this.tapped[i]!) / 300;
    if (!this.reducedMotion) {
      const e = since >= 0 && since < 1 ? Math.cos(since * Math.PI * 2.4) * (1 - since) * (1 - since) : 0;
      const giggle = h.phase === 'down' && h.how === 'tickled' && h.len > 1 ? Math.sin(h.t * 1.15) * 0.14 * (1 - h.t / h.len) : 0;
      const shoot = h.phase === 'up' && h.t < RISE_STEPS ? Math.sin((h.t / RISE_STEPS) * Math.PI) : 0;
      if (giggle) ctx.rotate(giggle);
      if (e || shoot) ctx.scale(1 + 0.18 * e - 0.1 * shoot, 1 - 0.22 * e + 0.12 * shoot);
    }
    if (h.kind === 'friend') this.friend(ctx, h, i, R, k, now, !!s?.roll?.turn[i]);
    else if (isGift(h.kind)) this.gift(ctx, h.kind, i, R, k, now);
    else this.mole(ctx, h, i, R, k, now);
    ctx.restore();
  }

  private friend(ctx: CanvasRenderingContext2D, h: Hole, i: number, R: number, k: number, now: number, laughs = false): void {
    const u = R * 0.92;
    const f = this.face;
    f.blink = blinkAt(now, i * 0.7);
    f.mood = h.how === 'oops' && h.phase === 'down' ? 2 : 1;
    f.lookX = 0;
    f.lookY = 0;
    // (it laughs along with the moles, up and down)
    const hop = laughs && !this.reducedMotion ? Math.abs(Math.sin(now / 95 + i)) : 0;
    f.stretch = 1 + hop * 0.12;
    if (laughs) f.blink = 1;
    // a wave: it sways from side to side
    if (!this.reducedMotion && h.phase === 'up') ctx.rotate(Math.sin(now / 170 + i) * 0.09);
    // out to the waist: its feet stay in the burrow
    drawFriend(ctx, WHO[h.who] ?? 'tup', 0, u * 0.36 - hop * u * 0.12 - k * u * 1.08 + (1 - k) * u * 1.6, u, f, this.reducedMotion ? 0 : now);
  }

  private gift(ctx: CanvasRenderingContext2D, kind: GiftKind, i: number, R: number, k: number, now: number): void {
    const { pal } = this;
    const r = R * 0.82;
    const cy = -k * R * 1.45 + (1 - k) * R * 0.8;
    // its stick, down into the hole
    ctx.fillStyle = kind === 'sun' ? pal.leaf.edge : kind === 'feather' ? pal.feather.edge : pal.stick;
    ctx.fillRect(-R * 0.09, cy, R * 0.18, R * 3);
    ctx.save();
    ctx.translate(0, cy);
    if (!this.reducedMotion) ctx.rotate(Math.sin(now / 260 + i) * 0.12);
    if (kind === 'slow') {
      drawPowerToken(ctx, r, 'slow', pal.power.slow, pal.white, this.font);
    } else if (kind === 'sun') {
      ctx.fillStyle = pal.gold.edge;
      ctx.beginPath();
      for (let n = 0; n < 12; n++) { const a = (n / 12) * TAU; oval(ctx, Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82 + r * 0.1, r * 0.4, r * 0.2, a); }
      ctx.fill();
      ctx.fillStyle = pal.power.sun;
      ctx.beginPath();
      for (let n = 0; n < 12; n++) { const a = (n / 12) * TAU; oval(ctx, Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82, r * 0.4, r * 0.2, a); }
      ctx.fill();
      disc(ctx, 0, 0, r * 0.56, pal.sunCore, pal.gold.edge, 0);
      ctx.fillStyle = pal.gold.edge;
      ctx.beginPath();
      for (let n = 0; n < 6; n++) { const a = (n / 6) * TAU; oval(ctx, Math.cos(a) * r * 0.28, Math.sin(a) * r * 0.28, r * 0.07, r * 0.07); }
      ctx.fill();
    } else if (kind === 'feather') {
      this.quill(ctx, r * 2.5);
    } else {
      // the scarecrow: a sack for a head, a straw hat, a carrot for a nose
      disc(ctx, 0, 0, r * 0.86, pal.sack.face, pal.sack.edge, Math.max(1, r * 0.12));
      ctx.fillStyle = pal.eye;
      ctx.beginPath(); oval(ctx, -r * 0.3, -r * 0.08, r * 0.1, r * 0.1); oval(ctx, r * 0.3, -r * 0.08, r * 0.1, r * 0.1); ctx.fill();
      ctx.strokeStyle = pal.eye;
      ctx.lineWidth = Math.max(1.5, r * 0.07);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, r * 0.14, r * 0.36, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke();
      ctx.fillStyle = pal.carrot.face;
      ctx.beginPath(); ctx.moveTo(-r * 0.08, r * 0.02); ctx.lineTo(r * 0.3, r * 0.12); ctx.lineTo(-r * 0.08, r * 0.22); ctx.closePath(); ctx.fill();
      this.hat(ctx, r * 1.05, -r * 0.92);
    }
    ctx.restore();
  }

  /** A cooking pot upside down on a head whose top is at `top`. */
  private potHat(ctx: CanvasRenderingContext2D, R: number, top: number): void {
    const { pot } = this.pal;
    ctx.fillStyle = pot.edge;
    ctx.beginPath(); ctx.roundRect(-R * 0.84, top + R * 0.16, R * 1.68, R * 0.2, R * 0.1); ctx.fill();
    ctx.beginPath(); oval(ctx, 0, top - R * 0.42, R * 0.13, R * 0.1); oval(ctx, -R * 0.78, top - R * 0.06, R * 0.14, R * 0.09); oval(ctx, R * 0.78, top - R * 0.06, R * 0.14, R * 0.09); ctx.fill();
    ctx.fillStyle = pot.face;
    ctx.beginPath(); ctx.roundRect(-R * 0.7, top - R * 0.36, R * 1.4, R * 0.6, [R * 0.3, R * 0.3, 0, 0]); ctx.fill();
    ctx.fillStyle = pot.light;
    ctx.beginPath(); ctx.roundRect(-R * 0.5, top - R * 0.24, R * 0.4, R * 0.1, R * 0.05); ctx.fill();
  }

  /** A straw hat about (0, `top`), `R` the head's half-width. */
  private hat(ctx: CanvasRenderingContext2D, R: number, top: number): void {
    const { straw, scarf } = this.pal;
    ctx.fillStyle = straw.edge;
    ctx.beginPath(); oval(ctx, 0, top + R * 0.34, R * 1.12, R * 0.26); ctx.fill();
    ctx.fillStyle = straw.face;
    ctx.beginPath(); oval(ctx, 0, top + R * 0.27, R * 1.12, R * 0.26); ctx.fill();
    ctx.beginPath(); ctx.roundRect(-R * 0.56, top - R * 0.3, R * 1.12, R * 0.62, [R * 0.3, R * 0.3, 0, 0]); ctx.fill();
    ctx.fillStyle = scarf;
    ctx.fillRect(-R * 0.56, top + R * 0.12, R * 1.12, R * 0.15);
  }

  /**
   * A mole: a round brown body, a pale muzzle, a pink nose, two tiny eyes and two teeth, its paws on the mound's edge.
   * Its kind shows in what it wears (a pot, a red scarf, a nightcap) or in its colour (the quick one paler, the golden
   * one gold); the child's look (a hat, flowers, sunglasses) goes on where the kind leaves room.
   */
  private mole(ctx: CanvasRenderingContext2D, h: Hole, i: number, R: number, k: number, now: number): void {
    const { pal } = this;
    const body: Tone = h.kind === 'gold' ? pal.gold : h.kind === 'quick' ? pal.quick : pal.mole;
    const H = R * 1.95;
    const top = -k * H;
    const glad = h.phase === 'down' && h.how === 'tickled';
    const asleep = h.kind === 'sleepy' && !glad;

    ctx.fillStyle = body.face;
    ctx.beginPath(); ctx.roundRect(-R, top, R * 2, H + R * 1.4, R); ctx.fill();
    ctx.fillStyle = h.kind === 'gold' ? body.light : pal.belly;
    ctx.beginPath(); oval(ctx, 0, top + R * 1.04, R * 0.5, R * 0.36); ctx.fill();

    // rosy cheeks, more so as it laughs, and a tuft of hair where nothing is worn
    ctx.fillStyle = pal.nose;
    ctx.globalAlpha = glad ? 0.55 : 0.28;
    ctx.beginPath(); oval(ctx, -R * 0.68, top + R * 0.92, R * 0.15, R * 0.1); oval(ctx, R * 0.68, top + R * 0.92, R * 0.15, R * 0.1); ctx.fill();
    ctx.globalAlpha = 1;
    if (this.look !== 'hat' && this.look !== 'crown' && !h.march && h.kind !== 'sleepy' && !(h.kind === 'helmet' && h.hp > 1)) {
      ctx.strokeStyle = body.edge;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(1.5, R * 0.07);
      const w = this.reducedMotion ? 0 : Math.sin(now / 330 + i) * R * 0.05;
      ctx.beginPath();
      for (let n = -1; n <= 1; n++) { ctx.moveTo(n * R * 0.1, top + R * 0.1); ctx.quadraticCurveTo(n * R * 0.14, top - R * 0.08, n * R * 0.24 + w, top - R * (n ? 0.12 : 0.2)); }
      ctx.stroke();
    }

    // the quick one's red scarf
    if (h.kind === 'quick') {
      ctx.fillStyle = pal.scarf;
      ctx.fillRect(-R, top + R * 1.5, R * 2, R * 0.24);
      ctx.beginPath(); ctx.moveTo(R * 0.5, top + R * 1.62); ctx.lineTo(R * 0.98, top + R * 1.78); ctx.lineTo(R * 0.62, top + R * 2.02); ctx.closePath(); ctx.fill();
    }

    // the eyes: dots; shut arcs when asleep, glad arcs when tickled; behind sunglasses when the look says so
    const ey = top + R * 0.62;
    const pot = h.kind === 'helmet' && h.hp > 1;
    if (this.look === 'shades' && !asleep) {
      ctx.fillStyle = pal.shades;
      ctx.beginPath();
      ctx.roundRect(-R * 0.68, ey - R * 0.18, R * 0.58, R * 0.36, R * 0.12);
      ctx.roundRect(R * 0.1, ey - R * 0.18, R * 0.58, R * 0.36, R * 0.12);
      ctx.rect(-R * 0.14, ey - R * 0.1, R * 0.28, R * 0.08);
      ctx.fill();
    } else if (glad || asleep) {
      ctx.strokeStyle = pal.eye;
      ctx.lineWidth = Math.max(1.5, R * 0.08);
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (!glad) for (let sx = -1; sx <= 1; sx += 2) { ctx.moveTo(sx * R * 0.38 + R * 0.13, ey); ctx.arc(sx * R * 0.38, ey, R * 0.13, 0, Math.PI); }
      ctx.stroke();
      if (glad) gladEyes(ctx, pal.eye, ey, R * 0.38, R * 0.15, Math.max(1.5, R * 0.09));
    } else {
      const open = Math.max(0.15, 1 - blinkAt(now, i * 0.9));
      // (it looks to one side and the other for whoever may be near)
      const ex = this.reducedMotion ? 0 : clamp(Math.sin(now / 420 + i * 1.7) * 2.2, -1, 1) * R * 0.045;
      ctx.fillStyle = pal.eye;
      ctx.beginPath(); oval(ctx, -R * 0.38 + ex, ey, R * 0.1, R * 0.1 * open); oval(ctx, R * 0.38 + ex, ey, R * 0.1, R * 0.1 * open); ctx.fill();
      if (open > 0.6) {
        ctx.fillStyle = pal.tooth;
        ctx.beginPath(); oval(ctx, -R * 0.35 + ex, ey - R * 0.035, R * 0.035, R * 0.035); oval(ctx, R * 0.41 + ex, ey - R * 0.035, R * 0.035, R * 0.035); ctx.fill();
      }
    }

    // the two teeth under the pink nose, or a mouth wide open with laughing
    if (glad) laughingMouth(ctx, pal, 0, top + R * 1.02, R * 0.36, this.reducedMotion ? 0.6 : 0.5 + 0.5 * Math.sin(now / 80 + i));
    else {
      ctx.fillStyle = pal.tooth;
      ctx.beginPath(); ctx.roundRect(-R * 0.15, top + R * 1.02, R * 0.3, R * 0.24, R * 0.06); ctx.fill();
      ctx.fillStyle = h.kind === 'gold' ? body.light : pal.belly;
      ctx.fillRect(-R * 0.014, top + R * 1.06, R * 0.028, R * 0.3);
    }
    ctx.fillStyle = pal.nose;
    ctx.beginPath(); oval(ctx, 0, top + R * 0.92, R * 0.22, R * 0.16); ctx.fill();

    // what it wears on its head
    if (pot) {
      this.potHat(ctx, R, top);
    } else if (h.kind === 'sleepy') {
      const { cap } = pal;
      ctx.fillStyle = cap.face;
      ctx.beginPath();
      ctx.moveTo(-R * 0.72, top + R * 0.3);
      ctx.quadraticCurveTo(-R * 0.3, top - R * 0.62, R * 0.86, top - R * 0.16);
      ctx.quadraticCurveTo(R * 0.5, top + R * 0.04, R * 0.72, top + R * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = cap.edge;
      ctx.beginPath(); ctx.roundRect(-R * 0.78, top + R * 0.2, R * 1.56, R * 0.2, R * 0.1); ctx.fill();
      ctx.fillStyle = pal.tooth;
      ctx.beginPath(); oval(ctx, R * 0.9, top - R * 0.14, R * 0.17, R * 0.17); ctx.fill();
    } else if (h.march) {
      // the parade's paper hat, each in its own colour
      ctx.fillStyle = pal.petals[(i * 2) % pal.petals.length]!;
      ctx.beginPath(); ctx.moveTo(-R * 0.5, top + R * 0.2); ctx.quadraticCurveTo(0, top + R * 0.36, R * 0.5, top + R * 0.2); ctx.lineTo(0, top - R * 0.86); ctx.closePath(); ctx.fill();
      ctx.fillStyle = i % 5 === 3 ? pal.scarf : pal.white;
      ctx.beginPath(); oval(ctx, 0, top - R * 0.86, R * 0.15, R * 0.15); oval(ctx, -R * 0.16, top + R * 0.08, R * 0.08, R * 0.08); oval(ctx, R * 0.18, top - R * 0.04, R * 0.08, R * 0.08); oval(ctx, -R * 0.03, top - R * 0.34, R * 0.08, R * 0.08); ctx.fill();
    } else if (this.look === 'hat') {
      this.hat(ctx, R * 0.9, top - R * 0.08);
    } else if (this.look === 'crown') {
      for (let n = 0; n < 5; n++) {
        const fx = (n - 2) * R * 0.36;
        const fy = top + R * 0.12 + Math.abs(n - 2) * R * 0.1;
        ctx.fillStyle = pal.petals[n % pal.petals.length]!;
        ctx.beginPath();
        for (let p = 0; p < 5; p++) { const a = (p / 5) * TAU - Math.PI / 2; oval(ctx, fx + Math.cos(a) * R * 0.11, fy + Math.sin(a) * R * 0.11, R * 0.09, R * 0.09); }
        ctx.fill();
        ctx.fillStyle = n % 5 === 3 ? pal.nose : pal.gold.face;
        ctx.beginPath(); oval(ctx, fx, fy, R * 0.07, R * 0.07); ctx.fill();
      }
    }

    // the golden one glints
    if (h.kind === 'gold') {
      const tw = this.reducedMotion ? 0.8 : 0.6 + 0.4 * Math.sin(now / 180 + i);
      ctx.fillStyle = pal.white;
      ctx.beginPath();
      starPath(ctx, R * 0.62, top + R * 0.24, R * 0.2 * tw, now / 900);
      starPath(ctx, -R * 0.7, top + R * 1.3, R * 0.14 * (1.4 - tw), -now / 900);
      ctx.fill();
    }

    // its paws on the mound's edge, once it is well out; a mole that got away holds its carrot
    if (k > 0.6) {
      ctx.fillStyle = pal.paw;
      ctx.beginPath(); oval(ctx, -R * 0.82, -R * 0.04, R * 0.26, R * 0.17, -0.3); oval(ctx, R * 0.82, -R * 0.04, R * 0.26, R * 0.17, 0.3); ctx.fill();
    }
    if (h.march === 2 && !glad) this.carrot(ctx, R * 0.62, top + R * 1.62, R * 0.85, 1, 0.4);
    if (h.phase === 'down' && h.how === 'took' && (this.reducedMotion || now - this.take.at >= TAKE_MS)) this.carrot(ctx, R * 0.62, top + R * 1.5, R * 0.62, 1, 0.5);
  }

  /* ---------------- the carrots ---------------- */

  /** A carrot standing in the soil at (x, y): its leaves and its shoulder, `up` (0 to 1) of it out; the rest is under the soil. */
  private carrot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, up: number, lean: number): void {
    const { carrot, leaf } = this.pal;
    ctx.save();
    if (up < 1) {
      // it goes down into its hole and comes up out of it: nothing of it shows below the hole's front edge
      ctx.beginPath();
      ctx.rect(x - r * 2, y - r * 4, r * 4, r * 4.1);
      ctx.ellipse(x, y + r * 0.1, r * 0.56, r * 0.2, 0, 0, Math.PI);
      ctx.clip();
    }
    ctx.translate(x, y + (1 - up) * r * 1.75);
    ctx.rotate(lean);
    ctx.fillStyle = leaf.edge;
    ctx.beginPath(); oval(ctx, -r * 0.3, -r * 0.62, r * 0.5, r * 0.2, -2.1); oval(ctx, r * 0.3, -r * 0.62, r * 0.5, r * 0.2, -1.04); ctx.fill();
    ctx.fillStyle = leaf.face;
    ctx.beginPath(); oval(ctx, 0, -r * 0.78, r * 0.56, r * 0.22, -Math.PI / 2); ctx.fill();
    ctx.fillStyle = carrot.edge;
    ctx.beginPath(); ctx.roundRect(-r * 0.4, -r * 0.34, r * 0.8, r * 0.62, [r * 0.34, r * 0.34, r * 0.12, r * 0.12]); ctx.fill();
    ctx.fillStyle = carrot.face;
    ctx.beginPath(); ctx.roundRect(-r * 0.4, -r * 0.4, r * 0.8, r * 0.56, [r * 0.34, r * 0.34, r * 0.12, r * 0.12]); ctx.fill();
    ctx.fillStyle = carrot.light;
    ctx.beginPath(); ctx.roundRect(-r * 0.22, -r * 0.3, r * 0.26, r * 0.08, r * 0.04); ctx.fill();
    ctx.restore();
  }

  /** The carrots along the bottom: the garden's own count. One taken sinks into the soil; one grown back pops out. */
  private carrots(ctx: CanvasRenderingContext2D, s: GameState, now: number, dt: number): void {
    const { pal, stripH } = this;
    const n = Math.min(MAX_CARROTS, s.cfg.carrots);
    const r = Math.min(stripH * 0.42, this.carrotGap(n) / 2.1);
    const y = this.stripY + stripH * 0.66;
    // the shop's fence stands between the burrows and the carrots while it holds
    if (s.fence > 0) {
      const from = this.carrotX(0, n) - r * 1.3;
      const to = this.carrotX(n - 1, n) + r * 1.3;
      const pw = r * 0.36;
      // (a mole that ran into it sets it rocking)
      const rock = (now - this.fenceAt) / 420;
      ctx.save();
      if (rock < 1 && !this.reducedMotion) { ctx.translate(Math.sin(rock * Math.PI * 5) * (1 - rock) * r * 0.16, -Math.sin(rock * Math.PI) * r * 0.12); }
      ctx.fillStyle = pal.fence.edge;
      for (let k = 0; k < s.fence; k++) ctx.fillRect(from, y - r * (1.5 - k * 0.42), to - from, r * 0.14);
      for (let x = from; x <= to + 0.5; x += (to - from) / Math.max(2, Math.round((to - from) / (pw * 2.6)))) {
        slab(ctx, x - pw / 2, y - r * 1.8, pw, r * 1.1, pw * 0.4, pal.fence.face, pal.fence.edge, 2);
      }
      ctx.restore();
    }
    for (let i = 0; i < n; i++) {
      const want = i < s.carrots ? 1 : 0;
      const up = this.reducedMotion ? want : this.carrotUp[i]! + (want - this.carrotUp[i]!) * Math.min(1, dt * 9);
      this.carrotUp[i] = Math.abs(want - up) < 0.01 ? want : up;
      const x = this.carrotX(i, n);
      ctx.fillStyle = pal.hole;
      ctx.beginPath(); oval(ctx, x, y + r * 0.2, r * 0.56, r * 0.2); ctx.fill();
      // one after another they hop for joy; the one just grown jumps up out of the soil
      const beat = (now - this.danceAt - i * 70) / 360;
      const grew = i === s.carrots - 1 ? (now - this.grownAt - 160) / 380 : -1;
      const leap = this.reducedMotion ? 0 : beat > 0 && beat < 1 ? Math.sin(beat * Math.PI) * 0.4 : grew > 0 && grew < 1 ? Math.sin(grew * Math.PI) * 0.6 : 0;
      if (up > 0.03) this.carrot(ctx, x, y + r * (0.1 - leap), r, up, this.reducedMotion ? 0 : Math.sin(now / 700 + i * 1.3) * 0.06 + leap * Math.sin(now / 60) * 0.12);
    }
  }
}
