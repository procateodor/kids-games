import { Particles, ScorePops, Shake, Surface, TAU, clamp, clamp01, disc, easeOutCubic, lerp, noise, slab, starPath } from '../../kit/canvas';
import { blinkAt, drawFriend, newFace, type FriendId } from '../../kit/cast';
import { inPlace, placeOf, type Place } from '../../kit/place';
import type { Bleed } from '../../kit/run';
import type { StageRenderer } from '../../kit/session';
import { drawPowerToken } from '../../kit/token';
import { BALL_R, DANGER_ROW, FIELD, GRID, PADDLE, STEP_MS } from '../engine/game';
import type { Brick, GameEvent, GameState, PowerKind } from '../engine/types';
import type { LookId } from '../looks';
import type { Palette, Tone } from './palette';

/** A box lower than this (CSS pixels) is a phone's on its side. */
const LOW = 420;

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
  /** What the balls leave behind them, in the field's own pixels: drawn under them. */
  private readonly wake = new Particles(60);
  private readonly pops = new ScorePops(6);
  private readonly shake = new Shake();
  private lastDraw = 0;
  /** When the paddle was last hit (it dips), when the friends last cheered or gasped, when the net last caught. */
  private dipAt = -1e9;
  private cheerAt = -1e9;
  private gaspAt = -1e9;
  private netAt = -1e9;
  private wonAt = -1e9;
  private trail = 0;
  private readonly faceL = newFace();
  private readonly faceR = newFace();

  /** The theme's palette, and the place the run is in: `pal` is the one in the light of the other (D-205). */
  private base: Palette;
  private place: Place = 1;

  constructor(canvas: HTMLCanvasElement, private pal: Palette) {
    this.base = pal;
    this.surface = new Surface(canvas);
  }

  /** The paddle the child plays with (looks.ts). */
  setLook(look: LookId): void { this.look = look; }

  setPalette(pal: Palette, font: string): void { this.base = pal; this.pal = inPlace(pal, this.place); this.font = font; }

  resize(width: number, height: number, dpr: number, bleed?: Bleed): void {
    const sf = this.surface;
    sf.resize(width, height, dpr, bleed);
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
    this.wake.clear();
    this.pops.clear();
    this.shake.clear();
    this.dipAt = this.cheerAt = this.gaspAt = this.netAt = this.wonAt = -1e9;
  }

  /** What a step reported, as sparks, numbers and a shake. */
  onEvents(events: readonly GameEvent[], now: number): void {
    const { unit: u, unitX: ux, x0, y0, pal } = this;
    for (const e of events) {
      if (e.type === 'brick') {
        const x = x0 + e.x * ux;
        const y = y0 + e.y * u;
        if (e.broke) {
          const t = e.kind === 'gold' ? pal.gold : e.kind === 'gift' ? pal.gift : pal.hues[e.hue]!;
          this.sparks.burst(x, y, t.face, 7, u * 5, u * 0.11, { gravity: u * 22, life: 520, square: true });
          this.sparks.burst(x, y, t.light, 3, u * 4, u * 0.08, { gravity: u * 22, life: 420, square: true });
          this.pops.add(x, y, e.points, e.combo >= 3 ? pal.gold.face : pal.inkText, now, e.combo >= 4, u * 1.6);
          if (e.combo >= 3) this.cheerAt = now;
        } else {
          this.sparks.burst(x, y, e.kind === 'stone' ? pal.stone.light : pal.band, 3, u * 3, u * 0.06, { life: 260 });
        }
      } else if (e.type === 'paddle') {
        this.dipAt = now;
        this.sparks.burst(x0 + e.x * ux, y0 + e.y * u, pal.looks[this.look].light, 4, u * 3, u * 0.06, { angle: -Math.PI / 2, fan: 1, life: 260 });
      } else if (e.type === 'wall') {
        this.sparks.burst(x0 + e.x * ux, y0 + e.y * u, pal.white, 2, u * 2, u * 0.05, { life: 200 });
      } else if (e.type === 'caught') {
        const x = x0 + e.x * ux;
        const y = y0 + e.y * u;
        this.sparks.burst(x, y, pal.power[e.kind].face, 10, u * 5, u * 0.1, { angle: -Math.PI / 2, fan: 1.3, life: 520 });
        if (e.points) this.pops.add(x, y - u * 0.4, e.points, pal.gold.face, now, true, u * 1.6);
        this.cheerAt = now;
      } else if (e.type === 'net') {
        this.netAt = now;
        this.sparks.burst(x0 + e.x * ux, y0 + (FIELD.h - 0.12) * u, pal.net, 8, u * 4, u * 0.08, { angle: -Math.PI / 2, fan: 1.2 });
      } else if (e.type === 'dropped') {
        this.gaspAt = now;
        this.shake.kick(u * 0.3);
      } else if (e.type === 'sink') {
        if (e.danger) this.shake.kick(u * 0.12);
      } else if (e.type === 'won' || e.type === 'wave') {
        this.wonAt = now;
        this.cheerAt = now;
        const colors = pal.hues;
        for (let i = 0; i < 6; i++) this.sparks.burst(x0 + (1 + i * 1.6) * ux, y0 + 3 * u, colors[i]!.face, 6, u * 7, u * 0.12, { gravity: u * 14, life: 900, square: true });
      }
    }
  }

  draw(s: GameState, alpha: number, now: number): void {
    const place = placeOf(s.cfg);
    if (place !== this.place) { this.place = place; this.pal = inPlace(this.base, place); }
    const { surface: sf, pal } = this;
    const ctx = sf.begin();
    const u = this.unit;
    const dt = Math.min(0.05, Math.max(0, (now - this.lastDraw) / 1000));
    this.lastDraw = now;
    this.sparks.reduced = this.reducedMotion;
    this.shake.reduced = this.reducedMotion;
    this.shake.step(dt);

    this.backdrop(ctx, s, now);

    ctx.save();
    ctx.translate(this.x0 + this.shake.x, this.y0 + this.shake.y);

    this.floor(ctx);

    // the line the wall must not reach
    if (s.cfg.sinkSec > 0) {
      const y = (GRID.top + DANGER_ROW * GRID.bh) * u;
      ctx.strokeStyle = pal.danger;
      ctx.globalAlpha = 0.45 + (this.reducedMotion ? 0 : 0.2 * Math.sin(now / 260));
      ctx.lineWidth = Math.max(2, u * 0.06);
      ctx.setLineDash([u * 0.3, u * 0.24]);
      ctx.beginPath(); ctx.moveTo(u * 0.3, y); ctx.lineTo(FIELD.w * this.unitX - u * 0.3, y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    this.wall(ctx, s, now);
    this.net(ctx, s, now);
    this.drops(ctx, s, alpha, now);
    this.paddle(ctx, s, alpha, now);
    this.balls(ctx, s, alpha, now, dt);
    ctx.restore();

    this.sparks.draw(ctx, dt);
    this.pops.draw(ctx, now, clamp(u * 0.5, 13, 26), this.font, pal.field, this.reducedMotion, this.x0, this.x0 + FIELD.w * this.unitX);
  }

  /* ---------------- the sky, the meadow and the friends ---------------- */

  private backdrop(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    const { surface: sf, pal, unit: u } = this;
    sf.fill(pal.sky);
    const room = this.x0 - sf.left;
    // the meadow: hills, then two rolling bands of grass along the screen's bottom
    const ground = this.y0 + FIELD.h * u - u * 0.9;
    this.sky(ctx, room, now);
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

    // two friends on the grass: beside the field where the screen is wide, under it where the screen is tall
    const under = this.below > u * 3.2;
    if (room < u * 2.6 && !under) return;
    const ball = s.balls[0];
    // (a friend and its ears are three sizes tall: under the field they keep clear of it)
    const size = under ? Math.min(u * 1.1, this.below * 0.2) : Math.min(u * 1.25, room * 0.3);
    const feet = under ? this.y0 + FIELD.h * u + size * 3.45 : this.y0 + FIELD.h * u - u * 0.15;
    const cheer = clamp01(1 - (now - this.cheerAt) / 900);
    const gasp = now - this.gaspAt < 1100;
    const friend = (who: FriendId, x: number, face: typeof this.faceL, offset: number) => {
      face.blink = blinkAt(now, offset);
      face.mood = gasp ? 2 : cheer > 0 || s.status === 'won' ? 1 : s.status === 'lost' ? -1 : 0.3;
      face.lookX = ball ? clamp((this.x0 + ball.x * this.unitX - x) / (u * 6), -1, 1) : 0;
      face.lookY = ball ? clamp((this.y0 + ball.y * u - (feet - size)) / (u * 6), -1, 1) : 0;
      const hop = this.reducedMotion ? 0 : Math.abs(Math.sin(cheer * Math.PI * 2)) * cheer;
      face.stretch = 1 + hop * 0.1;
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

  /** The sun (the moon and a few stars in the evening) and the clouds, which drift behind the field. */
  private sky(ctx: CanvasRenderingContext2D, room: number, now: number): void {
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

  /** The field: a panel with an edge (what the ball bounces off) and, faintly, the chapter's own sky. */
  private floor(ctx: CanvasRenderingContext2D): void {
    const { pal, unit: u } = this;
    const w = FIELD.w * this.unitX;
    const h = FIELD.h * u;
    const edge = Math.max(2, u * 0.08);
    ctx.fillStyle = pal.fieldEdge;
    ctx.beginPath(); ctx.roundRect(-edge, -edge, w + edge * 2, h + edge * 2.6, u * 0.35 + edge); ctx.fill();
    ctx.fillStyle = pal.field;
    ctx.beginPath(); ctx.roundRect(0, 0, w, h, u * 0.35); ctx.fill();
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
  }

  /* ---------------- the wall ---------------- */

  private wall(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    const u = this.unit;
    // a row just come down slides the last of its way
    const slid = this.reducedMotion ? 1 : clamp01(((s.step - s.sunkAt) * STEP_MS) / 260);
    const dy = (easeOutCubic(slid) - 1) * GRID.bh * u;
    const gap = Math.max(1, u * 0.045);
    const lip = Math.max(2, u * 0.09);
    const w = GRID.bw * this.unitX - gap * 2;
    const h = GRID.bh * u - gap * 2 - lip;
    for (let i = 0; i < s.bricks.length; i++) {
      const b = s.bricks[i];
      if (!b) continue;
      const x = (i % GRID.cols) * this.unitX + gap;
      const y = (GRID.top + Math.floor(i / GRID.cols) * GRID.bh) * u + gap + dy;
      this.brick(ctx, b, x, y, w, h, lip, s, now);
    }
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
    const fading = clamp01(1 - (now - this.netAt) / 300);
    if (s.net <= 0 && fading <= 0) return;
    const y = (FIELD.h - 0.12) * u;
    ctx.strokeStyle = this.pal.net;
    ctx.globalAlpha = s.net > 0 ? 0.9 : fading;
    ctx.lineWidth = Math.max(2, u * 0.09);
    ctx.lineCap = 'round';
    // a rope from side to side and the net's loops under it
    ctx.beginPath(); ctx.moveTo(u * 0.3, y - u * 0.14); ctx.lineTo(FIELD.w * this.unitX - u * 0.3, y - u * 0.14); ctx.stroke();
    ctx.lineWidth = Math.max(1.25, u * 0.05);
    const loops = FIELD.w * 2;
    const step = (FIELD.w * this.unitX - u * 0.6) / loops;
    ctx.beginPath();
    for (let i = 0; i < loops; i++) {
      const x = u * 0.3 + i * step;
      ctx.moveTo(x, y - u * 0.14); ctx.quadraticCurveTo(x + step / 2, y + u * 0.2, x + step, y - u * 0.14);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  private drops(ctx: CanvasRenderingContext2D, s: GameState, alpha: number, now: number): void {
    const { unit: u, pal } = this;
    const r = u * 0.3;
    for (const d of s.drops) {
      const x = d.x * this.unitX;
      const y = lerp(d.py, d.y, alpha) * u;
      const t = pal.power[d.kind];
      ctx.save();
      ctx.translate(x, y);
      if (!this.reducedMotion) ctx.rotate(Math.sin(now / 280 + d.id) * 0.16);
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

  /** The signs of the two powers the kit's tokens do not have: a paddle with arrows (wider), three balls. */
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
    } else {
      ctx.arc(0, -r * 0.3, r * 0.2, 0, TAU);
      ctx.moveTo(-r * 0.16, r * 0.26); ctx.arc(-r * 0.36, r * 0.26, r * 0.2, 0, TAU);
      ctx.moveTo(r * 0.56, r * 0.26); ctx.arc(r * 0.36, r * 0.26, r * 0.2, 0, TAU);
      ctx.fill();
    }
  }

  private paddle(ctx: CanvasRenderingContext2D, s: GameState, alpha: number, now: number): void {
    const { unit: u, pal } = this;
    const t = pal.looks[this.look];
    const x = lerp(s.paddle.px, s.paddle.x, alpha) * this.unitX;
    const w = s.paddle.w * this.unitX;
    const h = PADDLE.h * u;
    const lip = Math.max(2, u * 0.1);
    const dip = this.reducedMotion ? 0 : clamp01(1 - (now - this.dipAt) / 140) * lip * 0.8;
    const y = PADDLE.y * u + dip;
    // its shadow on the floor
    ctx.fillStyle = pal.fieldLine;
    ctx.beginPath(); ctx.roundRect(x - w / 2 + u * 0.06, PADDLE.y * u + h + lip + u * 0.08, w - u * 0.12, u * 0.1, u * 0.05); ctx.fill();
    slab(ctx, x - w / 2, y, w, h, h / 2, t.face, t.edge, lip - dip);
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

  private balls(ctx: CanvasRenderingContext2D, s: GameState, alpha: number, now: number, dt: number): void {
    const { unit: u, pal } = this;
    const r = BALL_R * u;
    const puff = !this.reducedMotion && ++this.trail % 2 === 0;
    this.wake.draw(ctx, dt);
    for (const b of s.balls) {
      const x = lerp(b.px, b.x, alpha) * this.unitX;
      const y = lerp(b.py, b.y, alpha) * u;
      if (b.stuck) {
        // a ring that breathes while the ball waits to be served, and the way it will go
        const k = this.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(now / 200);
        ctx.strokeStyle = pal.inkText;
        ctx.globalAlpha = 0.25 + 0.2 * k;
        ctx.lineWidth = Math.max(1.5, u * 0.05);
        ctx.setLineDash([u * 0.12, u * 0.16]);
        ctx.beginPath(); ctx.moveTo(x, y - r * 2); ctx.lineTo(x, y - u * (1.2 + 0.2 * k)); ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      } else if (puff && s.status === 'playing') {
        this.wake.emit(x, y, 0, 0, s.power.slow > 0 ? pal.power.slow.face : pal.ball.edge, r * 0.7, 180);
      }
      // the ball: a dark rim, white, and a red stripe that rolls the way it goes
      ctx.fillStyle = pal.ball.ring;
      ctx.beginPath(); ctx.arc(x, y, r * 1.06, 0, TAU); ctx.fill();
      const rim = Math.max(1, r * 0.17);
      ctx.fillStyle = pal.ball.face;
      ctx.beginPath(); ctx.arc(x, y, r - rim, 0, TAU); ctx.fill();
      const turn = this.reducedMotion ? -0.6 : (x + y) / (r * 2.4);
      ctx.fillStyle = pal.ball.stripe;
      ctx.beginPath();
      ctx.arc(x, y, r - rim, turn - 0.62, turn + 0.62);
      ctx.arc(x, y, r - rim, turn + Math.PI - 0.62, turn + Math.PI + 0.62);
      ctx.fill();
    }
  }
}
