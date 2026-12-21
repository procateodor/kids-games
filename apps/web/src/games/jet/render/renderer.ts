import { mixRGB, rgb } from '../../kit/palette';
import { NO_BLEED, mix, type Bleed, type Pose } from '../../kit/run';
import { drawPowerToken } from '../../kit/token';
import { GATE_LEN, PLAYER, STEP_MS, powerLeft, powerOn, openingAt } from '../engine/game';
import type { GameConfig, GameState, Gate, Item, JetEvent, Rock } from '../engine/types';
import type { Palette } from './palette';
import { Trail } from '../../kit/trail';

/**
 * The Jet Car's picture (Canvas 2D), flat as the cast and the icons are: plain shapes in the theme's colours, no
 * outlines, no shading. The road runs from the bottom of the board to its top at every size, so the car's left is the
 * screen's left and a thruster's side is easy to read (D-153, D-156). Everything is drawn for a road lying on its
 * side, in a frame `lw` long and `lh` across, and that frame is turned a quarter; what must stay the
 * right way up (numbers, strawberries, the verge's plants) is turned back where it stands. The simulation steps 60
 * times a second; each frame is drawn a part of a step back along every speed (`alpha`), so the road glides at the
 * display's own rate.
 */

const TAU = Math.PI * 2;
const MAX_PARTICLES = 90;
const MAX_POPUPS = 4;
/**
 * The points for what is gathered (D-170): beside the car and a little behind it, on the side it is not steering to
 * (else the nearer kerb), drifting back down the road and outwards, so they never cover the car or the road ahead of
 * it. A run gathered close together is one number that grows (+10, +20 …) rather than a stack, and each is gone soon.
 */
const POP_MS = 650;
const POP_MERGE_MS = 450;
/** Where a number sits from the car's middle, in cells: behind it along the road, clear of its side across, and how far it drifts back and out. */
const POP = { back: 0.15, gap: PLAYER.wid / 2 + 0.12, drift: 0.7, out: 0.22 } as const;
/**
 * The least the board shows along the road, in cells (a taller board shows more), and how far from its bottom the car
 * sits: high enough that the car and the gate it is passing stand clear of the two on-screen keys in the corners.
 */
const VIEW = { cells: 10.5, at: 2.7 } as const;
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const easeOutBack = (t: number) => { const c = 1.70158; const u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };

interface Particle { on: boolean; x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string }
/** A number beside the car: `side` −1 left, 1 right; it moves with the car (its place is kept from the car, not the road). */
interface Popup { on: boolean; side: number; value: number; text: string; color: string; born: number; big: boolean }

