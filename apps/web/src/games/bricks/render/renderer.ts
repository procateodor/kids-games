import { Dice, Particles, ScorePops, Shake, Surface, TAU, clamp, clamp01, disc, easeOutBack, easeOutCubic, lerp, noise, slab, starPath } from '../../kit/canvas';
import { blinkAt, drawFriend, newFace, type FriendId } from '../../kit/cast';
import type { Ghost } from '../../kit/duel';
import { FirstKeys } from '../../kit/firstKeys';
import { inPlace, placeOf, type Place } from '../../kit/place';
import type { Bleed } from '../../kit/run';
import type { StageRenderer } from '../../kit/session';
import { drawPowerToken } from '../../kit/token';
import { BALL_R, DANGER_ROW, FIELD, GRID, MAX_BALLS, PADDLE, STEP_MS, bloomBall } from '../engine/game';
import type { Brick, GameEvent, GameState, PowerKind } from '../engine/types';
import type { LookId } from '../looks';
import { Air, footOf } from './air';
import { Dandelions, puff } from './dandelion';
import type { Palette, Tone } from './palette';

/** A box lower than this (CSS pixels) is a phone's on its side. */
const LOW = 420;
/** How long a ball stays flattened after a bounce, a broken block's halves fall, a new wall takes to come in and a wall lifted to go back up. */
const FLAT_MS = 110;
const SHARD_MS = 460;
const ENTER_MS = 560;
const LIFT_MS = 620;
/** The ball's tail: the places it was at, a frame apart. */
const TAIL = 16;
/** A timed power flickers for its last steps, so its end is no surprise. */
const ENDING = 110;

/** A half of a broken block, tumbling out of the wall: in blocks from the field's corner. */
interface Shard { on: boolean; x: number; y: number; vx: number; vy: number; turn: number; left: boolean; tone: Tone | null; born: number }
/** A ring that opens where something happened. */
interface Ring { on: boolean; x: number; y: number; r: number; color: string; born: number }
/** What the picture keeps of one ball: its heading (a change is a bounce), when and which way it last bounced, where it was, and where it was a frame ago (in blocks). */
interface Seen { dx: number; dy: number; flatAt: number; across: boolean; n: number; at: number; xs: Float32Array; ys: Float32Array; ox: number; oy: number }

/** The lowest row where a block hangs (-1: none does). */
function lowest(s: GameState): number {
  for (let i = s.bricks.length - 1; i >= 0; i--) if (s.bricks[i]) return Math.floor(i / GRID.cols);
  return -1;
}

/**
 * The Wall's picture: the field fitted into the board's box (10 blocks by 12), the sky on to the screen's edges, the
 * meadow under it and, where the screen is wide, two friends watching from the grass. Flat shapes on darker lips, as
 * everything in Poiana; nothing is made while drawing.
 */
