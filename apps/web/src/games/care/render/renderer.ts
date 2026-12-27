import { Particles, ScorePops, Shake, Surface, TAU, clamp, clamp01, disc, easeInOut, easeOutBack, easeOutCubic, lerp, noise, slab, starPath } from '../../kit/canvas';
import { blinkAt, drawFriend, newFace } from '../../kit/cast';
import type * as Collectibles from '../../kit/collectibles';
import type { Bleed } from '../../kit/run';
import { paintGarland, paintView, paintWallpaper, type RoomSpec } from '../../kit/rooms';
import { StillPicture, paintScenery, type SceneSpec } from '../../kit/scenery';
import type { StageRenderer } from '../../kit/session';
import { ARRIVE_STEPS, GLAD_STEPS, STEP_MS, hintFood, hintTool, needOf, spotDone, spotOpen, trayTools } from '../engine/game';
import { STAGE, type Food, type GameEvent, type GameState, type Spot, type Tool, type Who } from '../engine/types';
import type { LookId } from '../looks';
import { roomOf } from '../rooms';
import type { Palette, Place, Tone } from './palette';
import { Float, drawToy, toyOf } from './toys';

/** What lies under a point of the board: a tool or a treat on the tray, the tray's own wood, or the wash place. */
export interface Hit { kind: 'tool' | 'food' | 'tray' | 'board'; i: number; x: number; y: number }

/** How long a spot that plays tag is in the air. */
const HOP_MS = 420;
/** A friend comes running for the first part of its arrival; the rest is the leap into the tub. */
const RUN = 0.52;
/** Washed, it first shakes itself dry (steps of its gladness), and from the second of these on it is on its way out. */
const SHAKE_STEPS = 30;
const OUT_AT = GLAD_STEPS * 0.62;
/** The tub gives as a friend lands in it, for so long (ms). */
const LAND_MS = 300;
/** The last friend is done: its friends come to see, the first after so long, each a little after the other; soap bubbles rise (ms). */
const FEAST = { at: 420, next: 130, up: 340, bubbles: 16, each: 110, life: 1900 } as const;
/** Where the tub's toy floats: its middle and its size, in the friend's units; and beside the lily pad. At the left, where no friend has a spot (Ilinca's tail is at the right). */
const TOY = { x: -1.27, y: 0.98, r: 0.27 } as const;
const TOY_POND = { x: -1.24, y: 1.56, r: 0.27 } as const;

interface Heart { on: boolean; x: number; y: number; born: number; size: number }

/** A tool about the origin, `r` pixels to its half-width: flat shapes on a darker lip, as everything in Poiana. */
/** One oval of a path that has others: moved to first, so no line joins it to the last one. */
function oval(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number): void {
  ctx.moveTo(x + rx, y);
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
}

/** The towel's cloth, hung over a rail: a straight top with round corners, sides in soft waves; `dy` moves it down for the darker lip. */
function towelPath(ctx: CanvasRenderingContext2D, r: number, dy: number): void {
  ctx.beginPath();
  ctx.moveTo(-r * 0.6, -r * 0.8 + dy);
  ctx.lineTo(r * 0.6, -r * 0.8 + dy);
  ctx.quadraticCurveTo(r * 0.78, -r * 0.8 + dy, r * 0.78, -r * 0.6 + dy);
  ctx.bezierCurveTo(r * 0.84, -r * 0.2 + dy, r * 0.7, r * 0.1 + dy, r * 0.8, r * 0.56 + dy);
  ctx.quadraticCurveTo(r * 0.4, r * 0.74 + dy, 0, r * 0.6 + dy);
  ctx.quadraticCurveTo(-r * 0.4, r * 0.46 + dy, -r * 0.8, r * 0.6 + dy);
  ctx.bezierCurveTo(-r * 0.7, r * 0.1 + dy, -r * 0.84, -r * 0.2 + dy, -r * 0.78, -r * 0.6 + dy);
  ctx.quadraticCurveTo(-r * 0.78, -r * 0.8 + dy, -r * 0.6, -r * 0.8 + dy);
  ctx.closePath();
}

function drawTool(ctx: CanvasRenderingContext2D, tool: Tool, r: number, pal: Palette): void {
  const t = pal.tools[tool];
  const lip = Math.max(1.5, r * 0.15);
  if (tool === 'sponge') {
    slab(ctx, -r * 0.88, -r * 0.5, r * 1.76, r * 1.02, r * 0.34, t.face, t.edge, lip);
    ctx.fillStyle = pal.hole;
    ctx.beginPath();
    oval(ctx, -r * 0.5, r * 0.02, r * 0.13, r * 0.1);
    oval(ctx, -r * 0.1, r * 0.22, r * 0.15, r * 0.11);
    oval(ctx, r * 0.24, -r * 0.02, r * 0.1, r * 0.08);
    oval(ctx, r * 0.56, r * 0.14, r * 0.13, r * 0.1);
    oval(ctx, -r * 0.54, r * 0.32, r * 0.07, r * 0.055);
    oval(ctx, r * 0.24, r * 0.38, r * 0.07, r * 0.055);
    ctx.fill();
    // a dollop of suds on its back, with a blue edge all round: white on a white key would read as a bite
    for (let pass = 0; pass < 2; pass++) {
      const y = pass ? 0 : r * 0.02;
      const e = pass ? 0 : Math.max(1.2, r * 0.07);
      ctx.fillStyle = pass ? pal.foam : pal.sudsEdge;
      ctx.beginPath();
      oval(ctx, -r * 0.4, -r * 0.48 + y, r * 0.24 + e, r * 0.2 + e);
      oval(ctx, 0, -r * 0.58 + y, r * 0.31 + e, r * 0.27 + e);
      oval(ctx, r * 0.38, -r * 0.46 + y, r * 0.21 + e, r * 0.18 + e);
      ctx.fill();
    }
  } else if (tool === 'shower') {
    // a watering can: the handle behind, the spout to its rose, the can
    ctx.strokeStyle = t.edge;
    ctx.lineWidth = r * 0.17;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(r * 0.5, r * 0.08, r * 0.4, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
    ctx.fillStyle = t.edge;
    ctx.beginPath();
    ctx.moveTo(-r * 0.36, r * 0.36); ctx.lineTo(-r * 0.98, -r * 0.42); ctx.lineTo(-r * 0.8, -r * 0.56); ctx.lineTo(-r * 0.3, 0);
    ctx.fill();
    slab(ctx, -r * 0.45, -r * 0.36, r * 0.98, r * 0.92, r * 0.2, t.face, t.edge, lip);
    ctx.fillStyle = t.edge;
    ctx.beginPath(); ctx.ellipse(r * 0.04, -r * 0.34, r * 0.38, r * 0.1, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = t.light;
    ctx.beginPath(); ctx.roundRect(-r * 0.3, -r * 0.1, r * 0.14, r * 0.46, r * 0.07); ctx.fill();
    ctx.fillStyle = pal.rose;
    ctx.beginPath(); ctx.ellipse(-r * 0.92, -r * 0.52, r * 0.28, r * 0.17, -0.9, 0, TAU); ctx.fill();
    ctx.fillStyle = t.edge;
    ctx.beginPath();
    oval(ctx, -r * 1.01, -r * 0.42, r * 0.04, r * 0.04); oval(ctx, -r * 0.92, -r * 0.53, r * 0.04, r * 0.04); oval(ctx, -r * 0.83, -r * 0.64, r * 0.04, r * 0.04);
    ctx.fill();
  } else if (tool === 'towel') {
    // the fringe, the cloth with its two bands and its folds
    ctx.strokeStyle = t.edge;
    ctx.lineWidth = r * 0.09;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let k = -3; k <= 3; k++) { const x = k * r * 0.23; ctx.moveTo(x, r * 0.55); ctx.lineTo(x * 1.03, r * (0.86 + (k > 0 ? 0.05 : 0))); }
    ctx.stroke();
    ctx.fillStyle = t.edge;
    towelPath(ctx, r, lip * 0.7); ctx.fill();
    ctx.save();
    towelPath(ctx, r, 0);
    ctx.fillStyle = t.face; ctx.fill();
    ctx.clip();
    ctx.strokeStyle = pal.stripe;
    ctx.lineWidth = r * 0.15;
    ctx.beginPath();
    for (const y of [0.04, 0.32]) { ctx.moveTo(-r, r * y); ctx.quadraticCurveTo(-r * 0.4, r * (y - 0.12), 0, r * y); ctx.quadraticCurveTo(r * 0.4, r * (y + 0.12), r, r * y); }
    ctx.stroke();
    ctx.strokeStyle = t.light;
    ctx.lineWidth = r * 0.1;
    ctx.beginPath(); ctx.moveTo(-r * 0.52, -r * 0.58); ctx.quadraticCurveTo(-r * 0.56, -r * 0.4, -r * 0.52, -r * 0.26); ctx.stroke();
    ctx.strokeStyle = t.edge;
    ctx.globalAlpha *= 0.4;
    ctx.lineWidth = r * 0.07;
    ctx.beginPath(); ctx.moveTo(r * 0.36, -r * 0.62); ctx.quadraticCurveTo(r * 0.46, -r * 0.1, r * 0.34, r * 0.62); ctx.moveTo(-r * 0.12, -r * 0.55); ctx.quadraticCurveTo(-r * 0.2, 0, -r * 0.1, r * 0.5); ctx.stroke();
    ctx.restore();
  } else {
    // a brush: the bristles in tufts under its wooden back
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass ? pal.bristle : pal.bristleEdge;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) ctx.roundRect(-r * 0.74 + k * r * 0.255, -r * 0.05, r * 0.2, r * (pass ? 0.62 : 0.72), r * 0.08);
      ctx.fill();
    }
    slab(ctx, -r * 0.88, -r * 0.62, r * 1.76, r * 0.6, r * 0.3, t.face, t.edge, lip);
    ctx.fillStyle = t.light;
    ctx.beginPath(); ctx.roundRect(-r * 0.58, -r * 0.48, r * 0.8, r * 0.13, r * 0.06); ctx.fill();
  }
}

