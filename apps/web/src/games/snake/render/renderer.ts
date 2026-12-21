import { NO_BLEED, type Bleed } from '../../kit/run';
import { DX, DY, type GameConfig, type GameState, type Item, type PowerKind, type SnakeEvent } from '../engine/types';
import { mixRGB, rgb, type Palette } from './palette';

/**
 * The Canvas 2D board. It draws a state between two ticks (`alpha` 0..1 from the previous body to the current one), so
 * the snake glides at the display's rate while the simulation steps on its fixed clock. The grid, walls and patrol
 * paths are painted once into a layer of their own; each frame draws the moving parts and the effects over it.
 * Effects live in fixed pools (no allocation per frame); under reduced motion there is no shake, no particles, no bob.
 */

const TAU = Math.PI * 2;
const MAX_PARTICLES = 220;
const MAX_POPUPS = 8;
/**
 * The points for what is eaten (D-170): beside the snake's neck, behind its head and to the side with more board,
 * drifting further back, so they never cover the head or the cell it goes into next; gone soon, and a quick run of
 * them is one number that grows rather than a stack.
 */
const POP_MS = 700;
const POP_MERGE_MS = 450;
const MAX_RINGS = 16;
const GRADIENT_STEPS = 24;
/**
 * Full screen (D-177): the meadow round the board is laid out on a lattice of this many CSS pixels, from the screen's
 * top left corner (so a board that moves or grows never rearranges it); and the layer reaches this far past the screen
 * on every side, so a shake never shows its edge.
 */
const MEADOW_CELL = 92;
const SHAKE_ROOM = 16;
/** A tuft's three blades: how far each leans and how tall it is, in CSS pixels. */
const TUFT = [[-7, 11], [0, 16], [7, 12]] as const;