export class BricksRenderer implements StageRenderer<Palette> {
  reducedMotion = false;
  private look: LookId = 'plank';
  /** A block's width in pixels, and the field's top left corner in the box. */
  unit = 32;
  /**
   * A block's width: the unit, or up to half as much again on a phone held on its side (D-204), where a field drawn to
   * scale is a narrow strip. A field drawn wider plays the same: its sides, its blocks and the paddle all stand square
   * to the stretch, so the ball bounces off them as the engine says.
   */
  unitX = 32;
  private x0 = 0;
  private y0 = 0;
  /** The room under the field, to the screen's bottom. */
  private below = 0;
  private readonly surface: Surface;
  private font = 'system-ui, sans-serif';
  private readonly sparks = new Particles(120);
  private readonly shards: Shard[] = Array.from({ length: 24 }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, turn: 0, left: false, tone: null, born: 0 }));
  private readonly rings: Ring[] = Array.from({ length: 10 }, () => ({ on: false, x: 0, y: 0, r: 1, color: '', born: 0 }));
  private readonly balls6: Seen[] = Array.from({ length: MAX_BALLS }, () => ({ dx: 0, dy: 0, flatAt: -1e9, across: false, n: 0, at: 0, xs: new Float32Array(TAIL), ys: new Float32Array(TAIL), ox: -99, oy: -99 }));
  private readonly dice = new Dice(5);
  /** Whose paddle it is, where two play at once: a band at each end of it in the child's colour. */
  band: { face: string; edge: string } | null = null;
  /** What floats between the wall and the paddle; the ball meets it on its way (air.ts). */
  private readonly air = new Air();
  /** The dandelions on the paddle, and their seeds (D-284). */
  private readonly dandelions = new Dandelions();
  /** How the dandelion is let go, shown by it when it is ready: a finger that taps the paddle ('tap'), or the key or button to press; '' when the child knows. */
  private how = '';
  private readonly pointer = new FirstKeys(true);
  showHow(how: string): void { this.how = how; }
  /** The foot of the wall as last drawn (when the last block is gone, the air is as it was). */
  private foot: number = GRID.top;
  /** For its sound: the ball met one, and which of them it was. */
  onAir: ((place: Place, i: number) => void) | null = null;
  private readonly pops = new ScorePops(6);
  private readonly shake = new Shake();
  private lastDraw = 0;
  /** When the paddle was last hit (it dips), when the friends last cheered or gasped, when the net last caught. */
  private dipAt = -1e9;
  private cheerAt = -1e9;
  private gaspAt = -1e9;
  private netAt = -1e9;
  private wonAt = -1e9;
  /** Where on the paddle it was hit (-1 to 1): it tips that way. */
  private tip = 0;
  /** The paddle's width as drawn, and how fast it changes: it springs to its real one. */
  private shownW = 0;
  private wideV = 0;
  /** Where the net last caught, when it was hung, and whether it hangs. */
  private netX = 5;
  private netUp = -1e9;
  private hadNet = false;
  /** Where the last block was hit (the ones beside it are jolted), and the colour the ball's tail has taken from it. */
  private joltX = 0;
  private joltY = 0;
  private joltAt = -1e9;
  private tail: string | null = null;
  /** The ball is a comet, and when it last shed a spark. */
  private hot = false;
  private shedAt = 0;
  /** When a wall came in, when one was lifted and from how many rows further down, its lowest row as last drawn. */
  private enterAt = 0;
  private liftAt = -1e9;
  private liftRows = 0;
  private lowRow = -1;
  /** When the ball on the paddle was put there, and where the last one was seen. */
  private readyAt = -1e9;
  private wasStuck = false;
  private lastX = 5;
  /** The ball that got away: it hops once on the grass and is gone. */
  private fellAt = -1e9;
  private fellX = 5;
  /** When each falling thing was first seen, by its number: it pops out of its block. */
  private readonly dropId = new Int32Array(16);
  private readonly dropAt = new Float64Array(16);
  private party = 0;
  private readonly faceL = newFace();
  private readonly faceR = newFace();

  /** The theme's palette, and the place the run is in: `pal` is the one in the light of the other (D-205). */
  private base: Palette;
  /** What never moves, painted once for its size, place and theme: the meadow with the field in its arch, and the arch once more by itself, to lay over the clouds. Null where there is no second canvas to paint on. */
  private stale = true;
  private meadow: HTMLCanvasElement | null = null;
  private field: HTMLCanvasElement | null = null;
  /** The field's picture lies on whole pixels of the screen: from this one (a picture stamped between pixels is filtered, four times the work). */
  private fieldPx = 0;
  private fieldPy = 0;
  private place: Place = 1;

  constructor(canvas: HTMLCanvasElement, private pal: Palette) {
    this.base = pal;
    this.surface = new Surface(canvas);
    this.air.onMet = (x, y, i, dx, dy) => this.met(x, y, i, dx, dy);
  }

  /** The paddle the child plays with (looks.ts). */
  setLook(look: LookId): void { this.look = look; }

  setPalette(pal: Palette, font: string): void { this.base = pal; this.pal = inPlace(pal, this.place); this.font = font; this.stale = true; }

  resize(width: number, height: number, dpr: number, bleed?: Bleed): void {
    const sf = this.surface;
    sf.resize(width, height, dpr, bleed);
    this.stale = true;
    this.unit = Math.max(8, Math.min(sf.w / (FIELD.w + 0.5), sf.h / (FIELD.h + 0.3)));
    const u = this.unit;
    const ux = this.unitX = u * (sf.h < LOW ? clamp((sf.w * 0.8) / (FIELD.w * u), 1, 1.5) : 1);
    this.x0 = (sf.w - FIELD.w * ux) / 2;
    // on a tall screen the field stands in the upper part and the meadow under it is the thumb's: a finger slides
    // there without hiding the paddle, and the friends watch from the grass
    const spare = sf.h - FIELD.h * u;
    this.y0 = Math.max(0, spare > u * 3 ? Math.min(spare * 0.22, u * 2) : spare / 2);
    this.below = sf.bottom - (this.y0 + FIELD.h * u);
  }

  /** A place across the box (CSS pixels from its left) in blocks from the field's left. */
  fieldX(px: number): number { return (px - this.x0) / this.unitX; }

  /** A new run: nothing of the last one stays on the picture. */
  reset(): void {
    this.sparks.clear();
    this.pops.clear();
    this.shake.clear();
    this.dipAt = this.cheerAt = this.gaspAt = this.netAt = this.wonAt = this.netUp = this.joltAt = this.liftAt = this.readyAt = this.fellAt = -1e9;
    for (const g of this.shards) g.on = false;
    for (const g of this.rings) g.on = false;
    for (const b of this.balls6) { b.n = 0; b.flatAt = -1e9; b.ox = -99; }
    this.air.reset();
    this.dandelions.reset();
    this.dropId.fill(0);
    this.tail = null;
    this.hadNet = this.wasStuck = this.hot = false;
    this.shownW = this.wideV = 0;
    this.enterAt = 0;
    this.lowRow = -1;
  }

  private ring(x: number, y: number, r: number, color: string, now: number): void {
    let g = this.rings[0]!;
    for (const o of this.rings) { if (!o.on) { g = o; break; } if (o.born < g.born) g = o; }
    g.on = true; g.x = x; g.y = y; g.r = r; g.color = color; g.born = now;
  }

  /** The two halves of a block that broke. */
  private split(x: number, y: number, tone: Tone, now: number): void {
    if (this.reducedMotion) return;
    for (let i = 0; i < 2; i++) {
      let g = this.shards[0]!;
      for (const o of this.shards) { if (!o.on) { g = o; break; } if (o.born < g.born) g = o; }
      const way = i ? 1 : -1;
      g.on = true; g.x = x + way * 0.23; g.y = y; g.left = i === 0; g.tone = tone; g.born = now;
      g.vx = way * (0.9 + this.dice.next() * 1.3); g.vy = -2.4 - this.dice.next() * 1.4; g.turn = way * (2 + this.dice.next() * 4);
    }
  }

  /** What a step reported, as sparks, numbers and a shake. */
  onEvents(events: readonly GameEvent[], now: number): void {
    const { unit: u, unitX: ux, x0, y0, pal } = this;
    for (const e of events) {
      this.dandelions.onEvent(e, now);
      if (e.type === 'brick') {
        const x = x0 + e.x * ux;
        const y = y0 + e.y * u;
        this.joltX = e.x; this.joltY = e.y; this.joltAt = now;
        if (e.broke) {
          const t = e.kind === 'gold' ? pal.gold : e.kind === 'gift' ? pal.gift : pal.hues[e.hue]!;
          this.tail = t.face;
          this.split(e.x, e.y, t, now);
          this.sparks.burst(x, y, t.face, 5, u * 5, u * 0.09, { gravity: u * 22, life: 520, square: true });
          this.sparks.burst(x, y, t.light, 3, u * 4, u * 0.07, { gravity: u * 22, life: 420, square: true });
          // (the longer the run of blocks, the wider the ring that opens round the next)
          if (!e.seed) this.ring(e.x, e.y, 0.5 + Math.min(6, e.combo) * 0.12, e.combo >= 3 ? pal.gold.face : t.light, now);
          this.pops.add(x, y, e.points, e.combo >= 3 ? pal.gold.face : pal.inkText, now, e.combo >= 4, u * 1.6);
          if (e.combo >= 3) this.cheerAt = now;
          // (a comet does not turn back at a block: the wall feels it go through)
          if (this.hot) { this.shake.kick(u * 0.07); this.sparks.burst(x, y, pal.gold.light, 4, u * 6, u * 0.08, { life: 420 }); }
        } else {
          this.sparks.burst(x, y, e.kind === 'stone' ? pal.stone.light : pal.band, 3, u * 3, u * 0.06, { life: 260 });
        }
      } else if (e.type === 'paddle') {
        this.dipAt = now;
        this.tip = e.x;
        this.tail = null;
        this.sparks.burst(x0 + e.x * ux, y0 + e.y * u, pal.looks[this.look].light, 4, u * 3, u * 0.06, { angle: -Math.PI / 2, fan: 1, life: 260 });
      } else if (e.type === 'wall') {
        // a leaf or two is knocked off the vine it hit
        this.sparks.burst(x0 + e.x * ux, y0 + e.y * u, pal.vine.face, 3, u * 3, u * 0.07, { life: 460, gravity: u * 9, square: true });
      } else if (e.type === 'caught') {
        const x = x0 + e.x * ux;
        const y = y0 + e.y * u;
        this.sparks.burst(x, y, pal.power[e.kind].face, 10, u * 5, u * 0.1, { angle: -Math.PI / 2, fan: 1.3, life: 520 });
        if (e.points) this.pops.add(x, y - u * 0.4, e.points, pal.gold.face, now, true, u * 1.6);
        this.ring(e.x, e.y + PADDLE.h / 2, 1.5, pal.power[e.kind].face, now);
        this.cheerAt = now;
      } else if (e.type === 'guest') {
        if (!e.given) continue;
        this.ring(e.x, e.y, 1.1, pal.gold.face, now);
        this.sparks.burst(x0 + e.x * ux, y0 + e.y * u, pal.gold.face, 12, u * 5, u * 0.1, { gravity: u * 9, life: 640 });
        this.cheerAt = now;
      } else if (e.type === 'net') {
        this.netAt = now;
        this.netX = e.x;
        this.sparks.burst(x0 + e.x * ux, y0 + (FIELD.h - 0.12) * u, pal.net, 8, u * 4, u * 0.08, { angle: -Math.PI / 2, fan: 1.2 });
      } else if (e.type === 'dropped') {
        this.gaspAt = now;
        this.shake.kick(u * 0.2);
        this.fellAt = now;
        this.fellX = this.lastX;
        this.sparks.burst(x0 + this.lastX * ux, y0 + (FIELD.h + 0.1) * u, pal.tuft, 6, u * 4, u * 0.08, { angle: -Math.PI / 2, fan: 1, gravity: u * 14, life: 420 });
      } else if (e.type === 'sink') {
        if (e.danger) this.shake.kick(u * 0.12);
      } else if (e.type === 'lifted') {
        // balloons under the wall take it back up
        this.liftAt = now;
        this.liftRows = -1;
        this.cheerAt = now;
        this.shake.clear();
      } else if (e.type === 'won' || e.type === 'wave') {
        this.cheerAt = now;
        if (e.type === 'won') this.wonAt = now; else { this.enterAt = now; this.lowRow = -1; }
        // (a number of its own, not added to the last block's)
        if (e.type === 'wave') this.pops.add(x0 + (FIELD.w / 2) * ux, y0 + FIELD.h * 0.55 * u, e.bonus, pal.gold.face, now, true, 0);
        this.party = e.type === 'won' || e.feast ? 3 : 1;
        this.confetti();
      }
    }
  }

  /** The ball met something in the air: drops of the bubble, hairs of the seed, sparks of the firefly, thrown on the way it flies. */
  private met(x: number, y: number, i: number, dx: number, dy: number): void {
    const { unit: u, pal, place } = this;
    const px = this.x0 + x * this.unitX;
    const py = this.y0 + y * u;
    const way = Math.atan2(dy, dx);
    if (place === 1) this.sparks.burst(px, py, pal.hues[4]!.face, 6, u * 3.4, u * 0.055, { gravity: u * 10, life: 380 });
    else if (place === 2) this.sparks.burst(px, py, pal.fieldEdge, 4, u * 2.2, u * 0.05, { angle: way, fan: 0.9, life: 620, gravity: u * 1.5 });
    else this.sparks.burst(px, py, pal.gold.light, 5, u * 2.4, u * 0.06, { life: 560 });
    this.onAir?.(place, i);
  }

  private confetti(): void {
    const { unit: u, unitX: ux, x0, y0, pal } = this;
    this.party--;
    for (let i = 0; i < 6; i++) this.sparks.burst(x0 + (1 + i * 1.6) * ux, y0 + (3 + (this.party & 1) * 2) * u, pal.hues[i]!.face, 6, u * 7, u * 0.12, { gravity: u * 14, life: 900, square: true });
  }

  /** The record falls: a fountain of gold from each lower corner of the board. */
  record(now: number): void {
    const { unit: u, unitX: ux, x0, y0, pal } = this;
    this.cheerAt = now;
    for (const side of [-1, 1]) this.sparks.burst(side < 0 ? x0 + u * 0.4 : x0 + (FIELD.w - 0.4) * ux, y0 + FIELD.h * u, pal.gold.face, 16, u * 16, u * 0.12, { gravity: u * 14, angle: -Math.PI / 2 - side * 0.28, fan: 0.26, life: 1300, square: true });
  }

  /** `other`: the child who plays in the other half of the screen (kit/duel.ts): where their paddle is, and how wide. */
  draw(s: GameState, alpha: number, now: number, other?: Ghost | null): void {
    const place = placeOf(s.cfg);
    if (place !== this.place) { this.place = place; this.pal = inPlace(this.base, place); this.stale = true; }
    const { surface: sf, pal } = this;
    const ctx = sf.begin();
    const u = this.unit;
    const dt = Math.min(0.05, Math.max(0, (now - this.lastDraw) / 1000));
    this.lastDraw = now;
    this.sparks.reduced = this.reducedMotion;
    this.shake.reduced = this.reducedMotion;
    this.shake.step(dt);

    if (!this.enterAt) this.enterAt = now;
    if (this.party > 0 && now - this.cheerAt > (3 - this.party) * 260) this.confetti();

    this.backdrop(ctx, s, now);

    ctx.save();
    ctx.translate(this.x0 + this.shake.x, this.y0 + this.shake.y);

    if (s.status === 'won') this.rainbow(ctx, now);

    // the line the wall must not reach (once the run is won it warns of nothing, and lay across the rainbow)
    if (s.cfg.sinkSec > 0 && s.status !== 'won') {
      const y = (GRID.top + DANGER_ROW * GRID.bh) * u;
      ctx.strokeStyle = pal.danger;
      ctx.globalAlpha = 0.45 + (this.reducedMotion ? 0 : 0.2 * Math.sin(now / 260));
      ctx.lineWidth = Math.max(2, u * 0.06);
      ctx.setLineDash([u * 0.3, u * 0.24]);
      ctx.beginPath(); ctx.moveTo(u * 0.3, y); ctx.lineTo(FIELD.w * this.unitX - u * 0.3, y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    if (other) this.drawOther(ctx, other);
    const low = lowest(s);
    if (low >= 0) this.foot = footOf(low);
    this.air.step(place, this.foot, now, dt, this.reducedMotion);
    this.air.draw(ctx, place, pal, u, this.unitX, now, this.reducedMotion);
    this.wall(ctx, s, now);
    this.dandelions.reach(ctx, pal, s, u, this.unitX, dt, this.reducedMotion);
    this.net(ctx, s, now);
    this.magpie(ctx, s, alpha, now);
    this.drops(ctx, s, alpha, now);
    this.paddle(ctx, s, alpha, now, dt);
    this.balls(ctx, s, alpha, now);
    const b = bloomBall(s);
    this.dandelions.air(ctx, pal, s, b ? lerp(b.px, b.x, alpha) : 5, b ? lerp(b.py, b.y, alpha) : 5, u, this.unitX, now, this.reducedMotion);
    if (this.how && this.dandelions.ready && s.status === 'playing') this.showsHow(ctx, s, alpha, now);
    this.away(ctx, now);
    this.broken(ctx, now, dt);
    ctx.restore();

    this.sparks.draw(ctx, dt);
    this.pops.draw(ctx, now, clamp(u * 0.5, 13, 26), this.font, pal.field, this.reducedMotion, this.x0, this.x0 + FIELD.w * this.unitX);
  }

  /* ---------------- the sky, the meadow and the friends ---------------- */

  private backdrop(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    const { surface: sf, unit: u } = this;
    const room = this.x0 - sf.left;
    if (this.stale) this.paint(room);
    if (this.meadow) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(this.meadow, 0, 0);
      ctx.restore();
    } else { this.behind(ctx, room); this.inField(ctx, () => this.floor(ctx)); }
    // the clouds pass behind the field: only round it, and then its arch again over them
    const w = FIELD.w * this.unitX;
    ctx.save();
    ctx.beginPath();
    ctx.rect(sf.left, sf.top, sf.fullW, this.y0 - sf.top);
    ctx.rect(sf.left, this.y0, room, FIELD.h * u);
    ctx.rect(this.x0 + w, this.y0, sf.right - this.x0 - w, FIELD.h * u);
    ctx.clip();
    this.clouds(ctx, room, now);
    ctx.restore();
    if (this.field) {
      const f = this.field;
      const side = Math.ceil(u * sf.dpr);
      const strip = (x: number, y: number, sw: number, sh: number) => { if (sw > 0 && sh > 0) ctx.drawImage(f, x, y, sw, sh, this.fieldPx + x, this.fieldPy + y, sw, sh); };
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      strip(0, 0, f.width, side);
      strip(0, side, side, f.height - side);
      strip(f.width - side, side, side, f.height - side);
      ctx.restore();
    }

    // two friends on the grass: beside the field where the screen is wide, under it where the screen is tall
    const under = this.below > u * 3.2;
    if (room < u * 2.6 && !under) return;
    const ball = s.balls[0];
    // (a friend and its ears are three sizes tall: under the field they keep clear of it)
    const size = under ? Math.min(u * 1.1, this.below * 0.2) : Math.min(u * 1.25, room * 0.3);
    const feet = under ? this.y0 + FIELD.h * u + size * 3.45 : this.y0 + FIELD.h * u - u * 0.15;
    const won = s.status === 'won';
    const gasp = now - this.gaspAt < (s.status === 'lost' ? 700 : 1100);
    // they hold their breath while the only ball comes down wide of the paddle
    const wide = s.balls.length === 1 && !ball!.stuck && ball!.dy > 0 && ball!.y > 8.4 && s.net <= 0 && Math.abs(ball!.x - s.paddle.x) > s.paddle.w / 2 + 0.6;
    const friend = (who: FriendId, x: number, face: typeof this.faceL, offset: number) => {
      // (the one hops a moment after the other; after a wall is down they go on hopping)
      const cheer = won ? 1 - (((now - this.wonAt + offset * 110) / 520) % 1) : clamp01(1 - (now - this.cheerAt - offset * 60) / 900);
      face.blink = blinkAt(now, offset);
      face.mood = won ? 1 : gasp || wide ? 2 : cheer > 0 ? 1 : 0.3;
      face.lookX = ball ? clamp((this.x0 + ball.x * this.unitX - x) / (u * 6), -1, 1) : 0;
      face.lookY = ball ? clamp((this.y0 + ball.y * u - (feet - size)) / (u * 6), -1, 1) : 0;
      const hop = this.reducedMotion || cheer >= 1 ? 0 : won ? Math.sin(cheer * Math.PI) : Math.abs(Math.sin(cheer * Math.PI * 2)) * cheer;
      // (flat before a hop and as it lands, long in the air; the breath held is a small crouch)
      face.stretch = this.reducedMotion ? 1 : cheer > 0 && cheer < 1 ? 0.9 + hop * 0.22 : wide ? 0.93 : 1;
      drawFriend(ctx, who, x, feet - size - hop * size * 0.5, size, face, this.reducedMotion ? 0 : now);
    };
    if (under) {
      const frogX = this.x0 + FIELD.w * this.unitX * 0.8;
      // the frog is as green as the grass: he sits before his pond
      this.pond(ctx, frogX, feet - size * 0.75, size * 1.75, size * 1.3);
      friend('tup', this.x0 + FIELD.w * this.unitX * 0.17, this.faceL, 0);
      friend('oac', frogX, this.faceR, 1.7);
    } else {
      friend('tup', this.x0 - room * 0.5, this.faceL, 0);
      friend('oac', this.x0 + FIELD.w * this.unitX + room * 0.5, this.faceR, 1.7);
    }
  }

  /** Draws in the field's own corner. */
  private inField(ctx: CanvasRenderingContext2D, draw: () => void): void {
    ctx.save();
    ctx.translate(this.x0, this.y0);
    draw();
    ctx.restore();
  }

  /** Paints the two pictures of what never moves. */
  private paint(room: number): void {
    this.stale = false;
    const { surface: sf, unit: u } = this;
    const sheet = (w: number, h: number, left: number, top: number, draw: (g: CanvasRenderingContext2D) => void) => {
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w * sf.dpr));
      c.height = Math.max(1, Math.round(h * sf.dpr));
      const g = c.getContext('2d');
      if (!g) return null;
      g.setTransform(sf.dpr, 0, 0, sf.dpr, left * sf.dpr, top * sf.dpr);
      draw(g);
      return c;
    };
    this.meadow = sheet(sf.fullW, sf.fullH, sf.bleed.left, sf.bleed.top, (g) => { this.behind(g, room); this.inField(g, () => this.floor(g)); });
    const x = (sf.bleed.left + this.x0) * sf.dpr;
    const y = (sf.bleed.top + this.y0) * sf.dpr;
    this.fieldPx = Math.floor(x - u * sf.dpr);
    this.fieldPy = Math.floor(y - u * sf.dpr);
    this.field = sheet(FIELD.w * this.unitX + u * 2 + 1, FIELD.h * u + u * 2 + 1, (x - this.fieldPx) / sf.dpr, (y - this.fieldPy) / sf.dpr, (g) => this.floor(g));
  }

  /** The meadow: sky, hills, then two rolling bands of grass along the screen's bottom, and the frog's pond where the friends stand under the field. */
  private behind(ctx: CanvasRenderingContext2D, room: number): void {
    const { surface: sf, pal, unit: u } = this;
    ctx.fillStyle = pal.sky;
    ctx.fillRect(sf.left, sf.top, sf.fullW, sf.fullH);
    const ground = this.y0 + FIELD.h * u - u * 0.9;
    this.sky(ctx, room);
    this.hills(ctx, ground);
    ctx.fillStyle = pal.grassDark;
    ctx.beginPath();
    ctx.moveTo(sf.left, sf.bottom);
    ctx.lineTo(sf.left, ground + u * 0.3);
    for (let x = sf.left; x <= sf.right + u; x += u) ctx.lineTo(x, ground + u * 0.3 - Math.sin((x - this.x0) / (u * 2.6)) * u * 0.28);
    ctx.lineTo(sf.right, sf.bottom);
    ctx.fill();
    ctx.fillStyle = pal.grass;
    ctx.beginPath();
    ctx.moveTo(sf.left, sf.bottom);
    ctx.lineTo(sf.left, ground + u * 0.75);
    for (let x = sf.left; x <= sf.right + u; x += u) ctx.lineTo(x, ground + u * 0.75 + Math.sin((x - this.x0) / (u * 3.4) + 1) * u * 0.2);
    ctx.lineTo(sf.right, sf.bottom);
    ctx.fill();
    this.flowers(ctx, ground + u * 1.35);
  }

  /** The sun (the moon and a few stars in the evening). */
  private sky(ctx: CanvasRenderingContext2D, room: number): void {
    const { surface: sf, pal, unit: u } = this;
    const wide = room > u * 2.6;
    const x = wide ? sf.right - room * 0.42 : sf.right - u * 1.7;
    const y = this.y0 + u * (wide ? 2.4 : -0.55);
    const r = u * (wide ? 0.95 : 0.8);
    ctx.fillStyle = pal.sunRim;
    ctx.beginPath(); ctx.arc(x, y, r * 1.35, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.sun;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    if (this.place === 3 || pal.dark) {
      ctx.beginPath();
      for (let i = 0; i < 26; i++) {
        const sx = sf.left + noise(i * 3 + 1) * sf.fullW;
        const sy = sf.top + noise(i * 3 + 2) * (this.y0 + FIELD.h * u * 0.55 - sf.top);
        starPath(ctx, sx, sy, u * (0.07 + noise(i * 3 + 3) * 0.09));
      }
      ctx.fillStyle = pal.sun;
      ctx.globalAlpha = pal.dark ? 0.5 : 0.9;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  /** The clouds, which drift behind the field. */
  private clouds(ctx: CanvasRenderingContext2D, room: number, now: number): void {
    const { surface: sf, pal, unit: u } = this;
    const wide = room > u * 2.6;
    ctx.fillStyle = pal.cloud;
    ctx.beginPath();
    const span = sf.fullW + u * 5;
    const n = Math.max(2, Math.round(span / (u * 7)));
    const drift = this.reducedMotion ? 0 : now * u * 0.00012;
    for (let i = 0; i < n; i++) {
      const cx = sf.left - u * 2.5 + ((((i + noise(i + 40) * 0.5) * span) / n + drift) % span);
      const cy = this.y0 + u * (wide ? 0.8 + noise(i + 60) * 5 : -0.4 - noise(i + 60) * 0.7);
      const k = u * (0.55 + noise(i + 80) * 0.3);
      ctx.moveTo(cx - k * 1.3, cy); ctx.arc(cx - k * 1.3, cy - k * 0.5, k * 0.5, Math.PI / 2, Math.PI * 1.5);
      ctx.arc(cx - k * 0.35, cy - k * 0.95, k * 0.78, Math.PI * 1.08, Math.PI * 1.9);
      ctx.arc(cx + k * 0.75, cy - k * 0.7, k * 0.62, Math.PI * 1.25, Math.PI * 2.1);
      ctx.arc(cx + k * 1.35, cy - k * 0.34, k * 0.34, Math.PI * 1.5, Math.PI / 2);
      ctx.closePath();
    }
    ctx.fill();
  }

  /** Two ranges of hills behind the grass, with round trees on the nearer one. */
  private hills(ctx: CanvasRenderingContext2D, ground: number): void {
    const { surface: sf, pal, unit: u } = this;
    const mid = this.x0 + (FIELD.w / 2) * this.unitX;
    const top = (x: number, near: boolean): number => (near
      ? ground - u * (0.35 + 0.55 * Math.sin((x - mid) / (u * 3.1) + 2.2))
      : ground - u * (1.35 + 0.85 * Math.sin((x - mid) / (u * 4.3) + 0.4)));
    for (const near of [false, true]) {
      if (near) {
        for (let i = -6; i <= 6; i++) {
          if (i === 0) continue;
          const x = mid + (i + (noise(i + 300) - 0.5) * 0.5) * u * 4.4;
          if (x < sf.left - u * 1.5 || x > sf.right + u * 1.5) continue;
          const k = u * (0.75 + noise(i + 320) * 0.35);
          const foot = top(x, true) + u * 0.2;
          ctx.fillStyle = pal.trunk;
          ctx.fillRect(x - k * 0.13, foot - k * 1.1, k * 0.26, k * 1.1);
          disc(ctx, x, foot - k * 1.7, k * 0.95, pal.tree.face, pal.tree.edge, k * 0.14, pal.tree.light);
        }
      }
      ctx.fillStyle = near ? pal.hillNear : pal.hill;
      ctx.beginPath();
      ctx.moveTo(sf.left, sf.bottom);
      for (let x = sf.left; x <= sf.right + u; x += u) ctx.lineTo(x, top(x, near));
      ctx.lineTo(sf.right + u, sf.bottom);
      ctx.fill();
    }
  }

  /** Tufts of grass and flowers on the meadow, where there is grass to see. */
  private flowers(ctx: CanvasRenderingContext2D, from: number): void {
    const { surface: sf, pal, unit: u } = this;
    const cell = u * 1.5;
    const rows = Math.min(5, Math.ceil((sf.bottom - from) / cell));
    const cols = Math.ceil(sf.fullW / cell) + 1;
    if (rows <= 0) return;
    ctx.fillStyle = pal.tuft;
    ctx.beginPath();
    for (let i = 0; i < rows * cols; i++) {
      if (noise(i + 500) > 0.34) continue;
      const x = sf.left + ((i % cols) + noise(i + 520)) * cell;
      const y = from + (Math.floor(i / cols) + 0.4 + noise(i + 540) * 0.5) * cell;
      const k = u * 0.2;
      ctx.moveTo(x - k, y); ctx.lineTo(x - k * 0.9, y - k * 0.9); ctx.lineTo(x - k * 0.35, y - k * 0.3); ctx.lineTo(x, y - k * 1.35); ctx.lineTo(x + k * 0.35, y - k * 0.3); ctx.lineTo(x + k * 0.9, y - k * 0.9); ctx.lineTo(x + k, y);
      ctx.closePath();
    }
    ctx.fill();
    for (let c = 0; c < 4; c++) {
      ctx.fillStyle = c < 3 ? pal.flowers[c]! : pal.heart;
      ctx.beginPath();
      for (let i = 0; i < rows * cols; i++) {
        const what = noise(i + 500);
        if (what < 0.7 || (c < 3 && i % 3 !== c)) continue;
        const x = sf.left + ((i % cols) + noise(i + 520)) * cell;
        const y = from + (Math.floor(i / cols) + 0.4 + noise(i + 540) * 0.5) * cell;
        const k = u * (0.075 + (what - 0.7) * 0.1);
        if (c === 3) { ctx.moveTo(x + k, y); ctx.arc(x, y, k, 0, TAU); continue; }
        for (let p = 0; p < 5; p++) {
          const px = x + Math.cos((p / 5) * TAU - Math.PI / 2) * k * 1.35;
          const py = y + Math.sin((p / 5) * TAU - Math.PI / 2) * k * 1.35;
          ctx.moveTo(px + k, py); ctx.arc(px, py, k, 0, TAU);
        }
      }
      ctx.fill();
    }
  }

  /** The frog's pond: water in a darker rim, two short waves and a lily pad. */
  private pond(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number): void {
    const { pal } = this;
    ctx.fillStyle = pal.waterRim;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.water;
    ctx.beginPath(); ctx.ellipse(x, y + ry * 0.07, rx * 0.95, ry * 0.92, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = pal.cloud;
    ctx.lineWidth = Math.max(1.5, ry * 0.05);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - rx * 0.84, y + ry * 0.1); ctx.lineTo(x - rx * 0.66, y + ry * 0.1);
    ctx.moveTo(x + rx * 0.66, y - ry * 0.25); ctx.lineTo(x + rx * 0.82, y - ry * 0.25);
    ctx.stroke();
    ctx.fillStyle = pal.tuft;
    ctx.beginPath(); ctx.moveTo(x + rx * 0.76, y + ry * 0.3); ctx.ellipse(x + rx * 0.76, y + ry * 0.3, rx * 0.14, ry * 0.1, 0, -0.5, TAU - 1.1); ctx.closePath(); ctx.fill();
  }

  /** The field: the chapter's sky seen through a garden arch (what the ball bounces off), its two posts in the grass and nothing between them below, where a ball can get away. */
  private floor(ctx: CanvasRenderingContext2D): void {
    const { pal, unit: u } = this;
    const w = FIELD.w * this.unitX;
    const h = FIELD.h * u;
    const round = u * 0.35;
    ctx.fillStyle = pal.field;
    ctx.beginPath(); ctx.roundRect(0, 0, w, h, [round, round, 0, 0]); ctx.fill();
    // pale hills a long way off along its foot
    ctx.save();
    ctx.beginPath(); ctx.roundRect(0, 0, w, h, [round, round, 0, 0]); ctx.clip();
    for (const near of [false, true]) {
      ctx.fillStyle = near ? pal.fieldNear : pal.fieldFar;
      ctx.beginPath(); ctx.moveTo(0, h);
      for (let k = 0; k <= 40; k++) { const t = k / 40; ctx.lineTo(t * w, h - u * (near ? 0.75 + 0.45 * Math.sin(t * 7.2 + 0.6) : 1.95 + 0.8 * Math.sin(t * 5.1 + 2.4) + 0.25 * Math.sin(t * 11))); }
      ctx.lineTo(w, h); ctx.fill();
    }
    ctx.restore();
    // below the wall: clouds in the morning, a big sun going down, a moon and stars
    ctx.fillStyle = pal.fieldLine;
    ctx.beginPath();
    if (this.place === 1) {
      for (const [cx, cy, k] of [[0.22, 0.6, 1], [0.74, 0.72, 1.25], [0.52, 0.5, 0.7]] as const) {
        const x = cx * w; const y = cy * h; const r = u * 0.5 * k;
        ctx.moveTo(x - r * 1.6, y); ctx.roundRect(x - r * 1.9, y - r * 0.7, r * 3.8, r * 1.1, r * 0.55);
        ctx.moveTo(x + r * 0.5, y - r * 0.7); ctx.arc(x - r * 0.4, y - r * 0.7, r * 0.9, 0, TAU);
        ctx.moveTo(x + r * 1.45, y - r * 0.5); ctx.arc(x + r * 0.75, y - r * 0.5, r * 0.7, 0, TAU);
      }
    } else if (this.place === 2) {
      ctx.arc(w / 2, h * 0.66, u * 1.35, 0, TAU);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        const c = Math.cos(a); const d = Math.sin(a);
        ctx.moveTo(w / 2 + c * u * 1.7 - d * u * 0.16, h * 0.66 + d * u * 1.7 + c * u * 0.16);
        ctx.lineTo(w / 2 + c * u * 2.25, h * 0.66 + d * u * 2.25);
        ctx.lineTo(w / 2 + c * u * 1.7 + d * u * 0.16, h * 0.66 + d * u * 1.7 - c * u * 0.16);
        ctx.closePath();
      }
    } else {
      const x = w * 0.5; const y = h * 0.62; const r = u * 1.35; const lean = -0.45;
      ctx.arc(x, y, r, lean + Math.PI / 3, lean + (Math.PI * 5) / 3);
      ctx.arc(x + Math.cos(lean) * r * 0.55, y + Math.sin(lean) * r * 0.55, r * 0.868, lean + 4.655, lean + 1.628, true);
      ctx.closePath();
      for (const [sx, sy, k] of [[0.16, 0.56, 0.22], [0.3, 0.76, 0.16], [0.76, 0.52, 0.18], [0.84, 0.72, 0.26], [0.62, 0.8, 0.14]] as const) starPath(ctx, sx * w, sy * h, u * k);
    }
    ctx.fill();
    this.arch(ctx, w, h);
  }

  /** The arch round the field: two wooden posts and a beam, all outside the line the ball keeps to, with a vine on them; grass at their feet. */
  private arch(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const { pal, unit: u } = this;
    const t = u * 0.2;
    const foot = h + u * 0.18;
    const frame = (dx: number, color: string, thick: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = thick;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-t / 2 + dx, foot); ctx.lineTo(-t / 2 + dx, u * 0.35); ctx.arcTo(-t / 2 + dx, -t / 2 + dx, u * 0.35, -t / 2 + dx, u * 0.4); ctx.lineTo(w - u * 0.35, -t / 2 + dx);
      ctx.arcTo(w + t / 2 - dx, -t / 2 + dx, w + t / 2 - dx, u * 0.35, u * 0.4); ctx.lineTo(w + t / 2 - dx, foot);
      ctx.stroke();
    };
    frame(0, pal.post.edge, t);
    frame(-t * 0.16, pal.post.face, t * 0.62);
    // the vine: pairs of leaves up the posts and along the beam, thicker in the corners, a flower here and there (none of it reaches into the field)
    const leaf = (x: number, y: number, k: number, turn: number) => { ctx.moveTo(x, y); ctx.ellipse(x + Math.cos(turn) * k * 0.6, y + Math.sin(turn) * k * 0.6, k * 0.62, k * 0.34, turn, 0, TAU); };
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass ? pal.vine.face : pal.vine.edge;
      ctx.beginPath();
      for (const side of [-1, 1]) {
        const x = side < 0 ? -t / 2 : w + t / 2;
        for (let i = 0; i < 15; i++) {
          if (noise(i * 11 + side * 5 + 610) < (i < 4 ? 0 : 0.35)) continue;
          const k = u * (0.2 - i * 0.004) * (0.8 + noise(i * 11 + side + 620) * 0.4);
          leaf(x + side * u * 0.02, u * 0.1 + i * u * 0.78 + pass * u * 0.2, k, side < 0 ? Math.PI + (pass ? 0.7 : -0.6) : pass ? -0.7 : 0.6);
        }
      }
      for (let i = 0; i < 22; i++) {
        const d = Math.abs(i - 10.5) / 10.5;
        if (noise(i * 7 + 640) > 0.3 + d * 0.8) continue;
        leaf(((i + 0.5) / 22) * w + pass * u * 0.16, -t * 0.7, u * (0.15 + d * 0.09), -Math.PI / 2 + (pass ? 0.7 : -0.7));
      }
      ctx.fill();
    }
    for (let i = 0; i < 9; i++) {
      const x = i < 3 ? w * (0.02 + i * 0.075) : i < 6 ? w * (0.98 - (i - 3) * 0.075) : i === 6 ? -t * 0.8 : w + t * 0.8;
      const y = i < 6 ? -t * (0.9 + noise(i + 660) * 0.8) : u * (i === 8 ? 5.3 : 2.6);
      const k = u * 0.075;
      ctx.fillStyle = pal.flowers[i % 3]!;
      ctx.beginPath();
      for (let p = 0; p < 5; p++) { const a = (p / 5) * TAU; const px = x + Math.cos(a) * k * 1.2; const py = y + Math.sin(a) * k * 1.2; ctx.moveTo(px + k, py); ctx.arc(px, py, k, 0, TAU); }
      ctx.fill();
      ctx.fillStyle = pal.heart;
      ctx.beginPath(); ctx.arc(x, y, k * 0.8, 0, TAU); ctx.fill();
    }
    // the grass it stands in
    ctx.fillStyle = pal.grass;
    ctx.beginPath();
    ctx.moveTo(-u * 0.25, foot + u * 0.1);
    for (let i = 0; i <= 34; i++) { const x = -u * 0.25 + (i / 34) * (w + u * 0.5); ctx.lineTo(x, h + u * 0.02); ctx.lineTo(x + u * 0.1, h - u * (0.08 + noise(i + 680) * 0.16)); ctx.lineTo(x + u * 0.2, h + u * 0.02); }
    ctx.lineTo(w + u * 0.25, foot + u * 0.1);
    ctx.fill();
  }

  /* ---------------- the wall ---------------- */

  private wall(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    const u = this.unit;
    const still = this.reducedMotion;
    // a row just come down slides the last of its way
    const slid = still ? 1 : clamp01(((s.step - s.sunkAt) * STEP_MS) / 260);
    let dy = (easeOutCubic(slid) - 1) * GRID.bh * u;
    const gap = Math.max(1, u * 0.045);
    const lip = Math.max(2, u * 0.09);
    const w = GRID.bw * this.unitX - gap * 2;
    const h = GRID.bh * u - gap * 2 - lip;
    const low = lowest(s);
    // a wall lifted goes up from where it hung, on balloons
    const up = (now - this.liftAt) / LIFT_MS;
    if (this.liftRows < 0) this.liftRows = Math.max(0, this.lowRow - low);
    if (up < 1 && !still) dy = this.liftRows * GRID.bh * u * (1 - easeOutCubic(up) * (1 - 0.12 * Math.sin(up * Math.PI)));
    this.lowRow = low;
    if (up < 1.25) this.balloons(ctx, (GRID.top + (low + 1) * GRID.bh) * u + dy, up, now);
    // it shivers a little just before it comes down a row
    const soon = !still && s.cfg.sinkSec > 0 && s.sinkIn < 40 && s.status === 'playing' ? Math.sin(now / 24) * u * 0.03 * (1 - s.sinkIn / 40) : 0;
    const entering = still ? 1e9 : now - this.enterAt;
    const jolt = still ? 0 : clamp01(1 - (now - this.joltAt) / 150);
    for (let i = 0; i < s.bricks.length; i++) {
      const b = s.bricks[i];
      if (!b) continue;
      const c = i % GRID.cols;
      const r = Math.floor(i / GRID.cols);
      let x = c * this.unitX + gap + soon;
      let y = (GRID.top + r * GRID.bh) * u + gap + dy;
      if (entering < ENTER_MS) {
        // a new wall drops in, its lowest row first
        const t = clamp01((entering - (low - r) * 34 - (c % 2) * 20) / 250);
        if (t <= 0) continue;
        y -= (1 - easeOutBack(t)) * u * 2.2;
      }
      if (jolt > 0) {
        // the blocks beside the one that was hit are pushed off a little and come back
        const ox = c + 0.5 - this.joltX;
        const oy = GRID.top + (r + 0.5) * GRID.bh - this.joltY;
        const d = Math.abs(ox) + Math.abs(oy);
        if (d > 0.1 && d < 1.7) { const k = jolt * jolt * u * 0.07 * (1.7 - d); x += Math.sign(ox) * (Math.abs(ox) > 0.1 ? k : 0); y += Math.sign(oy) * (Math.abs(oy) > 0.1 ? k : 0); }
      }
      this.brick(ctx, b, x, y, w, h, lip, s, now);
    }
    // the last few to go are ringed in light
    if (s.left > 0 && s.left <= 3 && s.total > 6 && s.status === 'playing' && entering > ENTER_MS) {
      ctx.strokeStyle = this.pal.gold.face;
      ctx.lineWidth = Math.max(2, u * 0.07);
      ctx.globalAlpha = still ? 0.7 : 0.5 + 0.35 * Math.sin(now / 240);
      const o = u * 0.07;
      ctx.beginPath();
      for (let i = 0; i < s.bricks.length; i++) {
        const b = s.bricks[i];
        if (b && b.kind !== 'stone') ctx.roundRect((i % GRID.cols) * this.unitX + gap - o, (GRID.top + Math.floor(i / GRID.cols) * GRID.bh) * u + gap + dy - o, w + o * 2, h + lip + o * 2, u * 0.17);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  /** The balloons that take a lifted wall back up: they push from under it, then let go of it and pop. */
  private balloons(ctx: CanvasRenderingContext2D, y: number, up: number, now: number): void {
    const { unit: u, pal } = this;
    const still = this.reducedMotion;
    const gone = clamp01((up - 1) / 0.25);
    ctx.globalAlpha = 1 - gone;
    ctx.strokeStyle = pal.fieldEdge;
    ctx.lineWidth = Math.max(1.5, u * 0.05);
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const x = (1.55 + i * 2.3) * this.unitX;
      const r = u * (0.5 + (i % 2) * 0.08) * (1 + gone * 0.35);
      const cy = y + r * 1.05 + (still ? 0 : Math.sin(now / 130 + i * 1.7) * u * 0.05);
      ctx.beginPath(); ctx.moveTo(x, cy + r); ctx.quadraticCurveTo(x + u * 0.16, cy + r + u * 0.4, x, cy + r + u * 0.8); ctx.stroke();
      const t = pal.hues[(i * 2 + 1) % 6]!;
      ctx.fillStyle = t.edge;
      ctx.beginPath(); ctx.moveTo(x, cy + r * 0.92); ctx.lineTo(x - r * 0.22, cy + r * 1.22); ctx.lineTo(x + r * 0.22, cy + r * 1.22); ctx.fill();
      ctx.fillStyle = t.face;
      ctx.beginPath(); ctx.ellipse(x, cy, r * 0.9, r, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = t.light;
      ctx.beginPath(); ctx.ellipse(x - r * 0.36, cy - r * 0.36, r * 0.14, r * 0.26, 0.6, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /** The wall is down: a rainbow in the blocks' own colours goes over the field from one side to the other. */
  private rainbow(ctx: CanvasRenderingContext2D, now: number): void {
    const { unit: u, pal } = this;
    const w = FIELD.w * this.unitX;
    const t = this.reducedMotion ? 1 : easeOutCubic(clamp01((now - this.wonAt) / 520));
    if (t <= 0) return;
    const y = FIELD.h * u * 0.72;
    const band = u * 0.42;
    ctx.save();
    ctx.beginPath(); ctx.roundRect(0, 0, w, FIELD.h * u, u * 0.35); ctx.clip();
    ctx.translate(w / 2, y);
    ctx.scale(this.unitX / u, 1);
    ctx.lineWidth = band + 1;
    ctx.lineCap = 'butt';
    ctx.globalAlpha = 0.85;
    for (let i = 0; i < 6; i++) {
      ctx.strokeStyle = pal.hues[i]!.face;
      ctx.beginPath(); ctx.arc(0, 0, u * 4.3 - i * band, Math.PI, Math.PI + Math.PI * t); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // a cloud at each foot, the far one as the rainbow comes down to it
    ctx.fillStyle = pal.white;
    ctx.strokeStyle = pal.fieldLine;
    for (const side of [-1, 1]) {
      const k = side < 0 ? easeOutBack(clamp01(t * 2.4)) : easeOutBack(clamp01((t - 0.72) / 0.28));
      if (k <= 0) continue;
      const cx = side * u * 3.25;
      const puff = (dx: number, dy: number, r: number) => { ctx.moveTo(cx + (dx + r) * u * k, dy * u * k); ctx.arc(cx + dx * u * k, dy * u * k, r * u * k, 0, TAU); };
      ctx.lineWidth = u * 0.12;
      ctx.beginPath(); puff(-0.85, 0.1, 0.62); puff(0, -0.25, 0.85); puff(0.9, 0.12, 0.58); ctx.stroke(); ctx.fill();
    }
    ctx.restore();
  }

  private brick(ctx: CanvasRenderingContext2D, b: Brick, x: number, y: number, w: number, h: number, lip: number, s: GameState, now: number): void {
    const { pal, unit: u } = this;
    const t: Tone = b.kind === 'stone' ? pal.stone : b.kind === 'gold' ? pal.gold : b.kind === 'gift' ? pal.gift : pal.hues[b.hue]!;
    const r = u * 0.1;
    // a block just hit dips on to its lip for a moment
    const since = (s.step - b.hitAt) * STEP_MS;
    const dip = b.hitAt >= 0 && since < 130 ? lip * 0.7 * (1 - since / 130) : 0;
    slab(ctx, x, y + dip, w, h, r, t.face, t.edge, lip - dip);
    const top = y + dip;
    // the sheen along the top
    ctx.fillStyle = t.light;
    ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.roundRect(x + w * 0.1, top + h * 0.16, w * 0.5, Math.max(1.5, h * 0.14), h * 0.08); ctx.fill();
    ctx.globalAlpha = 1;

    if (b.kind === 'tough') {
      // a white band about its middle; a crack once it has been hit
      ctx.fillStyle = pal.band;
      ctx.globalAlpha = 0.9;
      ctx.fillRect(x + w * 0.42, top, w * 0.16, h);
      ctx.globalAlpha = 1;
      if (b.hp < 2) {
        ctx.strokeStyle = pal.crack;
        ctx.lineWidth = Math.max(1.5, u * 0.045);
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(x + w * 0.2, top + h * 0.1); ctx.lineTo(x + w * 0.34, top + h * 0.5); ctx.lineTo(x + w * 0.26, top + h * 0.9);
        ctx.moveTo(x + w * 0.74, top + h * 0.08); ctx.lineTo(x + w * 0.66, top + h * 0.55); ctx.lineTo(x + w * 0.8, top + h * 0.92);
        ctx.stroke();
      }
    } else if (b.kind === 'stone') {
      ctx.fillStyle = pal.stoneSpeck;
      ctx.beginPath();
      ctx.arc(x + w * 0.24, top + h * 0.62, h * 0.11, 0, TAU);
      ctx.moveTo(x + w * 0.62 + h * 0.14, top + h * 0.36);
      ctx.arc(x + w * 0.62, top + h * 0.36, h * 0.14, 0, TAU);
      ctx.moveTo(x + w * 0.82 + h * 0.09, top + h * 0.7);
      ctx.arc(x + w * 0.82, top + h * 0.7, h * 0.09, 0, TAU);
      ctx.fill();
    } else if (b.kind === 'gift') {
      // a ribbon round it and a bow on top, in the colour of what it holds
      const p = b.power ? pal.power[b.power] : pal.hues[b.hue]!;
      const cx = x + w / 2;
      const cy = top + h * 0.2;
      ctx.fillStyle = p.face;
      ctx.fillRect(cx - w * 0.055, top, w * 0.11, h);
      ctx.beginPath();
      for (const d of [-1, 1]) {
        ctx.moveTo(cx, cy);
        ctx.bezierCurveTo(cx + d * w * 0.1, cy - h * 0.62, cx + d * w * 0.27, cy - h * 0.5, cx + d * w * 0.25, cy - h * 0.02);
        ctx.bezierCurveTo(cx + d * w * 0.24, cy + h * 0.3, cx + d * w * 0.1, cy + h * 0.22, cx, cy);
        ctx.closePath();
      }
      ctx.fill();
      ctx.fillStyle = p.edge;
      ctx.beginPath(); ctx.arc(cx, cy, h * 0.17, 0, TAU); ctx.fill();
    } else if (b.kind === 'gold') {
      ctx.fillStyle = pal.white;
      ctx.beginPath();
      starPath(ctx, x + w / 2, top + h / 2, h * 0.36, this.reducedMotion ? 0 : Math.sin(now / 500 + x) * 0.2);
      ctx.fill();
    }
    // a white flash as it is hit
    if (b.hitAt >= 0 && since < 110) {
      ctx.fillStyle = pal.white;
      ctx.globalAlpha = 0.6 * (1 - since / 110);
      ctx.beginPath(); ctx.roundRect(x, top, w, h, r); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  /* ---------------- the net, the drops, the paddle, the balls ---------------- */

  private net(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    const u = this.unit;
    const still = this.reducedMotion;
    if (s.net > 0 && !this.hadNet) this.netUp = now;
    this.hadNet = s.net > 0;
    // it gives where the ball fell on it, throws the ball back and lets go
    const since = now - this.netAt;
    const fading = clamp01(1 - since / 420);
    if (s.net <= 0 && fading <= 0) return;
    const y = (FIELD.h - 0.12) * u - u * 0.14;
    const from = u * 0.3;
    // (it is drawn across from side to side as it is hung)
    const width = (FIELD.w * this.unitX - from * 2) * (still ? 1 : easeOutCubic(clamp01((now - this.netUp) / 320)));
    const sag = still || since > 420 ? 0 : Math.cos((since / 420) * Math.PI * 2.5) * fading * u * 0.34;
    const at = this.netX * this.unitX;
    const loops = FIELD.w * 2;
    const step = width / loops;
    const drop = (x: number) => { const d = (x - at) / (u * 1.5); return sag / (1 + d * d); };
    ctx.strokeStyle = this.pal.net;
    ctx.globalAlpha = s.net > 0 ? 0.9 : Math.min(1, fading * 1.6);
    ctx.lineWidth = Math.max(2, u * 0.09);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // a rope from side to side and the net's loops under it
    ctx.beginPath();
    for (let i = 0; i <= loops; i++) { const x = from + i * step; if (i) ctx.lineTo(x, y + drop(x)); else ctx.moveTo(x, y + drop(x)); }
    ctx.stroke();
    ctx.lineWidth = Math.max(1.25, u * 0.05);
    ctx.beginPath();
    for (let i = 0; i < loops; i++) {
      const x = from + i * step;
      ctx.moveTo(x, y + drop(x)); ctx.quadraticCurveTo(x + step / 2, y + u * 0.34 + drop(x + step / 2), x + step, y + drop(x + step));
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  /** When a falling thing was first seen (its number says which). */
  private seenAt(id: number, now: number): number {
    const k = id & 15;
    if (this.dropId[k] !== id) { this.dropId[k] = id; this.dropAt[k] = now; }
    return this.dropAt[k]!;
  }

  private drops(ctx: CanvasRenderingContext2D, s: GameState, alpha: number, now: number): void {
    const { unit: u, pal } = this;
    const r = u * 0.3;
    for (const d of s.drops) {
      const x = d.x * this.unitX;
      const y = lerp(d.py, d.y, alpha) * u;
      const t = pal.power[d.kind];
      const age = now - this.seenAt(d.id, now);
      ctx.save();
      ctx.translate(x, y);
      if (!this.reducedMotion) {
        // a soft light round it that breathes, so a gift is seen on its way
        ctx.fillStyle = t.light;
        ctx.globalAlpha = 0.3;
        ctx.beginPath(); ctx.arc(0, r * 0.07, r * (1.35 + 0.14 * Math.sin(now / 150 + d.id)), 0, TAU); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.rotate(Math.sin(now / 280 + d.id) * 0.16);
        if (age < 260) { const k = 0.4 + 0.6 * easeOutBack(age / 260); ctx.scale(k, k); }
      }
      if (d.kind === 'coin') {
        disc(ctx, 0, 0, r * 0.9, pal.gold.face, pal.gold.edge, Math.max(1, r * 0.16), pal.gold.light);
        ctx.fillStyle = pal.white;
        ctx.beginPath(); starPath(ctx, 0, 0, r * 0.5); ctx.fill();
      } else if (d.kind === 'slow' || d.kind === 'net') {
        drawPowerToken(ctx, r, d.kind === 'net' ? 'shield' : 'slow', t.face, pal.white, this.font);
      } else {
        disc(ctx, 0, 0, r, t.face, t.edge, Math.max(1, r * 0.14), t.light);
        this.sign(ctx, d.kind, r);
      }
      ctx.restore();
    }
  }

  /** The signs of the powers the kit's tokens do not have: a paddle with arrows (wider), three balls, a star with its tail (the comet), a kite. */
  private sign(ctx: CanvasRenderingContext2D, kind: PowerKind, r: number): void {
    ctx.fillStyle = this.pal.white;
    ctx.strokeStyle = this.pal.white;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(2, r * 0.2);
    ctx.beginPath();
    if (kind === 'wide') {
      ctx.moveTo(-r * 0.55, 0); ctx.lineTo(r * 0.55, 0);
      ctx.moveTo(-r * 0.3, -r * 0.26); ctx.lineTo(-r * 0.56, 0); ctx.lineTo(-r * 0.3, r * 0.26);
      ctx.moveTo(r * 0.3, -r * 0.26); ctx.lineTo(r * 0.56, 0); ctx.lineTo(r * 0.3, r * 0.26);
      ctx.stroke();
    } else if (kind === 'comet') {
      ctx.lineWidth = Math.max(1.5, r * 0.15);
      ctx.moveTo(r * 0.04, -r * 0.3); ctx.lineTo(r * 0.36, -r * 0.62);
      ctx.moveTo(r * 0.2, -r * 0.08); ctx.lineTo(r * 0.6, -r * 0.48);
      ctx.moveTo(r * 0.32, r * 0.18); ctx.lineTo(r * 0.62, -r * 0.12);
      ctx.stroke();
      ctx.beginPath(); starPath(ctx, -r * 0.16, r * 0.18, r * 0.46, -0.3); ctx.fill();
    } else if (kind === 'kite') {
      ctx.moveTo(r * 0.12, -r * 0.66); ctx.lineTo(r * 0.56, -r * 0.2); ctx.lineTo(r * 0.12, r * 0.3); ctx.lineTo(-r * 0.32, -r * 0.2); ctx.closePath(); ctx.fill();
      ctx.lineWidth = Math.max(1.5, r * 0.13);
      ctx.beginPath(); ctx.moveTo(r * 0.12, r * 0.3); ctx.quadraticCurveTo(r * 0.06, r * 0.62, -r * 0.2, r * 0.5); ctx.quadraticCurveTo(-r * 0.42, r * 0.4, -r * 0.5, r * 0.66); ctx.stroke();
    } else {
      ctx.arc(0, -r * 0.3, r * 0.2, 0, TAU);
      ctx.moveTo(-r * 0.16, r * 0.26); ctx.arc(-r * 0.36, r * 0.26, r * 0.2, 0, TAU);
      ctx.moveTo(r * 0.56, r * 0.26); ctx.arc(r * 0.36, r * 0.26, r * 0.2, 0, TAU);
      ctx.fill();
    }
  }

  /** The other child's paddle, and nothing else of theirs: a second ball would be taken for the child's own. */
  private drawOther(ctx: CanvasRenderingContext2D, g: Ghost): void {
    const { unit: u } = this;
    const wide = g.now[1]!;
    const w = wide * this.unitX;
    const h = PADDLE.h * u + Math.max(2, u * 0.1);
    // (just under the way of the child's own: side by side at one height the two looked like one wide paddle, and one behind the other was not seen)
    g.figure(ctx, g.at(0) * this.unitX, (PADDLE.y + 0.5) * u + h / 2, w / 2, `plank ${wide.toFixed(2)}`, (c) => { c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, h / 2); c.fill(); });
    // (and the dandelions they keep)
    for (let i = 0; i < (g.now[2] ?? 0); i++) { ctx.save(); ctx.globalAlpha = 0.6; ctx.translate(g.at(0) * this.unitX + Dandelions.spot(i, w), (PADDLE.y + 0.5) * u + h / 2); puff(ctx, this.pal, h * 0.42); ctx.restore(); }
  }

  private paddle(ctx: CanvasRenderingContext2D, s: GameState, alpha: number, now: number, dt: number): void {
    const { unit: u, pal } = this;
    const x = lerp(s.paddle.px, s.paddle.x, alpha) * this.unitX;
    const still = this.reducedMotion;
    // its width springs to the real one: a little past it and back
    if (still || !this.shownW) { this.shownW = s.paddle.w; this.wideV = 0; } else {
      this.wideV += ((s.paddle.w - this.shownW) * 420 - this.wideV * 24) * dt;
      this.shownW += this.wideV * dt;
    }
    const w = this.shownW * this.unitX;
    const h = PADDLE.h * u;
    const lip = Math.max(2, u * 0.1);
    const since = now - this.dipAt;
    const dip = still ? 0 : clamp01(1 - since / 140) * lip * 0.8;
    const y = PADDLE.y * u + dip;
    // its shadow on the floor
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = pal.post.edge;
    ctx.beginPath(); ctx.roundRect(x - w / 2 + u * 0.06, PADDLE.y * u + h + lip + u * 0.08, w - u * 0.12, u * 0.1, u * 0.05); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.save();
    if (!still && since < 260) {
      // it tips where it was hit and swings back level
      const at = clamp((this.tip - s.paddle.x) / (s.paddle.w / 2), -1, 1);
      ctx.translate(x, y + h / 2); ctx.rotate(at * 0.085 * Math.cos((since / 260) * Math.PI * 1.6) * (1 - since / 260)); ctx.translate(-x, -y - h / 2);
    }
    if (s.power.wide > 0) {
      // the wider paddle's light, which flickers when it is nearly over
      const on = s.power.wide > ENDING || (s.power.wide >> 3) % 2 === 0;
      ctx.strokeStyle = pal.power.wide.face;
      ctx.globalAlpha = on ? 0.75 : 0.2;
      ctx.lineWidth = Math.max(2, u * 0.07);
      ctx.beginPath(); ctx.roundRect(x - w / 2 - u * 0.1, y - u * 0.1, w + u * 0.2, h + lip - dip + u * 0.2, h / 2 + u * 0.1); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    this.dandelions.stems(ctx, pal, s, x, y, w, u, now, dt, still);
    this.plank(ctx, x, y, w, h, lip - dip);
    if (this.band) {
      ctx.fillStyle = this.band.face;
      ctx.strokeStyle = this.band.edge;
      ctx.lineWidth = Math.max(1, u * 0.045);
      ctx.beginPath();
      for (const side of [-1, 1]) ctx.rect(x + side * (w / 2 - h * 0.9) - h * 0.36, y, h * 0.72, h);
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  /** What lets the dandelion go, at the paddle's right end where the first one stands. */
  private showsHow(ctx: CanvasRenderingContext2D, s: GameState, alpha: number, now: number): void {
    const { unit: u, pal } = this;
    const x = (lerp(s.paddle.px, s.paddle.x, alpha) + Dandelions.spot(0, s.paddle.w)) * this.unitX;
    const y = (PADDLE.y + PADDLE.h) * u;
    if (this.how === 'tap') { this.pointer.on = true; this.pointer.by = 'touch'; this.pointer.draw(ctx, 'up', x, y - u * 0.1, clamp(u * 1.3, 40, 60), now, this.reducedMotion); return; }
    const h = clamp(u * 0.6, 18, 30);
    const space = this.how === '␣';
    const w = space ? h * 2.2 : h;
    slab(ctx, x - w / 2, y + u * 0.16, w, h * 0.9, h * 0.26, pal.white, pal.ball.edge, Math.max(2, h * 0.12));
    ctx.strokeStyle = ctx.fillStyle = pal.ball.ring;
    if (space) {
      ctx.lineWidth = Math.max(1.5, h * 0.1); ctx.lineCap = ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(x - w * 0.28, y + u * 0.16 + h * 0.4); ctx.lineTo(x - w * 0.28, y + u * 0.16 + h * 0.62); ctx.lineTo(x + w * 0.28, y + u * 0.16 + h * 0.62); ctx.lineTo(x + w * 0.28, y + u * 0.16 + h * 0.4); ctx.stroke();
      return;
    }
    ctx.font = `800 ${Math.round(h * 0.62)}px ${this.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(this.how, x, y + u * 0.16 + h * 0.48);
  }

  /** The paddle in the child's look, its face's top left corner at (x - w/2, y). */
  private plank(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, lip: number): void {
    const { unit: u, pal } = this;
    const t = pal.looks[this.look];
    slab(ctx, x - w / 2, y, w, h, h / 2, t.face, t.edge, lip);
    if (t.stripes) {
      // the rainbow: six bands across it, clipped to its shape
      ctx.save();
      ctx.beginPath(); ctx.roundRect(x - w / 2, y, w, h, h / 2); ctx.clip();
      const band = w / t.stripes.length;
      t.stripes.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(x - w / 2 + i * band, y, band + 1, h); });
      ctx.restore();
    } else if (this.look === 'cloud') {
      // puffs along it, a little over its top
      ctx.fillStyle = pal.white;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const cx = x - w * 0.375 + i * w * 0.15;
        ctx.moveTo(cx + w * 0.095, y + h * 0.36); ctx.ellipse(cx, y + h * 0.36, w * 0.095, h * (i % 2 ? 0.46 : 0.36), 0, 0, TAU);
      }
      ctx.fill();
    } else if (this.look === 'leaf') {
      // a leaf's middle rib and its side veins
      ctx.strokeStyle = t.light;
      ctx.lineWidth = Math.max(1.5, u * 0.05);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - w * 0.42, y + h / 2); ctx.lineTo(x + w * 0.42, y + h / 2);
      for (let i = -2; i <= 2; i++) {
        const vx = x + i * w * 0.15;
        ctx.moveTo(vx + h * 0.32, y + h * 0.16); ctx.lineTo(vx, y + h / 2); ctx.lineTo(vx + h * 0.32, y + h * 0.84);
      }
      ctx.stroke();
    } else {
      // the plank's two nails
      ctx.fillStyle = t.edge;
      ctx.beginPath(); ctx.arc(x - w * 0.34, y + h / 2, h * 0.14, 0, TAU); ctx.arc(x + w * 0.34, y + h / 2, h * 0.14, 0, TAU); ctx.fill();
    }
    // the sheen along its top
    if (this.look === 'leaf' || this.look === 'cloud') return;
    ctx.fillStyle = t.light;
    ctx.globalAlpha = 0.6;
    ctx.beginPath(); ctx.roundRect(x - w * 0.3, y + h * 0.16, w * 0.4, Math.max(1.5, h * 0.16), h * 0.08); ctx.fill();
    ctx.globalAlpha = 1;
  }

  private balls(ctx: CanvasRenderingContext2D, s: GameState, alpha: number, now: number): void {
    const { unit: u, pal } = this;
    const still = this.reducedMotion;
    const r = BALL_R * u;
    const slow = s.power.slow > 0 && (s.power.slow > ENDING || (s.power.slow >> 3) % 2 === 0);
    const { comet } = s.power;
    this.hot = comet > 0;
    // (it flickers when it is nearly over)
    const hot = comet > 0 && (still || comet > ENDING || (comet >> 3) % 2 === 0);
    const flown = s.power.kite > 0 && (still || s.power.kite > ENDING || (s.power.kite >> 3) % 2 === 0);
    const shed = this.hot && !still && now - this.shedAt > 45;
    if (shed) this.shedAt = now;
    for (let i = 0; i < s.balls.length; i++) {
      const b = s.balls[i]!;
      const q = this.balls6[i]!;
      const bx = lerp(b.px, b.x, alpha);
      const by = lerp(b.py, b.y, alpha);
      const x = bx * this.unitX;
      const y = by * u;
      if (!b.stuck && s.status === 'playing') this.air.pass(this.place, q.ox, q.oy, bx, by, now);
      q.ox = b.stuck ? -99 : bx; q.oy = by;
      let grow = 1;
      if (b.stuck) {
        if (!this.wasStuck) this.readyAt = now;
        q.n = 0;
        // a new ball pops up on the paddle; then a ring that breathes while it waits to be served, and the way it will go
        if (!still) grow = easeOutBack(clamp01((now - this.readyAt) / 240));
        const k = still ? 0.5 : 0.5 + 0.5 * Math.sin(now / 200);
        ctx.strokeStyle = pal.inkText;
        ctx.globalAlpha = 0.25 + 0.2 * k;
        ctx.lineWidth = Math.max(1.5, u * 0.05);
        ctx.setLineDash([u * 0.12, u * 0.16]);
        ctx.beginPath(); ctx.moveTo(x, y - r * 2); ctx.lineTo(x, y - u * (1.2 + 0.2 * k)); ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      } else {
        this.lastX = b.x;
        if (b.dx * q.dx < 0 || b.dy * q.dy < 0) { q.flatAt = now; q.across = b.dx * q.dx < 0 && b.dy * q.dy > 0; }
        if (!still && s.status === 'playing') {
          if (hot) this.trail(ctx, q, x, y, r * 1.7, TAIL, pal.power.comet.face, pal.gold.light);
          else this.trail(ctx, q, x, y, r, Math.min(TAIL, 7 + s.combo * 2), slow ? pal.power.slow.face : s.combo > 0 && this.tail ? this.tail : pal.ball.edge);
          if (shed) this.sparks.burst(this.x0 + x, this.y0 + y, i % 2 ? pal.gold.face : pal.power.comet.light, 1, u * 2, u * 0.07, { life: 420, gravity: u * 3 });
        }
      }
      // the wall is down: the ball's work is done (it hung still in the air, on the rainbow)
      if (s.status === 'won') grow = still ? 0 : 1 - clamp01((now - this.wonAt) / 240);
      q.dx = b.dx; q.dy = b.dy;
      if (grow <= 0.02) continue;
      if (flown && !b.stuck) this.kite(ctx, s, x, y, u, now, i);
      if (hot && !b.stuck) {
        // a glow about it: coral, and gold inside
        const k = still ? 1 : 1 + 0.08 * Math.sin(now / 60);
        ctx.fillStyle = pal.power.comet.face; ctx.globalAlpha = 0.35;
        ctx.beginPath(); ctx.arc(x, y, r * 2.3 * k, 0, TAU); ctx.fill();
        ctx.fillStyle = pal.gold.light; ctx.globalAlpha = 0.85;
        ctx.beginPath(); ctx.arc(x, y, r * 1.55 * k, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1;
      }
      // flat against what it hit, then round again; long the way it flies
      const flat = still ? 0 : clamp01(1 - (now - q.flatAt) / FLAT_MS);
      ctx.save();
      ctx.translate(x, y);
      if (flat > 0) ctx.scale((q.across ? 1 - 0.3 * flat : 1 + 0.22 * flat) * grow, (q.across ? 1 + 0.22 * flat : 1 - 0.3 * flat) * grow);
      else if (!still && !b.stuck) { const a = Math.atan2(b.dy, b.dx); ctx.rotate(a); ctx.scale(1.06 * grow, 0.95 * grow); ctx.rotate(-a); }
      else if (grow !== 1) ctx.scale(grow, grow);
      this.ball(ctx, r, still ? -0.6 : (x + y) / (r * 2.4));
      ctx.restore();
    }
    this.wasStuck = !!s.balls[0]?.stuck;
  }

  /** The ball flies on a kite: its string runs down to the paddle with a bow or two on it, and the wind plays with its tail. */
  private kite(ctx: CanvasRenderingContext2D, s: GameState, x: number, y: number, u: number, now: number, i: number): void {
    const { pal } = this;
    const wind = this.reducedMotion ? 0 : Math.sin(now / 170 + i * 1.7);
    const px = s.paddle.x * this.unitX;
    const py = PADDLE.y * u;
    // the string hangs a little to one side
    const mx = (x + px) / 2 + (x < px ? -1 : 1) * u * 0.35 + wind * u * 0.12;
    const my = (y + py) / 2 + u * 0.3;
    const at = (k: number, a: number, m: number, z: number) => (1 - k) * (1 - k) * a + 2 * k * (1 - k) * m + k * k * z;
    const t = pal.power.kite;
    ctx.lineCap = 'round';
    ctx.strokeStyle = pal.inkText;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = Math.max(1.5, u * 0.045);
    ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(mx, my, x, y); ctx.stroke();
    ctx.globalAlpha = 1;
    if (Math.hypot(px - x, py - y) > u * 2) {
      for (const k of [0.36, 0.62]) {
        const bx = at(k, px, mx, x); const by = at(k, py, my, y); const w = u * 0.16;
        ctx.fillStyle = k < 0.5 ? pal.gold.face : pal.gift.face;
        ctx.beginPath();
        ctx.moveTo(bx, by); ctx.lineTo(bx - w, by - w * 0.7); ctx.lineTo(bx - w, by + w * 0.7); ctx.closePath();
        ctx.moveTo(bx, by); ctx.lineTo(bx + w, by - w * 0.7); ctx.lineTo(bx + w, by + w * 0.7); ctx.closePath();
        ctx.fill();
      }
    }
    // the kite itself, behind the ball: two colours about its cross, always nose up
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(clamp((x - px) / (u * 9), -0.5, 0.5) + wind * 0.08);
    const h = u * 0.62;
    const w = u * 0.46;
    ctx.strokeStyle = t.edge;
    ctx.lineWidth = Math.max(1.5, u * 0.06);
    ctx.beginPath(); ctx.moveTo(0, h); ctx.bezierCurveTo(wind * u * 0.22, h + u * 0.25, -wind * u * 0.3, h + u * 0.42, wind * u * 0.18, h + u * 0.66); ctx.stroke();
    ctx.fillStyle = t.edge;
    ctx.beginPath(); ctx.moveTo(0, -h - u * 0.05); ctx.lineTo(w + u * 0.05, -h * 0.12); ctx.lineTo(0, h + u * 0.07); ctx.lineTo(-w - u * 0.05, -h * 0.12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = t.face;
    ctx.beginPath(); ctx.moveTo(0, -h); ctx.lineTo(w, -h * 0.12); ctx.lineTo(0, h * 0.95); ctx.lineTo(-w, -h * 0.12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = pal.gold.light;
    ctx.beginPath(); ctx.moveTo(0, -h); ctx.lineTo(w, -h * 0.12); ctx.lineTo(0, -h * 0.12); ctx.lineTo(0, h * 0.95); ctx.lineTo(-w, -h * 0.12); ctx.lineTo(0, -h * 0.12); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  /** Endless: the magpie on her way across, black and white with a blue wing, and the golden basket under her until a ball has touched it. */
  private magpie(ctx: CanvasRenderingContext2D, s: GameState, alpha: number, now: number): void {
    const g = s.guest;
    if (!g) return;
    const { unit: u, pal } = this;
    const still = this.reducedMotion;
    const beat = still ? 0.4 : Math.sin(now / (g.given ? 60 : 95));
    const ink = pal.crack;
    const wear = pal.dark ? pal.white : ink;
    ctx.save();
    ctx.translate(lerp(g.px, g.x, alpha) * this.unitX, (g.y - (g.given ? 0.25 : 0)) * u + (still ? 0 : -beat * u * 0.08));
    if (!g.given) {
      // the basket on its two strings
      ctx.strokeStyle = pal.inkText; ctx.lineWidth = Math.max(1, u * 0.04);
      ctx.beginPath(); ctx.moveTo(0, u * 0.14); ctx.lineTo(-u * 0.24, u * 0.42); ctx.moveTo(0, u * 0.14); ctx.lineTo(u * 0.24, u * 0.42); ctx.stroke();
      ctx.fillStyle = pal.gift.face;
      ctx.beginPath(); ctx.arc(-u * 0.06, u * 0.38, u * 0.15, 0, TAU); ctx.fill();
      ctx.fillStyle = pal.gold.light;
      ctx.beginPath(); ctx.arc(u * 0.12, u * 0.4, u * 0.11, 0, TAU); ctx.fill();
      slab(ctx, -u * 0.32, u * 0.4, u * 0.64, u * 0.3, u * 0.12, pal.gold.face, pal.gold.edge, Math.max(1.5, u * 0.07));
    }
    ctx.scale(g.dir, 1);
    // tail, body, white breast, head, beak, eye, wing
    ctx.strokeStyle = wear; ctx.fillStyle = wear; ctx.lineCap = 'round';
    ctx.lineWidth = u * 0.13;
    ctx.beginPath(); ctx.moveTo(-u * 0.3, 0); ctx.lineTo(-u * 0.82, -u * 0.1); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, u * 0.38, u * 0.24, -0.12, 0, TAU); ctx.arc(u * 0.38, -u * 0.16, u * 0.19, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.dark ? ink : pal.white;
    ctx.beginPath(); ctx.ellipse(u * 0.1, u * 0.09, u * 0.24, u * 0.12, -0.2, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(u * 0.42, -u * 0.2, u * 0.055, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.gold.face;
    ctx.beginPath(); ctx.moveTo(u * 0.55, -u * 0.22); ctx.lineTo(u * 0.78, -u * 0.13); ctx.lineTo(u * 0.55, -u * 0.07); ctx.closePath(); ctx.fill();
    ctx.fillStyle = pal.power.net.face;
    ctx.beginPath(); ctx.moveTo(u * 0.14, -u * 0.08); ctx.quadraticCurveTo(-u * 0.1, -u * (0.2 + 0.55 * beat), -u * 0.46, -u * (0.06 + 0.6 * beat)); ctx.quadraticCurveTo(-u * 0.22, u * 0.06, u * 0.14, -u * 0.08); ctx.fill();
    ctx.restore();
  }

  /** The ball alone, about (0, 0): a dark rim, white, and a red stripe that rolls the way it goes. */
  private ball(ctx: CanvasRenderingContext2D, r: number, turn: number): void {
    const { ball } = this.pal;
    ctx.fillStyle = ball.ring;
    ctx.beginPath(); ctx.arc(0, 0, r * 1.06, 0, TAU); ctx.fill();
    const rim = Math.max(1, r * 0.17);
    ctx.fillStyle = ball.face;
    ctx.beginPath(); ctx.arc(0, 0, r - rim, 0, TAU); ctx.fill();
    ctx.fillStyle = ball.stripe;
    ctx.beginPath();
    ctx.arc(0, 0, r - rim, turn - 0.62, turn + 0.62);
    ctx.arc(0, 0, r - rim, turn + Math.PI - 0.62, turn + Math.PI + 0.62);
    ctx.fill();
  }

  /** The ball that got away hops on the grass under the field and rolls off. */
  private away(ctx: CanvasRenderingContext2D, now: number): void {
    const t = (now - this.fellAt) / 620;
    if (t >= 1 || t < 0 || this.reducedMotion) return;
    const u = this.unit;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - t) * 2.2);
    ctx.translate((this.fellX + (this.fellX < 5 ? -0.7 : 0.7) * t) * this.unitX, (FIELD.h + 0.3 - Math.abs(Math.sin(t * Math.PI * 2)) * 0.75 * (1 - t)) * u);
    this.ball(ctx, BALL_R * u, t * 7);
    ctx.restore();
  }

  /** The ball's tail: where it has just been, thinner and thinner. It takes the colour of the last block broken and grows with every one in a row; a comet's has a bright `core`. */
  private trail(ctx: CanvasRenderingContext2D, q: Seen, x: number, y: number, r: number, long: number, color: string, core?: string): void {
    // (a ball that is suddenly somewhere else has no tail: another took its place in the row)
    if (q.n && Math.hypot(q.xs[q.at]! - x, q.ys[q.at]! - y) > this.unit * 1.2) q.n = 0;
    const n = Math.min(q.n, long);
    for (let pass = 0; pass < (core ? 2 : 1); pass++) {
      ctx.fillStyle = pass ? core! : color;
      ctx.globalAlpha = pass ? 0.9 : 0.55;
      ctx.beginPath();
      for (let k = 0; k < n; k++) {
        const j = (q.at - k + TAIL) % TAIL;
        const d = r * (pass ? 0.48 : 0.86) * (1 - k / long);
        ctx.moveTo(q.xs[j]! + d, q.ys[j]!);
        ctx.arc(q.xs[j]!, q.ys[j]!, d, 0, TAU);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    q.at = (q.at + 1) % TAIL;
    q.xs[q.at] = x; q.ys[q.at] = y;
    if (q.n < TAIL) q.n++;
  }

  /** What is left of the blocks just broken: their halves tumbling down, and a ring that opens where each was. */
  private broken(ctx: CanvasRenderingContext2D, now: number, dt: number): void {
    const { unit: u, unitX: ux } = this;
    for (const g of this.rings) {
      if (!g.on) continue;
      const t = (now - g.born) / 300;
      if (t >= 1 || t < 0) { g.on = false; continue; }
      ctx.strokeStyle = g.color;
      ctx.globalAlpha = 0.8 * (1 - t);
      ctx.lineWidth = Math.max(1.5, u * 0.11 * (1 - t));
      ctx.beginPath(); ctx.arc(g.x * ux, g.y * u, u * g.r * (this.reducedMotion ? 1 : 0.55 + 0.75 * easeOutCubic(t)), 0, TAU); ctx.stroke();
    }
    const w = 0.44 * ux;
    const h = (GRID.bh - 0.18) * u;
    for (const g of this.shards) {
      if (!g.on) continue;
      const t = (now - g.born) / SHARD_MS;
      if (t >= 1 || t < 0) { g.on = false; continue; }
      g.vy += 26 * dt; g.x += g.vx * dt; g.y += g.vy * dt;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (1 - t) * 2);
      ctx.translate(g.x * ux, g.y * u);
      ctx.rotate(g.turn * t * 0.6);
      const k = 1 - t * 0.35;
      ctx.scale(k, k);
      // (its broken side is a slant)
      const s = g.left ? 1 : -1;
      for (let pass = 0; pass < 2; pass++) {
        ctx.fillStyle = pass ? g.tone!.face : g.tone!.edge;
        const dy = pass ? 0 : u * 0.09;
        ctx.beginPath(); ctx.moveTo((-s * w) / 2, -h / 2 + dy); ctx.lineTo((s * w) / 2 + s * w * 0.12, -h / 2 + dy); ctx.lineTo((s * w) / 2 - s * w * 0.12, h / 2 + dy); ctx.lineTo((-s * w) / 2, h / 2 + dy); ctx.fill();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}
