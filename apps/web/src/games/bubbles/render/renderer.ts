import { Dice, Particles, ScorePops, Shake, Surface, TAU, clamp, clamp01, disc, easeOutBack, easeOutCubic, lerp, noise, starPath } from '../../kit/canvas';
import { blinkAt, drawFriend, newFace } from '../../kit/cast';
import { CollectibleSprites, collectiblePalette, flap, glint } from '../../kit/collectibles';
import { inPlace, placeOf, type Place } from '../../kit/place';
import type { Bleed } from '../../kit/run';
import type { StageRenderer } from '../../kit/session';
import { COLS, FIELD, FLY, LIMIT_ROW, LINE_Y, NEXT, R, RAINBOW, ROWS, ROW_H, SHOOT, SPLASH, STEP_MS, STONE, cellX, isColor, lowestRow, missLimit, newTrace, pathPoint, previewOf, rowLen, trace } from '../engine/game';
import type { GameEvent, GameState, Kind } from '../engine/types';
import type { LookId } from '../looks';
import type { Palette, Tone } from './palette';

/** A bubble that is popping or falling, a firefly flying off, a ring on the water: all kept in pools made once. */
interface Gone { on: boolean; x: number; y: number; vx: number; vy: number; kind: Kind; at: number; lit: boolean }
const pool = (n: number): Gone[] => Array.from({ length: n }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, kind: 0, at: 0, lit: false }));
const POP_MS = 190;
const FREE_MS = 1300;
const RING_MS = 420;
/** The frog's size (a friend's unit, in bubbles), where he sits and where his pad floats. */
const FROG = { u: 0.55, y: 12.45, pad: 13.02 } as const;
/** Where a bubble that fell meets the water. */
const WATER_Y = FIELD.h - 0.3;
const NO_DASH: number[] = [];
/** How long the sparks of a touch and of a pop live (made once: a frame makes nothing). */
const QUICK = { life: 230 };
const POP = { life: 400 };

/**
 * Bubbles' picture: the pond to the screen's edges with its lily pads and reeds, the field of lighter water fitted
 * into the board's box (10 bubbles by 13.3), the cluster hanging from a log, the dotted line of the shot's way and
 * Oac on his pad with the bubble he blows next. Flat shapes on darker lips; nothing is made while drawing.
 */
export class BubblesRenderer implements StageRenderer<Palette> {
  reducedMotion = false;
  private look: LookId = 'pad';
  /** A bubble's width in pixels, and the field's top left corner in the box. */
  unit = 32;
  private x0 = 0;
  private y0 = 0;
  private readonly surface: Surface;
  private font = 'system-ui, sans-serif';
  private readonly sparks = new Particles(160);
  private readonly points = new ScorePops(6);
  private readonly shake = new Shake();
  private readonly dice = new Dice(11);
  private readonly sprites: CollectibleSprites;
  private readonly popping = pool(64);
  private readonly falling = pool(72);
  private readonly freed = pool(8);
  private readonly rings = pool(12);
  private lastDraw = 0;
  /** When the frog last blew, cheered and missed. */
  private blowAt = -1e9;
  private cheerAt = -1e9;
  private missAt = -1e9;
  /** The shot's way as last worked out, and what it was worked out for. */
  private readonly way = newTrace();
  private wayAim = NaN;
  private wayRev = -1;
  private readonly pt = { x: 0, y: 0 };
  /** The dashes of the limit line and of the landing place's ring, sized with the field (kept, so a frame makes none). */
  private readonly lineDash = [0, 0];
  private readonly ghostDash = [0, 0];
  /** The spray where a bubble goes under, and the confetti of a pond cleared: their weight goes with the field's size. */
  private readonly plop = { angle: -Math.PI / 2, fan: 0.9, gravity: 0, life: 360 };
  private readonly party = { gravity: 0, life: 900 };
  private readonly face = newFace();

  /** The theme's palette, and the place the run is in: `pal` is the one in the light of the other (D-205). */
  private base: Palette;
  private place: Place = 1;

  constructor(canvas: HTMLCanvasElement, private pal: Palette) {
    this.base = pal;
    this.surface = new Surface(canvas);
    this.sprites = new CollectibleSprites(collectiblePalette(pal, this.font));
  }

  /** What Oac sits on (looks.ts). */
  setLook(look: LookId): void { this.look = look; }

  setPalette(pal: Palette, font: string): void {
    this.base = pal;
    this.pal = inPlace(pal, this.place);
    this.font = font;
    this.sprites.setPalette(collectiblePalette(pal, font));
  }

  resize(width: number, height: number, dpr: number, bleed?: Bleed): void {
    const sf = this.surface;
    sf.resize(width, height, dpr, bleed);
    this.sprites.setScale(sf.dpr);
    // the log the cluster hangs from needs a little room over the field
    const over = 0.45;
    this.unit = Math.max(8, Math.min(sf.w / (FIELD.w + 0.3), sf.h / (FIELD.h + over)));
    const u = this.unit;
    this.lineDash[0] = u * 0.28; this.lineDash[1] = u * 0.3;
    this.ghostDash[0] = u * 0.2; this.ghostDash[1] = u * 0.16;
    this.plop.gravity = u * 16;
    this.party.gravity = u * 12;
    this.x0 = (sf.w - FIELD.w * u) / 2;
    // on a tall screen the field stands in the upper part and the water under it is the thumb's
    this.y0 = over * u + Math.max(0, sf.h - (FIELD.h + over) * u) * 0.3;
  }

