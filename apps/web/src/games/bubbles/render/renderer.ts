import type { Ghost } from '../../kit/duel';
import { Dice, Particles, ScorePops, Shake, Surface, TAU, clamp, clamp01, disc, easeInOut, easeOutBack, easeOutCubic, lerp, noise, starPath } from '../../kit/canvas';
import { blinkAt, drawFriend, newFace } from '../../kit/cast';
import { CollectibleSprites, collectiblePalette, flap, glint } from '../../kit/collectibles';
import { inPlace, placeOf, type Place } from '../../kit/place';
import type { Bleed } from '../../kit/run';
import type { Feeling } from '../../kit/watchers';
import type { StageRenderer } from '../../kit/session';
import { BREATH, COLS, FIELD, FLY, LIMIT_ROW, LINE_Y, MAX_COMBO, MORE_SHOTS, NEXT, PAINT, R, RAINBOW, ROWS, ROW_H, SHOOT, SPLASH, STEP_MS, STONE, cellX, isColor, isOut, lowestRow, missLimit, newTrace, pathPoint, previewOf, rowLen, trace } from '../engine/game';
import type { GameEvent, GameState, Kind } from '../engine/types';
import type { LookId } from '../looks';
import { later } from '../come';
import { LEAF, PlainBreaths } from './air';
import { drawGuests, drawOnPad, drawOtherOac, openAt, seat, type Open } from './life';
import type { Palette, Tone } from './palette';

/** A bubble that is popping or falling, a firefly flying off, a ring on the water: all kept in pools made once. */
interface Gone { on: boolean; x: number; y: number; vx: number; vy: number; kind: Kind; at: number; lit: boolean }
const pool = (n: number): Gone[] => Array.from({ length: n }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, kind: 0, at: 0, lit: false }));
const POP_MS = 240;
const FREE_MS = 1300;
const RING_MS = 420;
/** The frog's size (a friend's unit, in bubbles), where he sits and where his pad floats. */
const FROG = { u: 0.55, y: 12.45, pad: 13.02 } as const;
/** Where a bubble that fell meets the water. */
/** Two at once: where the other child's Oac sits, beside one's own on the pond's bed. */
const OTHER = { x: 0.95, y: 12.5, u: 0.56 } as const;
/** Their bubble is seen so far on its way (in his own size): it says that they blew, not where it went. */
const OTHER_BLOWS = 9;
const WATER_Y = FIELD.h - 0.3;
const NO_DASH: number[] = [];
/** How far a touch is felt in the cluster (bubbles) and for how long; the ring of a good shot; the swell that lifts a chance's rows. */
const JOLT = { far: 3.4, ms: 420 } as const;
const BLAST_MS = 460;
const SWELL_MS = 1000;
/** A chance's new bubbles: one after another they rise out of the pond to Oac. */
const MORE = { gap: 75, ms: 560 } as const;
/** A new cluster comes down once the last one has popped. */
const ARRIVE = { wait: 260, ms: 520 } as const;
/** At a win what still hangs pops from the bottom up, and Oac blows bubbles that rise and pop, over and over. */
const JOY = { wait: 380, row: 70, gap: 260, ms: 1900 } as const;
/** How long the sparks of a touch and of a pop live (made once: a frame makes nothing). */
const QUICK = { life: 230 };
const POP = { life: 400 };