function heartPath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.moveTo(x, y + r * 0.9);
  ctx.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.8, y - r * 1.2, x, y - r * 0.35);
  ctx.bezierCurveTo(x + r * 0.8, y - r * 1.2, x + r * 1.5, y - r * 0.1, x, y + r * 0.9);
}

/**
 * Bath Time's picture: a wash place painted to the screen's edges (a wall with a window to the meadow and a shelf, a
 * floor, a tub), the friend large in the middle of the room the tray leaves, its spots on it, the tray of tools (or
 * of treats) along the bottom of an upright screen and down the right side of a wide one, and the tool in hand where
 * the pointer is. Flat shapes on darker lips; no words; nothing is made while drawing.
 */
export class CareRenderer implements StageRenderer<Palette> {
  reducedMotion = false;
  /** A finger is on the board: the tool is drawn a little above it, so the finger does not hide it. */
  touch = false;
  /** The friend's unit in pixels and its middle in the box. */
  unit = 40;
  cx = 0;
  cy = 0;
  /** A key's radius on the tray, and the tray's box. */
  keyR = 40;
  private trayX = 0;
  private trayY = 0;
  private trayW = 0;
  private trayH = 0;
  /** The tray lies along the bottom (a row), or stands at the right in one column or two. */
  private row = true;
  private cols = 1;
  /** The room left of or above the tray. */
  private aw = 0;
  private ah = 0;
  /** A slot's middle, written by `slot`. */
  private sx = 0;
  private sy = 0;
  private look: LookId = 'wood';
  private unitNo = 1;
  private chapter: RoomSpec = roomOf(1);
  /** The room behind the play, painted once and copied into each frame. */
  private readonly still = new StillPicture();
  /** What hangs on the wall, four numbers each: left, right, top, bottom. */
  private readonly hung: number[] = [];
  private readonly surface: Surface;
  private font = 'system-ui, sans-serif';
  private readonly sparks = new Particles(150);
  private readonly pops = new ScorePops(6);
  private readonly shake = new Shake();
  /** The food and the gems: a file of its own, asked for with the room (most visits begin with a wash) and drawn once it is here. */
  private sprites: Collectibles.CollectibleSprites | null = null;
  private stock: typeof Collectibles | null = null;
  private readonly face = newFace();
  private readonly hearts: Heart[] = Array.from({ length: 8 }, () => ({ on: false, x: 0, y: 0, born: 0, size: 1 }));
  private readonly fly = { on: false, food: 'carrot' as Food, x: 0, y: 0, born: 0 };
  private readonly hitAt: Hit = { kind: 'board', i: -1, x: 0, y: 0 };
  private lastDraw = 0;
  private frame = 0;
  /** When the friend last shook its head, gasped at the water, was asked a tool; which treat it last refused. */
  private nopeAt = -1e9;
  private ohAt = -1e9;
  /** Touched where it is clean already: it smiles and sways, as when it is rubbed. */
  tickle(now: number): void { this.rubAt = now; }
  private wetAt = -1e9;
  /** When a tool last worked on a spot. */
  private rubAt = -1e9;
  private toolAt = -1e9;
  private askAt = -1e9;
  private refuseAt = -1e9;
  private refused = -1;
  private sunsetAt = -1e9;
  /** When a tool last landed on a spot that is not its own, while it has spots of its own: those show for a moment. */
  private hereAt = -1e9;
  /** The tub's toy on its water; when somebody last landed in the tub, whether somebody is on the way in, or has leapt out. */
  private readonly toy = new Float();
  private landAt = -1e9;
  private inAir = false;
  private outside = false;
  /** Who has been washed in this level, in order, and when the last one was done. */
  private readonly washed: Who[] = [];
  private feastAt = Infinity;
  private readonly guest = newFace();

  constructor(canvas: HTMLCanvasElement, private pal: Palette) {
    this.surface = new Surface(canvas);
    this.askStock();
  }

  private askStock(): void {
    void import('../../kit/collectibles').then((m) => { this.stock = m; this.lay(); }, () => { setTimeout(() => this.askStock(), 10_000); }); // (asked again in a while)
  }

  private lay(): void {
    if (!this.stock) return;
    this.sprites = new this.stock.CollectibleSprites(this.stock.collectiblePalette(this.pal, this.font), this.surface.dpr);
  }

  private food(ctx: CanvasRenderingContext2D, kind: Collectibles.CollectibleKind, x: number, y: number, r: number): void {
    this.sprites?.draw(ctx, kind, 'plain', x, y, r);
  }

  /** A finger (not the mouse) is what points now. */
  setTouch(touch: boolean): void { this.touch = touch; }

  /** The wash place the child plays in (looks.ts). */
  setLook(look: LookId): void { this.look = look; }

  /** The chapter being played: whose room it is (rooms.ts). */
  setUnit(unit: number): void { this.unitNo = unit; this.chapter = roomOf(unit); }

  setPalette(pal: Palette, font: string): void {
    this.still.forget();
    this.pal = pal;
    this.font = font;
    this.lay();
  }

  resize(width: number, height: number, dpr: number, bleed?: Bleed): void {
    const sf = this.surface;
    sf.resize(width, height, dpr, bleed);
    this.sprites?.setScale(sf.dpr);
    const { w, h } = sf;
    this.row = h >= w * 0.9;
    // on a tablet the friend is much larger than on a phone, and so are the keys
    const most = Math.min(w, h) >= 600 ? 62 : 48;
    if (this.row) {
      // upright: four keys in a row under the friend
      this.keyR = clamp((w - 24) / 8, 30, most);
      this.trayH = this.keyR * 2 + 26;
      this.trayW = w; this.trayX = 0; this.trayY = h - this.trayH;
      this.aw = w; this.ah = h - this.trayH;
    } else {
      // sideways: a column at the right, or two columns where four keys do not fit one above the other
      this.cols = h >= 376 ? 1 : 2;
      this.keyR = this.cols === 1 ? clamp((h - 40) / 8, 40, most) : clamp((h - 34) / 4, 30, 46);
      this.trayW = this.cols * this.keyR * 2 + (this.cols + 1) * 12;
      this.trayH = h; this.trayX = w - this.trayW; this.trayY = 0;
      this.aw = w - this.trayW; this.ah = h;
    }
    // the friend: its body about three fifths of the room's shorter side, its ears and the tub inside the room
    const top = 22;
    this.unit = Math.max(10, Math.min(Math.min(this.aw, this.ah) * 0.3, (this.ah - top) / 3.75, this.aw / 3.3));
    const u = this.unit;
    this.cx = this.aw / 2;
    this.cy = top + (this.ah - top - 3.75 * u) * 0.45 + 2.07 * u;
  }

  /** The middle of place `i` of `n` on the tray, into `sx` and `sy`. */
  private slot(i: number, n: number): void {
    const step = this.keyR * 2 + (this.row ? Math.min(16, (this.trayW - 8 * this.keyR) / 5) : 10);
    const mx = this.trayX + this.trayW / 2;
    const my = this.trayY + this.trayH / 2;
    if (this.row) { this.sx = mx + (i - (n - 1) / 2) * step; this.sy = my + 2; return; }
    if (this.cols === 1 || n <= 2) { this.sx = mx; this.sy = my + (i - (n - 1) / 2) * step; return; }
    const rows = Math.ceil(n / 2);
    const r = i >> 1;
    const alone = r === rows - 1 && n % 2 === 1;
    this.sx = mx + (alone ? 0 : ((i & 1) - 0.5) * step);
    this.sy = my + (r - (rows - 1) / 2) * step;
  }
  /** Where place `i` of `n` on the tray is, in the box's pixels (tests and the dev tools ask). */
  slotAt(i: number, n: number): { x: number; y: number } { this.slot(i, n); return { x: this.sx, y: this.sy }; }
  /** The friend's units to the box's pixels. */
  boardX(x: number): number { return this.cx + x * this.unit; }
  boardY(y: number): number { return this.cy + y * this.unit; }

  /** What lies under a point of the box (the object returned is reused: read it, do not keep it). */
  hit(px: number, py: number, s: GameState): Hit {
    const h = this.hitAt;
    const feeding = s.phase === 'feed';
    const n = feeding ? s.friend.choices.length : trayTools(s).length;
    h.kind = 'board'; h.i = -1;
    h.x = (px - this.cx) / this.unit;
    h.y = (py - this.cy) / this.unit;
    for (let i = 0; i < n; i++) {
      this.slot(i, n);
      if (Math.hypot(px - this.sx, py - this.sy) <= this.keyR * 1.12) { h.kind = feeding ? 'food' : 'tool'; h.i = i; return h; }
    }
    if (px >= this.trayX && py >= this.trayY) h.kind = 'tray';
    return h;
  }

  /** A new run: nothing of the last one stays on the picture. */
  reset(): void {
    this.sparks.clear();
    this.pops.clear();
    this.shake.clear();
    for (const h of this.hearts) h.on = false;
    this.fly.on = false;
    this.nopeAt = this.ohAt = this.wetAt = this.rubAt = this.toolAt = this.askAt = this.refuseAt = this.sunsetAt = this.hereAt = this.landAt = -1e9;
    this.toy.rest();
    this.inAir = this.outside = false;
    this.washed.length = 0;
    this.feastAt = Infinity;
  }