  /** A place in the box (CSS pixels from its top left corner) in bubbles from the field's top left corner. The object is reused. */
  fieldPoint(px: number, py: number): { x: number; y: number } {
    this.pt.x = (px - this.x0) / this.unit;
    this.pt.y = (py - this.y0) / this.unit;
    return this.pt;
  }

  /** Whether a press at a place in the box is on the bubble that waits (a target at least 64 px across). */
  onNext(px: number, py: number): boolean {
    const u = this.unit;
    return Math.hypot(px - (this.x0 + NEXT.x * u), py - (this.y0 + NEXT.y * u)) <= Math.max(34, u * 0.95);
  }

  /** A new run: nothing of the last one stays on the picture. */
  reset(): void {
    this.sparks.clear();
    this.points.clear();
    this.shake.clear();
    for (const list of [this.popping, this.falling, this.freed, this.rings]) for (const g of list) g.on = false;
    this.blowAt = this.cheerAt = this.missAt = -1e9;
    this.wayRev = -1;
  }

  private take(list: Gone[], x: number, y: number, kind: Kind, at: number): Gone {
    let g = list[0]!;
    for (const o of list) { if (!o.on) { g = o; break; } if (o.at < g.at) g = o; }
    g.on = true; g.x = x; g.y = y; g.vx = 0; g.vy = 0; g.kind = kind; g.at = at; g.lit = false;
    return g;
  }

  private tone(kind: Kind): Tone {
    const p = this.pal;
    return isColor(kind) ? p.hues[kind]! : kind === STONE ? p.stone : kind === SPLASH ? p.splash : kind === FLY ? p.clear : p.hues[5]!;
  }

  /** What a step reported, as sparks, numbers and a shake. All places are in bubbles; the picture's own are in pixels. */
  onEvents(events: readonly GameEvent[], now: number): void {
    const { unit: u, x0, y0, pal } = this;
    const still = this.reducedMotion;
    for (const e of events) {
      if (e.type === 'pop') this.take(this.popping, e.x, e.y, e.kind, now + (still ? 0 : Math.min(e.i, 18) * 22));
      else if (e.type === 'drop') {
        const g = this.take(this.falling, e.x, e.y, e.kind, now + (still ? 0 : Math.min(e.i, 18) * 16));
        g.vx = this.dice.spread() * 1.6;
        g.vy = -1.5 - this.dice.next() * 2;
      } else if (e.type === 'fly') this.take(this.freed, e.x, e.y, FLY, now + 120);
      else if (e.type === 'shoot') this.blowAt = now;
      else if (e.type === 'bounce') this.sparks.burst(x0 + (e.x < FIELD.w / 2 ? 0 : FIELD.w) * u, y0 + e.y * u, pal.white, 4, u * 3, u * 0.07, QUICK);
      else if (e.type === 'land') this.sparks.burst(x0 + e.x * u, y0 + e.y * u, this.tone(e.kind).light, 3, u * 2.4, u * 0.06, QUICK);
      else if (e.type === 'burst') {
        this.points.add(x0 + e.x * u, y0 + (e.y - 0.7) * u, e.points, e.combo >= 3 ? pal.gold : pal.inkText, now, e.combo >= 3 || e.dropped >= 4, u * 2);
        if (e.combo >= 2 || e.dropped >= 3 || e.flies) this.cheerAt = now;
      } else if (e.type === 'miss') this.missAt = now;
      else if (e.type === 'sink') this.shake.kick(u * (e.danger ? 0.2 : 0.1));
      else if (e.type === 'lost') { this.missAt = now; this.shake.kick(u * 0.25); }
      else if (e.type === 'won' || e.type === 'cleared' || e.type === 'chance') {
        this.cheerAt = now;
        for (let k = 1; k <= 6; k++) this.sparks.burst(x0 + (k * 1.43) * u, y0 + 3 * u, pal.hues[k]!.face, 7, u * 7, u * 0.11, this.party);
      }
    }
  }

  draw(s: GameState, alpha: number, now: number): void {
    const place = placeOf(s.cfg);
    if (place !== this.place) { this.place = place; this.pal = inPlace(this.base, place); }
    const { surface: sf, pal } = this;
    const ctx = sf.begin();
    const u = this.unit;
    const still = this.reducedMotion;
    const dt = Math.min(0.05, Math.max(0, (now - this.lastDraw) / 1000));
    this.lastDraw = now;
    this.sparks.reduced = still;
    this.shake.reduced = still;
    this.shake.step(dt);

    this.pond(ctx, now);

    ctx.save();
    ctx.translate(this.x0 + this.shake.x, this.y0 + this.shake.y);
    // the cluster eases the last of its way down when the ceiling moves or a row comes in
    const slid = still ? 1 : clamp01(((s.step - s.sunkAt + alpha) * STEP_MS) / 280);
    const dy = (easeOutCubic(slid) - 1) * ROW_H * u;
    const low = lowestRow(s.grid) + s.ceiling;
    const endless = s.cfg.mode === 'endless';

    // the line the cluster must not reach: shown where a ceiling comes down or rows come in, and whenever the cluster hangs low
    if (endless || s.cfg.sinkEvery > 0 || low >= LIMIT_ROW - 4) {
      const near = low >= LIMIT_ROW - 3;
      ctx.strokeStyle = pal.danger;
      ctx.globalAlpha = near ? 0.6 + (still ? 0 : 0.25 * Math.sin(now / 220)) : 0.35;
      ctx.lineWidth = Math.max(2, u * 0.07);
      ctx.lineCap = 'round';
      ctx.setLineDash(this.lineDash);
      ctx.beginPath(); ctx.moveTo(u * 0.3, LINE_Y * u); ctx.lineTo((FIELD.w - 0.3) * u, LINE_Y * u); ctx.stroke();
      ctx.setLineDash(NO_DASH);
      ctx.globalAlpha = 1;
    }

    this.log(ctx, s, dy, now);
    if (s.status === 'playing') this.aimLine(ctx, s, now);
    this.cluster(ctx, s, dy, now);
    if (s.shot.on) {
      pathPoint(s.shot.pts, s.shot.n, lerp(s.shot.pat, s.shot.at, alpha), this.pt);
      this.bubble(ctx, s.shot.kind, this.pt.x * u, this.pt.y * u, R * u, now, 0);
    }
    this.gone(ctx, now, dt);
    this.frog(ctx, s, alpha, now);
    ctx.restore();

    this.sparks.draw(ctx, dt);
    this.points.draw(ctx, now, clamp(u * 0.56, 14, 28), this.font, pal.field, still, this.x0, this.x0 + FIELD.w * u);
  }