/** A colour's sign as a path about (x, y): heart, drop, star, leaf, ring, crescent. */
function sign(ctx: CanvasRenderingContext2D, kind: Kind, x: number, y: number, m: number): void {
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

/** A bubble of a colour with its sign, about (x, y), `r` its radius. */
export function drawColour(ctx: CanvasRenderingContext2D, pal: Palette, kind: Kind, x: number, y: number, r: number): void {
  const lip = Math.max(1, r * 0.13);
  const t = pal.hues[kind]!;
  disc(ctx, x, y - lip * 0.5, r * 0.94, t.face, t.edge, lip, t.light);
  const m = r * 0.44;
  ctx.fillStyle = t.edge;
  sign(ctx, kind, x, y - lip * 0.5 + Math.max(1, r * 0.07), m);
  ctx.fill();
  ctx.fillStyle = pal.mark;
  sign(ctx, kind, x, y - lip * 0.5, m);
  ctx.fill();
}

/** A lily pad. */
export function drawPad(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, t: Tone, turn: number): void {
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
  /** The golden ones, over bubbles of every colour: they have a dark rim. */
  private readonly golds = new ScorePops(3);
  /** What a long breath won, until it is shown. */
  private readonly won = { x: 0, y: 0, points: 0, at: 0 };
  private readonly shake = new Shake();
  private readonly dice = new Dice(11);
  private readonly sprites: CollectibleSprites;
  private readonly popping = pool(64);
  private readonly falling = pool(72);
  private readonly freed = pool(8);
  /** Bubbles the thankful fireflies carry off, and the last dab of paint. */
  private readonly carried = pool(20);
  private readonly dab = { at: -1e9, x: 0, y: 0, kind: 0 };
  private readonly rings = pool(12);
  /** (plain until its drawings have come: come.ts) */
  private long = new PlainBreaths();
  private plain = true;
  private readonly by = { x: 0, y: 0 };
  private readonly off = { x: 0, y: 0 };
  /** The last press was a key's (the leaf then shows its key, not a hand). */
  private byKeys = false;
  private lastDraw = 0;
  /** When the frog last blew, cheered and missed. */
  private blowAt = -1e9;
  private cheerAt = -1e9;
  private missAt = -1e9;
  private wonAt = -1e9;
  private lostAt = -1e9;
  private moreAt = -1e9;
  private swellAt = -1e9;
  private clearedAt = -1e9;
  /** The last touch on the cluster (the bubbles round it give and spring back) and the last good shot. */
  private readonly jolt = { at: -1e9, x: 0, y: 0, k: 1 };
  private readonly blast = { at: -1e9, x: 0, y: 0, combo: 0 };
  /** Good shots in a row as last drawn: they circle the bubble on Oac, and scatter when the row ends. */
  private combo = 0;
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
  /** The open water about the field, what those on it feel, and how far they have swum (faster after a good shot). */
  private readonly open: Open = { left: 0, right: 0, x0: 0, x1: 0, floor: 0, bottom: 0, top: 0 };
  private readonly feel: Feeling = { now: 0, still: false, joy: 0, gasp: false };
  private swum = 0;
  /** What the friends on the pads look at: the shot, or the bubble that waits for it. */
  private readonly watch = { x: 0, y: 0 };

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
  /** Whether the hand at the leaf shows the key for it. */
  playedBy(keys: boolean): void { this.byKeys = keys; }

  /** Whether a press at a place in the box is on the leaf where long breaths are kept. */
  onLeaf(px: number, py: number, wide = 1): boolean {
    const u = this.unit;
    return Math.hypot(px - (this.x0 + LEAF.x * u), py - (this.y0 + LEAF.y * u)) <= Math.max(34, u * 0.95) * wide;
  }

  /** A new run: nothing of the last one stays on the picture. */
  reset(): void {
    this.sparks.clear();
    this.points.clear(); this.golds.clear();
    this.won.points = 0;
    this.shake.clear();
    for (const list of [this.popping, this.falling, this.freed, this.carried, this.rings]) for (const g of list) g.on = false;
    this.blowAt = this.cheerAt = this.missAt = this.wonAt = this.lostAt = this.moreAt = this.swellAt = this.clearedAt = this.jolt.at = this.blast.at = this.dab.at = -1e9;
    this.combo = 0;
    this.wayRev = -1;
    this.long.reset();
  }

  private take(list: Gone[], x: number, y: number, kind: Kind, at: number): Gone {
    let g = list[0]!;
    for (const o of list) { if (!o.on) { g = o; break; } if (o.at < g.at) g = o; }
    g.on = true; g.x = x; g.y = y; g.vx = 0; g.vy = 0; g.kind = kind; g.at = at; g.lit = false;
    return g;
  }

  private tone(kind: Kind): Tone {
    const p = this.pal;
    return isColor(kind) ? p.hues[kind]! : kind === STONE ? p.stone : kind === SPLASH ? p.splash : kind === FLY ? p.clear : kind === PAINT ? p.paint : kind === BREATH ? p.air : p.hues[5]!;
  }

  /** What a step reported, as sparks, numbers and a shake. All places are in bubbles; the picture's own are in pixels. */
  onEvents(events: readonly GameEvent[], now: number): void {
    const { unit: u, x0, y0, pal } = this;
    const still = this.reducedMotion;
    // a chance that clears the lowest rows comes right after them; one that brings more bubbles does not
    const chance = events.findIndex((e) => e.type === 'chance');
    const before = events[chance - 1]?.type;
    const swell = before === 'pop' || before === 'drop' || before === 'fly';
    // (paint is seen to spread before what it painted pops)
    const wait = still ? 0 : swell ? 280 : events.some((e) => e.type === 'paint') ? 260 : 0;
    this.long.hear(events, now, still, (kind, x, y, vx, vy) => { const g = this.take(this.falling, x, y, kind, now); g.vx = vx; g.vy = vy; });
    for (const e of events) {
      if (e.type === 'pop') this.take(this.popping, e.x, e.y, e.kind, now + wait + (still ? 0 : Math.min(e.i, 18) * 30));
      else if (e.type === 'drop') {
        // (what hung on them holds on for a moment, trembles, and lets go)
        const g = this.take(this.falling, e.x, e.y, e.kind, now + wait + (still ? 0 : 120 + Math.min(e.i, 18) * 24));
        g.vx = this.dice.spread() * 1.6;
        g.vy = -1.5 - this.dice.next() * 2;
      } else if (e.type === 'fly') this.take(this.freed, e.x, e.y, FLY, now + 120);
      else if (e.type === 'paint') {
        if (e.first) { this.dab.at = now; this.dab.x = e.x; this.dab.y = e.y; this.dab.kind = e.kind; }
        this.sparks.burst(x0 + e.x * u, y0 + e.y * u, pal.hues[e.kind]!.face, e.first ? 8 : 3, u * 3.4, u * 0.12, POP);
      } else if (e.type === 'thanks') {
        // one after another they are taken by their tops and carried up and away
        const g = this.take(this.carried, e.x, e.y, e.kind, now + (still ? 0 : 350 + Math.abs(e.x - 5) * 60));
        g.vx = this.dice.spread() * 0.5;
        if (e.n) this.cheerAt = now;
      } else if (e.type === 'shoot') { this.blowAt = now; if (!still) this.take(this.rings, SHOOT.x, FROG.pad + 0.12, 0, now).vx = 2.1; }
      else if (e.type === 'bounce') this.sparks.burst(x0 + (e.x < FIELD.w / 2 ? 0 : FIELD.w) * u, y0 + e.y * u, pal.white, 4, u * 3, u * 0.07, QUICK);
      else if (e.type === 'land') {
        this.sparks.burst(x0 + e.x * u, y0 + e.y * u, this.tone(e.kind).light, 3, u * 2.4, u * 0.06, QUICK);
        this.jolt.at = now; this.jolt.x = e.x; this.jolt.y = e.y; this.jolt.k = 1;
      } else if (e.type === 'burst') {
        this.jolt.k = 1.3 + Math.min(MAX_COMBO, e.combo) * 0.15;
        this.blast.at = now; this.blast.x = e.x; this.blast.y = e.y; this.blast.combo = e.combo;
        this.points.add(x0 + e.x * u, y0 + (e.y - 0.7) * u, e.points, e.combo >= 3 ? pal.gold : pal.inkText, now, e.combo >= 3 || e.dropped >= 4, u * 2);
        if (e.combo >= 2 || e.dropped >= 3 || e.flies) this.cheerAt = now;
      } else if (e.type === 'breathe') { this.blowAt = now; if (!still) this.take(this.rings, SHOOT.x, FROG.pad + 0.12, 0, now).vx = 2.6; }
      else if (e.type === 'swept') {
        if (!e.carried) continue;
        this.jolt.at = now; this.jolt.x = e.x; this.jolt.y = e.y; this.jolt.k = 1.7;
        // (the number stands clear of the bubbles that tumble out, over them or beside them, and a moment after them)
        const over = e.y > 4.2;
        const { won } = this;
        won.x = x0 + (over ? clamp(e.x, 1.5, FIELD.w - 1.5) : e.x + (e.x > FIELD.w / 2 ? -3.3 : 3.3)) * u;
        won.y = y0 + (over ? e.y - 2.6 : Math.max(1.6, e.y - 0.3)) * u;
        won.points = e.points; won.at = now + (still ? 0 : 200);
        this.sparks.burst(x0 + e.x * u, y0 + e.y * u, pal.white, 10, u * 7, u * 0.1, POP);
        this.cheerAt = now;
      } else if (e.type === 'miss') {
        this.missAt = now;
        if (this.combo > 1) this.sparks.burst(x0 + SHOOT.x * u, y0 + SHOOT.y * u, pal.gold, this.combo * 2, u * 3.4, u * 0.08, POP);
      }
      else if (e.type === 'sink') this.shake.kick(u * (e.danger ? 0.2 : 0.1));
      else if (e.type === 'lost') { this.missAt = this.lostAt = now; this.shake.kick(u * 0.12); }
      else if (e.type === 'chance') {
        this.cheerAt = now;
        if (swell) this.swellAt = now;
        else { this.moreAt = now; this.points.say(x0 + SHOOT.x * u, y0 + (SHOOT.y - 1.4) * u, `+${MORE_SHOTS}`, pal.inkText, now); }
      } else if (e.type === 'won' || e.type === 'cleared') {
        this.cheerAt = now;
        if (e.type === 'won') this.wonAt = now; else this.clearedAt = now;
        // (a number of its own, not added to the last shot's)
        if (e.type === 'cleared') this.golds.add(x0 + (FIELD.w / 2) * u, y0 + 5 * u, e.bonus, pal.gold, now, true, 0);
        for (let k = 1; k <= 6; k++) this.sparks.burst(x0 + (k * 1.43) * u, y0 + 3 * u, pal.hues[k]!.face, 7, u * 7, u * 0.11, this.party);
      }
    }
  }

  /** The record falls: a fountain of gold from each lower corner of the board. */
  record(now: number): void {
    const { unit: u, x0, y0, pal } = this;
    this.cheerAt = now;
    for (const side of [-1, 1]) this.sparks.burst(side < 0 ? x0 + u * 0.3 : x0 + (FIELD.w - 0.3) * u, y0 + FIELD.h * u, pal.gold, 16, u * 16, u * 0.12, { gravity: u * 14, angle: -Math.PI / 2 - side * 0.28, fan: 0.26, life: 1300, square: true });
  }

  draw(s: GameState, alpha: number, now: number, other?: Ghost | null): void {
    const place = placeOf(s.cfg);
    if (place !== this.place) { this.place = place; this.pal = inPlace(this.base, place); }
    const { surface: sf, pal } = this;
    const ctx = sf.begin();
    const u = this.unit;
    const still = this.reducedMotion;
    const dt = Math.min(0.05, Math.max(0, (now - this.lastDraw) / 1000));
    const last = this.lastDraw;
    this.lastDraw = now;
    this.sparks.reduced = still;
    this.shake.reduced = still;
    this.shake.step(dt);

    if (this.plain && later && !s.shot.on) { this.plain = false; this.long = new later.LongBreaths(); }
    const { feel, open: o } = this;
    feel.now = now; feel.still = still;
    feel.gasp = s.status === 'lost';
    feel.joy = s.status === 'won' ? 1 : feel.gasp ? 0 : clamp01(1 - (now - this.cheerAt) / 1300);
    if (!still) this.swum += dt * (1 + feel.joy * 2.6);
    o.left = sf.left; o.right = sf.right; o.x0 = this.x0; o.x1 = this.x0 + FIELD.w * u; o.floor = this.y0 + FIELD.h * u; o.bottom = sf.bottom; o.top = sf.top;
    if (s.shot.on) { pathPoint(s.shot.pts, s.shot.n, s.shot.at, this.pt); this.watch.x = this.x0 + this.pt.x * u; this.watch.y = this.y0 + this.pt.y * u; }
    else { this.watch.x = this.x0 + SHOOT.x * u; this.watch.y = this.y0 + SHOOT.y * u; }
    this.pond(ctx, now);

    ctx.save();
    ctx.translate(this.x0 + this.shake.x, this.y0 + this.shake.y);
    if (other) this.drawOther(ctx, other);
    // the cluster eases the last of its way down when the ceiling moves or a row comes in
    const slid = still ? 1 : clamp01(((s.step - s.sunkAt + alpha) * STEP_MS) / 280);
    let dy = (easeOutBack(slid) - 1) * ROW_H * u;
    // a whole new cluster comes down from over the log
    const fresh = still ? 1 : (now - this.clearedAt - ARRIVE.wait) / ARRIVE.ms;
    if (fresh < 1) dy = (easeOutCubic(clamp01(fresh)) - 1) * (lowestRow(s.grid) + 2) * ROW_H * u;
    const low = lowestRow(s.grid) + s.ceiling;
    const endless = s.cfg.mode === 'endless';

    // the line the cluster must not reach: shown where a ceiling comes down or rows come in, and whenever the cluster hangs
    // low; a pond won has nothing left to come down
    if (s.status !== 'won' && (endless || s.cfg.sinkEvery > 0 || low >= LIMIT_ROW - 4)) {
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

    this.log(ctx, s, fresh < 1 ? 0 : dy, now);
    const aimsLong = s.status === 'playing' && s.loaded > 0 && !s.shot.on;
    if (aimsLong) this.long.band(ctx, pal, s, u, now, still);
    else if (s.status === 'playing') this.aimLine(ctx, s, now);
    if (fresh < 1) { ctx.save(); ctx.beginPath(); ctx.rect(-u, -u * 0.1, (FIELD.w + 2) * u, FIELD.h * u); ctx.clip(); }
    this.cluster(ctx, s, dy, now, last);
    if (aimsLong) this.long.rims(ctx, pal, s, u, now, still);
    if (fresh < 1) ctx.restore();
    if (now - this.swellAt < SWELL_MS && !still) this.swell(ctx, now);
    this.ripple(ctx, now);
    if (s.shot.on) {
      if (s.shot.kind === BREATH) this.long.flight(ctx, pal, s, lerp(s.shot.pat, s.shot.at, alpha), u, now, dt, still, (g, k, x, y, r, t, id) => this.bubble(g, k, x, y, r, t, id));
      else this.flight(ctx, s, alpha, now);
    }
    this.long.burst(ctx, pal, u, now, still);
    this.gone(ctx, now, dt);
    this.frog(ctx, s, alpha, now, dt);
    ctx.restore();

    this.sparks.draw(ctx, dt);
    if (this.won.points && now >= this.won.at) { this.golds.add(this.won.x, this.won.y, this.won.points, pal.gold, now, true, u * 2); this.won.points = 0; }
    this.points.draw(ctx, now, clamp(u * 0.56, 14, 28), this.font, pal.field, still, this.x0, this.x0 + FIELD.w * u);
    this.golds.draw(ctx, now, clamp(u * 0.56, 14, 28), this.font, pal.goldRim, still, this.x0, this.x0 + FIELD.w * u);
  }

  /**
   * Two at once: what the other child does. Their Oac sits beside one's own, small and faint, leans with their aim and
   * holds a short line the way it points; a ring leaves him as they blow, and is soon gone. Nothing of it reaches the
   * cluster: theirs is another one after the first bubble, and where they aim would only lead astray.
   */
  private drawOther(ctx: CanvasRenderingContext2D, g: Ghost): void {
    const { unit: u } = this;
    const [x, y, r] = [OTHER.x * u, OTHER.y * u, OTHER.u * u];
    const [aim, way, flown, kept] = g.now as readonly [number, number, number, number];
    // (by day white with a line of their colour: a green frog in blue on a green leaf is a stain)
    const white = this.pal.dark ? 0 : 0.5;
    const lean = Math.round(aim * 4) / 4;
    const blows = flown > 0 && flown < 5 ? 1 : 0;
    const at = g.at(0);
    const top = y - r * 1.25;
    ctx.beginPath();
    for (let i = 0; i < 3 && !flown; i++) { const d = r * (1 + i * 0.62); ctx.moveTo(x + Math.sin(at) * d + r * 0.15, top - Math.cos(at) * d); ctx.arc(x + Math.sin(at) * d, top - Math.cos(at) * d, r * 0.15, 0, TAU); }
    if (!flown) g.shape(ctx);
    // the long breaths they keep: small rings on his belly
    for (let i = 0; i < kept; i++) g.figure(ctx, x + r * (kept > 1 ? i - 0.5 : 0) * 0.85, y + r * 0.72, r * 0.5, 'kept', (c) => { c.beginPath(); c.arc(0, 0, r * 0.4, 0, TAU); c.arc(0, 0, r * 0.26, 0, TAU, true); c.fill(); }, 1, white);
    if (flown > 0 && flown < OTHER_BLOWS) {
      const d = r * (0.9 + (g.at(2) || flown) * 0.34);
      g.figure(ctx, x + Math.sin(way) * d, top - Math.cos(way) * d, r * 0.7, 'ring', (c) => { c.beginPath(); c.arc(0, 0, r * 0.62, 0, TAU); c.arc(0, 0, r * 0.4, 0, TAU, true); c.fill(); }, 1 - 0.6 * (flown / OTHER_BLOWS), white);
    }
    g.figure(ctx, x, y, r * 2, `oac ${lean} ${blows}`, (c) => {
      c.rotate(Math.sin(lean) * 0.13);
      drawOtherOac(c, r, Math.sin(lean), !!blows);
    }, 1, white);
  }

  /* ---------------- the pond ---------------- */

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
      const at = (noise(i * 17 + 6) * span + this.swum * u * (0.22 + noise(i + 8) * 0.2)) % span;
      const x = way > 0 ? sf.left - u * 2 + at : sf.right + u * 2 - at;
      const y = koi === 2 ? bottom + under * (0.34 + i * 0.36) : sf.top + sf.fullH * (0.28 + ((i * 0.37) % 0.62));
      this.fish(ctx, x, y + (still ? 0 : Math.sin(now / 1500 + i * 2) * u * 0.12), u * (0.5 + noise(i + 90) * 0.16), way, i, now);
    }
    if (this.place !== 2) drawGuests(ctx, pal, this.place, this.open, u, this.swum, this.feel);
    // lily pads beside the field and under it, each where its number says, some in flower
    const count = Math.max(4, Math.round((sf.fullW * sf.fullH) / (u * u * 46)));
    for (let i = 0; i < count; i++) {
      const rx = u * (0.6 + noise(i * 5 + 1) * 0.5);
      const x = sf.left + noise(i * 13 + 2) * sf.fullW;
      const y = sf.top + (0.2 + noise(i * 29 + 3) * 0.78) * sf.fullH;
      if (x > x0 - rx - u * 0.3 && x < right + rx + u * 0.3 && y < bottom + rx * 0.5 + u * 0.3) continue;
      if (!openAt(this.open, u, x, y, rx)) continue;
      drawPad(ctx, x, y, rx, pal.leaf, noise(i * 3 + 4) * TAU);
      if (i % 3 === 0) this.lotus(ctx, x + rx * 0.2, y - rx * 0.05, rx * 0.42);
    }
    for (let i = 3; i >= 0; i--) {
      const at = seat(this.open, u, i);
      if (!at) continue;
      drawPad(ctx, at.x, at.y, at.r, pal.leaf, i * 1.7 + 0.8);
      drawOnPad(ctx, at, u, i, this.place, this.feel, this.watch.x, this.watch.y);
    }
    if (side < u * 0.9 && under > u * 2.2) {
      // a tall screen has all its open water under the field: a lily in flower there, to the right
      drawPad(ctx, right - u * 2.1, bottom + under * 0.52, u * 0.95, pal.leaf, 2.2);
      this.lotus(ctx, right - u * 1.95, bottom + under * 0.52 - u * 0.05, u * 0.42);
      drawPad(ctx, right - u * 3.6, bottom + under * 0.74, u * 0.6, pal.leaf, 0.6);
    }
    // (dragonflies are over the leaves, ducks and turtles among them)
    if (this.place === 2) drawGuests(ctx, pal, 2, this.open, u, this.swum, this.feel);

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

  /** One bubble about (x, y) in pixels, `r` its radius. `id` tells fireflies apart (their wings beat out of step). */
  private bubble(ctx: CanvasRenderingContext2D, kind: Kind, x: number, y: number, r: number, now: number, id: number): void {
    const pal = this.pal;
    const lip = Math.max(1, r * 0.13);
    // the face is a little smaller than the place, so neighbours do not run together
    const f = r * 0.94;
    if (isColor(kind)) {
      drawColour(ctx, pal, kind, x, y, r);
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
    } else if (kind === PAINT) {
      // a white bubble with a brush across it and three dabs of colour round it
      disc(ctx, x, y - lip * 0.5, f, pal.paint.face, pal.paint.edge, lip, pal.paint.light);
      const cy = y - lip * 0.5;
      for (const [k, a] of [[1, -2.5], [4, 2.3], [2, 0.75]] as const) {
        ctx.fillStyle = pal.hues[k]!.face;
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.58, cy + Math.sin(a) * r * 0.58, r * 0.2, 0, TAU); ctx.fill();
      }
      ctx.lineCap = 'round';
      ctx.strokeStyle = pal.log.face; ctx.lineWidth = r * 0.2;
      ctx.beginPath(); ctx.moveTo(x + r * 0.58, cy - r * 0.58); ctx.lineTo(x + r * 0.06, cy - r * 0.06); ctx.stroke();
      ctx.fillStyle = pal.hues[5]!.face;
      ctx.beginPath(); ctx.moveTo(x - r * 0.46, cy + r * 0.46);
      ctx.quadraticCurveTo(x - r * 0.44, cy - r * 0.08, x - r * 0.08, cy - r * 0.16); ctx.lineTo(x + r * 0.16, cy + r * 0.08);
      ctx.quadraticCurveTo(x + r * 0.08, cy + r * 0.44, x - r * 0.46, cy + r * 0.46); ctx.fill();
    } else if (kind === FLY) {
      const a = ctx.globalAlpha;
      ctx.globalAlpha = a * 0.62;
      disc(ctx, x, y - lip * 0.5, f, pal.clear.face, pal.clear.edge, lip, pal.clear.light);
      ctx.globalAlpha = a;
      this.sprites.drawFirefly(ctx, 'plain', x, y - lip * 0.3, r * 0.46, flap(now, id, this.reducedMotion), this.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(now / 260 + id * 1.7));
    }
  }

  private cluster(ctx: CanvasRenderingContext2D, s: GameState, dy: number, now: number, last: number): void {
    const { unit: u, jolt } = this;
    const still = this.reducedMotion;
    const t = still ? 1 : clamp01((now - jolt.at) / JOLT.ms);
    const e = t < 1 ? Math.sin(t * Math.PI * 3) * (1 - t) * (1 - t) * jolt.k : 0;
    const won = s.status === 'won';
    // a lost round lets the cluster hang a little lower, and it sways there
    const lost = s.status === 'lost' && !still ? now - this.lostAt : -1;
    const sag = lost >= 0 ? easeInOut(clamp01(lost / 700)) : 0;
    const deep = won ? lowestRow(s.grid) : 0;
    // (they hung quite still between two shots; a few hundredths of a bubble, so an aim is never put out by it)
    const idle = !still && s.status === 'playing';
    const blows = s.shot.on && s.shot.kind === BREATH && !still;
    if (blows) pathPoint(s.shot.pts, s.shot.n, s.shot.at, this.by);
    for (let r = 0; r < ROWS; r++) {
      const cy = R + (r + s.ceiling) * ROW_H;
      const y = cy * u + dy + sag * (r + 1) * u * 0.02;
      const sway = sag ? Math.sin(now / 620 + r * 0.4) * sag * (r + 1) * u * 0.008 : 0;
      for (let c = 0, n = rowLen(s.parity, r); c < n; c++) {
        const k = s.grid[r * COLS + c]!;
        if (!k) continue;
        const cx = cellX(s, r, c);
        if (won) {
          const at = this.wonAt + (still ? 0 : JOY.wait + (deep - r) * JOY.row + c * 16);
          if (now >= at) { if (last < at) this.take(this.popping, cx, cy, k, now); continue; }
        }
        let ox = sway;
        let oy = 0;
        let grow = 1;
        if (e) {
          const dx = cx - jolt.x;
          const ly = cy - jolt.y;
          const d = Math.hypot(dx, ly);
          if (d < 0.3) grow = 1 - e * 0.16;
          else if (d < JOLT.far) { const w = ((1 - d / JOLT.far) * e * 0.2 * u) / d; ox += dx * w; oy += ly * w; }
        }
        if (blows) { this.long.lean(s, this.by, cx, cy, this.off); ox += this.off.x * u; oy += this.off.y * u; }
        if (idle) {
          // a slow swell runs through them from side to side, and each lifts and grows a little as it goes by
          const w = Math.sin(now / 520 - cx * 0.55 - r * 0.3);
          oy -= w * u * 0.022;
          if (w > 0.8 && grow === 1) grow = 1 + (w - 0.8) * 0.2;
        }
        this.bubble(ctx, k, cx * u + ox, y + oy, R * u * grow, now, r * COLS + c);
      }
    }
  }

  /** The shot on its way: drawn out along it, with the small bubbles it leaves behind (golden ones in a row of good shots). */
  private flight(ctx: CanvasRenderingContext2D, s: GameState, alpha: number, now: number): void {
    const { unit: u, pal, pt } = this;
    const at = lerp(s.shot.pat, s.shot.at, alpha);
    const { pts, n, kind } = s.shot;
    if (this.reducedMotion) { pathPoint(pts, n, at, pt); this.bubble(ctx, kind, pt.x * u, pt.y * u, R * u, now, 0); return; }
    const hot = s.combo >= 2;
    const t = this.tone(kind);
    ctx.fillStyle = hot ? pal.gold : t.face;
    for (let i = 1; i <= (hot ? 7 : 5); i++) {
      const d = at - i * 0.42;
      if (d < 0.5) break;
      pathPoint(pts, n, d, pt);
      ctx.globalAlpha = 0.5 - i * 0.055;
      ctx.beginPath(); ctx.arc((pt.x + Math.sin(d * 5) * 0.06 * i) * u, pt.y * u, u * (0.27 - i * 0.03), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    pathPoint(pts, n, Math.max(0, at - 0.2), pt);
    const bx = pt.x, by = pt.y;
    pathPoint(pts, n, at, pt);
    const a = Math.atan2(pt.y - by, pt.x - bx);
    const k = 0.13 * clamp01(at / 1.2);
    ctx.save();
    ctx.translate(pt.x * u, pt.y * u);
    ctx.rotate(a); ctx.scale(1 + k, 1 - k); ctx.rotate(-a);
    this.bubble(ctx, kind, 0, 0, R * u, now, 0);
    ctx.restore();
  }

  /** The ring that opens from a good shot, wider with every one in a row and golden from the third. */
  private ripple(ctx: CanvasRenderingContext2D, now: number): void {
    const { unit: u, pal, blast: b } = this;
    const age = (now - b.at) / BLAST_MS;
    if (age < 0 || age >= 1 || this.reducedMotion) return;
    const c = Math.min(MAX_COMBO, b.combo);
    for (let i = 0; i < (c >= 4 ? 2 : 1); i++) {
      ctx.globalAlpha = 0.85 * (1 - age);
      ctx.strokeStyle = c >= 3 ? pal.gold : pal.white;
      ctx.lineWidth = Math.max(1.5, u * (0.1 + c * 0.03) * (1 - age));
      ctx.beginPath(); ctx.arc(b.x * u, b.y * u, u * (0.5 + (0.9 + c * 0.42) * easeOutCubic(age) * (1 - i * 0.35)), 0, TAU); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /** A chance at the line: the pond swells up to the lowest rows, takes them with it and ebbs away. */
  private swell(ctx: CanvasRenderingContext2D, now: number): void {
    const { unit: u, pal } = this;
    const t = (now - this.swellAt) / SWELL_MS;
    const up = t < 0.34 ? easeOutCubic(t / 0.34) : 1 - easeInOut((t - 0.34) / 0.66);
    const y = lerp(FIELD.h, LINE_Y - 2.6, up) * u;
    const left = -u * 0.15;
    const right = (FIELD.w + 0.15) * u;
    ctx.beginPath();
    ctx.moveTo(left, FIELD.h * u);
    for (let i = 0; i <= 20; i++) ctx.lineTo(lerp(left, right, i / 20), y + Math.sin(i * 0.95 + now / 110) * u * 0.18);
    ctx.lineTo(right, FIELD.h * u);
    ctx.closePath();
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = pal.water;
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = pal.white;
    ctx.lineWidth = u * 0.12;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) ctx.lineTo(lerp(left, right, i / 20), y + Math.sin(i * 0.95 + now / 110) * u * 0.18);
    ctx.stroke();
    ctx.globalAlpha = 1;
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
    // pops: the bubble swells, its skin opens into a ring and drops of its colour fly off
    for (const g of this.popping) {
      if (!g.on) continue;
      const age = (now - g.at) / POP_MS;
      if (age < 0) {
        const near = still ? 0 : clamp01(1 + (now - g.at) / 70);
        this.bubble(ctx, g.kind, g.x * u, g.y * u, r * (1 + 0.14 * near), now, 0);
        continue;
      }
      const t = this.tone(g.kind);
      if (!g.lit) {
        g.lit = true;
        this.sparks.burst(x0 + g.x * u, y0 + g.y * u, t.face, 6, u * 4.8, u * 0.11, POP);
        this.sparks.burst(x0 + g.x * u, y0 + g.y * u, t.light, 3, u * 3.4, u * 0.07, POP);
      }
      if (age >= 1) { g.on = false; continue; }
      const k = easeOutCubic(age);
      ctx.globalAlpha = 1 - age;
      ctx.strokeStyle = g.kind === FLY ? pal.clear.edge : t.face;
      ctx.lineWidth = Math.max(1.5, r * 0.5 * (1 - k));
      ctx.beginPath(); ctx.arc(g.x * u, g.y * u, r * (still ? 0.8 : 0.72 + 0.62 * k), 0, TAU); ctx.stroke();
      ctx.strokeStyle = pal.white;
      ctx.lineWidth = Math.max(1, r * 0.14 * (1 - age));
      ctx.beginPath(); ctx.arc(g.x * u, g.y * u, r * (still ? 0.6 : 0.4 + 0.66 * k), 0, TAU); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // the paint runs over all that the brush touched
    const wet = (now - this.dab.at) / 300;
    if (wet >= 0 && wet < 1) {
      ctx.fillStyle = pal.hues[this.dab.kind]!.face;
      ctx.globalAlpha = 0.55 * (1 - wet * wet);
      ctx.beginPath();
      const reach = (still ? 1 : 0.35 + 0.65 * easeOutCubic(wet)) * 1.5 * u;
      ctx.arc(this.dab.x * u, this.dab.y * u, reach * 0.86, 0, TAU);
      for (let k = 0; k < 7; k++) { const a = k * 0.9 + 0.3; const q = reach * (0.8 + 0.12 * (k % 3)); ctx.moveTo((this.dab.x + 0) * u + Math.cos(a) * q, this.dab.y * u + Math.sin(a) * q); ctx.arc(this.dab.x * u + Math.cos(a) * q, this.dab.y * u + Math.sin(a) * q, reach * 0.24, 0, TAU); }
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // carried off: a firefly over each, up it goes, swaying, and out of sight
    for (const g of this.carried) {
      if (!g.on) continue;
      const age = (now - g.at) / 1000;
      const up = age <= 0 ? 0 : still ? 0 : age * age * 7;
      const y = g.y - up;
      if (y < -1.5 || (still && age > 0.6)) { g.on = false; continue; }
      const x = (g.x + (age > 0 && !still ? Math.sin(age * 5 + g.x) * 0.16 + g.vx * age : 0)) * u;
      if (still) ctx.globalAlpha = clamp01(1 - age / 0.6);
      this.bubble(ctx, g.kind, x, y * u, r, now, 0);
      const come = still ? 1 : clamp01(1 + age / 0.35);
      this.sprites.drawFirefly(ctx, 'plain', x + (1 - come) * u * 3, (y - 0.72 - (1 - come) * 2) * u, r * 0.5, flap(now, Math.round(g.x * 3), still), 0.9);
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
        this.take(this.rings, g.x, WATER_Y, 0, now).vx = 1;
        this.sparks.burst(x0 + g.x * u, y0 + WATER_Y * u, pal.white, 4, u * 4, u * 0.07, this.plop);
        continue;
      }
      // (long as it falls, and trembling while it still holds on)
      const v = still ? 0 : clamp01(g.vy / 26) * 0.16;
      const hold = still || now >= g.at ? 0 : Math.sin(now / 16 + g.x) * u * 0.05;
      ctx.save();
      ctx.translate(g.x * u + hold, g.y * u);
      if (v > 0) ctx.scale(1 - v, 1 + v);
      this.bubble(ctx, g.kind === FLY ? 0 : g.kind, 0, 0, r, now, 0);
      ctx.restore();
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
      ctx.beginPath(); ctx.ellipse(g.x * u, g.y * u, u * g.vx * (0.3 + 0.6 * age), u * g.vx * (0.1 + 0.2 * age), 0, 0, TAU); ctx.stroke();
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
      if (!still) {
        // the light it leaves behind as it winds its way up
        ctx.fillStyle = pal.gold;
        for (let i = 1; i <= 5; i++) {
          const b = age - i * 0.035;
          if (b > 0) glint(ctx, (g.x + Math.sin(b * 9 + g.x) * 0.5) * u, (g.y - b * 4.5) * u, u * 0.15 * (1 - i * 0.15));
        }
      }
      this.sprites.drawFirefly(ctx, 'plain', x, y, u * 0.3 * (1 + 0.3 * Math.sin(age * Math.PI)), flap(now, 3, still), 1);
      ctx.fillStyle = pal.gold;
      glint(ctx, x + u * 0.42, y - u * 0.36, u * 0.16 * (1 - age));
      ctx.globalAlpha = 1;
    }
  }

  /* ---------------- Oac, his pad and his bubbles ---------------- */

  private frog(ctx: CanvasRenderingContext2D, s: GameState, alpha: number, now: number, dt: number): void {
    const { unit: u, pal, face } = this;
    const still = this.reducedMotion;
    const t = pal.looks[this.look];
    const cx = SHOOT.x * u;
    // the leaf rides on the water, and goes down a little under him as he blows
    const blow = clamp01((now - this.blowAt) / 300);
    // (a long breath takes all he has: he goes down further, and is flat for a moment)
    const long = clamp01((now - this.long.blownAt) / 620);
    const hic = still ? 0 : this.long.hic(now);
    const puffed = s.loaded ? this.long.loading(s, alpha, still) : 0;
    const dip = still ? 0 : Math.sin(now / 950) * 0.025 + Math.sin(blow * Math.PI) * 0.09 + Math.sin(long * Math.PI) * 0.12 - hic * 0.06;
    const padY = (FROG.pad + dip) * u;
    const won = s.status === 'won' && !still ? now - this.wonAt : -1;
    if (won >= 0) {
      // water lilies open round him
      for (let i = 0; i < 4; i++) {
        const k = easeOutBack(clamp01((won - 200 - i * 130) / 420));
        if (k > 0.02) this.lotus(ctx, cx + (i - 1.5) * u * 2.35, padY + u * (i % 3 ? 0.62 : 0.3), u * 0.5 * k);
      }
    }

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
      drawPad(ctx, cx, padY, u * 1.5, t, -Math.PI / 2 - 0.9);
      if (this.look === 'flower') this.lotus(ctx, cx - u * 1.02, padY + u * 0.04, u * 0.4);
      if (this.look === 'gold') {
        ctx.fillStyle = pal.white;
        const k = still ? 1 : 0.6 + 0.4 * Math.sin(now / 300);
        glint(ctx, cx - u * 1.0, padY - u * 0.08, u * 0.2 * k);
        glint(ctx, cx + u * 1.12, padY + u * 0.1, u * 0.14 * (1.6 - k));
      }
    }
    drawPad(ctx, NEXT.x * u, (NEXT.y + 0.5) * u, u * 0.72, t, 0.6);
    if (s.cfg.breathAt) drawPad(ctx, LEAF.x * u, (LEAF.y + 0.5) * u, u * 0.88, t, 2.2);

    // Oac: his eyes follow the aim, his cheeks puff as he blows, a hop when it goes well
    // (he leans with the aim, watches the shot fly, and holds his breath while the cluster hangs close)
    const cheer = clamp01(1 - (now - this.cheerAt) / 800);
    const hop = still ? 0 : won >= 0 ? Math.abs(Math.sin((won / 480) * Math.PI)) : Math.abs(Math.sin(cheer * Math.PI * 2)) * cheer;
    const near = lowestRow(s.grid) + s.ceiling >= LIMIT_ROW - 2;
    let look = Math.sin(s.aim);
    if (s.shot.on) { pathPoint(s.shot.pts, s.shot.n, s.shot.at, this.pt); look = (this.pt.x - SHOOT.x) / Math.max(1.5, Math.hypot(this.pt.x - SHOOT.x, this.pt.y - SHOOT.y)); }
    face.blink = blinkAt(now);
    face.lookX = s.status === 'playing' ? clamp(look * 1.4, -1, 1) : 0;
    face.lookY = s.status === 'playing' ? -0.8 : -0.3;
    face.mood = s.status === 'lost' ? 0 : s.status === 'won' || blow < 0.5 || long < 0.8 || hic > 0.1 ? 2 : puffed ? 0 : cheer > 0 ? 1 : now - this.missAt < 500 ? -0.3 : near ? 2 : 0.3;
    face.stretch = still ? 1 : 1 - 0.24 * Math.sin((long < 1 ? long : blow) * Math.PI) * (long < 1 ? 1.4 : 1) + (hop + hic) * 0.12 + puffed * (0.03 + 0.012 * Math.sin(now / 60));
    ctx.save();
    ctx.translate(cx, (FROG.pad + dip) * u);
    if (!still && s.status === 'playing') ctx.rotate(Math.sin(s.aim) * 0.13);
    drawFriend(ctx, 'oac', 0, (FROG.y - FROG.pad - hop * 0.45) * u, FROG.u * u, face, 0);
    if (puffed) this.long.cheeks(ctx, (FROG.y - FROG.pad - hop * 0.45) * u, FROG.u * u, s.loaded === 2 ? 1 + 0.22 * puffed : puffed, still ? 0 : now);
    ctx.restore();
    this.combo = s.combo;

    if (won >= 0) this.joy(ctx, won, now);
    else if (s.status === 'lost' && !still) this.sigh(ctx, now - this.lostAt, now);
    if (s.status !== 'playing') return;
    if (!still) { this.refill(ctx, now); this.long.hiccup(ctx, pal, u, now, SHOOT.x + 0.3, FROG.y - 0.1); }
    if (s.cfg.breathAt) this.long.leaf(ctx, pal, s, u, now, alpha, dt, still, this.byKeys, this.surface.h - this.y0);
    // the bubble he blows next, over his head, and the one that waits: they change places on a swap and move up after a shot
    const swapped = still ? 1 : clamp01(((s.step - s.swappedAt + alpha) * STEP_MS) / 170);
    const loaded = still ? 1 : clamp01(((s.step - s.firedAt + alpha) * STEP_MS) / 200);
    const k = easeOutCubic(Math.min(swapped, loaded));
    const bob = still ? 0 : Math.sin(now / 420) * 0.04;
    // (they pass each other in an arc, one over and one under)
    const arc = Math.sin(k * Math.PI) * 0.5;
    this.row(ctx, s, now, bob);
    // (while he holds a long breath his bubble waits on the leaf in its place, and comes back after it)
    const back = still ? 1 : clamp01(((s.step - Math.max(s.blownAt, s.loadedAt) + alpha) * STEP_MS) / 230);
    // (after the last bubble there is only the breath)
    const out = isOut(s) && (s.loaded > 0 || s.shot.kind === BREATH);
    if (out) { /* nothing waits */ } else if (s.loaded || (back < 1 && (s.blownAt > s.loadedAt || !s.loaded))) {
      const j = easeInOut(s.loaded > 1 ? 1 : back);
      const away = s.loaded ? j : 1 - j;
      this.bubble(ctx, s.cur, lerp(SHOOT.x, this.long.curX(), away) * u, (lerp(SHOOT.y, LEAF.y, away) + bob + (s.loaded === 1 || !s.loaded ? Math.sin(away * Math.PI) * 0.5 : 0)) * u, lerp(R, LEAF.r, away) * u, now, 1);
    } else this.bubble(ctx, s.cur, lerp(NEXT.x, SHOOT.x, k) * u, (lerp(NEXT.y, SHOOT.y, k) + bob - arc) * u, lerp(0.4, R, k) * u, now, 1);
    this.long.ready(ctx, pal, s, u, now, alpha, still, bob);
    if (out) return;
    if (swapped < 1) {
      const j = easeOutCubic(swapped);
      this.bubble(ctx, s.next, lerp(SHOOT.x, NEXT.x, j) * u, (lerp(SHOOT.y, NEXT.y, j) + arc) * u, lerp(R, 0.4, j) * u, now, 2);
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

  /** Good shots in a row: a small bubble for each circles the one on Oac; double points give it a golden rim, which flickers for its last shots. */
  private row(ctx: CanvasRenderingContext2D, s: GameState, now: number, bob: number): void {
    const { unit: u, pal } = this;
    const still = this.reducedMotion;
    const x = SHOOT.x * u;
    const y = (SHOOT.y + bob) * u;
    if (s.boost.double > 3 || (s.boost.double > 0 && (still || (now / 240) % 2 < 1.3))) {
      ctx.strokeStyle = pal.gold;
      ctx.lineWidth = Math.max(2, u * 0.1);
      ctx.beginPath(); ctx.arc(x, y, u * 0.6, 0, TAU); ctx.stroke();
    }
    const n = Math.min(MAX_COMBO, s.combo);
    if (n < 2) return;
    const t = pal.looks.gold;
    for (let i = 0; i < n; i++) {
      const a = (still ? -Math.PI / 2 : now / 620) + (i * TAU) / n;
      disc(ctx, x + Math.cos(a) * u * 0.8, y + Math.sin(a) * u * 0.8, u * 0.12, t.face, t.edge, Math.max(1, u * 0.03), t.light);
    }
  }

  /** More bubbles: they rise out of the pond one after another, each into Oac's cheeks. */
  private refill(ctx: CanvasRenderingContext2D, now: number): void {
    const { unit: u } = this;
    const age = now - this.moreAt;
    if (age > MORE.gap * MORE_SHOTS + MORE.ms) return;
    for (let i = 0; i < MORE_SHOTS; i++) {
      const t = (age - i * MORE.gap) / MORE.ms;
      if (t <= 0 || t >= 1) continue;
      const k = easeInOut(t);
      const from = SHOOT.x + (i % 2 ? 1 : -1) * (1.4 + (i >> 1) * 0.9);
      this.bubble(ctx, (i % 6) + 1, (lerp(from, SHOOT.x, k) + Math.sin(t * 7 + i) * 0.12) * u, (lerp(FIELD.h + 1.2, FROG.y + 0.1, k) - Math.sin(t * Math.PI) * 1.5) * u, u * 0.42 * (1 - 0.6 * k * k) * easeOutBack(clamp01(t * 4)), now, 0);
    }
  }

  /** A win: he blows bubble after bubble; they sway up, swell and pop. */
  private joy(ctx: CanvasRenderingContext2D, age: number, now: number): void {
    const { unit: u } = this;
    const first = Math.max(0, Math.ceil((age - 260 - JOY.ms) / JOY.gap));
    for (let i = first; i * JOY.gap < age - 260; i++) {
      const t = (age - 260 - i * JOY.gap) / JOY.ms;
      if (t >= 1) continue;
      const kind = (i % 6) + 1;
      const x = SHOOT.x + (noise(i * 7 + 3) - 0.5) * 8.4 * easeOutCubic(t) + Math.sin(t * 8 + i) * 0.18;
      const y = lerp(FROG.y - 0.4, 2 + noise(i * 5 + 1) * 5, easeOutCubic(t));
      if (t > 0.93) {
        const b = (t - 0.93) / 0.07;
        ctx.strokeStyle = this.pal.hues[kind]!.face;
        ctx.globalAlpha = 1 - b;
        ctx.lineWidth = Math.max(1.5, u * 0.16 * (1 - b));
        ctx.beginPath(); ctx.arc(x * u, y * u, u * (0.5 + 0.3 * b), 0, TAU); ctx.stroke();
        ctx.globalAlpha = 1;
      } else this.bubble(ctx, kind, x * u, y * u, u * lerp(0.12, 0.5, easeOutCubic(clamp01(t * 2))), now, 0);
    }
  }

  /** A loss: he blows one small clear bubble after another, just because he likes to. */
  private sigh(ctx: CanvasRenderingContext2D, age: number, now: number): void {
    const { unit: u, pal } = this;
    const t = ((age - 500) % 2200) / 2200;
    if (age < 500 || t > 0.86) return;
    const r = u * 0.34 * easeOutCubic(clamp01(t * 2.4));
    const x = (SHOOT.x + 0.35 + Math.sin(now / 420) * 0.12) * u;
    const y = (FROG.y + 0.05 - 2.6 * easeInOut(t)) * u;
    ctx.globalAlpha = 0.75 * clamp01((0.86 - t) * 9);
    disc(ctx, x, y, r, pal.clear.face, pal.clear.edge, Math.max(1, r * 0.12), pal.white);
    ctx.globalAlpha = 1;
  }
}