  /** The tub's toy (or the pond's): where it floats, in the box's pixels. */
  toySpot(): { x: number; y: number; r: number } {
    const t = this.look === 'pond' ? TOY_POND : TOY;
    return { x: this.cx + t.x * this.unit, y: this.cy + t.y * this.unit, r: t.r * this.unit };
  }
  /** Touched, the toy hops out of the water and falls back in: true where the point is on it. */
  poke(px: number, py: number): boolean {
    const { x, y, r } = this.toySpot();
    if (Math.hypot(px - x, py - (y - r * 0.5)) > Math.max(24, r * 1.3)) return false;
    if (this.reducedMotion) return true;
    this.toy.push(3.4, px < x ? 3 : -3);
    this.sparks.burst(x, y, this.pal.drop.face, 7, this.unit * 2.2, this.unit * 0.04, { angle: -Math.PI / 2, fan: 1.1, gravity: this.unit * 9, life: 480 });
    return true;
  }

  /** Something heavy in the water, `x` from the middle: drops and suds over the rim, and the toy rides the wave. */
  private splash(x: number, big: number): void {
    const { unit: u, cx, cy, pal, sparks } = this;
    if (this.reducedMotion) return;
    const y = cy + 0.92 * u;
    for (const side of [-1, 1]) {
      sparks.burst(cx + (x + side * 0.85) * u, y, pal.drop.face, Math.round(9 * big), u * 4.4 * big, u * 0.055, { angle: -Math.PI / 2 + side * 0.45, fan: 0.7, gravity: u * 11, life: 640 });
      sparks.burst(cx + (x + side * 0.8) * u, y, pal.foam, Math.round(5 * big), u * 3.2 * big, u * 0.075, { angle: -Math.PI / 2 + side * 0.6, fan: 0.6, gravity: u * 9, life: 560 });
    }
    this.toy.push(2.6 * big, 2.4 * big);
  }

  /** What a step reported, as sparks, numbers, hearts and a small shake. */
  onEvents(events: readonly GameEvent[], s: GameState, now: number): void {
    const { unit: u, cx, cy, pal } = this;
    for (const e of events) {
      if (e.type === 'stage') {
        const x = cx + e.x * u;
        const y = cy + e.y * u;
        if (e.done) {
          this.sparks.burst(x, y, pal.spark, 8, u * 2.4, u * 0.05, { life: 620 });
          this.sparks.burst(x, y, pal.white, 5, u * 1.6, u * 0.04, { life: 520 });
        } else if (e.to === STAGE.foam) this.sparks.burst(x, y, pal.foam, 7, u * 1.6, u * 0.07, { life: 520 });
        else this.sparks.burst(x, y, pal.drop.face, 7, u * 2.2, u * 0.045, { gravity: u * 9, life: 480 });
        this.pops.add(x, y - u * 0.3, e.points, e.combo >= 8 ? pal.sun.face : pal.inkText, now, e.combo >= 12, u * 0.9);
      } else if (e.type === 'arrive') this.outside = false;
      else if (e.type === 'work') {
        this.rubAt = now;
        if (e.tool === 'shower') { if (now - this.wetAt > 1600) this.ohAt = now; this.wetAt = now; }
        // the toy feels the washing too
        if (!this.reducedMotion) this.toy.push(e.tool === 'shower' ? 0.5 : 0.25, noise(s.step) - 0.5);
      } else if (e.type === 'reveal') {
        for (const sp of s.friend.spots) if (sp.at === s.step && sp.stage === s.cfg.first) this.sparks.burst(cx + sp.x * u, cy + sp.y * u, pal.mud.face, 6, u * 1.8, u * 0.05, { gravity: u * 6, life: 520 });
        this.ohAt = now;
      } else if (e.type === 'under') this.sparks.burst(cx + e.x * u, cy + e.y * u, pal.mud.face, 6, u * 1.8, u * 0.05, { gravity: u * 6, life: 520 });
      else if (e.type === 'crumbs') {
        for (const sp of s.friend.spots) if (sp.at === s.step && sp.shows === 'meal') this.sparks.burst(cx + sp.x * u, cy + sp.y * u, pal.jam.face, 6, u * 1.8, u * 0.05, { gravity: u * 6, life: 520 });
        this.ohAt = now;
      } else if (e.type === 'nope') {
        this.nopeAt = now;
        this.shake.kick(u * 0.05);
      } else if (e.type === 'elsewhere') this.hereAt = now;
      else if (e.type === 'tool') { this.toolAt = now; this.hereAt = -1e9; }
      else if (e.type === 'ask') this.askAt = now;
      else if (e.type === 'refuse') {
        this.refuseAt = this.nopeAt = now;
        this.refused = e.i;
        this.shake.kick(u * 0.05);
      } else if (e.type === 'fed') {
        this.slot(e.i, s.friend.choices.length);
        const f = this.fly;
        f.on = true; f.food = e.food; f.x = this.sx; f.y = this.sy; f.born = now;
        this.pops.add(cx, cy - u * 0.5, e.points, pal.sun.face, now, false, u);
      } else if (e.type === 'friend') {
        this.washed.push(e.who);
        if (e.last) this.feastAt = now;
        let n = this.reducedMotion ? 3 : 6;
        for (const h of this.hearts) {
          if (h.on || n <= 0) continue;
          n--;
          h.on = true; h.born = now + n * 70; h.size = 0.7 + noise(n + 3) * 0.6;
          h.x = cx + (noise(n * 7 + 1) * 2 - 1) * u * 1.3;
          h.y = cy - u * (0.4 + noise(n * 7 + 2) * 1.2);
        }
        this.sparks.burst(cx, cy - u * 0.4, pal.spark, 12, u * 4, u * 0.06, { life: 800 });
        this.pops.add(cx, cy - u * 1.2, e.bonus, pal.sun.face, now, true, u);
      } else if (e.type === 'pop') {
        const x = cx + e.x * u;
        const y = cy + e.y * u;
        this.sparks.burst(x, y, e.gem ? pal.spark : pal.bubble, e.gem ? 10 : 6, u * 2.4, u * 0.045, { life: 420 });
        this.pops.add(x, y, e.points, e.gem ? pal.sun.face : pal.inkText, now, e.gem, u * 0.6);
      } else if (e.type === 'sunset') this.sunsetAt = now;
      else if (e.type === 'won') {
        for (let i = 0; i < 5; i++) this.sparks.burst(cx + (i - 2) * u * 0.9, cy - u * 1.4, i % 2 ? pal.heart : pal.spark, 7, u * 5, u * 0.07, { gravity: u * 8, life: 1000, square: true });
      }
    }
  }

  draw(s: GameState, alpha: number, now: number): void {
    const { surface: sf } = this;
    const ctx = sf.begin();
    const dt = Math.min(0.05, Math.max(0, (now - this.lastDraw) / 1000));
    this.lastDraw = now;
    this.frame++;
    this.sparks.reduced = this.reducedMotion;
    this.shake.reduced = this.reducedMotion;
    this.shake.step(dt);
    this.toy.step(dt);
    // whoever was in the air has landed
    if (s.phase === 'arrive') this.inAir = true;
    else if (this.inAir) { this.inAir = false; this.landAt = now; this.splash(0, 1); }

    this.backdrop(ctx, now);
    if (s.cfg.sunSec > 0) this.sun(ctx, s, now);
    const tub = this.look !== 'pond';
    if (tub) this.tubBack(ctx, now);
    this.friend(ctx, s, alpha, now);
    if (tub) this.floating(ctx, now);
    if (tub) this.tubFront(ctx, now);
    else this.floating(ctx, now);
    this.bubbles(ctx, s, alpha, now);
    if (this.washed.length) this.feast(ctx, now - this.feastAt, now);
    // (what it had stays on the bubble a moment, unless it has been washed since)
    if (s.phase === 'feed' || (s.phase === 'glad' && s.friend.wants.length > 0 && !s.friend.early && s.friend.spots.every((sp) => sp.shows !== 'meal') && s.timer > GLAD_STEPS * 0.5)) this.thought(ctx, s, now);
    this.tray(ctx, s, now);
    this.ring(ctx, s, now);
    this.hand(ctx, s, alpha, now);
    this.flying(ctx, now);
    this.sparks.draw(ctx, dt);
    this.heartsUp(ctx, now);
    this.pops.draw(ctx, now, clamp(this.unit * 0.3, 14, 28), this.font, this.pal.popEdge, this.reducedMotion, 0, this.aw);
  }

  /* ---------------- the wash place ---------------- */