  /* ---------------- the pond ---------------- */

  private pad(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, t: Tone, turn: number): void {
    const ry = rx * 0.42;
    const lip = Math.max(1.5, rx * 0.09);
    ctx.fillStyle = t.edge;
    ctx.beginPath(); ctx.ellipse(x, y + lip, rx, ry, 0, 0, TAU); ctx.fill();
    // the leaf with its notch: an ellipse short of a slice
    ctx.fillStyle = t.face;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.ellipse(x, y, rx, ry, 0, turn + 0.22, turn + TAU - 0.22); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = t.light;
    ctx.globalAlpha *= 0.55;
    ctx.lineWidth = Math.max(1, rx * 0.05);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - rx * 0.2, y - ry * 0.1); ctx.lineTo(x - rx * 0.62, y - ry * 0.42);
    ctx.moveTo(x + rx * 0.1, y - ry * 0.2); ctx.lineTo(x + rx * 0.3, y - ry * 0.62);
    ctx.stroke();
    ctx.globalAlpha /= 0.55;
  }

  private lotus(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
    ctx.fillStyle = this.pal.petal;
    ctx.beginPath();
    for (let i = -2; i <= 2; i++) { ctx.moveTo(x, y); ctx.ellipse(x + Math.sin(i * 0.55) * r * 0.7, y - Math.cos(i * 0.55) * r * 0.7, r * 0.3, r * 0.72, i * 0.55, 0, TAU); }
    ctx.fill();
    ctx.fillStyle = this.pal.petalHeart;
    ctx.beginPath(); ctx.arc(x, y - r * 0.12, r * 0.26, 0, TAU); ctx.fill();
  }

  private pond(ctx: CanvasRenderingContext2D, now: number): void {
    const { surface: sf, pal, unit: u, x0, y0 } = this;
    const still = this.reducedMotion;
    sf.fill(pal.water);
    // small waves on the open water
    ctx.fillStyle = pal.ripple;
    ctx.beginPath();
    const cols = Math.ceil(sf.fullW / (u * 3.2));
    const rows = Math.ceil(sf.fullH / (u * 1.9));
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const n = noise(i * 31 + j * 17);
        if (n < 0.45) continue;
        const w = u * (0.5 + n * 0.7);
        const x = sf.left + (i + noise(i * 7 + j * 3)) * u * 3.2 + (still ? 0 : Math.sin(now / 1900 + n * 9) * u * 0.18);
        ctx.roundRect(x, sf.top + (j + n) * u * 1.9, w, Math.max(1.5, u * 0.07), u * 0.04);
      }
    }
    ctx.fill();

    const right = x0 + FIELD.w * u;
    const bottom = y0 + FIELD.h * u;
    const side = x0 - sf.left;
    const under = sf.bottom - bottom;
    // koi just under the surface, each going its own way: beside the field on a wide screen, under it on a tall one
    const koi = side > u * 3 ? 5 : under > u * 1.6 ? 2 : 0;
    for (let i = 0; i < koi; i++) {
      const way = i % 2 ? -1 : 1;
      const span = sf.fullW + u * 4;
      const at = (noise(i * 17 + 6) * span + (still ? 0 : (now / 1000) * u * (0.22 + noise(i + 8) * 0.2))) % span;
      const x = way > 0 ? sf.left - u * 2 + at : sf.right + u * 2 - at;
      const y = koi === 2 ? bottom + under * (0.34 + i * 0.36) : sf.top + sf.fullH * (0.28 + ((i * 0.37) % 0.62));
      this.fish(ctx, x, y + (still ? 0 : Math.sin(now / 1500 + i * 2) * u * 0.12), u * (0.5 + noise(i + 90) * 0.16), way, i, now);
    }
    // lily pads beside the field and under it, each where its number says, some in flower
    const count = Math.max(4, Math.round((sf.fullW * sf.fullH) / (u * u * 46)));
    for (let i = 0; i < count; i++) {
      const rx = u * (0.6 + noise(i * 5 + 1) * 0.5);
      const x = sf.left + noise(i * 13 + 2) * sf.fullW;
      const y = sf.top + (0.2 + noise(i * 29 + 3) * 0.78) * sf.fullH;
      if (x > x0 - rx - u * 0.3 && x < right + rx + u * 0.3 && y < bottom + rx * 0.5 + u * 0.3) continue;
      this.pad(ctx, x, y, rx, pal.leaf, noise(i * 3 + 4) * TAU);
      if (i % 3 === 0) this.lotus(ctx, x + rx * 0.2, y - rx * 0.05, rx * 0.42);
    }
    if (side < u * 0.9 && under > u * 2.2) {
      // a tall screen has all its open water under the field: a lily in flower there, to the right
      this.pad(ctx, right - u * 2.1, bottom + under * 0.52, u * 0.95, pal.leaf, 2.2);
      this.lotus(ctx, right - u * 1.95, bottom + under * 0.52 - u * 0.05, u * 0.42);
      this.pad(ctx, right - u * 3.6, bottom + under * 0.74, u * 0.6, pal.leaf, 0.6);
    }

    // the field: lighter water, its edges the walls a bubble bounces off
    ctx.fillStyle = pal.field;
    ctx.beginPath(); ctx.roundRect(x0 - u * 0.15, y0 - u * 0.45, (FIELD.w + 0.3) * u, (FIELD.h + 0.45) * u, u * 0.4); ctx.fill();

    this.bed(ctx, now);

    // reeds at the field's sides, where the screen has room for them; on a tall one a few stand at its lower corners
    if (side >= u * 0.9) {
      const n = Math.min(4, Math.floor(side / (u * 0.55)));
      for (let k = 0; k < n * 2; k++) {
        const left = k % 2 === 0;
        const i = k >> 1;
        this.reedStalk(ctx, left ? x0 - u * (0.5 + i * 0.5) : right + u * (0.5 + i * 0.5), bottom + u * 0.1, u * (4.2 + noise(k * 11 + 5) * 3.4), left ? -1 : 1, now, k);
      }
    } else if (under > u * 1.6) {
      for (let k = 0; k < 6; k++) {
        const left = k % 2 === 0;
        const i = k >> 1;
        this.reedStalk(ctx, left ? sf.left + u * (0.22 + i * 0.46) : sf.right - u * (0.22 + i * 0.46), sf.bottom + u * 0.2, under + u * (0.7 - i * 0.75 + noise(k * 7 + 2) * 0.4), left ? -1 : 1, now, k);
      }
    }
  }

  private reedStalk(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, out: number, now: number, k: number): void {
    const { pal, unit: u } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(out * 0.03 + (this.reducedMotion ? 0 : Math.sin(now / 1300 + k) * 0.018));
    ctx.fillStyle = pal.reed;
    ctx.beginPath();
    ctx.roundRect(-u * 0.045, -h, u * 0.09, h, u * 0.04);
    // a blade beside the stalk
    ctx.moveTo(0, 0); ctx.quadraticCurveTo(out * u * 0.5, -h * 0.4, out * u * 0.34, -h * 0.72); ctx.quadraticCurveTo(out * u * 0.26, -h * 0.36, u * 0.08 * out, 0);
    ctx.fill();
    ctx.fillStyle = pal.reedHead;
    ctx.beginPath(); ctx.roundRect(-u * 0.12, -h + u * 0.18, u * 0.24, u * 0.9, u * 0.12); ctx.fill();
    ctx.restore();
  }

  /** A koi seen from above through the water: its body, tail and fins, and two patches. */
  private fish(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, way: number, i: number, now: number): void {
    const { pal } = this;
    const beat = this.reducedMotion ? 0 : Math.sin(now / 210 + i) * 0.22;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(way, 1);
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = i % 2 ? pal.white : pal.hues[6]!.face;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.4, 0, 0, TAU);
    ctx.moveTo(-r * 0.8, 0); ctx.quadraticCurveTo(-r * 1.2, r * (beat - 0.1), -r * 1.7, r * (beat - 0.42)); ctx.quadraticCurveTo(-r * 1.42, r * beat, -r * 1.7, r * (beat + 0.42)); ctx.quadraticCurveTo(-r * 1.2, r * (beat + 0.1), -r * 0.8, 0);
    ctx.moveTo(r * 0.35, r * 0.3); ctx.lineTo(-r * 0.05, r * 0.72); ctx.lineTo(-r * 0.12, r * 0.3);
    ctx.moveTo(r * 0.35, -r * 0.3); ctx.lineTo(-r * 0.05, -r * 0.72); ctx.lineTo(-r * 0.12, -r * 0.3);
    ctx.fill();
    ctx.fillStyle = i % 2 ? pal.hues[6]!.face : pal.white;
    ctx.beginPath(); ctx.ellipse(r * 0.28, -r * 0.08, r * 0.3, r * 0.2, 0.2, 0, TAU); ctx.ellipse(-r * 0.45, r * 0.06, r * 0.22, r * 0.14, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }

  /** Inside the field, quiet enough to aim over: light falling in from above and plants on its bed at the two sides. */
  private bed(ctx: CanvasRenderingContext2D, now: number): void {
    const { pal, unit: u, x0, y0 } = this;
    const still = this.reducedMotion;
    const floor = y0 + FIELD.h * u;
    ctx.fillStyle = pal.shaft;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const x = x0 + u * (0.8 + i * 2.6 + (still ? 0 : Math.sin(now / 4200 + i * 1.9) * 0.2));
      const w = u * (0.45 + noise(i + 21) * 0.45);
      ctx.moveTo(x, y0 - u * 0.4); ctx.lineTo(x + w, y0 - u * 0.4); ctx.lineTo(x + w * 1.7 + u * 1.6, floor); ctx.lineTo(x + u * 1.2, floor);
      ctx.closePath();
    }
    ctx.fill();
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pal.weeds[pass]!;
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        if (k % 2 !== pass) continue;
        const left = k < 5;
        const i = k % 5;
        const x = left ? x0 + u * (0.3 + i * 0.42) : x0 + FIELD.w * u - u * (0.3 + i * 0.42);
        const h = u * (3.1 - i * 0.48 + noise(k + 51) * 0.7);
        const sway = still ? 0 : Math.sin(now / 1100 + k * 0.8) * u * 0.14;
        const w = u * 0.15;
        // (a ribbon that bends one way and back)
        ctx.moveTo(x - w, floor);
        ctx.bezierCurveTo(x - w * 3, floor - h * 0.35, x + w * 1.6, floor - h * 0.6, x + sway, floor - h);
        ctx.bezierCurveTo(x + w * 3.6, floor - h * 0.6, x - w, floor - h * 0.35, x + w, floor);
        ctx.closePath();
      }
      ctx.fill();
    }
  }

  /** The log the cluster hangs from, on its two ropes; the lights on it count the shots until it comes down (or a row comes in). */
  private log(ctx: CanvasRenderingContext2D, s: GameState, dy: number, now: number): void {
    const { unit: u, pal } = this;
    const endless = s.cfg.mode === 'endless';
    const every = endless ? missLimit(s) : s.cfg.sinkEvery;
    const left = every - (endless ? s.misses : s.sinceSink);
    const soon = every > 0 && left <= 1 && s.status === 'playing';
    const wobble = soon && !this.reducedMotion ? Math.sin(now / 45) * u * 0.035 : 0;
    const y = s.ceiling * ROW_H * u + (endless ? 0 : dy) - u * 0.38 + wobble;
    if (y > -u * 0.3) {
      ctx.fillStyle = pal.rope;
      ctx.beginPath();
      ctx.rect(u * 1.2, -u * 0.45, Math.max(2, u * 0.08), y + u * 0.5);
      ctx.rect((FIELD.w - 1.2) * u, -u * 0.45, Math.max(2, u * 0.08), y + u * 0.5);
      ctx.fill();
    }
    const lip = Math.max(2, u * 0.08);
    ctx.fillStyle = pal.log.edge;
    ctx.beginPath(); ctx.roundRect(-u * 0.1, y + lip, (FIELD.w + 0.2) * u, u * 0.3, u * 0.15); ctx.fill();
    ctx.fillStyle = pal.log.face;
    ctx.beginPath(); ctx.roundRect(-u * 0.1, y, (FIELD.w + 0.2) * u, u * 0.3, u * 0.15); ctx.fill();
    if (every <= 0) return;
    // one light for each shot left before it moves; the last one red
    const gap = u * 0.34;
    const x = (FIELD.w * u - (every - 1) * gap) / 2;
    for (let i = 0; i < every; i++) {
      ctx.fillStyle = i < left ? (soon ? pal.danger : pal.log.light) : pal.log.edge;
      ctx.beginPath(); ctx.arc(x + i * gap, y + u * 0.15, u * 0.085, 0, TAU); ctx.fill();
    }
  }

  /* ---------------- the bubbles ---------------- */

  /** A colour's sign as a path about (x, y): heart, drop, star, leaf, ring, crescent. */
  private sign(ctx: CanvasRenderingContext2D, kind: Kind, x: number, y: number, m: number): void {
    ctx.beginPath();
    if (kind === 1) {
      ctx.moveTo(x, y + m * 0.92);
      ctx.bezierCurveTo(x - m * 1.55, y + m * 0.05, x - m * 0.85, y - m * 1.1, x, y - m * 0.36);
      ctx.bezierCurveTo(x + m * 0.85, y - m * 1.1, x + m * 1.55, y + m * 0.05, x, y + m * 0.92);
    } else if (kind === 2) {
      ctx.moveTo(x, y - m * 1.05);
      ctx.bezierCurveTo(x + m * 0.2, y - m * 0.45, x + m * 0.76, y - m * 0.05, x + m * 0.76, y + m * 0.28);
      ctx.arc(x, y + m * 0.28, m * 0.76, 0, Math.PI);
      ctx.bezierCurveTo(x - m * 0.76, y - m * 0.05, x - m * 0.2, y - m * 0.45, x, y - m * 1.05);
    } else if (kind === 3) starPath(ctx, x, y + m * 0.06, m * 1.14);
    else if (kind === 4) {
      ctx.moveTo(x - m * 0.82, y + m * 0.82);
      ctx.quadraticCurveTo(x - m * 0.95, y - m * 0.95, x + m * 0.82, y - m * 0.82);
      ctx.quadraticCurveTo(x + m * 0.95, y + m * 0.95, x - m * 0.82, y + m * 0.82);
    } else if (kind === 5) {
      ctx.arc(x, y, m * 0.95, 0, TAU);
      ctx.moveTo(x + m * 0.45, y);
      ctx.arc(x, y, m * 0.45, 0, TAU, true);
    } else {
      // a crescent, its horns up to the right
      ctx.arc(x, y, m * 0.98, Math.PI * 0.11, Math.PI * 1.39);
      ctx.arc(x + m * 0.38, y - m * 0.38, m * 0.895, Math.PI * 1.2075, Math.PI * 0.2925, true);
      ctx.closePath();
    }
  }

  /** One bubble about (x, y) in pixels, `r` its radius. `id` tells fireflies apart (their wings beat out of step). */
  private bubble(ctx: CanvasRenderingContext2D, kind: Kind, x: number, y: number, r: number, now: number, id: number): void {
    const pal = this.pal;
    const lip = Math.max(1, r * 0.13);
    // the face is a little smaller than the place, so neighbours do not run together
    const f = r * 0.94;
    if (isColor(kind)) {
      const t = pal.hues[kind]!;
      disc(ctx, x, y - lip * 0.5, f, t.face, t.edge, lip, t.light);
      const m = r * 0.44;
      ctx.fillStyle = t.edge;
      this.sign(ctx, kind, x, y - lip * 0.5 + Math.max(1, r * 0.07), m);
      ctx.fill();
      ctx.fillStyle = pal.mark;
      this.sign(ctx, kind, x, y - lip * 0.5, m);
      ctx.fill();
    } else if (kind === RAINBOW) {
      ctx.fillStyle = pal.rainbowEdge;
      ctx.beginPath(); ctx.arc(x, y + lip * 0.5, f, 0, TAU); ctx.fill();
      for (let k = 0; k < 6; k++) {
        ctx.fillStyle = pal.hues[k + 1]!.face;
        ctx.beginPath(); ctx.moveTo(x, y - lip * 0.5); ctx.arc(x, y - lip * 0.5, f, (k / 6) * TAU - Math.PI / 2, ((k + 1) / 6) * TAU - Math.PI / 2 + 0.02); ctx.fill();
      }
      ctx.fillStyle = pal.mark;
      ctx.beginPath(); ctx.arc(x, y - lip * 0.5, r * 0.3, 0, TAU); ctx.fill();
    } else if (kind === STONE) {
      disc(ctx, x, y - lip * 0.5, f, pal.stone.face, pal.stone.edge, lip, pal.stone.light);
      ctx.fillStyle = pal.stoneSpeck;
      ctx.beginPath();
      ctx.arc(x - r * 0.3, y + r * 0.2, r * 0.14, 0, TAU);
      ctx.moveTo(x + r * 0.42, y - r * 0.02); ctx.arc(x + r * 0.26, y - r * 0.02, r * 0.16, 0, TAU);
      ctx.moveTo(x + r * 0.16, y + r * 0.46); ctx.arc(x + r * 0.06, y + r * 0.46, r * 0.1, 0, TAU);
      ctx.fill();
    } else if (kind === SPLASH) {
      disc(ctx, x, y - lip * 0.5, f, pal.splash.face, pal.splash.edge, lip, pal.splash.light);
      // a drop in the middle and six flying off it
      ctx.fillStyle = pal.mark;
      ctx.beginPath();
      ctx.arc(x, y - lip * 0.5, r * 0.24, 0, TAU);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TAU + 0.52;
        ctx.moveTo(x + Math.cos(a) * r * 0.56 + r * 0.11, y - lip * 0.5 + Math.sin(a) * r * 0.56);
        ctx.arc(x + Math.cos(a) * r * 0.56, y - lip * 0.5 + Math.sin(a) * r * 0.56, r * 0.11, 0, TAU);
      }
      ctx.fill();
    } else if (kind === FLY) {
      const a = ctx.globalAlpha;
      ctx.globalAlpha = a * 0.62;
      disc(ctx, x, y - lip * 0.5, f, pal.clear.face, pal.clear.edge, lip, pal.clear.light);
      ctx.globalAlpha = a;
      this.sprites.drawFirefly(ctx, 'plain', x, y - lip * 0.3, r * 0.46, flap(now, id, this.reducedMotion), this.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(now / 260 + id * 1.7));
    }
  }

  private cluster(ctx: CanvasRenderingContext2D, s: GameState, dy: number, now: number): void {
    const u = this.unit;
    for (let r = 0; r < ROWS; r++) {
      const y = (R + (r + s.ceiling) * ROW_H) * u + dy;
      for (let c = 0, n = rowLen(s.parity, r); c < n; c++) {
        const k = s.grid[r * COLS + c]!;
        if (k) this.bubble(ctx, k, cellX(s, r, c) * u, y, R * u, now, r * COLS + c);
      }
    }
  }

  /** The dotted line of the shot's way: all of it with the place it lands in, up to the first wall, or only its
   * start (always so while a shot flies: the cluster is about to change, but the aim can be turned already, D-204). */
  private aimLine(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    const { unit: u, pal, way } = this;
    if (s.aim !== this.wayAim || s.rev !== this.wayRev) { trace(s, s.aim, way); this.wayAim = s.aim; this.wayRev = s.rev; }
    const shown = s.shot.on ? 'short' : previewOf(s);
    // (the last corner is the hop into the place: the line stops where the bubble touches)
    const corners = shown === 'bounce' && way.bounces > 0 ? 2 : way.r >= 0 ? way.n - 1 : way.n;
    let length = 0;
    for (let i = 1; i < corners; i++) length += Math.hypot(way.pts[i * 2]! - way.pts[i * 2 - 2]!, way.pts[i * 2 + 1]! - way.pts[i * 2 - 1]!);
    const whole = shown === 'full' || (shown === 'bounce' && way.bounces === 0);
    if (shown === 'short') length = Math.min(length, 3.4);
    const gap = 0.56;
    const start = 0.8 + (this.reducedMotion ? 0 : ((now / 900) % 1) * gap);
    ctx.fillStyle = pal.aim;
    ctx.beginPath();
    for (let d = start; d < length - (whole ? 0.35 : 0); d += gap) {
      pathPoint(way.pts, corners, d, this.pt);
      // the dots thin out towards the end of a line that is cut short
      const k = whole ? 1 : clamp01((length - d) / 1.6);
      const r = u * 0.085 * (0.5 + 0.5 * k);
      ctx.moveTo(this.pt.x * u + r, this.pt.y * u);
      ctx.arc(this.pt.x * u, this.pt.y * u, r, 0, TAU);
    }
    ctx.globalAlpha = 0.62;
    ctx.fill();
    if (whole && way.r >= 0) {
      // the place it will hang in, as a ghost of the bubble
      const x = way.pts[way.n * 2 - 2]! * u;
      const y = way.pts[way.n * 2 - 1]! * u;
      const t = this.tone(s.cur);
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = t.face;
      ctx.beginPath(); ctx.arc(x, y, R * u * 0.9, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = this.pal.dark ? t.light : t.edge;
      ctx.lineWidth = Math.max(2, u * 0.075);
      ctx.setLineDash(this.ghostDash);
      ctx.beginPath(); ctx.arc(x, y, R * u * 0.9, 0, TAU); ctx.stroke();
      ctx.setLineDash(NO_DASH);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------------- what pops, falls and flies off ---------------- */

  private gone(ctx: CanvasRenderingContext2D, now: number, dt: number): void {
    const { unit: u, x0, y0, pal } = this;
    const still = this.reducedMotion;
    const r = R * u;
    // pops: a quick swell and gone, with sparks in the bubble's colour
    for (const g of this.popping) {
      if (!g.on) continue;
      const age = (now - g.at) / POP_MS;
      if (age < 0) { this.bubble(ctx, g.kind, g.x * u, g.y * u, r, now, 0); continue; }
      if (!g.lit) {
        g.lit = true;
        const t = this.tone(g.kind);
        this.sparks.burst(x0 + g.x * u, y0 + g.y * u, t.face, 5, u * 4.6, u * 0.1, POP);
        this.sparks.burst(x0 + g.x * u, y0 + g.y * u, t.light, 3, u * 3.4, u * 0.07, POP);
      }
      if (age >= 1) { g.on = false; continue; }
      ctx.globalAlpha = 1 - age;
      this.bubble(ctx, g.kind === FLY ? 0 : g.kind, g.x * u, g.y * u, r * (still ? 1 : 1 + 0.42 * easeOutCubic(age)), now, 0);
      if (g.kind === FLY) { ctx.fillStyle = pal.clear.face; ctx.beginPath(); ctx.arc(g.x * u, g.y * u, r * (1 + 0.42 * age), 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    // drops: down with their own weight and into the water with a plop
    for (const g of this.falling) {
      if (!g.on) continue;
      if (now >= g.at) {
        if (still) { g.vy += dt; if (g.vy > 0.2) g.y = WATER_Y + 1; }
        else { g.vy += 46 * dt; g.x += g.vx * dt; g.y += g.vy * dt; }
        if (g.x < R || g.x > FIELD.w - R) { g.x = clamp(g.x, R, FIELD.w - R); g.vx = -g.vx; }
      }
      if (g.y >= WATER_Y) {
        g.on = false;
        this.take(this.rings, g.x, WATER_Y, 0, now);
        this.sparks.burst(x0 + g.x * u, y0 + WATER_Y * u, pal.white, 4, u * 4, u * 0.07, this.plop);
        continue;
      }
      this.bubble(ctx, g.kind === FLY ? 0 : g.kind, g.x * u, g.y * u, r, now, 0);
      if (g.kind === FLY) { ctx.globalAlpha = 0.5; ctx.fillStyle = pal.clear.face; ctx.beginPath(); ctx.arc(g.x * u, g.y * u, r * 0.94, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    }
    // the rings where they went under
    ctx.strokeStyle = pal.white;
    ctx.lineWidth = Math.max(1.5, u * 0.06);
    for (const g of this.rings) {
      if (!g.on) continue;
      const age = (now - g.at) / RING_MS;
      if (age >= 1) { g.on = false; continue; }
      ctx.globalAlpha = 0.7 * (1 - age);
      ctx.beginPath(); ctx.ellipse(g.x * u, g.y * u, u * (0.3 + 0.6 * age), u * (0.1 + 0.2 * age), 0, 0, TAU); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // the fireflies set free: up and away in a wavy line
    for (const g of this.freed) {
      if (!g.on) continue;
      const age = (now - g.at) / FREE_MS;
      if (age < 0) continue;
      if (age >= 1) { g.on = false; continue; }
      const x = (g.x + (still ? 0 : Math.sin(age * 9 + g.x) * 0.5)) * u;
      const y = (g.y - age * (still ? 0.6 : 4.5)) * u;
      ctx.globalAlpha = clamp01((1 - age) * 3);
      this.sprites.drawFirefly(ctx, 'plain', x, y, u * 0.3 * (1 + 0.3 * Math.sin(age * Math.PI)), flap(now, 3, still), 1);
      ctx.fillStyle = pal.gold;
      glint(ctx, x + u * 0.42, y - u * 0.36, u * 0.16 * (1 - age));
      ctx.globalAlpha = 1;
    }
  }

  /* ---------------- Oac, his pad and his bubbles ---------------- */

  private frog(ctx: CanvasRenderingContext2D, s: GameState, alpha: number, now: number): void {
    const { unit: u, pal, face } = this;
    const still = this.reducedMotion;
    const t = pal.looks[this.look];
    const cx = SHOOT.x * u;
    const padY = FROG.pad * u;

    // what he sits on, and the small leaf the next bubble waits on
    if (this.look === 'shell') {
      const lip = Math.max(2, u * 0.1);
      ctx.fillStyle = t.edge;
      ctx.beginPath(); ctx.ellipse(cx, padY + lip, u * 1.5, u * 0.5, 0, Math.PI, TAU); ctx.lineTo(cx + u * 0.5, padY + lip + u * 0.16); ctx.lineTo(cx - u * 0.5, padY + lip + u * 0.16); ctx.fill();
      ctx.fillStyle = t.face;
      ctx.beginPath(); ctx.ellipse(cx, padY, u * 1.5, u * 0.5, 0, Math.PI, TAU); ctx.lineTo(cx + u * 0.5, padY + u * 0.16); ctx.lineTo(cx - u * 0.5, padY + u * 0.16); ctx.fill();
      ctx.strokeStyle = t.light;
      ctx.lineWidth = Math.max(1.5, u * 0.06);
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = -3; i <= 3; i++) { ctx.moveTo(cx + i * u * 0.1, padY + u * 0.08); ctx.lineTo(cx + Math.sin(i * 0.42) * u * 1.3, padY - Math.cos(i * 0.42) * u * 0.4); }
      ctx.stroke();
    } else {
      this.pad(ctx, cx, padY, u * 1.5, t, -Math.PI / 2 - 0.9);
      if (this.look === 'flower') this.lotus(ctx, cx - u * 1.02, padY + u * 0.04, u * 0.4);
      if (this.look === 'gold') {
        ctx.fillStyle = pal.white;
        const k = still ? 1 : 0.6 + 0.4 * Math.sin(now / 300);
        glint(ctx, cx - u * 1.0, padY - u * 0.08, u * 0.2 * k);
        glint(ctx, cx + u * 1.12, padY + u * 0.1, u * 0.14 * (1.6 - k));
      }
    }
    this.pad(ctx, NEXT.x * u, (NEXT.y + 0.5) * u, u * 0.72, t, 0.6);

    // Oac: his eyes follow the aim, his cheeks puff as he blows, a hop when it goes well
    const blow = clamp01((now - this.blowAt) / 300);
    const cheer = clamp01(1 - (now - this.cheerAt) / 800);
    const hop = still ? 0 : Math.abs(Math.sin(cheer * Math.PI * 2)) * cheer;
    face.blink = blinkAt(now);
    face.lookX = clamp(Math.sin(s.aim) * 1.4, -1, 1);
    face.lookY = -0.8;
    face.mood = s.status === 'lost' ? -1 : s.status === 'won' || cheer > 0 ? 1 : blow < 0.5 ? 2 : now - this.missAt < 700 ? -0.5 : 0.3;
    face.stretch = still ? 1 : 1 - 0.2 * Math.sin(blow * Math.PI) + hop * 0.1;
    drawFriend(ctx, 'oac', cx, (FROG.y - hop * 0.3) * u, FROG.u * u, face, 0);

    if (s.status !== 'playing') return;
    // the bubble he blows next, over his head, and the one that waits: they change places on a swap and move up after a shot
    const swapped = still ? 1 : clamp01(((s.step - s.swappedAt + alpha) * STEP_MS) / 170);
    const loaded = still ? 1 : clamp01(((s.step - s.firedAt + alpha) * STEP_MS) / 200);
    const k = easeOutCubic(Math.min(swapped, loaded));
    const bob = still ? 0 : Math.sin(now / 420) * 0.04;
    this.bubble(ctx, s.cur, lerp(NEXT.x, SHOOT.x, k) * u, (lerp(NEXT.y, SHOOT.y, k) + bob) * u, lerp(0.4, R, k) * u, now, 1);
    if (swapped < 1) {
      const j = easeOutCubic(swapped);
      this.bubble(ctx, s.next, lerp(SHOOT.x, NEXT.x, j) * u, lerp(SHOOT.y, NEXT.y, j) * u, lerp(R, 0.4, j) * u, now, 2);
    } else this.bubble(ctx, s.next, NEXT.x * u, NEXT.y * u, 0.4 * u * Math.max(0.05, easeOutBack(loaded)), now, 2);
    // two small arrows say the two can change places
    ctx.strokeStyle = pal.aim;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = Math.max(1.5, u * 0.06);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const ax = (SHOOT.x + NEXT.x) / 2 * u + u * 0.42;
    const ay = (NEXT.y - 0.62) * u;
    ctx.beginPath();
    ctx.arc(ax, ay, u * 0.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.moveTo(ax + u * 0.2, ay - u * 0.18); ctx.lineTo(ax + u * 0.19, ay - u * 0.05); ctx.lineTo(ax + u * 0.06, ay - u * 0.1);
    ctx.moveTo(ax + u * 0.19, ay + u * 0.06); ctx.arc(ax, ay, u * 0.2, Math.PI * 0.1, Math.PI * 0.9);
    ctx.moveTo(ax - u * 0.2, ay + u * 0.18); ctx.lineTo(ax - u * 0.19, ay + u * 0.05); ctx.lineTo(ax - u * 0.06, ay + u * 0.1);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}
