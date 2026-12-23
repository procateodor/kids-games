import { Particles, ScorePops, Shake, Surface, TAU, clamp, clamp01, easeInOut, easeOutCubic, noise, slab, starPath } from '../../kit/canvas';
import { blinkAt, drawFriend, newFace } from '../../kit/cast';
import { CollectibleSprites } from '../../kit/collectibles';
import { inPlace, placeOf, type Place } from '../../kit/place';
import type { Bleed } from '../../kit/run';
import type { StageRenderer } from '../../kit/session';
import { goalCount } from '../engine/game';
import { BIG, BURST, COL, CRATE, HOLE, KINDS, RAINBOW, ROW, type GameEvent, type GameState, type Goal } from '../engine/types';
import type { LookId } from '../looks';
import type { Palette } from './palette';

/** The frame round the cells, in cells, and the lip under it. */
const PAD = 0.2;
const LIP = 0.13;
/** Numbers as text, made once (the goals' tokens count down every frame). */
const NUM: string[] = Array.from({ length: 100 }, (_, n) => String(n));

/** A falling piece gathers speed and lands; `still` (reduced motion) eases in with no bounce. */
const fallEase = (t: number, still: boolean): number => (still ? easeOutCubic(t) : t < 0.8 ? (t / 0.8) * (t / 0.8) : 1);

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
  private readonly sprites: CollectibleSprites;
  private font = 'system-ui, sans-serif';
  private tokenFont = '';
  private tokenSize = 0;
  private readonly sparks = new Particles(180);
  private readonly pops = new ScorePops(6);
  private readonly shake = new Shake();
  private readonly blasts: Blast[] = Array.from({ length: 8 }, () => ({ on: false, fx: 0, i: 0, born: 0 }));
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
  private cx(i: number): number { return this.x0 + ((i % this.cols) + 0.5) * this.unit; }
  private cy(i: number): number { return this.y0 + (Math.floor(i / this.cols) + 0.5) * this.unit; }

  /** A new run: nothing of the last one stays on the picture. */
  reset(s?: GameState): void {
    if (s) this.setBoard(s.w, s.h);
    this.sparks.clear();
    this.pops.clear();
    this.shake.clear();
    for (const b of this.blasts) b.on = false;
    this.cheerAt = -1e9;
    this.scoreLeft = -1;
  }

  /** What a step reported, as sparks, numbers, flashes and a shake. */
  onEvents(events: readonly GameEvent[], s: GameState, now: number): void {
    const { unit: u, pal } = this;
    this.setBoard(s.w, s.h);
    for (const e of events) {
      if (e.type === 'clear') {
        // each piece picked pops into sparks of its own colour
        for (let i = 0; i < s.clearing.length; i++) {
          if (!s.clearing[i]) continue;
          const k = s.kind[i]!;
          const t = pal.kinds[k === RAINBOW ? (i % 6) : k] ?? pal.kinds[0]!;
          this.sparks.burst(this.cx(i), this.cy(i), t.face, 3, u * 3.4, u * 0.085, { life: 420 });
          this.sparks.burst(this.cx(i), this.cy(i), t.light, 1, u * 2.6, u * 0.06, { life: 340 });
        }
        this.pops.add(this.cx(e.at), this.cy(e.at) - u * 0.2, e.points, e.cascade >= 2 ? pal.gold : pal.inkText, now, e.cascade >= 3, u * 1.5);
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
        this.sparks.burst(this.cx(e.i), this.cy(e.i), pal.gold, 8, u * 4, u * 0.09, { life: 520 });
      } else if (e.type === 'crate') {
        this.sparks.burst(this.cx(e.i), this.cy(e.i), pal.box.face, 7, u * 4.5, u * 0.11, { gravity: u * 20, life: 560, square: true });
        this.sparks.burst(this.cx(e.i), this.cy(e.i), pal.boxBand, 3, u * 4, u * 0.08, { gravity: u * 20, life: 480, square: true });
      } else if (e.type === 'nope') {
        this.shake.kick(u * 0.07);
      } else if (e.type === 'goal') {
        this.cheerAt = now;
      } else if (e.type === 'bonus') {
        const x = this.x0 + ((e.left * 3 + 1) % this.cols + 0.5) * u;
        this.sparks.burst(x, this.y0 + u * 0.5, pal.gold, 6, u * 4, u * 0.09, { life: 420 });
        this.pops.add(x, this.y0 + u * 0.5, e.points, pal.gold, now, false, u * 0.6);
      } else if (e.type === 'won') {
        this.cheerAt = now;
        for (let k = 0; k < 6; k++) {
          this.sparks.burst(this.x0 + ((k + 0.5) / 6) * this.cols * u, this.y0 + u, pal.kinds[k]!.face, 7, u * 7, u * 0.11, { gravity: u * 14, life: 900, square: true });
        }
      }
    }
  }

  draw(s: GameState, alpha: number, now: number): void {
    const place = placeOf(s.cfg);
    if (place !== this.place) { this.place = place; this.pal = inPlace(this.base, place); }
    const { surface: sf, pal } = this;
    this.setBoard(s.w, s.h);
    const ctx = sf.begin();
    const u = this.unit;
    const dt = Math.min(0.05, Math.max(0, (now - this.lastDraw) / 1000));
    this.lastDraw = now;
    this.sparks.reduced = this.reducedMotion;
    this.shake.reduced = this.reducedMotion;
    this.shake.step(dt);

    this.backdrop(ctx);
    this.mimi(ctx, s, now);
    this.tokens(ctx, s);

    ctx.save();
    ctx.translate(this.shake.x, this.shake.y);
    this.crate(ctx, s);
    this.pieces(ctx, s, alpha, now);
    this.flashes(ctx, now);
    this.rings(ctx, s, now);
    ctx.restore();

    this.sparks.draw(ctx, dt);
    this.pops.draw(ctx, now, clamp(u * 0.46, 14, 30), this.font, pal.white, this.reducedMotion, this.x0, this.x0 + this.cols * u);
  }

  /* ---------------- the orchard ---------------- */

  private backdrop(ctx: CanvasRenderingContext2D): void {
    const { surface: sf, pal, unit: u } = this;
    sf.fill(pal.sky);
    const ground = this.y0 + this.rows * u * 0.6;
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
    // the trees stand at the screen's edges, where the crate leaves them room
    const room = this.x0 - sf.left;
    if (room > u * 2.4) {
      this.tree(ctx, sf.left + Math.min(room * 0.2, u * 1.1), ground + u * 0.5, u * 1.25);
      this.tree(ctx, sf.right - Math.min(room * 0.2, u * 1.1), ground + u * 0.2, u * 1.05);
    }
    this.band(ctx, ground + u * 0.1, u * 0.2, u * 3.9, 1.3, pal.grassDark);
    this.band(ctx, ground + u * 0.55, u * 0.16, u * 4.6, 2.6, pal.grass);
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
    ctx.beginPath(); ctx.roundRect(x - r * 0.16, y - r * 1.5, r * 0.32, r * 1.6, r * 0.12); ctx.fill();
    ctx.fillStyle = pal.crownDark;
    ctx.beginPath(); ctx.arc(x, y - r * 1.9, r, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.crown;
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 2.1, r * 0.72, 0, TAU);
    ctx.arc(x + r * 0.42, y - r * 1.75, r * 0.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = pal.blossom;
    ctx.beginPath();
    for (let k = 0; k < 4; k++) {
      const a = k * 1.7 + 0.4;
      const px = x + Math.cos(a) * r * 0.55;
      const py = y - r * 1.9 + Math.sin(a) * r * 0.55;
      ctx.moveTo(px + r * 0.12, py);
      ctx.arc(px, py, r * 0.12, 0, TAU);
    }
    ctx.fill();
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
    if (size < 14) return;
    const f = this.face;
    const cheer = clamp01(1 - (now - this.cheerAt) / 900);
    f.blink = blinkAt(now, 0.6);
    f.mood = s.status === 'lost' ? -1 : cheer > 0 || s.status === 'won' ? 1 : 0.3;
    f.lookX = clamp((this.lookAt - x) / (u * (atSide ? 5 : 3)), -1, 1);
    f.lookY = atSide ? 0 : -0.8;
    const hop = this.reducedMotion ? 0 : Math.abs(Math.sin(cheer * Math.PI * 2)) * cheer;
    f.stretch = 1 + hop * 0.1;
    drawFriend(ctx, 'mimi', x, feet - size - hop * size * 0.5, size, f, this.reducedMotion ? 0 : now);
  }

  /* ---------------- the goals ---------------- */

  private tokens(ctx: CanvasRenderingContext2D, s: GameState): void {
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
      const left = c ? c.max - c.value : s.leavesLeft;
      slab(ctx, x, y, w, h, h * 0.3, pal.token, pal.tokenEdge, lip);
      this.goalSign(ctx, g ?? null, x + h * 0.55, y + h * 0.5, h * 0.3);
      if (left <= 0) {
        // done: a tick
        ctx.strokeStyle = pal.done;
        ctx.lineWidth = Math.max(3, h * 0.12);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(x + w * 0.56, y + h * 0.52); ctx.lineTo(x + w * 0.67, y + h * 0.68); ctx.lineTo(x + w * 0.84, y + h * 0.32);
        ctx.stroke();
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

  private crate(ctx: CanvasRenderingContext2D, s: GameState): void {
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
      if (s.leaf[i]) {
        ctx.fillStyle = pal.leafTile;
        ctx.beginPath(); ctx.roundRect(this.cx(i) - u / 2 + gap, this.cy(i) - u / 2 + gap, u - gap * 2, u - gap * 2, u * 0.2); ctx.fill();
        this.leaf(ctx, this.cx(i), this.cy(i), u * 0.42);
      }
      if (s.kind[i] === CRATE) this.box(ctx, this.cx(i) - u * 0.43, this.cy(i) - u * 0.45, u * 0.86);
    }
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
    const fall = falling ? fallEase(t, still) : 1;
    // a small bounce as the pieces land
    const bounce = falling && !still && t > 0.8 ? Math.sin(((t - 0.8) / 0.2) * Math.PI) * u * 0.07 : 0;
    // a swap slides both ways; a swap that is no move goes a third of the way and comes back
    const slide = s.phase === 'swap' ? 1 - (still ? t : easeInOut(t)) : s.phase === 'bump' ? Math.sin(t * Math.PI) * 0.3 * (still ? 0.5 : 1) : 0;
    // the hint: the two pieces lean towards each other for a moment, again and again
    const beat = (now % 1500) / 420;
    const lean = s.hintA >= 0 && s.phase === 'idle' && !still && beat < 1 ? Math.sin(beat * Math.PI * 2) * 0.09 : 0;
    const mix = s.phase === 'shuffle' ? Math.abs(1 - 2 * t) : 1;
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
        let scale = mix;
        if (falling && s.drop[i]) y -= s.drop[i]! * u * (1 - fall) + bounce;
        if (slide && (i === s.swapA || i === s.swapB)) {
          const o = i === s.swapA ? s.swapB : s.swapA;
          x += (this.cx(o) - x) * slide;
          y += (this.cy(o) - y) * slide;
        } else if (lean && (i === s.hintA || i === s.hintB)) {
          const o = i === s.hintA ? s.hintB : s.hintA;
          x += (this.cx(o) - x) * lean;
          y += (this.cy(o) - y) * lean;
        }
        if (picked === 1) {
          // a pop: it grows and fades (it only fades, sooner, under reduced motion)
          scale = still ? 1 : 1 + 0.4 * easeOutCubic(t);
          ctx.globalAlpha = a0 * clamp01(still ? 1 - t * 2 : 1.5 - t * 1.5);
        } else if (picked === 2 && !still) scale = 1 + Math.sin(t * Math.PI) * 0.22;
        if (still && s.phase === 'shuffle') { scale = 1; ctx.globalAlpha = a0 * mix; }
        this.piece(ctx, k, s.special[i]!, x, y, scale, now, i);
        ctx.globalAlpha = a0;
      }
    }
    if (falling) ctx.restore();
  }

  private piece(ctx: CanvasRenderingContext2D, k: number, special: number, x: number, y: number, scale: number, now: number, i: number): void {
    const u = this.unit;
    if (scale <= 0.02) return;
    const scaled = scale !== 1;
    if (scaled) { ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); x = 0; y = 0; }
    if (k === RAINBOW) this.rainbow(ctx, x, y, now);
    else {
      if (special === BURST) this.burstMark(ctx, x, y, now, i);
      this.sprites.draw(ctx, KINDS[k]!, 'plain', x, y, u * 0.35);
      if (special === ROW || special === COL) this.arrow(ctx, x, y, special === COL);
    }
    if (scaled) ctx.restore();
  }

  /** The line piece's mark: a white band with an arrow head at each end, across or down, on a dark lip. */
  private arrow(ctx: CanvasRenderingContext2D, x: number, y: number, down: boolean): void {
    const { pal, unit: u } = this;
    const half = u * 0.4;
    const head = u * 0.15;
    const thick = u * 0.055;
    for (let pass = 0; pass < 2; pass++) {
      const oy = pass ? 0 : Math.max(1.5, u * 0.045);
      ctx.fillStyle = pass ? pal.mark : pal.markEdge;
      ctx.beginPath();
      if (down) {
        ctx.moveTo(x, y - half + oy); ctx.lineTo(x + head, y - half + head + oy); ctx.lineTo(x + thick, y - half + head + oy);
        ctx.lineTo(x + thick, y + half - head + oy); ctx.lineTo(x + head, y + half - head + oy); ctx.lineTo(x, y + half + oy);
        ctx.lineTo(x - head, y + half - head + oy); ctx.lineTo(x - thick, y + half - head + oy);
        ctx.lineTo(x - thick, y - half + head + oy); ctx.lineTo(x - head, y - half + head + oy);
      } else {
        ctx.moveTo(x - half, y + oy); ctx.lineTo(x - half + head, y - head + oy); ctx.lineTo(x - half + head, y - thick + oy);
        ctx.lineTo(x + half - head, y - thick + oy); ctx.lineTo(x + half - head, y - head + oy); ctx.lineTo(x + half, y + oy);
        ctx.lineTo(x + half - head, y + head + oy); ctx.lineTo(x + half - head, y + thick + oy);
        ctx.lineTo(x - half + head, y + thick + oy); ctx.lineTo(x - half + head, y + head + oy);
      }
      ctx.closePath();
      ctx.fill();
    }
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
    const life = this.reducedMotion ? 160 : 300;
    for (const b of this.blasts) {
      if (!b.on) continue;
      const t = (now - b.born) / life;
      if (t >= 1 || t < 0) { b.on = false; continue; }
      const x = this.cx(b.i);
      const y = this.cy(b.i);
      ctx.fillStyle = pal.mark;
      ctx.globalAlpha = 0.75 * (1 - t);
      ctx.beginPath();
      if (b.fx === ROW) {
        const h = u * (0.6 - 0.4 * t);
        ctx.roundRect(this.x0, y - h / 2, cols * u, h, h / 2);
      } else if (b.fx === COL) {
        const w = u * (0.6 - 0.4 * t);
        ctx.roundRect(x - w / 2, this.y0, w, rows * u, w / 2);
      } else if (b.fx === BURST || b.fx === BIG) {
        const r = u * (b.fx === BIG ? 2.5 : 1.5) * (this.reducedMotion ? 1 : 0.5 + 0.5 * easeOutCubic(t));
        ctx.roundRect(x - r, y - r, r * 2, r * 2, u * 0.3);
      } else {
        ctx.globalAlpha = 0.3 * (1 - t);
        ctx.roundRect(this.x0, this.y0, cols * u, rows * u, u * 0.2);
      }
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  private rings(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    const { pal, unit: u } = this;
    if (s.status !== 'playing') return;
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
    for (let pass = 0; pass < 2; pass++) {
      ctx.strokeStyle = pass ? pal.ring : pal.ringEdge;
      ctx.lineWidth = pass ? Math.max(2.5, u * 0.07) : Math.max(4.5, u * 0.13);
      if (s.sel >= 0) {
        // the piece picked up: a whole ring that breathes
        const half = u * (0.46 + 0.02 * breath);
        ctx.beginPath(); ctx.roundRect(this.cx(s.sel) - half, this.cy(s.sel) - half, half * 2, half * 2, u * 0.22); ctx.stroke();
      }
      if (s.cursorOn && s.cursor !== s.sel) {
        // the cursor: four corners
        const x = this.cx(s.cursor);
        const y = this.cy(s.cursor);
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