/** A whole number scrambled into [0, 1): the verge's bushes and flowers come from their place along the road. */
function noise(n: number): number {
  let h = Math.imul(n | 0, 0x9e3779b1);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

export class JetRenderer {
  /** Where the things were at the step before (kit/trail.ts, D-175), and how far between the two steps this frame is. */
  private readonly trail = new Trail();
  private share = 1;
  reducedMotion = false;
  /** One cell of road in CSS pixels. */
  cell = 40;
  private readonly ctx: CanvasRenderingContext2D;
  private pal: Palette;
  private font = 'system-ui, sans-serif';
  private cfg: GameConfig | null = null;
  private cssW = 0;
  private cssH = 0;
  /** The road's own frame: how long it is on the screen and how far across, whichever way it lies. */
  private lw = 0;
  private lh = 0;
  /** The road runs bottom to top at every size, the car's left at the screen's left (D-156; D-154 laid it on its side on a desktop). */
  readonly upright = true;
  private dpr = 1;
  /** How far the screen goes past the box (D-177): the road and the verges are drawn on into it, nothing is played there. */
  private bleed: Bleed = NO_BLEED;
  private get bleeds() { const b = this.bleed; return b.top + b.right + b.bottom + b.left > 0; }
  /**
   * What is on screen in the road's own frame (turned a quarter from the screen's): along the road from u0 (≤ 0, the
   * screen's bottom) to u1 (≥ the box's height, the screen's top); across it from v0 (≤ 0, the screen's left) to v1.
   */
  private get u0() { return -this.bleed.bottom; }
  private get u1() { return this.lw + this.bleed.top; }
  private get v0() { return -this.bleed.left; }
  private get v1() { return this.lh + this.bleed.right; }
  private roadTop = 0;
  /** Where the car sits from the left edge, in cells. */
  private at: number = VIEW.at;
  private readonly particles: Particle[] = Array.from({ length: MAX_PARTICLES }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 1, color: '' }));
  private readonly popups: Popup[] = Array.from({ length: MAX_POPUPS }, () => ({ on: false, side: 1, value: 0, text: '', color: '', born: 0, big: false }));
  /** The numbers' font at their base size (made only when the size or the font changes, not every frame). */
  private popFont = '';
  private popSize = 0;
  private shake = 0;
  private lastNow = 0;
  private tilt = 0;
  /** Where the car is across the road at this frame. */
  private across = 0;
  private bumpAt = -1e9;
  private hurtAt = -1e9;
  private puffAt = 0;
  private seed = 1;
  /** The camera's place along the road at this frame. */
  private cam = 0;

  constructor(private readonly canvas: HTMLCanvasElement, palette: Palette) {
    // `desynchronized`: the browser may show the canvas without waiting for the page's own compositing (a frame less
    // between a key press and the picture); elsewhere the hint is ignored
    const ctx = canvas.getContext('2d', { desynchronized: true });
    if (!ctx) throw new Error('Canvas 2D is not available');
    this.ctx = ctx;
    this.pal = palette;
  }

  setPalette(p: Palette, font?: string) {
    this.pal = p;
    if (font && font !== this.font) { this.font = font; this.popSize = 0; }
  }

  setConfig(cfg: GameConfig) {
    this.cfg = cfg;
    for (const p of this.particles) p.on = false;
    for (const p of this.popups) p.on = false;
    this.shake = 0;
    this.tilt = 0;
    this.layout();
  }

  resize(cssW: number, cssH: number, dpr: number, bleed: Bleed = NO_BLEED) {
    this.cssW = Math.max(1, cssW);
    this.cssH = Math.max(1, cssH);
    this.bleed = bleed;
    // the canvas is the whole screen when it bleeds: its store covers it all
    const fullW = this.cssW + bleed.left + bleed.right;
    const fullH = this.cssH + bleed.top + bleed.bottom;
    // flat shapes gain nothing past two device pixels per CSS pixel, and a large tablet is capped at about four million
    // pixels, so the road holds 60 or 120 frames a second on the screens that offer them (as Snake's board, D-133)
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
  }

  private layout() {
    if (!this.cfg || !this.cssW) return;
    // a lane is as wide as the canvas allows: at least the view's cells along the road, and a little grass on each side
    this.lw = this.cssH;
    this.lh = this.cssW;
    this.at = VIEW.at;
    this.cell = Math.max(8, Math.min(this.lw / VIEW.cells, this.lh / (this.cfg.width + 0.9)));
    this.roadTop = (this.lh - this.cell * this.cfg.width) / 2;
  }

  private rand() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0;
    return (this.seed >>> 0) / 4294967296;
  }
  /** A place along the road, on the screen (sparks and numbers keep theirs from the camera: see `burst`). */
  private sx(x: number) { return this.cell * this.at + (x - this.cam) * this.cell; }
  private sy(y: number) { return this.roadTop + y * this.cell; }
  /** Turns what is drawn next back the right way up on an upright road (call between a `save` and a `restore`, at the thing's own place). */
  private level() { this.ctx.rotate(Math.PI / 2); }

  /** Sparks from a place; unless `all` (a crash, the finish) none fly up the road, so they never hide what comes (D-170). */
  private burst(x: number, y: number, color: string, count: number, speed: number, size: number, all = false) {
    if (this.reducedMotion) count = Math.ceil(count / 3);
    for (const p of this.particles) {
      if (count <= 0) break;
      if (p.on) continue;
      const a = this.rand() * TAU;
      const v = speed * (0.4 + this.rand() * 0.6);
      const along = Math.cos(a) * v;
      p.on = true; p.x = x - this.cam; p.y = y; p.vx = all || along < 0 ? along : -along * 0.6; p.vy = Math.sin(a) * v;
      p.max = p.life = 350 + this.rand() * 300; p.size = size * (0.6 + this.rand() * 0.7); p.color = color;
      count--;
    }
  }
  private popup(points: number, color: string, now: number, big: boolean, s: GameState) {
    let slot: Popup | null = null;
    let newest: Popup | null = null;
    for (const p of this.popups) {
      if (!p.on) slot ??= p;
      else if (!newest || p.born > newest.born) newest = p;
    }
    // a berry soon after another adds to the number already showing, which pops again
    if (newest && now - newest.born < POP_MERGE_MS) {
      newest.value += points; newest.text = `+${newest.value}`; newest.born = now;
      if (big) newest.big = true;
      if (color !== this.pal.text) newest.color = color;
      return;
    }
    slot ??= newest!;
    // away from where the car is steering; else towards the nearer kerb (the left from the middle); and the other
    // side where this one has no room for the number between the car and the board's edge
    let side = s.vy > 0.3 ? -1 : s.vy < -0.3 ? 1 : s.y > this.cfg!.width / 2 ? 1 : -1;
    const room = side > 0 ? this.lh - this.sy(s.y) : this.sy(s.y);
    if (room < (POP.gap + POP.out + 0.9) * this.cell) side = -side;
    slot.side = side;
    slot.on = true; slot.value = points; slot.text = `+${points}`; slot.color = color; slot.born = now; slot.big = big;
  }

  /** What the simulation reported since the last frame: the sparks, the numbers that rise, the shake. */
  onEvents(events: readonly JetEvent[], s: GameState, now: number) {
    const { pal, cell } = this;
    for (const e of events) {
      switch (e.type) {
        case 'berry':
          this.bumpAt = now;
          this.burst(e.x, e.y, e.golden ? pal.gold : pal.berry, e.golden ? 14 : 7, 3.2, 0.1);
          this.popup(e.points, e.multiplier > 1 || e.golden ? pal.goldShade : pal.text, now, e.multiplier > 2 || e.golden, s);
          break;
        case 'power':
          this.bumpAt = now;
          this.burst(e.x, e.y, pal.power[e.power], 14, 3.6, 0.11);
          break;
        case 'kerb':
          if (!this.reducedMotion) this.shake = Math.max(this.shake, cell * 0.1);
          this.burst(e.x, e.y, pal.mark, 8, 3, 0.08);
          break;
        case 'shieldBreak':
          this.hurtAt = now;
          if (!this.reducedMotion) this.shake = Math.max(this.shake, cell * 0.2);
          this.burst(e.x, e.y, pal.power.shield, 20, 5, 0.12);
          break;
        case 'crash':
          if (!this.reducedMotion) this.shake = Math.max(this.shake, cell * 0.34);
          this.burst(e.x, e.y, rgb(pal.danger), 22, 5.5, 0.13, true);
          this.burst(e.x, e.y, pal.gold, 10, 4, 0.1, true);
          break;
        case 'win':
          for (let i = 0; i < 4; i++) this.burst(s.dist + 0.5 + i, s.y, pal.flowers[i % pal.flowers.length]!, 10, 4.5, 0.11, true);
          break;
        default:
      }
    }
  }

  /** Draws the state as it was `1 − alpha` of a step ago. `now` is wall-clock ms. */
  draw(s: GameState, alpha: number, now: number, prev?: Pose) {
    const { ctx, pal, cell } = this;
    const cfg = this.cfg;
    if (!cfg) return;
    const dt = Math.min(0.05, Math.max(0, (now - this.lastNow) / 1000));
    this.lastNow = now;
    const live = s.status === 'playing';
    // the car between where it was a step ago and where it is (kit/run.ts `Pose`): along the road, across it, its nose
    const share = live && prev ? clamp01(alpha) : 1;
    this.share = share;
    this.cam = prev ? mix(prev.x, s.dist, share) : s.dist;
    this.across = prev ? mix(prev.y, s.y, share) : s.y;
    this.tilt = prev ? mix(prev.a, s.a, share) : s.a;

    // the box's top left corner is the drawing's origin, wherever the canvas begins (D-177)
    const { bleed } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, bleed.left * this.dpr, bleed.top * this.dpr);
    ctx.clearRect(-bleed.left, -bleed.top, this.cssW + bleed.left + bleed.right, this.cssH + bleed.top + bleed.bottom);
    const pad = 3;
    const W = this.cssW - pad * 2;
    const H = this.cssH - pad * 2;
    const r = Math.min(18, cell * 0.45);
    ctx.save();
    if (this.bleeds) {
      // full screen: grass to every edge, no frame
      ctx.fillStyle = pal.grass;
      ctx.fillRect(-bleed.left, -bleed.top, this.cssW + bleed.left + bleed.right, this.cssH + bleed.top + bleed.bottom);
    } else {
      // the board: grass, with a soft drop under it
      ctx.beginPath(); ctx.roundRect(pad, pad + 4, W, H - 4, r); ctx.fillStyle = pal.frame; ctx.fill();
      ctx.beginPath(); ctx.roundRect(pad, pad, W, H - 4, r); ctx.fillStyle = pal.grass; ctx.fill();
      ctx.clip();
    }
    if (this.shake > 0.2) {
      ctx.translate((this.rand() - 0.5) * this.shake, (this.rand() - 0.5) * this.shake);
      this.shake *= Math.pow(0.0015, dt);
    } else this.shake = 0;
    // the road upright: the picture a quarter turn round, its start at the bottom and the kerb at 0 on the left
    ctx.translate(0, this.cssH); ctx.rotate(-Math.PI / 2);

    const roadH = cell * cfg.width;
    const top = this.roadTop;
    this.drawVerge(top, roadH);

    // the road, its edge lines and its lane marks (one path each, so nothing seams); full screen, from the screen's
    // bottom to its top, under the keys and the bar, and a cell past each so a shake shows no end to it
    const { u0, u1 } = this;
    const runs = this.bleeds ? cell : 0;
    ctx.fillStyle = pal.road;
    ctx.fillRect(u0 - runs, top, u1 - u0 + runs * 2, roadH);
    ctx.fillStyle = pal.mark;
    const edge = Math.max(2, cell * 0.06);
    ctx.fillRect(u0 - runs, top + edge * 1.2, u1 - u0 + runs * 2, edge);
    ctx.fillRect(u0 - runs, top + roadH - edge * 2.2, u1 - u0 + runs * 2, edge);
    // a dashed line down the middle
    const dash = 1.1; const period = 2.6;
    const first = Math.floor((this.cam - this.at + u0 / cell) / period) - 1;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    for (let k = first; ; k++) {
      const x = this.sx(k * period);
      if (x > u1) break;
      ctx.roundRect(x, top + roadH / 2 - edge / 2, dash * cell, edge, edge / 2);
    }
    ctx.fill();
    ctx.globalAlpha = 1;

    // the finish line, where the road has one
    if (cfg.goal?.kind === 'distance') {
      const fx = this.sx(cfg.goal.cells + PLAYER.len / 2);
      if (fx < u1 + cell && fx > u0 - cell * 2) {
        const rows = Math.round(cfg.width * 2);
        const sq = roadH / rows;
        for (let col = 0; col < 2; col++) for (let row = 0; row < rows; row++) {
          ctx.fillStyle = pal.check[(col + row) % 2]!;
          ctx.fillRect(fx + col * sq, top + row * sq, sq + 0.5, sq + 0.5);
        }
      }
    }

    // what lies on the road, then what drives on it
    for (const r of s.rocks) this.drawRock(r);
    this.trail.note(s.tick, s.items);
    for (const it of s.items) this.drawItem(it, now);
    // a sliding opening is drawn where it is at this frame's own moment, between two steps
    const at = s.timeMs - (1 - share) * STEP_MS;
    for (const g of s.gates) this.drawGate(g, cfg.width, at);
    this.drawPlayer(s, now);

    // sparks
    for (const p of this.particles) {
      if (!p.on) continue;
      p.life -= dt * 1000;
      if (p.life <= 0) { p.on = false; continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= Math.pow(0.02, dt); p.vy *= Math.pow(0.02, dt);
      const k = p.life / p.max;
      ctx.globalAlpha = Math.min(1, k * 1.6);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(this.sx(this.cam + p.x), this.sy(p.y), Math.max(1, p.size * cell * (0.5 + k * 0.5)), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;

    this.drawPopups(now);
    ctx.restore();

    // the frame (not when full screen: the picture runs on to the screen's edges)
    if (this.bleeds) return;
    ctx.beginPath(); ctx.roundRect(pad, pad, W, H - 4, r);
    ctx.lineWidth = 3;
    ctx.strokeStyle = pal.frame;
    ctx.stroke();
  }

  /** The points: beside the car and drifting back down the road and outwards, the right way up (D-170). */
  private drawPopups(now: number) {
    const { ctx, pal, cell } = this;
    const base = Math.max(13, cell * 0.34);
    if (base !== this.popSize) { this.popSize = base; this.popFont = `900 ${Math.round(base)}px ${this.font}`; }
    ctx.font = this.popFont;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3, base * 0.26);
    ctx.strokeStyle = pal.board;
    for (const p of this.popups) {
      if (!p.on) continue;
      const age = (now - p.born) / POP_MS;
      if (age >= 1 || age < 0) { p.on = false; continue; }
      const still = this.reducedMotion;
      const go = still ? 0 : 1 - (1 - age) * (1 - age);
      const k = (p.big ? 1.25 : 1) * (still ? 1 : 0.75 + 0.25 * easeOutBack(clamp01(age * 5)));
      // across the screen the number is about this wide: kept inside the board
      const half = base * k * 0.31 * p.text.length;
      const across = clamp(this.sy(this.across) + p.side * ((POP.gap + POP.out * go) * cell + half), half + 4, this.lh - half - 4);
      ctx.globalAlpha = clamp01((1 - age) * 2.4);
      ctx.save();
      ctx.translate(this.sx(this.cam - POP.back - POP.drift * go), across);
      this.level();
      ctx.scale(k, k);
      ctx.strokeText(p.text, 0, 0);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, 0, 0);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  /**
   * Grass on both sides: bushes, trees and flowers that stand where their place along the road says (no state). Full
   * screen, they stand on to the screen's sides and from its bottom to its top (D-177).
   */
  private drawVerge(top: number, roadH: number) {
    const { ctx, pal, cell, u0, u1 } = this;
    const step = 1.9;
    const first = Math.floor((this.cam - this.at + u0 / cell) / step) - 2;
    for (let side = 0; side < 2; side++) {
      const room = side ? this.v1 - (top + roadH) : top - this.v0;
      if (room < cell * 0.3) continue;
      const rows = Math.max(1, Math.round(room / (cell * 1.5)));
      for (let row = 0; row < rows; row++) for (let k = first; ; k++) {
        const key = k * 7 + side * 3 + row * 101;
        const px = this.sx(k * step + noise(key) * step * 0.8);
        if (px > u1 + cell) break;
        const kind = noise(key + 1);
        const depth = (row + 0.25 + noise(key + 2) * 0.55) / rows;
        const py = side ? top + roadH + room * depth + cell * 0.1 : top - room * depth - cell * 0.1;
        const size = cell * (0.22 + noise(key + 3) * 0.2);
        // each plant is drawn at its own origin, the right way up whichever way the road lies
        const x = 0; const y = 0;
        ctx.save();
        ctx.translate(px, py);
        this.level();
        if (kind < 0.34) {
          // a bush: two overlapping rounds, the smaller lighter
          ctx.fillStyle = pal.bush;
          ctx.beginPath(); ctx.arc(x, y, size, 0, TAU); ctx.moveTo(x + size * 1.62, y + size * 0.15); ctx.arc(x + size * 0.9, y + size * 0.15, size * 0.72, 0, TAU); ctx.fill();
          ctx.fillStyle = pal.bushLight;
          ctx.beginPath(); ctx.arc(x - size * 0.25, y - size * 0.3, size * 0.36, 0, TAU); ctx.fill();
        } else if (kind < 0.5) {
          // a tree from above: a big round with a lighter one inside
          ctx.fillStyle = pal.bush;
          ctx.beginPath(); ctx.arc(x, y, size * 1.5, 0, TAU); ctx.fill();
          ctx.fillStyle = pal.bushLight;
          ctx.beginPath(); ctx.arc(x - size * 0.35, y - size * 0.4, size * 0.75, 0, TAU); ctx.fill();
        } else if (kind < 0.82) {
          // flowers: three dots
          ctx.fillStyle = pal.flowers[Math.floor(noise(key + 4) * pal.flowers.length)]!;
          const d = Math.max(1.5, cell * 0.055);
          ctx.beginPath();
          for (const [fx, fy] of [[0, 0], [3, 1.4], [1.2, -2.6]] as const) { ctx.moveTo(x + d * (fx + 1), y + d * fy); ctx.arc(x + d * fx, y + d * fy, d, 0, TAU); }
          ctx.fill();
        } else {
          // a tuft of grass: three short blades
          ctx.strokeStyle = pal.bush;
          ctx.lineWidth = Math.max(1.5, cell * 0.05);
          ctx.lineCap = 'round';
          ctx.beginPath();
          for (const a of [-0.5, 0, 0.5]) { ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(a) * size * 0.7, y - Math.cos(a) * size * 0.7); }
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  private drawItem(it: Item, now: number) {
    const { ctx, pal, cell } = this;
    const x = this.sx(this.trail.x(it, this.share));
    if (x < this.u0 - cell || x > this.u1 + cell) return;
    const bob = this.reducedMotion ? 0 : Math.sin(now / 260 + it.id * 1.7);
    ctx.save();
    ctx.translate(x, this.sy(this.trail.y(it, this.share)) + bob * cell * 0.03);
    this.level();
    if (it.kind === 'power') {
      if (!this.reducedMotion) ctx.rotate(bob * 0.12);
      drawPowerToken(ctx, cell * 0.33, it.power!, pal.power[it.power!], pal.mark, this.font);
    } else {
      if (!this.reducedMotion) ctx.rotate(bob * 0.1);
      const golden = it.kind === 'golden';
      drawBerry(ctx, cell * (golden ? 0.34 : 0.3), golden ? pal.gold : pal.berry, golden ? pal.goldShade : pal.berryShade, pal.leaf);
      if (golden) {
        // a glint that turns
        ctx.fillStyle = pal.mark;
        ctx.rotate(this.reducedMotion ? 0 : now / 500);
        spark(ctx, cell * 0.3, -cell * 0.1, cell * 0.09);
      }
    }
    ctx.restore();
  }

  /** A gate: a striped barrier from each kerb to the opening, with a cone at each end of the opening. */
  private drawGate(g: Gate, width: number, timeMs: number) {
    const { ctx, pal, cell } = this;
    const { lo, hi } = g.amp ? openingAt(g, timeMs, width) : g;
    const x = this.sx(g.x);
    if (x < this.u0 - cell || x > this.u1 + cell) return;
    const thick = GATE_LEN * cell * 0.62;
    const bar = (from: number, to: number) => {
      if (to - from < 0.05) return;
      const y0 = this.sy(from);
      const len = (to - from) * cell;
      ctx.save();
      ctx.beginPath(); ctx.roundRect(x - thick / 2, y0, thick, len, thick * 0.3); ctx.clip();
      ctx.fillStyle = pal.barrier; ctx.fillRect(x - thick / 2, y0, thick, len);
      // slanted white stripes, the same in both halves
      ctx.fillStyle = pal.barrierLight;
      const step = thick * 1.5;
      ctx.beginPath();
      for (let s = this.sy(0) - thick; s < y0 + len + thick; s += step) {
        if (s + step < y0) continue;
        ctx.moveTo(x - thick / 2, s); ctx.lineTo(x + thick / 2, s + thick * 0.75); ctx.lineTo(x + thick / 2, s + thick * 0.75 + step / 2); ctx.lineTo(x - thick / 2, s + step / 2);
        ctx.closePath();
      }
      ctx.fill();
      ctx.restore();
    };
    bar(0, lo);
    bar(hi, width);
    // a cone at each end of the opening, seen from above: a square foot and a round top
    for (const y of [lo, hi]) {
      const cy = this.sy(y);
      const r = cell * 0.2;
      ctx.fillStyle = pal.cone;
      ctx.beginPath(); ctx.roundRect(x - r, cy - r, r * 2, r * 2, r * 0.35); ctx.fill();
      ctx.fillStyle = pal.barrierLight;
      ctx.beginPath(); ctx.arc(x, cy, r * 0.62, 0, TAU); ctx.fill();
      ctx.fillStyle = pal.cone;
      ctx.beginPath(); ctx.arc(x, cy, r * 0.3, 0, TAU); ctx.fill();
    }
  }

  /** A rock: a grey round with a lighter one on it. */
  private drawRock(r: Rock) {
    const { ctx, pal, cell } = this;
    const x = this.sx(r.x);
    if (x < this.u0 - cell || x > this.u1 + cell) return;
    const y = this.sy(r.y);
    const R = r.r * cell;
    ctx.fillStyle = pal.rock;
    ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.arc(x - R * 0.5, y + R * 0.45, R * 0.62, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.rockLight;
    ctx.beginPath(); ctx.arc(x + R * 0.28, y - R * 0.25, R * 0.42, 0, TAU); ctx.fill();
  }

  private drawPlayer(s: GameState, now: number) {
    const { ctx, pal, cell } = this;
    const y = this.across;
    const x = this.sx(this.cam);
    const L = PLAYER.len * cell;
    const wid = PLAYER.wid * cell;
    const crashed = s.status === 'lost' && s.cause === 'obstacle';
    const hurt = clamp01(1 - (now - this.hurtAt) / 500);
    const bump = this.reducedMotion ? 0 : clamp01(1 - (now - this.bumpAt) / 200);
    const safe = s.timeMs < s.safeUntilMs;
    const live = s.status === 'playing';

    ctx.save();
    ctx.translate(x, this.sy(y));
    ctx.rotate(this.reducedMotion ? 0 : this.tilt);
    ctx.scale(1 + bump * 0.06, 1 + bump * 0.1);
    if (safe && Math.floor(now / 90) % 2 === 0) ctx.globalAlpha = 0.45;
    // the thrusters' flames: the left one is on the car's left (towards the kerb at 0) and pushes it the other way
    const flicker = this.reducedMotion ? 1 : 0.85 + 0.15 * Math.sin(now / 38);
    for (const side of [-1, 1] as const) {
      if (!live || !(side < 0 ? s.left : s.right)) continue;
      const fy = side * wid * 0.5;
      const len = L * 0.62 * flicker;
      ctx.fillStyle = pal.flame;
      ctx.beginPath(); ctx.moveTo(-L * 0.46, fy - wid * 0.17); ctx.quadraticCurveTo(-L * 0.5 - len * 0.6, fy - side * wid * 0.06, -L * 0.46 - len, fy + side * wid * 0.16); ctx.quadraticCurveTo(-L * 0.5 - len * 0.5, fy + wid * 0.1, -L * 0.46, fy + wid * 0.17); ctx.fill();
      ctx.fillStyle = pal.flameCore;
      ctx.beginPath(); ctx.moveTo(-L * 0.46, fy - wid * 0.09); ctx.quadraticCurveTo(-L * 0.5 - len * 0.3, fy, -L * 0.46 - len * 0.55, fy + side * wid * 0.08); ctx.quadraticCurveTo(-L * 0.5 - len * 0.25, fy + wid * 0.06, -L * 0.46, fy + wid * 0.09); ctx.fill();
    }
    const body = crashed || hurt > 0 ? rgb(mixRGB(pal.player, pal.danger, crashed ? 0.55 : hurt * 0.6)) : rgb(pal.player);
    // the thrusters themselves: a pod at each side of the tail, its nozzle behind it
    ctx.fillStyle = pal.wheel;
    ctx.beginPath();
    for (const side of [-1, 1]) ctx.roundRect(-L * 0.56, side * wid * 0.5 - wid * 0.13, L * 0.16, wid * 0.26, wid * 0.05);
    ctx.fill();
    ctx.fillStyle = pal.pod;
    ctx.beginPath();
    for (const side of [-1, 1]) ctx.roundRect(-L * 0.46, side * wid * 0.5 - wid * 0.19, L * 0.4, wid * 0.38, wid * 0.16);
    ctx.fill();
    drawCar(ctx, L, wid * 0.86, body, pal.playerLight, pal);
    // Martinel at the wheel (it is his game): his head through the roof from above, two round ears and his muzzle ahead
    const hx = L * 0.02;
    const head = wid * 0.2;
    ctx.fillStyle = pal.furShade;
    ctx.beginPath();
    for (const side of [-1, 1]) { ctx.moveTo(hx - head * 0.35 + head * 0.5, side * head * 0.85); ctx.arc(hx - head * 0.35, side * head * 0.85, head * 0.5, 0, TAU); }
    ctx.fill();
    ctx.fillStyle = pal.fur;
    ctx.beginPath(); ctx.arc(hx, 0, head, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.muzzle;
    ctx.beginPath(); ctx.ellipse(hx + head * 0.62, 0, head * 0.42, head * 0.5, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;

    // the power-ups it carries: a ring each, emptying as the time goes
    let ring = Math.max(L, wid) * 0.66;
    for (const p of ['shield', 'magnet', 'slow', 'double'] as const) {
      if (!powerOn(s, p)) continue;
      const left = powerLeft(s, p);
      ctx.lineWidth = Math.max(2.5, cell * 0.07);
      ctx.lineCap = 'round';
      ctx.strokeStyle = pal.power[p];
      ctx.globalAlpha = p === 'shield' ? 0.95 : 0.8;
      ctx.beginPath(); ctx.arc(0, 0, ring, 0, TAU * left); ctx.stroke();
      if (p === 'shield') { ctx.globalAlpha = 0.14; ctx.fillStyle = pal.power.shield; ctx.beginPath(); ctx.arc(0, 0, ring, 0, TAU); ctx.fill(); }
      ring += cell * 0.11;
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
}

/* ---------- the drawings (flat: a body, its glass, its lamps) ---------- */

/** A car from above, its nose to the right, centred on the origin. */
function drawCar(ctx: CanvasRenderingContext2D, L: number, wid: number, body: string, roof: string, pal: Palette) {
  // four wheels, showing a little at the sides
  ctx.fillStyle = pal.wheel;
  ctx.beginPath();
  for (const fx of [-0.27, 0.27]) for (const side of [-1, 1]) ctx.roundRect(fx * L - L * 0.1, side * wid * 0.5 - wid * 0.09, L * 0.2, wid * 0.18, wid * 0.06);
  ctx.fill();
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.roundRect(-L / 2, -wid / 2, L, wid, wid * 0.34); ctx.fill();
  // the glass all round the cabin, and the roof on it
  ctx.fillStyle = pal.glass;
  ctx.beginPath(); ctx.roundRect(-L * 0.27, -wid * 0.37, L * 0.5, wid * 0.74, wid * 0.2); ctx.fill();
  ctx.fillStyle = roof;
  ctx.beginPath(); ctx.roundRect(-L * 0.17, -wid * 0.3, L * 0.26, wid * 0.6, wid * 0.14); ctx.fill();
  // lamps at the nose, lights at the tail
  ctx.fillStyle = pal.lamp;
  ctx.beginPath();
  for (const side of [-1, 1]) ctx.roundRect(L * 0.5 - L * 0.07, side * wid * 0.3 - wid * 0.09, L * 0.05, wid * 0.18, wid * 0.04);
  ctx.fill();
  ctx.fillStyle = pal.tail;
  ctx.beginPath();
  for (const side of [-1, 1]) ctx.roundRect(-L * 0.5 + L * 0.02, side * wid * 0.3 - wid * 0.08, L * 0.04, wid * 0.16, wid * 0.04);
  ctx.fill();
}

/** A strawberry: a red heart-like body with its seeds and a green crown. `r` is about its half-height. */
function drawBerry(ctx: CanvasRenderingContext2D, r: number, body: string, seed: string, leaf: string) {
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, r * 1.05);
  ctx.bezierCurveTo(-r * 0.5, r * 0.75, -r * 1.05, r * 0.1, -r * 0.92, -r * 0.42);
  ctx.bezierCurveTo(-r * 0.8, -r * 0.9, -r * 0.2, -r * 0.9, 0, -r * 0.62);
  ctx.bezierCurveTo(r * 0.2, -r * 0.9, r * 0.8, -r * 0.9, r * 0.92, -r * 0.42);
  ctx.bezierCurveTo(r * 1.05, r * 0.1, r * 0.5, r * 0.75, 0, r * 1.05);
  ctx.fill();
  ctx.fillStyle = seed;
  ctx.beginPath();
  for (const [sx, sy] of [[-0.42, -0.12], [0.42, -0.12], [0, 0.2], [-0.24, 0.5], [0.24, 0.5]] as const) { ctx.moveTo(sx * r + r * 0.09, sy * r); ctx.ellipse(sx * r, sy * r, r * 0.07, r * 0.11, 0, 0, TAU); }
  ctx.fill();
  ctx.fillStyle = leaf;
  ctx.beginPath();
  ctx.ellipse(-r * 0.4, -r * 0.72, r * 0.42, r * 0.17, 0.35, 0, TAU);
  ctx.ellipse(r * 0.4, -r * 0.72, r * 0.42, r * 0.17, -0.35, 0, TAU);
  ctx.ellipse(0, -r * 0.9, r * 0.14, r * 0.3, 0, 0, TAU);
  ctx.fill();
}

/** A four-point glint. */
function spark(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const d = i % 2 ? r * 0.38 : r;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fill();
}