  /** What stands still in the room is one picture (`room`); the stars and the light on the water, which move, are drawn with it. */
  private backdrop(ctx: CanvasRenderingContext2D, now: number): void {
    const { surface: sf, pal, unit: u, cy } = this;
    const P = pal.places[this.look];
    const key = `${this.look}:${this.unitNo}:${sf.w}:${sf.h}:${sf.left}:${sf.top}`;
    this.still.draw(ctx, key, sf.fullW, sf.fullH, sf.dpr, sf.left, sf.top, this.room);
    if (this.look === 'pond') this.pond(ctx, now, P);
    if (this.look !== 'gold') return;
    // the golden tub's night wall: stars that twinkle in turn, none over the window, the shelf or the string of cut-outs
    ctx.fillStyle = pal.spark;
    const floorY = cy + 1.34 * u;
    for (let i = 0; i < 16; i++) {
      const x = sf.left + noise(i * 3 + 1) * sf.fullW;
      const y = sf.top + noise(i * 3 + 2) * (floorY - sf.top - u * 0.4);
      const m = u * 0.16;
      let free = true;
      for (let k = 0; k < this.hung.length; k += 4) if (x > this.hung[k]! - m && x < this.hung[k + 1]! + m && y > this.hung[k + 2]! - m && y < this.hung[k + 3]! + m) free = false;
      if (!free) continue;
      ctx.globalAlpha = 0.35 + 0.5 * (this.reducedMotion ? 0.8 : 0.6 + 0.4 * Math.sin(now / 700 + i * 2.1));
      ctx.beginPath();
      starPath(ctx, x, y, u * (0.07 + noise(i * 3 + 3) * 0.08));
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /** The room as it stands: the wall in the chapter's colour with its paper, the window, the shelf, the string of cut-outs, the floor. */
  private readonly room = (ctx: CanvasRenderingContext2D): void => {
    const { surface: sf, pal, unit: u, cx, cy, chapter } = this;
    const P = pal.places[this.look];
    const floorY = cy + 1.34 * u;
    if (this.look === 'pond') {
      ctx.save();
      ctx.translate(sf.left, sf.top);
      paintScenery(ctx, sf.fullW, sf.fullH, this.shore(), pal.scenery, {
        horizon: cy + 0.1 * u - sf.top,
        // (nothing half behind the tray, where it stands at the side)
        taken: (_left, _top, right) => !this.row && right > this.aw - sf.left,
      });
      ctx.restore();
      return;
    }
    ctx.fillStyle = P.wall;
    ctx.fillRect(sf.left, sf.top, sf.fullW, sf.fullH);
    paintWallpaper(ctx, chapter, pal.scenery, sf.left, sf.top, sf.right, floorY, u * (this.look === 'tiles' ? 1.24 : 0.8), this.look === 'gold' ? 0.5 : 1);
    ctx.fillStyle = P.wallLine;
    if (this.look === 'tiles') {
      const t = u * 0.62;
      for (let x = cx - Math.ceil((cx - sf.left) / t) * t; x < sf.right; x += t) ctx.fillRect(x - 1.5, sf.top, 3, floorY - sf.top);
      for (let y = floorY - t; y > sf.top; y -= t) ctx.fillRect(sf.left, y - 1.5, sf.fullW, 3);
    } else if (this.look === 'wood') {
      const t = u * 0.8;
      for (let y = floorY - t; y > sf.top; y -= t) ctx.fillRect(sf.left, y - 1.5, sf.fullW, 3);
    }
    this.hung.length = 0;
    this.window(ctx);
    // the string of cut-outs: over the window, or beside it where the window hangs as high
    const gy = this.ah < 420 ? 28 : 36;
    const gr = clamp(u * 0.13, 9, 20);
    const beside = this.hung.length > 0 && this.hung[2]! < gy + gr * 3.6;
    const from = beside ? this.hung[1]! + gr : sf.left;
    const to = this.row ? sf.right : this.aw;
    if (to - from > gr * 7) paintGarland(ctx, chapter, pal.scenery, from, to, gy, gr);
    this.hung.push(from, to, gy, gy + gr * 3.6);
    this.shelf(ctx);
    ctx.fillStyle = P.floor;
    ctx.fillRect(sf.left, floorY, sf.fullW, sf.bottom - floorY);
    ctx.fillStyle = P.floorLine;
    ctx.fillRect(sf.left, floorY, sf.fullW, Math.max(3, u * 0.05));
    if (this.look !== 'gold') {
      const t = u * (this.look === 'tiles' ? 0.9 : 1.3);
      for (let x = cx - Math.ceil((cx - sf.left) / t) * t - t / 2; x < sf.right; x += t) ctx.fillRect(x - 1.5, floorY, 3, sf.bottom - floorY);
      if (this.look === 'tiles') for (let y = floorY + t * 0.6; y < sf.bottom; y += t * 0.6) ctx.fillRect(sf.left, y - 1.5, sf.fullW, 3);
    }
  };

  /** The pond's far bank: what the chapter sees from its window, all of it on the hill behind the water. */
  private shore(): SceneSpec {
    const v = this.chapter.view;
    return { ...v, lake: true, props: v.props.filter((p) => p.what !== 'boat' && p.what !== 'reeds').map((p) => ({ ...p, back: true, tall: p.tall * 0.8, at: p.at * 0.9 })) };
  }

  /**
   * A window left of the friend, as wide as the room there allows; on an upright phone, where the friend is as wide as
   * the screen, it hangs higher, over the friend's shoulder.
   */
  private window(ctx: CanvasRenderingContext2D): void {
    const { pal, unit: u, cx, cy } = this;
    const f = Math.max(3, u * 0.07);
    // between the screen's edge and the friend, its frame whole
    const edge = this.surface.left + f + 8;
    const beside = Math.min(1.5 * u, cx - 1.05 * u - 10 - edge);
    const over = Math.min(1.2 * u, cx - 0.72 * u - edge);
    const high = this.row && over > beside * 1.2;
    const w = high ? over : beside;
    if (w < 40) return;
    const h = w * 0.82;
    const x = high ? edge : Math.max(edge, cx - 2.5 * u - w / 2);
    // (never as high as the day's bar, `sun`)
    const y = Math.max(28 + f, cy - (high ? 1.12 * u + h : 1.95 * u));
    this.hung.push(x - f, x + w + f, y - f, y + h + f);
    slab(ctx, x - f, y - f, w + f * 2, h + f * 2, f * 1.6, pal.wood.face, pal.wood.edge, f * 0.8);
    // at night (the golden tub's, or the dark theme's) the moon is out, with a few stars
    paintView(ctx, this.chapter, pal.scenery, x, y, w, h, this.look === 'gold' || pal.dark);
    ctx.fillStyle = pal.wood.face;
    ctx.fillRect(x + w / 2 - f / 2, y, f, h);
    ctx.fillRect(x, y + h / 2 - f / 2, w, f);
  }

  /** A shelf on the wall right of the friend, with the soap, a bottle and the duck: whole, or not there at all. */
  private shelf(ctx: CanvasRenderingContext2D): void {
    const { pal, cx, cy } = this;
    const x = cx + 1.42 * this.unit;
    // the room right of the friend, short of the tray: a smaller shelf where there is less, none where it would be cut
    const k = Math.min(1, ((this.row ? this.surface.right : this.aw) - 10 - x) / (1.9 * this.unit));
    if (k < 0.55) return;
    const u = this.unit * k;
    const y = cy - 0.1 * this.unit;
    const w = 1.9 * u;
    const lip = Math.max(2, u * 0.05);
    this.hung.push(x, x + w, y - u * 0.8, y + u * 0.2);
    // the soap in its dish, with two bubbles
    slab(ctx, x + u * 0.12, y - u * 0.27, u * 0.42, u * 0.2, u * 0.09, pal.soap.face, pal.soap.edge, u * 0.03);
    ctx.fillStyle = pal.soap.light;
    ctx.beginPath(); ctx.roundRect(x + u * 0.19, y - u * 0.235, u * 0.2, u * 0.045, u * 0.02); ctx.fill();
    slab(ctx, x + u * 0.06, y - u * 0.08, u * 0.54, u * 0.08, u * 0.04, pal.plate.face, pal.plate.edge, 0);
    ctx.fillStyle = pal.bubble;
    ctx.beginPath(); oval(ctx, x + u * 0.45, y - u * 0.36, u * 0.055, u * 0.055); oval(ctx, x + u * 0.34, y - u * 0.45, u * 0.035, u * 0.035); ctx.fill();
    // a bottle of shampoo: its pump, and a drop on its label
    const b = pal.tools.shower;
    ctx.fillStyle = pal.plate.edge;
    ctx.beginPath(); ctx.roundRect(x + u * 0.83, y - u * 0.72, u * 0.06, u * 0.18, u * 0.02); ctx.roundRect(x + u * 0.74, y - u * 0.75, u * 0.17, u * 0.07, u * 0.03); ctx.fill();
    slab(ctx, x + u * 0.7, y - u * 0.56, u * 0.32, u * 0.56, u * 0.1, b.face, b.edge, 0);
    ctx.fillStyle = pal.white;
    ctx.beginPath(); ctx.roundRect(x + u * 0.74, y - u * 0.4, u * 0.24, u * 0.26, u * 0.05); ctx.fill();
    ctx.fillStyle = b.face;
    ctx.beginPath(); ctx.moveTo(x + u * 0.86, y - u * 0.37); ctx.quadraticCurveTo(x + u * 0.94, y - u * 0.25, x + u * 0.86, y - u * 0.18); ctx.quadraticCurveTo(x + u * 0.78, y - u * 0.25, x + u * 0.86, y - u * 0.37); ctx.fill();
    // the next chapter's toy waits here
    ctx.save();
    ctx.translate(x + u * 1.44, y - u * 0.07);
    drawToy(ctx, toyOf(this.unitNo + 1), u * 0.3, pal);
    ctx.restore();
    slab(ctx, x, y, w, Math.max(5, u * 0.12), 3, pal.wood.face, pal.wood.edge, lip);
  }

  /** The lily pond, over its far bank and its water (`room`): the light that moves, the pads, and the big pad the friend sits on. */
  private pond(ctx: CanvasRenderingContext2D, now: number, P: Place): void {
    const { surface: sf, pal, unit: u, cx, cy } = this;
    const still = this.reducedMotion;
    const shore = cy + 0.15 * u;
    // light on the water
    ctx.fillStyle = pal.waterLight;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    for (let i = 0; i < 9; i++) {
      const x = sf.left + noise(i * 5 + 11) * sf.fullW + (still ? 0 : Math.sin(now / 1500 + i) * u * 0.1);
      ctx.roundRect(x, shore + u * 0.2 + noise(i * 5 + 12) * (sf.bottom - shore - u * 0.3), u * (0.5 + noise(i * 5 + 13) * 0.6), Math.max(2, u * 0.04), u * 0.02);
    }
    ctx.fill();
    ctx.globalAlpha = 1;
    const lip = Math.max(2, u * 0.05);
    for (let i = 0; i < 8; i++) {
      const x = sf.left + noise(i * 5 + 1) * sf.fullW;
      const y = shore + u * 0.3 + noise(i * 5 + 2) * (sf.bottom - shore - u * 0.4);
      if (Math.abs(x - cx) < 2.2 * u && Math.abs(y - (cy + 1.1 * u)) < 0.7 * u) continue;
      const r = u * (0.24 + noise(i * 5 + 3) * 0.16);
      this.pad(ctx, x, y, r, r * 0.42, lip, P.floor);
      if (i % 3 === 0) {
        ctx.fillStyle = pal.heart;
        ctx.beginPath(); ctx.arc(x - r * 0.2, y - r * 0.1, r * 0.2, 0, TAU); ctx.fill();
        ctx.fillStyle = pal.sun.face;
        ctx.beginPath(); ctx.arc(x - r * 0.2, y - r * 0.1, r * 0.08, 0, TAU); ctx.fill();
      }
    }
    // the friend's pad, and the rings it makes in the water
    ctx.strokeStyle = pal.waterLight;
    ctx.lineWidth = Math.max(2, u * 0.035);
    ctx.beginPath(); ctx.ellipse(cx, cy + 1.14 * u, 2.05 * u, 0.5 * u, 0, 0, TAU); ctx.stroke();
    this.pad(ctx, cx, cy + 1.1 * u, 1.7 * u, 0.36 * u, Math.max(3, u * 0.07), P.floor);
  }
  private pad(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, lip: number, water: string): void {
    const t = this.pal.lily;
    ctx.fillStyle = t.edge;
    ctx.beginPath(); ctx.ellipse(x, y + lip, rx, ry, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = t.face;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill();
    // the notch every lily pad has
    ctx.fillStyle = water;
    ctx.beginPath(); ctx.moveTo(x + rx * 0.45, y); ctx.lineTo(x + rx * 1.02, y - ry * 0.34); ctx.lineTo(x + rx * 1.02, y + ry * 0.2); ctx.fill();
  }

  /** The toy that floats in the tub (or by the pad): it rides the waves, and rocks a little when there are none. */
  private floating(ctx: CanvasRenderingContext2D, now: number): void {
    const { x, y, r } = this.toySpot();
    const still = this.reducedMotion;
    const { toy } = this;
    ctx.fillStyle = this.pal.waterLight;
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.12, r * (1.2 - toy.y * 0.4), r * 0.26, 0, 0, TAU); ctx.fill();
    ctx.save();
    ctx.translate(x, y + (toy.y + (still ? 0 : Math.sin(now / 640) * 0.018)) * this.unit);
    ctx.rotate(toy.turn + (still ? 0 : Math.sin(now / 830) * 0.06));
    // (it looks at the friend)
    ctx.scale(-1, 1);
    drawToy(ctx, toyOf(this.unitNo), r, this.pal);
    ctx.restore();
  }

  /** How much the tub gives under who has just landed in it. */
  private give(now: number): number { return this.reducedMotion ? 0 : Math.sin(clamp01((now - this.landAt) / LAND_MS) * Math.PI) * 0.09; }

  /** The tub's inside, behind the friend: its far wall and the water. */
  private tubBack(ctx: CanvasRenderingContext2D, now: number): void {
    const { pal, unit: u, cx, cy } = this;
    const top = cy + (0.98 + this.give(now) * 0.6) * u;
    ctx.fillStyle = pal.places[this.look].tub.edge;
    ctx.beginPath(); ctx.ellipse(cx, top, 1.62 * u, 0.27 * u, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.water;
    ctx.beginPath(); ctx.ellipse(cx, top + u * 0.04, 1.5 * u, 0.2 * u, 0, 0, TAU); ctx.fill();
  }

  private tubShape(ctx: CanvasRenderingContext2D, dy: number): void {
    const { unit: u, cx } = this;
    const top = this.cy + 0.98 * u + dy;
    const bot = this.cy + 1.6 * u + dy;
    ctx.beginPath();
    ctx.moveTo(cx - 1.62 * u, top);
    ctx.ellipse(cx, top, 1.62 * u, 0.27 * u, 0, Math.PI, 0, true);
    ctx.lineTo(cx + 1.44 * u, bot - 0.2 * u);
    ctx.quadraticCurveTo(cx + 1.4 * u, bot, cx + 1.18 * u, bot);
    ctx.lineTo(cx - 1.18 * u, bot);
    ctx.quadraticCurveTo(cx - 1.4 * u, bot, cx - 1.44 * u, bot - 0.2 * u);
    ctx.closePath();
  }

  /** The tub's front, over the friend's feet: its boards and hoops (or its stars), and the suds along its rim. */
  private tubFront(ctx: CanvasRenderingContext2D, now: number): void {
    const { pal, unit: u, cx, cy } = this;
    const P = pal.places[this.look];
    const top = cy + 0.98 * u;
    const give = this.give(now);
    ctx.save();
    if (give) { ctx.translate(cx, cy + 1.6 * u); ctx.scale(1 + give * 0.5, 1 - give); ctx.translate(-cx, -cy - 1.6 * u); }
    ctx.fillStyle = P.tub.edge;
    this.tubShape(ctx, Math.max(3, u * 0.07)); ctx.fill();
    ctx.fillStyle = P.tub.face;
    this.tubShape(ctx, 0); ctx.fill();
    if (this.look === 'wood') {
      ctx.fillStyle = P.tub.edge;
      ctx.globalAlpha = 0.35;
      for (let k = -3; k <= 3; k++) ctx.fillRect(cx + k * u * 0.4 - 1.5, top + u * 0.3 - Math.abs(k) * u * 0.012, 3, u * 0.3);
      ctx.globalAlpha = 1;
    }
    if (this.look === 'gold') {
      ctx.fillStyle = pal.white;
      ctx.beginPath();
      for (let k = -1; k <= 1; k++) starPath(ctx, cx + k * u * 0.8, top + u * (0.42 - Math.abs(k) * 0.04), u * (k ? 0.09 : 0.12));
      ctx.fill();
    } else {
      ctx.fillStyle = P.band;
      ctx.beginPath(); ctx.roundRect(cx - 1.46 * u, top + u * 0.4, 2.92 * u, Math.max(3, u * 0.07), u * 0.03); ctx.fill();
    }
    // suds along the rim
    ctx.fillStyle = pal.foam;
    ctx.beginPath();
    for (let k = 0; k < 9; k++) {
      const a = Math.PI * (0.08 + k * 0.105);
      const r = u * (0.07 + noise(k + 40) * 0.05) * (this.reducedMotion ? 1 : 1 + 0.12 * Math.sin(now / 420 + k * 1.9));
      const x = cx + Math.cos(a) * 1.5 * u;
      const y = top + Math.sin(a) * 0.23 * u;
      ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU);
    }
    ctx.fill();
    ctx.restore();
  }

  /**
   * The last friend is done (`ms` ago): whoever was washed before it comes to see, one head after another over the
   * near edge, and soap bubbles rise from the tub over the whole room.
   */
  private feast(ctx: CanvasRenderingContext2D, ms: number, now: number): void {
    if (ms < 0) return;
    const { surface: sf, pal, unit: u, cx, cy, guest: f } = this;
    const still = this.reducedMotion;
    const top = cy + 0.9 * u;
    for (let i = 0; i < FEAST.bubbles && !still; i++) {
      const k = (ms - i * FEAST.each) / (FEAST.life * (0.75 + noise(i * 5 + 1) * 0.5));
      if (k <= 0 || k >= 1) continue;
      const r = u * (0.09 + noise(i * 5 + 2) * 0.15) * (k > 0.93 ? 1 + (k - 0.93) * 6 : easeOutBack(clamp01(k * 6)));
      const x = cx + (noise(i * 5 + 3) - 0.5) * lerp(2.4 * u, Math.min(sf.fullW, 6 * u), k) + Math.sin(now / 420 + i * 2) * u * 0.1;
      const y = lerp(top, sf.top + u * (0.2 + noise(i * 5 + 4) * 1.1), k * (2 - k));
      ctx.globalAlpha = k > 0.93 ? (1 - k) * 9 : 0.62;
      ctx.fillStyle = pal.bubble;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      ctx.globalAlpha = Math.min(1, ctx.globalAlpha * 1.6);
      ctx.strokeStyle = pal.bubbleLight;
      ctx.lineWidth = Math.max(1.5, r * 0.13);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(x, y, r * 0.72, Math.PI * 1.05, Math.PI * 1.5); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const n = Math.min(4, this.washed.length - 1);
    if (n <= 0) return;
    const size = Math.min(0.46 * u, this.aw / (n * 2.3 + 0.6));
    const foot = (this.row ? this.trayY + 8 : sf.bottom) + size * 0.55;
    for (let i = 0; i < n; i++) {
      const t = ms - FEAST.at - i * FEAST.next;
      if (t <= 0) continue;
      const up = still ? 1 : easeOutBack(clamp01(t / FEAST.up));
      const hop = still || t < FEAST.up ? 0 : Math.abs(Math.sin((t - FEAST.up) / 210)) * 0.3;
      const x = this.aw / 2 + (i - (n - 1) / 2) * (this.aw / n);
      f.mood = 1; f.blink = 0; f.lookX = clamp((cx - x) / (u * 2), -0.7, 0.7); f.lookY = -0.6;
      f.stretch = 1 + hop * 0.2;
      drawFriend(ctx, this.washed[i]!, x, foot + (1 - up) * size * 2 - size - hop * size, size, f, still ? 0 : now);
    }
  }

  /** The sun on its way down, along a bar at the top: what is left of the bar is the time left. Never red, never loud. */
  private sun(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    const { pal, cx } = this;
    const w = Math.min(this.aw * 0.56, 300);
    const x0 = cx - w / 2;
    const y = 12;
    const k = clamp01(s.sunLeft / (s.cfg.sunSec * 60));
    const x = x0 + (1 - k) * w;
    ctx.fillStyle = pal.track;
    ctx.beginPath(); ctx.roundRect(x0, y - 4, w, 8, 4); ctx.fill();
    ctx.fillStyle = pal.sun.light;
    ctx.beginPath(); ctx.roundRect(x, y - 4, x0 + w - x, 8, 4); ctx.fill();
    // the hill it sets behind
    ctx.fillStyle = pal.hill;
    ctx.beginPath(); ctx.ellipse(x0 + w + 6, y + 6, 15, 11, 0, Math.PI, 0); ctx.fill();
    if (k > 0) {
      const r = 9 + (this.reducedMotion ? 0 : Math.sin(now / 500) * 0.6);
      disc(ctx, x, y, r, pal.sun.face, pal.sun.edge, 2);
    } else {
      const pop = this.reducedMotion ? 1 : easeOutBack(clamp01((now - this.sunsetAt) / 400));
      ctx.fillStyle = pal.moon;
      ctx.beginPath(); ctx.arc(x0 + w - 12, y - 1, 8 * pop, 0, TAU); ctx.fill();
    }
  }

  /* ---------------- the friend and what is on it ---------------- */

  private friend(ctx: CanvasRenderingContext2D, s: GameState, alpha: number, now: number): void {
    const { surface: sf, unit: u, cx, cy, pal } = this;
    const still = this.reducedMotion;
    const fr = s.friend;
    const f = this.face;
    let dx = 0;
    let hop = 0;
    let fade = 1;
    let turn = 0;
    if (s.phase === 'arrive') {
      // in from the left with two hops, then over the rim and down into the water
      const k = clamp01(1 - (s.timer - alpha) / ARRIVE_STEPS);
      if (still) fade = easeOutCubic(k);
      else if (k < RUN) {
        dx = -lerp(cx - sf.left + 2.4 * u, 2.2 * u, k / RUN);
        hop = Math.abs(Math.sin((k / RUN) * Math.PI * 2)) * 0.2;
      } else {
        const a = (k - RUN) / (1 - RUN);
        dx = -2.2 * u * (1 - a);
        hop = 4 * a * (1 - a) * 0.7;
        turn = Math.sin(a * Math.PI) * 0.16;
      }
    } else if (s.phase === 'glad') {
      const t = GLAD_STEPS - s.timer + (s.status === 'playing' ? alpha : 0);
      if (still) { if (s.done < s.cfg.friends.length) fade = 1 - clamp01((t - OUT_AT) / (GLAD_STEPS - OUT_AT)); }
      else if (t < SHAKE_STEPS) {
        // first it shakes itself: what is left on it flies off to both sides
        const calm = 1 - t / SHAKE_STEPS;
        turn = Math.sin(t * 1.35) * 0.13 * calm;
        const side = this.frame % 2 ? 1 : -1;
        if (s.status === 'playing') this.sparks.emit(cx + side * u * 0.85, cy + (noise(this.frame) * 1.5 - 0.9) * u, side * u * (2.4 + noise(this.frame + 7) * 2) * calm, -u * 1.6, s.cfg.last === STAGE.foam ? pal.foam : pal.drop.face, u * 0.045, 520, u * 8);
      } else if (s.done < s.cfg.friends.length && t >= OUT_AT) {
        // clean and fed, over the rim and off to the right; the next friend is on its way
        const a = clamp01((t - OUT_AT) / (GLAD_STEPS - OUT_AT));
        if (!this.outside) { this.outside = true; this.splash(0.4, 0.6); }
        dx = a * (sf.right - cx + 2.4 * u);
        hop = a < 0.5 ? 4 * a * 2 * (1 - a * 2) * 0.55 : Math.abs(Math.sin((a - 0.5) * Math.PI * 4)) * 0.16;
        turn = a < 0.5 ? Math.sin(a * 2 * Math.PI) * 0.14 : 0;
      } else hop = Math.abs(Math.sin((s.status === 'won' ? now / 190 : (t - SHAKE_STEPS) / 9.5))) * 0.2;
    }
    const nope = clamp01(1 - (now - this.nopeAt) / 520);
    const wag = still ? 0 : Math.sin((now - this.nopeAt) / 38) * nope * u * 0.07;
    let clean = 0;
    for (const sp of fr.spots) if (spotDone(s, sp)) clean++;
    // rubbed, it smiles and sways a little with the hand
    const rub = clamp01(1 - (now - this.rubAt) / 420);
    f.blink = blinkAt(now);
    f.mood = s.phase === 'glad' ? 1 : nope > 0 ? -0.25 : now - this.ohAt < 650 ? 2 : rub > 0 ? 0.9 : 0.15 + 0.6 * (clean / Math.max(1, fr.spots.length));
    const seen = s.input.seen && s.phase === 'wash';
    f.lookX = seen ? clamp(lerp(s.hand.px, s.hand.x, alpha) / 1.1, -1, 1) : 0;
    f.lookY = seen ? clamp((lerp(s.hand.py, s.hand.y, alpha) + 0.3) / 1.1, -1, 1) : 0;
    const sway = still ? 0 : Math.sin(now / 150) * rub * 0.022;
    const give = this.give(now);
    f.stretch = 1 + hop * 0.35 - give * 1.4;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(cx + dx + wag + this.shake.x + Math.sin(sway) * 1.1 * u, cy - hop * u + this.shake.y + give * u * 0.9);
    if (turn) { ctx.translate(0, u); ctx.rotate(turn); ctx.translate(0, -u); }
    drawFriend(ctx, fr.who, 0, 0, u, f, still ? 0 : now);
    for (let i = 0; i < fr.spots.length; i++) this.spot(ctx, s, fr.spots[i]!, i, alpha, now);
    const here = (now - this.hereAt) / 1100;
    if (here >= 0 && here < 1 && s.phase === 'wash') {
      // „here”: a ring that opens round every spot the tool in hand is for
      ctx.strokeStyle = this.pal.hint;
      ctx.lineWidth = Math.max(3, u * 0.05);
      ctx.globalAlpha = fade * (1 - here) * 0.9;
      const grow = still ? 0.12 : 0.04 + 0.2 * easeOutCubic((here * 2) % 1);
      for (const sp of fr.spots) {
        if (!spotOpen(s, sp) || needOf(sp) !== s.tool) continue;
        ctx.beginPath(); ctx.arc(sp.x * u, sp.y * u, (sp.r + grow) * u, 0, TAU); ctx.stroke();
      }
    }
    ctx.restore();
  }

  /** A spot's lumps (mud, foam): one round middle and five round edges, each spot's its own. */
  private readonly lumps = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, i: number, color: string): void => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.72, 0, TAU);
    for (let k = 0; k < 5; k++) {
      const a = (k * TAU) / 5 + noise(i * 13 + k) * 1.1;
      const rr = r * (0.34 + noise(i * 7 + k + 50) * 0.16);
      const px = x + Math.cos(a) * r * 0.5;
      const py = y + Math.sin(a) * r * 0.5;
      ctx.moveTo(px + rr, py); ctx.arc(px, py, rr, 0, TAU);
    }
    ctx.fill();
  };