/** A whole number scrambled into [0, 1): what grows in a cell of the meadow comes from the cell's own place. */
function noise(n: number): number {
  let h = Math.imul(n | 0, 0x9e3779b1);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

interface Particle { on: boolean; x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string }
/** A number at (x, y) in CSS px, drifting along (dx, dy) (a unit, or none); `value` adds up a run of points (0 for other numbers). */
interface Popup { on: boolean; x: number; y: number; dx: number; dy: number; value: number; text: string; color: string; born: number; big: boolean }
interface Ring { on: boolean; x: number; y: number; r0: number; r1: number; born: number; dur: number; color: string; width: number }

const easeOutBack = (t: number) => { const c = 1.7; const u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

export class SnakeRenderer {
  private readonly ctx: CanvasRenderingContext2D;
  private pal: Palette;
  private font = 'system-ui, sans-serif';
  private cfg: GameConfig | null = null;
  private dpr = 1;
  private cssW = 0;
  private cssH = 0;
  /** How far the screen goes past the box (D-177): a meadow is drawn into it round the board, nothing is played there. */
  private bleed: Bleed = NO_BLEED;
  private get bleeds() { const b = this.bleed; return b.top + b.right + b.bottom + b.left > 0; }
  /** What is on screen, in the box's own coordinates: from x0, y0 (≤ 0) to x1, y1 (≥ the box's width and height). */
  private get x0() { return -this.bleed.left; }
  private get x1() { return this.cssW + this.bleed.right; }
  private get y0() { return -this.bleed.top; }
  private get y1() { return this.cssH + this.bleed.bottom; }
  /** Cell size and the board's top-left corner, in CSS px. */
  cell = 0;
  ox = 0;
  oy = 0;
  private layer: HTMLCanvasElement | null = null;
  private layerDirty = true;
  reducedMotion = false;

  private readonly particles: Particle[] = Array.from({ length: MAX_PARTICLES }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 1, color: '' }));
  private readonly popups: Popup[] = Array.from({ length: MAX_POPUPS }, () => ({ on: false, x: 0, y: 0, dx: 0, dy: 0, value: 0, text: '', color: '', born: 0, big: false }));
  private readonly rings: Ring[] = Array.from({ length: MAX_RINGS }, () => ({ on: false, x: 0, y: 0, r0: 0, r1: 0, born: 0, dur: 1, color: '', width: 2 }));
  private shake = 0;
  private lastNow = 0;
  private headAngle = 0;
  private headAngleSet = false;
  private nextBlink = 0;
  private blinkUntil = 0;
  private bumpAt = -1e9;
  private hurtAt = -1e9;
  private tongueAt = 0;
  private readonly bornAt = new Map<number, number>();
  private gradient: string[] = [];
  private px = new Float32Array(64);
  private py = new Float32Array(64);
  private seed = 1;

  constructor(private readonly canvas: HTMLCanvasElement, palette: Palette) {
    // `desynchronized` lets the browser show the canvas without waiting for the page's own compositing, where it can
    // (a frame less between a key press and the picture); elsewhere the hint is ignored
    const ctx = canvas.getContext('2d', { desynchronized: true });
    if (!ctx) throw new Error('Canvas 2D is not available');
    this.ctx = ctx;
    this.pal = palette;
    this.buildGradient();
  }

  setPalette(p: Palette, font?: string) {
    this.pal = p;
    if (font) this.font = font;
    this.buildGradient();
    this.layerDirty = true;
  }

  setConfig(cfg: GameConfig) {
    this.cfg = cfg;
    this.layerDirty = true;
    this.bornAt.clear();
    for (const p of this.particles) p.on = false;
    for (const p of this.popups) p.on = false;
    for (const r of this.rings) r.on = false;
    this.shake = 0;
    this.headAngleSet = false;
    this.layout();
  }

  resize(cssW: number, cssH: number, dpr: number, bleed: Bleed = NO_BLEED) {
    this.cssW = Math.max(1, cssW);
    this.cssH = Math.max(1, cssH);
    this.bleed = bleed;
    // the canvas is the whole screen when it bleeds: its store covers it all (the board is laid out in the box alone)
    const fullW = this.x1 - this.x0;
    const fullH = this.y1 - this.y0;
    // Flat shapes gain nothing past two device pixels per CSS pixel, and a phone at three would paint 2.25 times as many
    // pixels every frame. A large tablet at two is capped too (about four million pixels), so the board holds 60 or
    // 120 frames a second on the screens that offer them (D-133).
    const MAX_PIXELS = 4_200_000;
    // (under 1 only where the kit's governor has asked for fewer pixels, kit/run.ts)
    const wanted = Math.min(2, Math.max(0.5, dpr));
    this.dpr = Math.max(0.5, Math.min(wanted, Math.sqrt(MAX_PIXELS / (fullW * fullH))));
    // (setting a canvas's size clears it and makes its store anew, even to the size it has: only when it changes)
    const pw = Math.round(fullW * this.dpr);
    const ph = Math.round(fullH * this.dpr);
    if (this.canvas.width !== pw) this.canvas.width = pw;
    if (this.canvas.height !== ph) this.canvas.height = ph;
    this.layout();
    this.layerDirty = true;
  }

  private layout() {
    if (!this.cfg || !this.cssW) return;
    const pad = 6;
    this.cell = Math.max(4, Math.min((this.cssW - pad * 2) / this.cfg.w, (this.cssH - pad * 2) / this.cfg.h));
    this.ox = (this.cssW - this.cell * this.cfg.w) / 2;
    this.oy = (this.cssH - this.cell * this.cfg.h) / 2;
  }

  private buildGradient() {
    this.gradient = Array.from({ length: GRADIENT_STEPS }, (_, i) => rgb(mixRGB(this.pal.snakeHead, this.pal.snakeTail, i / (GRADIENT_STEPS - 1))));
  }

  private rand() {
    this.seed = (this.seed * 1103515245 + 12345) & 0x7fffffff;
    return this.seed / 0x7fffffff;
  }

  cx(c: number) { return this.ox + ((c % this.cfg!.w) + 0.5) * this.cell; }
  cy(c: number) { return this.oy + (Math.floor(c / this.cfg!.w) + 0.5) * this.cell; }

  /* ---------------- effects ---------------- */

  /** Sparks from a place; with a way the head goes (`fx`, `fy`, a unit), none fly on into it (D-170). */
  private burst(x: number, y: number, color: string, count: number, speed: number, size = 0.09, fx = 0, fy = 0) {
    if (this.reducedMotion) return;
    let made = 0;
    for (const p of this.particles) {
      if (p.on) continue;
      const a = this.rand() * TAU;
      const v = (0.4 + this.rand() * 0.6) * speed * this.cell;
      let vx = Math.cos(a) * v;
      let vy = Math.sin(a) * v - speed * this.cell * (fx || fy ? 0 : 0.3);
      // what would go ahead is turned back, a little slower
      const on = vx * fx + vy * fy;
      if (on > 0) { vx -= 1.6 * on * fx; vy -= 1.6 * on * fy; }
      p.on = true; p.x = x; p.y = y; p.vx = vx; p.vy = vy;
      p.max = 0.45 + this.rand() * 0.35; p.life = p.max; p.size = (0.6 + this.rand() * 0.6) * size * this.cell; p.color = color;
      if (++made >= count) break;
    }
  }

  /** A number at (x, y), rising a little: for what is not by the head (the tail cut off by a shrink). */
  private popup(x: number, y: number, text: string, color: string, now: number, big = false) {
    const slot = this.popups.find((p) => !p.on) ?? this.popups.reduce((a, b) => (a.born < b.born ? a : b));
    slot.on = true; slot.x = x; slot.y = y - this.cell * 0.3; slot.dx = 0; slot.dy = -1; slot.value = 0;
    slot.text = text; slot.color = color; slot.born = now; slot.big = big;
  }

  /**
   * Points for what the head has just eaten at `cell`, going `dir`: behind the head and to the side with more board
   * (never on the head or on any cell it can go into next), drifting further back; `points` 0 shows `text` as it is.
   */
  private popupByHead(cell: number, dir: number, points: number, text: string, color: string, now: number, big: boolean) {
    let slot: Popup | null = null;
    let newest: Popup | null = null;
    for (const p of this.popups) {
      if (!p.on) slot ??= p;
      else if (!newest || p.born > newest.born) newest = p;
    }
    // one eaten soon after another adds to the number already showing, which pops again
    if (points > 0 && newest && newest.value > 0 && now - newest.born < POP_MERGE_MS) {
      newest.value += points; newest.text = `+${newest.value}`; newest.born = now;
      if (big) newest.big = true;
      if (color !== this.pal.text) newest.color = color;
      return;
    }
    slot ??= newest!;
    const c = this.cell;
    const hx = this.cx(cell); const hy = this.cy(cell);
    const bx = -DX[dir]!; const by = -DY[dir]!;
    // the side across the way it goes that has more of the board
    let sx = -by; let sy = bx;
    const mx = this.ox + (this.cfg!.w * c) / 2; const my = this.oy + (this.cfg!.h * c) / 2;
    if ((mx - hx) * sx + (my - hy) * sy < 0) { sx = -sx; sy = -sy; }
    // the number's half size along the way back, so its near edge stays a little behind the head's cell
    const size = Math.max(12, c * (big ? 0.62 : 0.48));
    const half = bx ? size * 0.31 * Math.max(3, text.length) : size * 0.5;
    const x = hx + bx * (c * 0.55 + half) + sx * c * 0.75;
    const y = hy + by * (c * 0.55 + half) + sy * c * 0.75;
    const left = this.ox + size; const right = this.ox + this.cfg!.w * c - size;
    slot.on = true; slot.x = Math.max(left, Math.min(right, x)); slot.y = Math.max(this.oy + size * 0.6, Math.min(this.oy + this.cfg!.h * c - size * 0.6, y));
    slot.dx = bx; slot.dy = by; slot.value = points; slot.text = text; slot.color = color; slot.born = now; slot.big = big;
  }

  private ring(x: number, y: number, color: string, now: number, r1 = 1.2, dur = 450, width = 3) {
    const slot = this.rings.find((r) => !r.on);
    if (!slot) return;
    slot.on = true; slot.x = x; slot.y = y; slot.r0 = this.cell * 0.3; slot.r1 = this.cell * r1; slot.born = now; slot.dur = dur; slot.color = color; slot.width = width;
  }

  /** Turns a tick's events into effects. */
  onEvents(events: readonly SnakeEvent[], s: GameState, now: number) {
    const pal = this.pal;
    for (const e of events) {
      switch (e.type) {
        case 'eat': {
          const x = this.cx(e.cell); const y = this.cy(e.cell);
          const color = e.item === 'golden' ? pal.gold : e.item === 'gem' ? pal.gem : pal.apple;
          this.burst(x, y, color, e.item === 'apple' ? 10 : 18, e.item === 'apple' ? 3 : 4.5, 0.09, DX[s.dir]!, DY[s.dir]!);
          this.ring(x, y, color, now, e.item === 'apple' ? 0.9 : 1.4);
          this.popupByHead(e.cell, s.dir, e.points, `+${e.points}`, e.multiplier > 1 ? pal.goldDark : pal.text, now, e.multiplier > 2 || e.item !== 'apple');
          break;
        }
        case 'poison': {
          const x = this.cx(e.cell); const y = this.cy(e.cell);
          this.burst(x, y, pal.poison, 16, 3.5, 0.09, DX[s.dir]!, DY[s.dir]!);
          this.popupByHead(e.cell, s.dir, 0, e.points ? `${e.points}` : '-', pal.danger, now, true);
          this.hurtAt = now;
          this.shake = Math.max(this.shake, 4);
          break;
        }
        case 'power': {
          const x = this.cx(e.cell); const y = this.cy(e.cell);
          this.ring(x, y, pal.power[e.power], now, 2.2, 600, 4);
          this.burst(x, y, pal.power[e.power], 14, 3.5);
          break;
        }
        case 'shrink': {
          const tail = s.snake[s.snake.length - 1]!;
          this.burst(this.cx(tail), this.cy(tail), pal.power.shrink, 14, 3);
          this.popup(this.cx(tail), this.cy(tail), `-${e.cut}`, pal.power.shrink, now);
          break;
        }
        case 'shieldBreak': {
          const h = s.snake[0]!;
          const x = this.cx(h); const y = this.cy(h);
          this.ring(x, y, pal.shield, now, 2.6, 550, 5);
          this.burst(x, y, pal.shield, 26, 5, 0.12);
          this.shake = Math.max(this.shake, 6);
          this.bumpAt = now;
          break;
        }
        case 'grace':
          this.bumpAt = now;
          break;
        case 'portal': {
          const pair = this.cfg!.portalPair[e.from]!;
          const color = pal.portals[pair % pal.portals.length]!;
          this.ring(this.cx(e.from), this.cy(e.from), color, now, 1.4, 400);
          this.ring(this.cx(e.to), this.cy(e.to), color, now, 1.6, 500);
          break;
        }
        case 'spawn':
          this.bornAt.set(e.item.id, now);
          break;
        case 'expire': {
          const x = this.cx(e.item.cell); const y = this.cy(e.item.cell);
          if (e.item.kind !== 'poison') this.burst(x, y, pal.frame, 6, 1.5);
          this.bornAt.delete(e.item.id);
          break;
        }
        case 'crash': {
          const h = s.snake[0]!;
          this.shake = 12;
          this.burst(this.cx(h) + DX[s.dir]! * this.cell * 0.5, this.cy(h) + DY[s.dir]! * this.cell * 0.5, pal.danger, 24, 5, 0.12);
          break;
        }
        case 'win': {
          for (let i = 0; i < s.snake.length; i += 2) {
            const c = s.snake[i]!;
            this.burst(this.cx(c), this.cy(c), i % 4 ? pal.gold : pal.gem, 3, 3);
          }
          break;
        }
        default:
          break;
      }
    }
  }

  /* ---------------- the static layer ---------------- */

  private paintLayer() {
    const cfg = this.cfg!;
    const layer = this.layer ?? (this.layer = document.createElement('canvas'));
    // full screen: the layer reaches past the screen by the shake's room, and the box's top left is its origin (D-177)
    const room = this.bleeds ? SHAKE_ROOM : 0;
    layer.width = this.canvas.width + Math.round(room * 2 * this.dpr);
    layer.height = this.canvas.height + Math.round(room * 2 * this.dpr);
    const g = layer.getContext('2d')!;
    g.setTransform(this.dpr, 0, 0, this.dpr, (this.bleed.left + room) * this.dpr, (this.bleed.top + room) * this.dpr);
    g.clearRect(this.x0 - room, this.y0 - room, this.x1 - this.x0 + room * 2, this.y1 - this.y0 + room * 2);
    const { cell, ox, oy } = this;
    const W = cfg.w * cell;
    const H = cfg.h * cell;
    const pal = this.pal;
    if (this.bleeds) this.paintMeadow(g, room, W, H);
    // the field's edge: a low hedge where it is a wall, stepping marks where the snake goes through it
    if (cfg.wrap) this.paintWrapMarks(g, W, H);
    else this.paintHedge(g, W, H);

    // the field: a mown lawn in a chequer of two greens, straight on the meadow (D-178: no rounded card, frame or drop
    // under it, which read as a box laid on the world)
    g.save();
    g.beginPath();
    g.rect(ox, oy, W, H);
    g.fillStyle = pal.lawn;
    g.fill();
    g.clip();
    g.fillStyle = pal.lawnAlt;
    for (let y = 0; y < cfg.h; y++) for (let x = (y & 1); x < cfg.w; x += 2) g.fillRect(ox + x * cell, oy + y * cell, cell, cell);

    // patrol paths: a dotted trail, so the danger is told before it comes
    g.fillStyle = pal.hazard;
    g.globalAlpha = 0.22;
    for (const p of cfg.patrollers) for (const c of p.cells) {
      g.beginPath();
      g.arc(this.cx(c), this.cy(c), cell * 0.09, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;

    // walls: soft blocks with a darker foot under their lower edges, joined to their neighbours
    const wall = (x: number, y: number) => x >= 0 && y >= 0 && x < cfg.w && y < cfg.h && cfg.walls[y * cfg.w + x] === 1;
    const lift = cell * 0.16;
    const inset = cell * 0.05;
    const rad = cell * 0.22;
    // Each pass is one path, filled once (D-142): blocks filled one by one met on a fraction of a pixel (the cell's
    // size is rarely whole), each with a softened edge, and the darker foot showed between them as a hairline.
    // A block is a bar across and, with a neighbour above or below, a bar down; both are held in by `inset` on their
    // free sides and reach into a neighbour as far as that one's own bar (and `lap` further), so joined blocks keep
    // one even outline: before, a block with neighbours filled its whole cell and stood out from its arms as small
    // notches where two walls crossed.
    const lap = 0.75;
    const side = cell - inset * 2;
    const trace = (dy: number) => {
      g.beginPath();
      for (let y = 0; y < cfg.h; y++) for (let x = 0; x < cfg.w; x++) {
        if (!wall(x, y)) continue;
        const above = wall(x, y - 1);
        const below = wall(x, y + 1);
        const left = wall(x - 1, y);
        const right = wall(x + 1, y);
        const cx = ox + x * cell;
        const cy = oy + y * cell + dy;
        // a corner is round only where both of its sides are free
        const tl = !left && !above, tr = !right && !above, bl = !left && !below, br = !right && !below;
        const hx0 = cx + (left ? -inset - lap : inset);
        const hx1 = cx + cell + (right ? inset + lap : -inset);
        blockRect(g, hx0, cy + inset, hx1 - hx0, side, rad, bl, br, tl, tr);
        if (above || below) {
          const vy0 = cy + (above ? -inset - lap : inset);
          const vy1 = cy + cell + (below ? inset + lap : -inset);
          blockRect(g, cx + inset, vy0, side, vy1 - vy0, rad, bl, br, tl, tr);
        }
        // four blocks in a square: the small square their bars leave open in the middle
        if (right && below && wall(x + 1, y + 1)) g.rect(cx + cell - inset - lap, cy + cell - inset - lap, (inset + lap) * 2, (inset + lap) * 2);
      }
    };
    // the foot, then the top face: the same shape `lift` higher, so the foot shows under every lower edge
    g.fillStyle = pal.wallEdge; trace(0); g.fill();
    g.fillStyle = pal.wallTop; trace(-lift); g.fill();
    // a light rim along the top of each column
    g.strokeStyle = pal.wallLight;
    g.lineWidth = Math.max(1, cell * 0.06);
    g.lineCap = 'round';
    for (let y = 0; y < cfg.h; y++) for (let x = 0; x < cfg.w; x++) {
      if (!wall(x, y) || wall(x, y - 1)) continue;
      // to the neighbour's own rim; or, where the neighbour rises above this row, as far as its side
      const l = wall(x - 1, y) ? (wall(x - 1, y - 1) ? -inset : 0) : inset + rad;
      const rr = wall(x + 1, y) ? (wall(x + 1, y - 1) ? -inset : 0) : inset + rad;
      const ry = oy + y * cell + inset - lift + cell * 0.09;
      g.beginPath();
      g.moveTo(ox + x * cell + l, ry);
      g.lineTo(ox + (x + 1) * cell - rr, ry);
      g.stroke();
    }
    g.restore();
    this.layerDirty = false;
  }

  /** How far the field's edge (the hedge, or the stepping marks) reaches out from the field, in CSS px. */
  private get edge() { return this.cfg?.wrap ? Math.max(9, this.cell * 0.36) : Math.max(9, Math.min(26, this.cell * 0.56)); }

  /**
   * A low hedge round the field where its edge is a wall (D-178): a row of round bushes just outside the cells, each
   * with a lighter crown as the bushes by the other games' roads have, standing on a darker foot as the walls do, flat,
   * and kept off the field itself. It says where the field ends and that the edge stops the snake, as the solid frame
   * did, without a card's outline. The bushes' sizes vary a little by their place, so the row reads as grown.
   */
  private paintHedge(g: CanvasRenderingContext2D, W: number, H: number) {
    const { ox, oy, pal } = this;
    const t = this.edge;
    const foot = Math.max(2, t * 0.24);
    const d = t * 0.5;
    const x0 = ox - d; const y0 = oy - d; const x1 = ox + W + d; const y1 = oy + H + d;
    // `part`: 0 the bushes' shape, 1 their crowns
    const bushes = (dy: number, part: number) => {
      g.beginPath();
      if (!part) g.rect(ox - t * 0.5, oy - t * 0.5 + dy, W + t, H + t);
      let id = 0;
      const along = (ax: number, ay: number, bx: number, by: number) => {
        const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / (t * 0.92)));
        for (let k = 0; k < n; k++, id++) {
          const r = t * (0.5 + noise(id * 31 + 7) * 0.2);
          let x = ax + ((bx - ax) * k) / n;
          let y = ay + ((by - ay) * k) / n + dy;
          let rr = r;
          if (part) { x -= r * 0.26; y -= r * 0.3; rr = r * 0.44; }
          g.moveTo(x + rr, y);
          g.arc(x, y, rr, 0, TAU);
        }
      };
      along(x0, y0, x1, y0); along(x1, y0, x1, y1); along(x1, y1, x0, y1); along(x0, y1, x0, y0);
    };
    g.save();
    // nothing of the hedge (its foot included) is drawn on the field
    g.beginPath();
    g.rect(this.x0 - SHAKE_ROOM, this.y0 - SHAKE_ROOM, this.x1 - this.x0 + SHAKE_ROOM * 2, this.y1 - this.y0 + SHAKE_ROOM * 2);
    g.rect(ox, oy, W, H);
    g.clip('evenodd');
    g.fillStyle = pal.hedgeFoot; bushes(foot, 0); g.fill();
    g.fillStyle = pal.hedge; bushes(0, 0); g.fill();
    g.fillStyle = pal.hedgeLight; bushes(0, 1); g.fill();
    g.restore();
  }

  /**
   * Where the field's edge wraps round (D-178): a row of small round stepping marks just outside it, one by each cell
   * of the edge, in the snake's own light green: the way goes on, and comes back on the far side. It replaces the
   * dashed frame, with no line round the field.
   */
  private paintWrapMarks(g: CanvasRenderingContext2D, W: number, H: number) {
    const cfg = this.cfg!;
    const { ox, oy, cell } = this;
    const out = this.edge * 0.55;
    const r = Math.max(2, Math.min(5, cell * 0.08));
    g.fillStyle = this.pal.wrapMark;
    g.beginPath();
    for (let x = 0; x < cfg.w; x++) {
      const cx = ox + (x + 0.5) * cell;
      g.moveTo(cx + r, oy - out); g.arc(cx, oy - out, r, 0, TAU);
      g.moveTo(cx + r, oy + H + out); g.arc(cx, oy + H + out, r, 0, TAU);
    }
    for (let y = 0; y < cfg.h; y++) {
      const cy = oy + (y + 0.5) * cell;
      g.moveTo(ox - out + r, cy); g.arc(ox - out, cy, r, 0, TAU);
      g.moveTo(ox + W + out + r, cy); g.arc(ox + W + out, cy, r, 0, TAU);
    }
    g.fill();
  }

  /**
   * The meadow round the board, full screen (D-177): a ground to every edge (and `room` past it), with darker patches,
   * tufts and a few muted flowers, each at a fixed place of its own on the screen. Nothing grows on or close to the
   * field and its edge, so the field stays the one thing that is played; nothing here moves, and it is painted with the
   * layer.
   */
  private paintMeadow(g: CanvasRenderingContext2D, room: number, W: number, H: number) {
    const pal = this.pal;
    const x0 = this.x0 - room;
    const y0 = this.y0 - room;
    g.fillStyle = pal.meadow;
    g.fillRect(x0, y0, this.x1 - this.x0 + room * 2, this.y1 - this.y0 + room * 2);
    // the field's keep-clear: the field, its edge (the hedge or the stepping marks), and a little air round them
    const clear = 14 + this.edge;
    const bx0 = this.ox - clear;
    const bx1 = this.ox + W + clear;
    const by0 = this.oy - clear;
    const by1 = this.oy + H + clear;
    // the lattice starts at the screen's top left corner, whatever the box's place
    const cols = Math.ceil((this.x1 - this.x0 + room * 2) / MEADOW_CELL) + 1;
    const rows = Math.ceil((this.y1 - this.y0 + room * 2) / MEADOW_CELL) + 1;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const id = r * 7919 + c * 104729;
      const what = noise(id);
      if (what >= 0.7) continue;
      const x = x0 + (c + 0.2 + noise(id + 1) * 0.6) * MEADOW_CELL;
      const y = y0 + (r + 0.2 + noise(id + 2) * 0.6) * MEADOW_CELL;
      const big = what < 0.24 ? 1.5 * (22 + noise(id + 3) * 18) : 14;
      if (x + big > bx0 && x - big < bx1 && y + big > by0 && y - big < by1) continue;
      if (what < 0.24) {
        // a darker round of grass
        const rr = 22 + noise(id + 3) * 18;
        g.fillStyle = pal.meadowPatch;
        g.beginPath(); g.ellipse(x, y, rr * 1.5, rr * 0.62, 0, 0, TAU); g.fill();
      } else if (what < 0.58) {
        // a tuft: three blades from one foot
        const k = 0.8 + noise(id + 3) * 0.5;
        g.fillStyle = pal.tuft;
        g.beginPath();
        for (const [lean, tall] of TUFT) {
          g.moveTo(x + (lean * 0.5 - 3) * k, y);
          g.quadraticCurveTo(x + (lean * 0.7 - 2) * k, y - tall * 0.6 * k, x + lean * k, y - tall * k);
          g.quadraticCurveTo(x + (lean * 0.7 + 2.4) * k, y - tall * 0.5 * k, x + (lean * 0.5 + 3) * k, y);
          g.closePath();
        }
        g.fill();
      } else {
        // a small flower: five round petals about a middle
        const k = 0.7 + noise(id + 4) * 0.3;
        g.fillStyle = pal.flowers[Math.floor(noise(id + 3) * pal.flowers.length)]!;
        g.beginPath();
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU - Math.PI / 2;
          const px = x + Math.cos(a) * 5.2 * k;
          const py = y + Math.sin(a) * 5.2 * k;
          g.moveTo(px + 3.9 * k, py);
          g.arc(px, py, 3.9 * k, 0, TAU);
        }
        g.fill();
        g.fillStyle = pal.flowerHeart;
        g.beginPath(); g.arc(x, y, 2.9 * k, 0, TAU); g.fill();
      }
    }
  }

  /* ---------------- the frame ---------------- */

  /** Draws the state between `prev` (the body before the last tick) and now. `now` is wall-clock ms. */
  draw(s: GameState, prev: readonly number[], alpha: number, now: number) {
    if (!this.cfg || this.cfg !== s.cfg) this.setConfig(s.cfg);
    if (this.layerDirty) this.paintLayer();
    const ctx = this.ctx;
    const dt = Math.min(0.05, Math.max(0, (now - (this.lastNow || now)) / 1000));
    this.lastNow = now;
    const a = clamp01(alpha);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    let sx = 0;
    let sy = 0;
    if (this.shake > 0.2 && !this.reducedMotion) {
      sx = (this.rand() - 0.5) * this.shake * 2;
      sy = (this.rand() - 0.5) * this.shake * 2;
    }
    this.shake *= Math.pow(0.0015, dt);
    // (full screen: the layer starts the shake's room before the screen, and the box's top left is the drawing's origin)
    const room = this.bleeds ? SHAKE_ROOM : 0;
    ctx.setTransform(1, 0, 0, 1, (sx - room) * this.dpr, (sy - room) * this.dpr);
    ctx.drawImage(this.layer!, 0, 0);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, (this.bleed.left + sx) * this.dpr, (this.bleed.top + sy) * this.dpr);

    this.drawPortals(now);
    for (const it of s.items) this.drawItem(it, s, now);
    this.drawPatrollers(s, a, now);
    this.drawSnake(s, prev, a, now, dt);
    if (s.status === 'lost' && s.cause !== 'time') this.drawCrash(s, now);
    this.drawEffects(now, dt);
  }

  private drawPortals(now: number) {
    const cfg = this.cfg!;
    const ctx = this.ctx;
    const t = this.reducedMotion ? 0 : now / 1000;
    for (let c = 0; c < cfg.portal.length; c++) {
      if (cfg.portal[c]! < 0) continue;
      const color = this.pal.portals[cfg.portalPair[c]! % this.pal.portals.length]!;
      const x = this.cx(c);
      const y = this.cy(c);
      const r = this.cell * 0.44;
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.18;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.lineCap = 'round';
      ctx.strokeStyle = color;
      for (let k = 0; k < 3; k++) {
        const rr = r * (0.35 + k * 0.28);
        const start = t * (2.4 - k * 0.5) * (k % 2 ? -1 : 1) + k * 2;
        ctx.lineWidth = Math.max(1.5, this.cell * (0.09 - k * 0.015));
        ctx.beginPath(); ctx.arc(x, y, rr, start, start + Math.PI * 1.2); ctx.stroke();
      }
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(x, y, r * 0.16, 0, TAU); ctx.fill();
    }
  }

  private popIn(it: Item, now: number): number {
    const born = this.bornAt.get(it.id);
    if (born === undefined || this.reducedMotion) return 1;
    const t = clamp01((now - born) / 320);
    if (t >= 1) this.bornAt.delete(it.id);
    return Math.max(0.01, easeOutBack(t));
  }

  private drawItem(it: Item, s: GameState, now: number) {
    const ctx = this.ctx;
    const pal = this.pal;
    const cell = this.cell;
    const x = this.cx(it.cell);
    const bob = this.reducedMotion ? 0 : Math.sin(now / 380 + it.id * 1.7) * cell * 0.04;
    const y = this.cy(it.cell) + bob;
    let scale = this.popIn(it, now);
    // items about to go blink in their last two seconds
    if (it.expiresMs && it.kind !== 'poison') {
      const left = it.expiresMs - s.timeMs;
      if (left < 2000 && Math.floor(now / (left < 900 ? 90 : 180)) % 2 === 0) ctx.globalAlpha = 0.35;
    }
    ctx.save();
    ctx.translate(x, y);
    if (it.kind === 'power' && !this.reducedMotion) {
      scale *= 1 + Math.sin(now / 220) * 0.05;
      // it turns into place as it pops in, then rocks gently while it waits
      ctx.rotate((1 - Math.min(1, scale)) * -1.4 + Math.sin(now / 520 + it.id) * 0.07);
    }
    if (it.kind === 'apple' && !this.reducedMotion) ctx.rotate(Math.sin(now / 460 + it.id * 2.3) * 0.06);
    ctx.scale(scale, scale);
    switch (it.kind) {
      case 'apple': drawApple(ctx, cell, pal.apple, pal.appleDark, pal.leaf, pal.stem); break;
      case 'golden': {
        if (!this.reducedMotion) {
          ctx.save();
          ctx.rotate(now / 900);
          ctx.fillStyle = pal.gold;
          ctx.globalAlpha *= 0.35;
          for (let k = 0; k < 8; k++) {
            ctx.rotate(TAU / 8);
            ctx.beginPath(); ctx.moveTo(-cell * 0.06, 0); ctx.lineTo(0, -cell * 0.62); ctx.lineTo(cell * 0.06, 0); ctx.fill();
          }
          ctx.restore();
        }
        drawApple(ctx, cell, pal.gold, pal.goldDark, pal.leaf, pal.stem);
        break;
      }
      case 'poison': {
        const wob = this.reducedMotion ? 0 : Math.sin(now / 160 + it.id) * 0.06;
        ctx.rotate(wob);
        drawApple(ctx, cell, pal.poison, pal.poisonDark, pal.poisonDark, pal.stem);
        ctx.fillStyle = pal.poisonDark;
        for (const [dx, dy, rr] of [[-0.12, 0.08, 0.06], [0.1, 0.12, 0.045], [0.02, -0.06, 0.04]] as const) {
          ctx.beginPath(); ctx.arc(dx * cell, dy * cell, rr * cell, 0, TAU); ctx.fill();
        }
        break;
      }
      case 'gem': drawGem(ctx, cell, pal, it.seq, this.font, now, this.reducedMotion); break;
      case 'power': drawPower(ctx, cell, it.power!, pal, this.font); break;
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  private drawPatrollers(s: GameState, a: number, now: number) {
    const ctx = this.ctx;
    const cell = this.cell;
    for (const p of s.patrollers) {
      const adj = this.adjacent(p.prevCell, p.cell);
      const t = adj ? easeInOut(a) : 1;
      const x = this.cx(p.prevCell) + (this.cx(p.cell) - this.cx(p.prevCell)) * t;
      const y = this.cy(p.prevCell) + (this.cy(p.cell) - this.cy(p.prevCell)) * t;
      ctx.save();
      ctx.translate(x, y);
      const spin = this.reducedMotion ? 0 : now / 260;
      ctx.save();
      ctx.rotate(spin);
      ctx.fillStyle = this.pal.hazardDark;
      ctx.beginPath();
      const spikes = 9;
      for (let k = 0; k < spikes * 2; k++) {
        const rr = (k % 2 ? 0.3 : 0.47) * cell;
        const ang = (k / (spikes * 2)) * TAU;
        if (k) ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); else ctx.moveTo(rr, 0);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = this.pal.hazard;
      ctx.beginPath(); ctx.arc(0, 0, cell * 0.32, 0, TAU); ctx.fill();
      // grumpy eyes
      ctx.fillStyle = '#fff';
      for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * cell * 0.11, cell * 0.02, cell * 0.075, 0, TAU); ctx.fill(); }
      ctx.fillStyle = this.pal.pupil;
      for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * cell * 0.1, cell * 0.04, cell * 0.04, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = this.pal.pupil;
      ctx.lineWidth = Math.max(1.5, cell * 0.05);
      ctx.lineCap = 'round';
      for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * cell * 0.2, -cell * 0.1); ctx.lineTo(sx * cell * 0.04, -cell * 0.05); ctx.stroke(); }
      ctx.restore();
    }
  }

  private adjacent(a: number, b: number): boolean {
    const w = this.cfg!.w;
    return Math.abs((a % w) - (b % w)) + Math.abs(Math.floor(a / w) - Math.floor(b / w)) <= 1;
  }

  private drawSnake(s: GameState, prev: readonly number[], a: number, now: number, dt: number) {
    const ctx = this.ctx;
    const cfg = this.cfg!;
    const cell = this.cell;
    const n = s.snake.length;
    if (!n) return;
    if (this.px.length < n + 4) { this.px = new Float32Array(n * 2 + 8); this.py = new Float32Array(n * 2 + 8); }
    const px = this.px;
    const py = this.py;
    const held = s.held && s.status === 'playing';
    const m = prev.length;
    for (let i = 0; i < n; i++) {
      const cur = s.snake[i]!;
      const from = held || !m ? cur : prev[Math.min(i, m - 1)]!;
      let fx = this.cx(from);
      let fy = this.cy(from);
      const tx = this.cx(cur);
      const ty = this.cy(cur);
      if (!this.adjacent(from, cur)) {
        // through a portal or round the edge: slide out of the cell behind, along the way it moves
        const d = this.moveDir(s, i);
        fx = tx - DX[d]! * cell;
        fy = ty - DY[d]! * cell;
      }
      px[i] = fx + (tx - fx) * a;
      py[i] = fy + (ty - fy) * a;
    }

    const W = cell * 0.74;
    // flat, as the cast is: one soft colour with darker spots along the back, and nothing under it (no lip, no outline: D-137)
    const bodyColor = this.gradient[0]!;
    const ghost = s.power.ghost > 0;
    ctx.save();
    // (the field is square now, D-178: a piece going round the edge is cut at the field's own edge)
    ctx.beginPath();
    ctx.rect(this.ox, this.oy, cfg.w * cell, cfg.h * cell);
    ctx.clip();
    if (ghost) ctx.globalAlpha = 0.5 + (this.reducedMotion ? 0 : Math.sin(now / 120) * 0.1);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // pieces that went through a portal or round the edge: the part still on the far side slides into it
    const broken = (i: number) => !this.adjacent(s.snake[i]!, s.snake[i + 1]!);

    /*
     * The body is ONE line from head to tail (D-135), not a stroke per piece: pieces drawn one by one met at seams
     * (gaps at some frames, a different roundness where two caps overlapped). The line runs from where the head is
     * now, through the centre of every cell the body lies in, to where the tail's end is now; each bend is a quarter
     * circle half a cell in radius, so a turn is a smooth curve like the one on the game's icon. A portal or the
     * board's edge splits it into two lines, one on each side.
     */
    const lines: number[][] = [];
    let line: number[] = [px[0]!, py[0]!];
    for (let i = 0; i < n - 1; i++) {
      const c = s.snake[i + 1]!;
      if (broken(i)) {
        // this side ends where its last piece is (still sliding out of the cell behind it); the far side starts at
        // the point that is sliding into the portal, ahead of the next piece's cell
        if (i > 0 && !held) line.push(px[i]!, py[i]!);
        lines.push(line);
        line = [];
        if (!held) { const d = this.moveDir(s, i); line.push(this.cx(c) + DX[d]! * cell * a, this.cy(c) + DY[d]! * cell * a); }
      }
      line.push(this.cx(c), this.cy(c));
    }
    line.push(px[n - 1]!, py[n - 1]!);
    lines.push(line);
    const R = cell * 0.5;
    const trace = (pts: number[], dy: number) => {
      const m2 = pts.length / 2;
      ctx.beginPath();
      ctx.moveTo(pts[0]!, pts[1]! + dy);
      for (let k = 1; k < m2 - 1; k++) {
        const x = pts[k * 2]!; const y = pts[k * 2 + 1]!;
        // a bend can be no rounder than the straight runs on either side of it allow: next to the head and the tail
        // those runs are part of a cell, so the bend opens as the head leaves it and closes as the tail arrives
        const before = Math.hypot(x - pts[k * 2 - 2]!, y - pts[k * 2 - 1]!);
        const after = Math.hypot(pts[k * 2 + 2]! - x, pts[k * 2 + 3]! - y);
        const r = Math.min(R, before, after);
        if (r > 0.5) ctx.arcTo(x, y + dy, pts[k * 2 + 2]!, pts[k * 2 + 3]! + dy, r); else ctx.lineTo(x, y + dy);
      }
      ctx.lineTo(pts[m2 * 2 - 2]!, pts[m2 * 2 - 1]! + dy);
      ctx.stroke();
    };
    ctx.lineWidth = W;
    ctx.strokeStyle = bodyColor;
    for (const pts of lines) if (pts.length >= 2) trace(pts, 0);
    // its spots: one on each piece behind the head, travelling with the body (the tail's end has none)
    ctx.fillStyle = this.pal.snakeSpot;
    for (let i = 1; i < n - 1; i++) {
      if (!held && (broken(i - 1) || broken(i))) continue; // a piece passing a portal is half on each side
      ctx.beginPath(); ctx.arc(px[i]!, py[i]!, cell * 0.105, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = ghost ? 0.6 : 1;

    // the head
    const hx = px[0]!;
    const hy = py[0]!;
    // the head faces the way it is travelling (the step it is on), not towards the piece behind it: mid-turn that piece
    // is still short of the corner, and aiming along the line between them tilted the head 45° through every turn
    const target = Math.atan2(DY[s.dir]!, DX[s.dir]!);
    if (!this.headAngleSet) { this.headAngle = target; this.headAngleSet = true; }
    let diff = target - this.headAngle;
    while (diff > Math.PI) diff -= TAU;
    while (diff < -Math.PI) diff += TAU;
    this.headAngle += diff * Math.min(1, dt * 22);
    const bump = this.reducedMotion ? 0 : clamp01(1 - (now - this.bumpAt) / 220);
    const hurt = clamp01(1 - (now - this.hurtAt) / 500);
    const crashed = s.status === 'lost' && s.cause !== 'time';
    const hr = W * 0.6;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(this.headAngle);
    ctx.scale(1 - bump * 0.18, 1 + bump * 0.12);
    // tongue, now and then
    if (!this.tongueAt || now > this.tongueAt + 4000) this.tongueAt = now + 1500 + this.rand() * 3000;
    const tongue = now > this.tongueAt && now < this.tongueAt + 280 && !crashed && !this.reducedMotion;
    if (tongue) {
      ctx.strokeStyle = this.pal.apple;
      ctx.lineWidth = Math.max(1.5, cell * 0.05);
      ctx.beginPath();
      ctx.moveTo(hr * 0.8, 0); ctx.lineTo(hr * 1.45, 0);
      ctx.moveTo(hr * 1.45, 0); ctx.lineTo(hr * 1.65, -hr * 0.15);
      ctx.moveTo(hr * 1.45, 0); ctx.lineTo(hr * 1.65, hr * 0.15);
      ctx.stroke();
    }
    ctx.fillStyle = crashed || hurt > 0 ? rgb(mixRGB(this.pal.snakeHead, [255, 75, 75], crashed ? 0.55 : hurt * 0.6)) : this.gradient[0]!;
    ctx.beginPath(); ctx.ellipse(0, 0, hr * 1.08, hr, 0, 0, TAU); ctx.fill();
    // a mouth that opens when something tasty is right ahead
    if (!crashed && this.foodAhead(s)) {
      ctx.fillStyle = this.pal.snakeEdge;
      ctx.beginPath(); ctx.ellipse(hr * 0.72, 0, hr * 0.28, hr * 0.34, 0, 0, TAU); ctx.fill();
    }
    // cheeks
    // flat pink cheeks, solid (a see-through pink over green goes brown)
    ctx.fillStyle = 'rgb(255 143 196)';
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(hr * 0.02, side * hr * 0.74, hr * 0.2, hr * 0.13, 0, 0, TAU); ctx.fill(); }
    // eyes, looking the way it goes; a blink now and then; crosses after a crash
    if (!this.nextBlink || now > this.nextBlink + 200) this.nextBlink = now + 2200 + this.rand() * 3500;
    const blinking = now > this.nextBlink && now < this.nextBlink + 130 && !this.reducedMotion;
    for (const side of [-1, 1]) {
      const ex = hr * 0.32;
      const ey = side * hr * 0.42;
      const er = hr * 0.3;
      if (crashed) {
        ctx.strokeStyle = this.pal.pupil;
        ctx.lineWidth = Math.max(1.5, cell * 0.06);
        ctx.beginPath();
        ctx.moveTo(ex - er * 0.6, ey - er * 0.6); ctx.lineTo(ex + er * 0.6, ey + er * 0.6);
        ctx.moveTo(ex + er * 0.6, ey - er * 0.6); ctx.lineTo(ex - er * 0.6, ey + er * 0.6);
        ctx.stroke();
        continue;
      }
      // solid dot eyes, as the cast's: no whites, no glint; a blink flattens them
      ctx.fillStyle = this.pal.pupil;
      ctx.beginPath(); ctx.ellipse(ex + er * 0.2, ey, blinking ? er * 0.14 : er * 0.8, er * 0.66, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();

    // power-up auras round the head
    if (s.power.shield) {
      const pulse = this.reducedMotion ? 0 : Math.sin(now / 180) * 0.06;
      ctx.strokeStyle = this.pal.shield;
      ctx.lineWidth = Math.max(2, cell * 0.08);
      ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.arc(hx, hy, cell * (0.7 + pulse), 0, TAU); ctx.stroke();
      ctx.fillStyle = this.pal.shield;
      ctx.globalAlpha = 0.15;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (s.power.magnet) {
      ctx.strokeStyle = this.pal.power.magnet;
      ctx.globalAlpha = 0.18;
      ctx.lineWidth = 2;
      ctx.setLineDash([cell * 0.2, cell * 0.2]);
      ctx.lineDashOffset = this.reducedMotion ? 0 : -now / 40;
      ctx.beginPath(); ctx.arc(hx, hy, cell * 3, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
    if (s.power.double && !this.reducedMotion && this.rand() < dt * 10) this.burst(hx, hy, this.pal.gold, 1, 1.5, 0.07);
    if (s.power.slow && !this.reducedMotion && this.rand() < dt * 6) this.burst(hx, hy, this.pal.power.slow, 1, 0.8, 0.06);
    ctx.restore();
  }

  /** The direction piece `i` travelled on its last step (towards the piece in front of it). */
  private moveDir(s: GameState, i: number): number {
    if (i > 0 && this.adjacent(s.snake[i]!, s.snake[i - 1]!)) {
      const w = this.cfg!.w;
      const a = s.snake[i]!;
      const b = s.snake[i - 1]!;
      const dx = (b % w) - (a % w);
      const dy = Math.floor(b / w) - Math.floor(a / w);
      return dx > 0 ? 1 : dx < 0 ? 3 : dy > 0 ? 2 : 0;
    }
    return s.dir;
  }

  private foodAhead(s: GameState): boolean {
    const w = this.cfg!.w;
    const h = s.snake[0]!;
    const x = h % w;
    const y = Math.floor(h / w);
    for (let k = 1; k <= 2; k++) {
      const c = (y + DY[s.dir]! * k) * w + (x + DX[s.dir]! * k);
      if (s.items.some((it) => it.cell === c && it.kind !== 'poison')) return true;
    }
    return false;
  }

  private drawCrash(s: GameState, now: number) {
    const ctx = this.ctx;
    const cell = this.cell;
    const h = s.snake[0]!;
    const x = this.cx(h) + (s.crashX - (h % this.cfg!.w)) * cell * 0.62;
    const y = this.cy(h) + (s.crashY - Math.floor(h / this.cfg!.w)) * cell * 0.62;
    const pulse = this.reducedMotion ? 0.5 : (Math.sin(now / 150) + 1) / 2;
    ctx.strokeStyle = this.pal.danger;
    ctx.lineWidth = Math.max(2, cell * 0.09);
    ctx.globalAlpha = 0.5 + pulse * 0.5;
    ctx.beginPath(); ctx.arc(x, y, cell * (0.42 + pulse * 0.12), 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = this.pal.danger;
    ctx.beginPath();
    for (let k = 0; k < 16; k++) {
      const rr = (k % 2 ? 0.12 : 0.3) * cell;
      const ang = (k / 16) * TAU;
      if (k) ctx.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr); else ctx.moveTo(x + rr, y);
    }
    ctx.closePath();
    ctx.fill();
  }

  private drawEffects(now: number, dt: number) {
    const ctx = this.ctx;
    for (const r of this.rings) {
      if (!r.on) continue;
      const t = (now - r.born) / r.dur;
      if (t >= 1 || this.reducedMotion) { r.on = false; continue; }
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = 1 - t;
      ctx.lineWidth = r.width * (1 - t * 0.5);
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r0 + (r.r1 - r.r0) * (1 - (1 - t) * (1 - t)), 0, TAU); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const p of this.particles) {
      if (!p.on) continue;
      p.life -= dt;
      if (p.life <= 0) { p.on = false; continue; }
      p.vy += this.cell * 9 * dt;
      p.vx *= 1 - dt * 2;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = Math.min(1, (p.life / p.max) * 1.5);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const p of this.popups) {
      if (!p.on) continue;
      const t = (now - p.born) / POP_MS;
      if (t >= 1 || t < 0) { p.on = false; continue; }
      const go = this.reducedMotion ? 0 : easeOut(t) * this.cell * 0.5;
      const size = Math.max(12, this.cell * (p.big ? 0.62 : 0.48)) * (this.reducedMotion ? 1 : 0.8 + 0.4 * easeOutBack(clamp01(t * 5)) * (1 - t * 0.2));
      ctx.font = `900 ${size}px ${this.font}`;
      ctx.globalAlpha = t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4;
      ctx.lineWidth = Math.max(3, size * 0.22);
      ctx.strokeStyle = this.pal.board;
      ctx.lineJoin = 'round';
      ctx.strokeText(p.text, p.x + p.dx * go, p.y + p.dy * go);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x + p.dx * go, p.y + p.dy * go);
    }
    ctx.globalAlpha = 1;
  }
}

const easeOut = (t: number) => 1 - (1 - t) * (1 - t);
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/** A rectangle whose four corners round only where asked (bl, br, tl, tr). */
/** Adds one wall block to the current path (its free corners rounded); the caller fills the whole path at once. */
function blockRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, bl: boolean, br: boolean, tl: boolean, tr: boolean) {
  g.roundRect(x, y, w, h, [tl ? r : 0, tr ? r : 0, br ? r : 0, bl ? r : 0]);
}

function drawApple(ctx: CanvasRenderingContext2D, cell: number, body: string, shade: string, leaf: string, stem: string) {
  const r = cell * 0.34;
  ctx.fillStyle = shade;
  ctx.beginPath(); ctx.ellipse(0, r * 0.12, r * 1.02, r * 0.98, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(-r * 0.36, 0, r * 0.66, r * 0.86, 0, 0, TAU);
  ctx.ellipse(r * 0.36, 0, r * 0.66, r * 0.86, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = stem;
  ctx.lineWidth = Math.max(1.5, cell * 0.06);
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -r * 0.7); ctx.quadraticCurveTo(r * 0.05, -r * 1.05, r * 0.2, -r * 1.2); ctx.stroke();
  ctx.fillStyle = leaf;
  ctx.beginPath(); ctx.ellipse(r * 0.42, -r * 1.02, r * 0.34, r * 0.16, -0.5, 0, TAU); ctx.fill();
}

function drawGem(ctx: CanvasRenderingContext2D, cell: number, pal: Palette, seq: number | undefined, font: string, now: number, still: boolean) {
  const r = cell * 0.38;
  ctx.fillStyle = pal.gemDark;
  ctx.beginPath();
  ctx.moveTo(-r, -r * 0.25); ctx.lineTo(-r * 0.5, -r * 0.8); ctx.lineTo(r * 0.5, -r * 0.8); ctx.lineTo(r, -r * 0.25); ctx.lineTo(0, r * 0.95);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = pal.gem;
  ctx.beginPath();
  ctx.moveTo(-r * 0.82, -r * 0.25); ctx.lineTo(-r * 0.42, -r * 0.66); ctx.lineTo(r * 0.42, -r * 0.66); ctx.lineTo(r * 0.82, -r * 0.25); ctx.lineTo(0, r * 0.75);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = pal.gemLight;
  ctx.beginPath();
  ctx.moveTo(-r * 0.82, -r * 0.25); ctx.lineTo(-r * 0.42, -r * 0.66); ctx.lineTo(r * 0.42, -r * 0.66); ctx.lineTo(r * 0.82, -r * 0.25);
  ctx.closePath(); ctx.fill();
  if (seq) {
    ctx.fillStyle = '#fff';
    ctx.font = `900 ${Math.max(9, cell * 0.36)}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(seq), 0, r * 0.05);
  }
  if (!still) {
    const tw = (Math.sin(now / 300) + 1) / 2;
    ctx.fillStyle = `rgb(255 255 255 / ${0.4 + tw * 0.6})`;
    sparkle(ctx, r * 0.55, -r * 0.7, cell * 0.1 * (0.6 + tw * 0.6));
  }
}

function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - s); ctx.quadraticCurveTo(x, y, x + s, y); ctx.quadraticCurveTo(x, y, x, y + s); ctx.quadraticCurveTo(x, y, x - s, y); ctx.quadraticCurveTo(x, y, x, y - s);
  ctx.fill();
}

function drawPower(ctx: CanvasRenderingContext2D, cell: number, kind: PowerKind, pal: Palette, font: string) {
  const r = cell * 0.42;
  ctx.fillStyle = 'rgb(0 0 0 / 0.18)';
  ctx.beginPath(); ctx.roundRect(-r, -r + cell * 0.06, r * 2, r * 2, r * 0.45); ctx.fill();
  ctx.fillStyle = pal.power[kind];
  ctx.beginPath(); ctx.roundRect(-r, -r, r * 2, r * 2, r * 0.45); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#fff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const u = cell * 0.1;
  ctx.lineWidth = Math.max(1.5, u * 0.7);
  switch (kind) {
    case 'slow': { // a snail
      ctx.beginPath(); ctx.arc(u * 0.4, -u * 0.3, u * 1.5, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(u * 0.4, -u * 0.3, u * 0.6, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-u * 2.2, u * 1.5); ctx.lineTo(u * 2.2, u * 1.5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-u * 1.8, u * 1.5); ctx.lineTo(-u * 2.3, -u * 0.6); ctx.stroke();
      break;
    }
    case 'ghost': {
      ctx.beginPath();
      ctx.moveTo(-u * 1.7, u * 2);
      ctx.lineTo(-u * 1.7, -u * 0.2);
      ctx.arc(0, -u * 0.2, u * 1.7, Math.PI, 0);
      ctx.lineTo(u * 1.7, u * 2);
      ctx.lineTo(u * 0.85, u * 1.3); ctx.lineTo(0, u * 2); ctx.lineTo(-u * 0.85, u * 1.3);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = pal.power.ghost;
      for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * u * 0.65, -u * 0.3, u * 0.38, 0, TAU); ctx.fill(); }
      break;
    }
    case 'magnet': {
      ctx.lineWidth = u * 1.1;
      ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(-u * 1.3, -u * 1.8); ctx.lineTo(-u * 1.3, u * 0.1); ctx.arc(0, u * 0.1, u * 1.3, Math.PI, 0, true); ctx.lineTo(u * 1.3, -u * 1.8); ctx.stroke();
      ctx.strokeStyle = pal.power.magnet;
      ctx.lineWidth = u * 0.35;
      ctx.beginPath(); ctx.moveTo(-u * 1.9, -u * 1.1); ctx.lineTo(-u * 0.7, -u * 1.1); ctx.moveTo(u * 0.7, -u * 1.1); ctx.lineTo(u * 1.9, -u * 1.1); ctx.stroke();
      break;
    }
    case 'shield': {
      ctx.beginPath();
      ctx.moveTo(0, -u * 2.1);
      ctx.quadraticCurveTo(u * 1.2, -u * 1.3, u * 1.9, -u * 1.5);
      ctx.quadraticCurveTo(u * 2, u * 1, 0, u * 2.2);
      ctx.quadraticCurveTo(-u * 2, u * 1, -u * 1.9, -u * 1.5);
      ctx.quadraticCurveTo(-u * 1.2, -u * 1.3, 0, -u * 2.1);
      ctx.fill();
      break;
    }
    case 'shrink': { // scissors
      for (const sy of [-1, 1]) { ctx.beginPath(); ctx.arc(-u * 1.3, sy * u * 1, u * 0.7, 0, TAU); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(-u * 0.7, -u * 0.6); ctx.lineTo(u * 2, u * 1); ctx.moveTo(-u * 0.7, u * 0.6); ctx.lineTo(u * 2, -u * 1); ctx.stroke();
      break;
    }
    case 'double': {
      ctx.font = `900 ${cell * 0.42}px ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('x2', 0, cell * 0.02);
      break;
    }
  }
}