  /** A muddy paw print: the pad and four toes, turned a little, each its own way. */
  private readonly paw = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, i: number, color: string): void => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((noise(i * 9 + 2) - 0.5) * 1.1);
    ctx.fillStyle = color;
    ctx.beginPath();
    oval(ctx, 0, r * 0.32, r * 0.56, r * 0.46);
    oval(ctx, -r * 0.68, -r * 0.18, r * 0.21, r * 0.27);
    oval(ctx, -r * 0.25, -r * 0.56, r * 0.22, r * 0.29);
    oval(ctx, r * 0.25, -r * 0.56, r * 0.22, r * 0.29);
    oval(ctx, r * 0.68, -r * 0.18, r * 0.21, r * 0.27);
    ctx.fill();
    ctx.restore();
  };

  /** What else a brush takes out, about the origin, turned its own way already: a feather, straws, petals. */
  private fluff(ctx: CanvasRenderingContext2D, kind: 'feather' | 'straw' | 'petal', r: number, i: number, lip: number): void {
    const { pal } = this;
    if (kind === 'feather') {
      for (let pass = 0; pass < 2; pass++) {
        ctx.fillStyle = pass ? pal.feather.face : pal.feather.edge;
        const d = pass ? 0 : lip;
        ctx.beginPath();
        ctx.moveTo(-r * 0.8, r * 0.1 + d);
        ctx.bezierCurveTo(-r * 0.5, -r * 0.75 + d, r * 0.6, -r * 0.7 + d, r * 1.05, -r * 0.1 + d);
        ctx.bezierCurveTo(r * 0.6, r * 0.6 + d, -r * 0.4, r * 0.65 + d, -r * 0.8, r * 0.1 + d);
        ctx.fill();
      }
      // its quill and two slits in the vane
      ctx.strokeStyle = pal.feather.edge;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(1.5, r * 0.1);
      ctx.beginPath(); ctx.moveTo(-r * 1.1, r * 0.2); ctx.quadraticCurveTo(-r * 0.1, -r * 0.02, r * 0.8, -r * 0.08); ctx.moveTo(r * 0.1, -r * 0.08); ctx.lineTo(r * 0.34, -r * 0.4); ctx.moveTo(-r * 0.2, r * 0.04); ctx.lineTo(r * 0.02, r * 0.36); ctx.stroke();
    } else if (kind === 'straw') {
      ctx.lineCap = 'round';
      for (let pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = pass ? pal.straw.face : pal.straw.edge;
        ctx.lineWidth = Math.max(2, r * (pass ? 0.17 : 0.3));
        ctx.beginPath();
        ctx.moveTo(-r, r * 0.3); ctx.lineTo(r * 0.95, -r * 0.35);
        ctx.moveTo(-r * 0.75, -r * 0.55); ctx.lineTo(r * 0.8, r * 0.5);
        ctx.moveTo(-r * 0.15, -r * 0.85); ctx.lineTo(r * 0.1, r * 0.85);
        ctx.stroke();
      }
    } else {
      for (let k = 0; k < 3; k++) {
        const a = k * 2.1 + i;
        this.leaf(ctx, Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.45, a + 0.6, r * 1.1, lip, pal.petals[(i + k) % pal.petals.length]!);
      }
    }
  }

  private spot(ctx: CanvasRenderingContext2D, s: GameState, sp: Spot, i: number, alpha: number, now: number): void {
    if (sp.hidden) return;
    const { pal, unit: u } = this;
    const still = this.reducedMotion;
    const since = (s.step - sp.at + (s.status === 'playing' ? alpha : 0)) * STEP_MS;
    let x = sp.x * u;
    let y = sp.y * u;
    if ((sp.x !== sp.fromX || sp.y !== sp.fromY) && since < HOP_MS && !still) {
      // a spot that plays tag: over to its new place in a leap
      const k = easeInOut(clamp01(since / HOP_MS));
      x = lerp(sp.fromX, sp.x, k) * u;
      y = lerp(sp.fromY, sp.y, k) * u - Math.sin(k * Math.PI) * u * 0.4;
    }
    const lip = Math.max(1.5, u * 0.035);
    const a0 = ctx.globalAlpha;
    if (spotDone(s, sp)) {
      // just come clean: a glint that opens and fades (a foamy friend of the first levels keeps its foam)
      if (sp.kind === 'mud' && sp.stage === STAGE.foam) this.foam(ctx, x, y, sp.r * u, i, lip, now, 1);
      else if (sp.kind === 'mud' && sp.stage === STAGE.wet) this.beads(ctx, x, y, sp.r * u, i, lip, 1);
      if (since < 620) {
        const k = since / 620;
        ctx.globalAlpha = a0 * (1 - k);
        ctx.fillStyle = pal.spark;
        ctx.beginPath(); starPath(ctx, x, y, sp.r * u * (0.5 + (still ? 0.5 : easeOutCubic(k))), still ? 0 : k * 1.2); ctx.fill();
        ctx.globalAlpha = a0;
      }
      return;
    }
    // a spot that has just changed (or just shown) pops a little
    const pop = still || since > 260 ? 1 : 0.6 + 0.4 * easeOutBack(clamp01(since / 260));
    const worked = s.step - sp.workAt < 3 && !still;
    // rubbed, the dirt gets smaller and smaller under the suds
    const r = sp.r * u * pop * (sp.stage === STAGE.mud && sp.kind === 'mud' ? 1 - sp.work * 0.34 : 1);
    if (sp.kind === 'leaf') {
      const turn = noise(i * 9 + 4) * TAU + (worked ? Math.sin(now / 45) * 0.25 : 0);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(turn);
      ctx.globalAlpha = a0 * (1 - sp.work * 0.5);
      if (s.friend.fluff !== 'leaf') {
        this.fluff(ctx, s.friend.fluff, r, i, lip);
        ctx.restore();
        ctx.globalAlpha = a0;
        return;
      }
      ctx.strokeStyle = pal.twig;
      ctx.lineWidth = Math.max(2, r * 0.17);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-r * 0.95, r * 0.1); ctx.lineTo(r * 0.95, -r * 0.05); ctx.moveTo(r * 0.1, 0); ctx.lineTo(r * 0.5, r * 0.5); ctx.stroke();
      this.leaf(ctx, -r * 0.4, -r * 0.28, 0.6, r, lip, pal.leaf);
      this.leaf(ctx, r * 0.45, -r * 0.36, -0.5, r, lip, i % 2 ? pal.leafDry : pal.leaf);
      ctx.restore();
      ctx.globalAlpha = a0;
      return;
    }
    if (sp.stage === STAGE.mud) {
      const plain = sp.dirt === 'mud' || sp.dirt === 'paw';
      const t = sp.dirt === 'jam' ? pal.jam : sp.dirt === 'paint' ? pal.paint[i % pal.paint.length]! : sp.tough ? pal.mudDry : pal.mud;
      const jig = worked ? Math.sin(now / 40) * u * 0.012 : 0;
      const blot = sp.dirt === 'paw' ? this.paw : this.lumps;
      blot(ctx, x + jig, y + lip, r, i, t.edge);
      blot(ctx, x + jig, y, r, i, t.face);
      if (sp.dirt === 'jam') {
        // the seeds in it
        ctx.fillStyle = pal.seed;
        ctx.beginPath(); oval(ctx, x + jig + r * 0.05, y + r * 0.35, r * 0.07, r * 0.11); oval(ctx, x + jig + r * 0.42, y - r * 0.05, r * 0.07, r * 0.11); oval(ctx, x + jig - r * 0.4, y + r * 0.12, r * 0.07, r * 0.11); ctx.fill();
      }
      ctx.fillStyle = t.light;
      ctx.globalAlpha = a0 * (plain ? 0.3 : 0.8);
      ctx.beginPath(); oval(ctx, x - r * 0.25, y - r * 0.3, r * 0.16, r * 0.16); if (plain) oval(ctx, x + r * 0.3, y + r * 0.1, r * 0.1, r * 0.1); ctx.fill();
      ctx.globalAlpha = a0;
      if (sp.tough && plain) {
        ctx.strokeStyle = pal.crack;
        ctx.lineWidth = Math.max(1.5, r * 0.08);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(x - r * 0.5, y - r * 0.2); ctx.lineTo(x - r * 0.1, y); ctx.lineTo(x - r * 0.25, y + r * 0.45);
        ctx.moveTo(x - r * 0.1, y); ctx.lineTo(x + r * 0.45, y - r * 0.25);
        ctx.stroke();
      }
      // the sponge's work shows as suds that grow over it, one after another
      if (sp.work > 0) {
        ctx.fillStyle = pal.foam;
        ctx.beginPath();
        for (let k = 0; k < 7; k++) {
          const rr = sp.r * u * 0.3 * easeOutCubic(clamp01(sp.work * 4.5 - k * 0.55));
          if (rr <= 0) continue;
          const a = noise(i * 17 + k) * TAU;
          const d = sp.r * u * (k ? 0.52 : 0);
          oval(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, rr, rr);
        }
        ctx.fill();
      }
    } else if (sp.stage === STAGE.foam) this.foam(ctx, x, y, r, i, lip, now, 1 - sp.work * 0.55);
    else this.beads(ctx, x, y, r, i, lip, 1 - sp.work * 0.7);
  }

  /** One leaf of a twig: its darker edge under it. */
  private leaf(ctx: CanvasRenderingContext2D, x: number, y: number, turn: number, r: number, lip: number, t: Tone): void {
    ctx.fillStyle = t.edge;
    ctx.beginPath(); ctx.ellipse(x, y + lip, r * 0.5, r * 0.26, turn, 0, TAU); ctx.fill();
    ctx.fillStyle = t.face;
    ctx.beginPath(); ctx.ellipse(x, y, r * 0.5, r * 0.26, turn, 0, TAU); ctx.fill();
  }

  /** Foam: white lumps that breathe, each a little out of step. */
  private foam(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, i: number, lip: number, now: number, k: number): void {
    const { pal } = this;
    const breath = this.reducedMotion ? 1 : 1 + 0.05 * Math.sin(now / 320 + i * 1.7);
    this.lumps(ctx, x, y + lip, r * k * breath, i + 3, pal.foamShade);
    this.lumps(ctx, x, y, r * k * breath, i + 3, pal.foam);
    ctx.fillStyle = pal.foamShade;
    ctx.beginPath(); oval(ctx, x - r * 0.2 * k, y + r * 0.15 * k, r * 0.13 * k, r * 0.13 * k); oval(ctx, x + r * 0.3 * k, y - r * 0.2 * k, r * 0.09 * k, r * 0.09 * k); ctx.fill();
  }

  /** Drops left by the rinse: blue beads, fading under the towel. */
  private beads(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, i: number, lip: number, k: number): void {
    const { pal } = this;
    const a0 = ctx.globalAlpha;
    ctx.globalAlpha = a0 * k;
    for (let n = 0; n < 4; n++) {
      const a = (n * TAU) / 4 + noise(i * 11 + n) * 1.2;
      const d = n === 0 ? 0 : r * 0.55;
      const rr = r * (n === 0 ? 0.3 : 0.2 + noise(i * 5 + n) * 0.08);
      const px = x + Math.cos(a) * d;
      const py = y + Math.sin(a) * d;
      disc(ctx, px, py, rr, pal.drop.face, pal.drop.edge, lip * 0.7);
      ctx.fillStyle = pal.white;
      ctx.beginPath(); ctx.arc(px - rr * 0.3, py - rr * 0.3, rr * 0.28, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = a0;
  }

  private bubbles(ctx: CanvasRenderingContext2D, s: GameState, alpha: number, now: number): void {
    const { pal, unit: u, cx, cy } = this;
    for (const b of s.bubbles) {
      if (!b.on) continue;
      const x = cx + lerp(b.px, b.x, alpha) * u;
      const y = cy + lerp(b.py, b.y, alpha) * u;
      const r = u * 0.22 * (this.reducedMotion ? 1 : 1 + 0.05 * Math.sin(now / 260 + b.id));
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = pal.bubble;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
      if (b.gem) this.food(ctx, 'gem', x, y, r * 0.5);
      ctx.strokeStyle = pal.bubbleLight;
      ctx.lineWidth = Math.max(1.5, r * 0.12);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(x, y, r * 0.72, Math.PI * 1.1, Math.PI * 1.5); ctx.stroke();
    }
  }

  /** What the friend asks for, in a thought bubble by its head: one treat, or two in order (the one had already fades). */
  private thought(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    const { pal, unit: u } = this;
    const fr = s.friend;
    const n = fr.wants.length;
    const ry = u * 0.48;
    const rx = n > 1 ? u * 0.8 : u * 0.54;
    const x = Math.min(this.cx + 1.4 * u, this.aw - rx - 6);
    const y = this.cy - 1.5 * u;
    const k = this.reducedMotion ? 1 : easeOutBack(clamp01((now - this.askAt) / 300));
    const lip = Math.max(2, u * 0.05);
    for (let pass = 0; pass < 2; pass++) {
      const dy = pass ? 0 : lip;
      ctx.fillStyle = pass ? pal.cloud.face : pal.cloud.edge;
      ctx.beginPath();
      ctx.ellipse(x, y + dy, rx * k, ry * k, 0, 0, TAU);
      ctx.moveTo(x - rx * 0.62 + u * 0.13, y + ry * 1.08 + dy); ctx.arc(x - rx * 0.62, y + ry * 1.08 + dy, u * 0.13 * k, 0, TAU);
      ctx.moveTo(x - rx * 0.9 + u * 0.07, y + ry * 1.5 + dy); ctx.arc(x - rx * 0.9, y + ry * 1.5 + dy, u * 0.07 * k, 0, TAU);
      ctx.fill();
    }
    const r = (n > 1 ? u * 0.2 : u * 0.24) * k;
    for (let i = 0; i < n; i++) {
      const fx = x + (i - (n - 1) / 2) * u * 0.72;
      const bob = i === fr.fed && !this.reducedMotion ? Math.sin(now / 300) * u * 0.02 : 0;
      ctx.globalAlpha = i < fr.fed ? 0.28 : 1;
      this.food(ctx, fr.wants[i]!, fx, y + bob, i === fr.fed ? r * 1.1 : r * 0.9);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------------- the tray, the ring and the tool in hand ---------------- */

  private tray(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    const { surface: sf, pal, keyR: R } = this;
    const still = this.reducedMotion;
    // the plank, on to the screen's edges
    if (this.row) slab(ctx, sf.left - 20, this.trayY + 8, sf.fullW + 40, sf.bottom - this.trayY + 20, 14, pal.tray.face, pal.tray.edge, 0);
    else slab(ctx, this.trayX + 6, sf.top - 20, sf.right - this.trayX + 20, sf.fullH + 40, 14, pal.tray.face, pal.tray.edge, 0);
    ctx.fillStyle = pal.tray.light;
    ctx.globalAlpha = 0.45;
    if (this.row) ctx.fillRect(sf.left, this.trayY + 8, sf.fullW, 4); else ctx.fillRect(this.trayX + 6, sf.top, 4, sf.fullH);
    ctx.globalAlpha = 1;
    const lip = Math.max(3, R * 0.1);
    const pulse = still ? 0.5 : 0.5 + 0.5 * Math.sin(now / 240);
    if (s.phase === 'feed') {
      const n = s.friend.choices.length;
      const hint = hintFood(s);
      for (let i = 0; i < n; i++) {
        this.slot(i, n);
        const no = i === this.refused ? clamp01(1 - (now - this.refuseAt) / 420) : 0;
        const x = this.sx + (still ? 0 : Math.sin((now - this.refuseAt) / 34) * no * R * 0.14);
        const y = this.sy - (i === hint ? pulse * R * 0.08 : 0);
        if (i === hint) this.halo(ctx, x, y, R, pulse);
        disc(ctx, x, y, R - 3, pal.plate.face, pal.plate.edge, lip);
        ctx.strokeStyle = pal.plate.light;
        ctx.lineWidth = Math.max(2, R * 0.06);
        ctx.beginPath(); ctx.arc(x, y, (R - 3) * 0.76, 0, TAU); ctx.stroke();
        this.food(ctx, s.friend.choices[i]!, x, y, R * 0.42);
      }
      return;
    }
    const tools = trayTools(s);
    const hint = hintTool(s);
    const pick = still ? 0 : clamp01(1 - (now - this.toolAt) / 200);
    for (let i = 0; i < tools.length; i++) {
      const tool = tools[i]!;
      this.slot(i, tools.length);
      const on = tool === s.tool;
      const x = this.sx;
      const y = this.sy - (tool === hint ? pulse * R * 0.08 : 0);
      if (tool === hint) this.halo(ctx, x, y, R, pulse);
      const t = on ? pal.keyOn : pal.key;
      const r = (R - 3) * (on ? 1 + pick * 0.08 : 1);
      disc(ctx, x, y, r, t.face, t.edge, lip);
      if (on) {
        ctx.strokeStyle = pal.select;
        ctx.lineWidth = Math.max(3, R * 0.09);
        ctx.beginPath(); ctx.arc(x, y, r - ctx.lineWidth / 2, 0, TAU); ctx.stroke();
      }
      ctx.save();
      ctx.translate(x + (tool === 'shower' ? r * 0.06 : 0), y + (tool === 'sponge' ? r * 0.08 : 0));
      drawTool(ctx, tool, r * 0.66, pal);
      ctx.restore();
    }
  }

  /** The soft ring round the key to take next: a hint, never a demand. */
  private halo(ctx: CanvasRenderingContext2D, x: number, y: number, R: number, pulse: number): void {
    ctx.strokeStyle = this.pal.hint;
    ctx.globalAlpha = 0.45 + 0.4 * pulse;
    ctx.lineWidth = Math.max(4, R * 0.12);
    ctx.beginPath(); ctx.arc(x, y, R + 1 + pulse * 3, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  /** The ring keys and a gamepad move: round a spot while washing, round a treat while feeding. */
  private ring(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    if (!s.ringOn || s.status !== 'playing' || s.ring < 0) return;
    const { pal, unit: u } = this;
    let x: number;
    let y: number;
    let r: number;
    if (s.phase === 'feed') { this.slot(s.ring, s.friend.choices.length); x = this.sx; y = this.sy; r = this.keyR + 2; }
    else {
      const sp = s.friend.spots[s.ring];
      if (s.phase !== 'wash' || !sp) return;
      x = this.cx + sp.x * u; y = this.cy + sp.y * u; r = (sp.r + 0.16) * u;
    }
    const k = this.reducedMotion ? 0 : Math.sin(now / 220) * 0.04;
    ctx.lineWidth = Math.max(3, u * 0.045);
    ctx.lineCap = 'round';
    ctx.strokeStyle = pal.white;
    ctx.beginPath(); ctx.arc(x, y, r * (1 + k), 0, TAU); ctx.stroke();
    ctx.strokeStyle = pal.ring;
    ctx.setLineDash([r * 0.5, r * 0.34]);
    ctx.beginPath(); ctx.arc(x, y, r * (1 + k), 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
  }

  /** The tool where the pointer is: rocking while it works, the can above its spot with water falling from the rose. */
  private hand(ctx: CanvasRenderingContext2D, s: GameState, alpha: number, now: number): void {
    if (!s.input.seen || s.status !== 'playing' || s.phase === 'feed' || s.phase === 'glad') return;
    const { pal, unit: u } = this;
    const still = this.reducedMotion;
    const x = this.cx + lerp(s.hand.px, s.hand.x, alpha) * u;
    const y = this.cy + lerp(s.hand.py, s.hand.y, alpha) * u;
    if (x > this.aw + u * 0.2 && !this.row) return;
    const r = u * 0.36;
    const down = s.input.down;
    const lift = this.touch ? u * 0.3 : 0;
    const can = s.tool === 'shower';
    const tx = x + (can ? r * 1.1 : 0);
    const ty = y - lift - (can ? r * 1.5 : 0);
    if (can && down) {
      // water: a few pooled drops a frame, from the rose down to the spot
      if (!still || this.frame % 4 === 0) {
        const k = noise(this.frame) * 2 - 1;
        this.sparks.emit(tx - r * 1.1 + k * r * 0.25, ty - r * 0.1, k * u * 0.3, u * 2.2, pal.drop.face, Math.max(1.5, u * 0.03), 340, u * 12);
      }
    } else if (down && !still && this.frame % 7 === 0 && s.tool === 'sponge') {
      this.sparks.emit(x + (noise(this.frame) - 0.5) * r, y, 0, -u * 0.5, pal.foam, Math.max(2, u * 0.045), 420);
    } else if (down && !still && this.frame % 9 === 0 && (s.tool === 'towel' || s.tool === 'brush') && s.friend.spots.some((sp) => s.step - sp.workAt < 3)) {
      // the towel wipes off a drop, the brush a crumb of leaf
      const side = noise(this.frame) * 2 - 1;
      this.sparks.emit(x + side * r * 0.7, y, side * u * 0.7, -u * 0.6, s.tool === 'towel' ? pal.drop.face : pal.leaf.face, Math.max(2, u * 0.035), 460, u * 4);
    }
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(can ? (down ? -0.5 : -0.15) : down && !still ? Math.sin(now / 70) * 0.16 : -0.12);
    drawTool(ctx, s.tool, r, pal);
    ctx.restore();
  }

  /** A treat on its way from the tray to the friend's mouth. */
  private flying(ctx: CanvasRenderingContext2D, now: number): void {
    const f = this.fly;
    if (!f.on) return;
    const k = (now - f.born) / 340;
    if (k >= 1 || this.reducedMotion) {
      f.on = false;
      this.sparks.burst(this.cx, this.cy + this.unit * 0.1, this.pal.spark, 8, this.unit * 2, this.unit * 0.04, { life: 420 });
      return;
    }
    const e = easeOutCubic(clamp01(k));
    const x = lerp(f.x, this.cx, e);
    const y = lerp(f.y, this.cy + this.unit * 0.1, e) - Math.sin(e * Math.PI) * this.unit * 0.5;
    this.food(ctx, f.food, x, y, this.keyR * 0.42 * (1 - e * 0.5));
  }

  private heartsUp(ctx: CanvasRenderingContext2D, now: number): void {
    const { pal, unit: u } = this;
    for (const h of this.hearts) {
      if (!h.on) continue;
      const k = (now - h.born) / 1100;
      if (k >= 1) { h.on = false; continue; }
      if (k < 0) continue;
      const pop = this.reducedMotion ? 1 : easeOutBack(clamp01(k * 4));
      ctx.globalAlpha = clamp01((1 - k) * 2.2);
      ctx.fillStyle = pal.heart;
      ctx.beginPath();
      heartPath(ctx, h.x, h.y - (this.reducedMotion ? 0 : easeOutCubic(k) * u * 0.9), u * 0.13 * h.size * pop);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
