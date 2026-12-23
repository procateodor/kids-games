import { mixRGB, rgb } from '../../kit/palette';
import { NO_BLEED, mix, type Bleed, type Pose } from '../../kit/run';
import { CollectEffects, CollectibleSprites, bob, collectiblePalette, drawGatherable, sway } from '../../kit/collectibles';
import { inPlace, placeOf, type Place } from '../../kit/place';
import { GATE_LEN, NORI_R, SKY, STEP_MS, powerLeft, powerOn, openingAt } from '../engine/game';
import type { CloudEvent, GameConfig, GameState, Gate, Item, Storm } from '../engine/types';
import type { Palette } from './palette';
import { Trail } from '../../kit/trail';

/**
 * The Little Cloud's picture (Canvas 2D), flat as the cast and the icons are: plain shapes in the theme's colours, no
 * outlines, no shading. The sky runs left to right; its whole height is always on the board, from the top down, and
 * whatever the board has left under it is grass (on a tall phone, where the thumb is). A narrow board shows less of
 * the sky ahead but never fewer than `AHEAD` cells of it, so there is always time to see a gate coming. The simulation
 * steps 60 times a second; each frame is drawn a part of a step back along every speed (`alpha`).
 * Behind the play each unit has its place (kit/place.ts): the clear sky, the storm, the windy evening.
 */

const TAU = Math.PI * 2;
const MAX_PARTICLES = 90;
const MAX_POPUPS = 4;
/**
 * The points for what is gathered (D-170): behind the cloud and a little above it, drifting back and up, away from
 * what comes, so they never cover the cloud or the way ahead. A run gathered close together is one number that grows
 * (+10, +20 …) rather than a stack, and each is gone soon.
 */
const POP_MS = 650;
const POP_MERGE_MS = 450;
/** Cells: from the cloud's middle to the number's near side, how far above its middle it is made, how far it drifts back and up. */
const POP = { gap: 0.62, lift: 0.35, drift: 0.6, up: 0.3 } as const;
/**
 * The least the board shows along the sky, in cells (a board taller than wide, a phone held upright, shows less, so
 * its sky is not a small band over a field of grass), and where along that Nori sits (a share of it).
 */
const AHEAD = { wide: 8.5, tall: 6.4 } as const;
const AT = 0.24;
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const easeOutBack = (t: number) => { const c = 1.70158; const u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };

interface Particle { on: boolean; x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string }
/** A number behind the cloud: its height is where it was made; along the course it keeps its place from the cloud. */
interface Popup { on: boolean; y: number; value: number; text: string; color: string; born: number; big: boolean }

/** A whole number scrambled into [0, 1): the far clouds and the grass's flowers come from their place along the sky. */
function noise(n: number): number {
  let h = Math.imul(n | 0, 0x9e3779b1);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

export class CloudRenderer {
  /** Where the things were at the step before (kit/trail.ts, D-175), and how far between the two steps this frame is. */
  private readonly trail = new Trail();
  private share = 1;
  reducedMotion = false;
  /** One cell of sky in CSS pixels. */
  cell = 40;
  private readonly ctx: CanvasRenderingContext2D;
  /** The theme's palette, the place this run is drawn in, and the palette as it is there. */
  private theme: Palette;
  private place: Place = 1;
  private pal: Palette;
  private font = 'system-ui, sans-serif';
  private cfg: GameConfig | null = null;
  private cssW = 0;
  private cssH = 0;
  private dpr = 1;
  /** How far the screen goes past the box (D-177): the sky and the grass are drawn on into it, nothing is played there. */
  private bleed: Bleed = NO_BLEED;
  private get bleeds() { const b = this.bleed; return b.top + b.right + b.bottom + b.left > 0; }
  /** What is on screen, in the box's own coordinates: from x0, y0 (≤ 0) to x1, y1 (≥ the box's width and height). */
  private get x0() { return -this.bleed.left; }
  private get x1() { return this.cssW + this.bleed.right; }
  private get y0() { return -this.bleed.top; }
  private get y1() { return this.cssH + this.bleed.bottom; }
  /** Where Nori sits from the left edge, in cells. */
  private at = 2;
  private readonly particles: Particle[] = Array.from({ length: MAX_PARTICLES }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 1, color: '' }));
  private readonly popups: Popup[] = Array.from({ length: MAX_POPUPS }, () => ({ on: false, y: 0, value: 0, text: '', color: '', born: 0, big: false }));
  /** The numbers' font at their base size (made only when the size or the font changes, not every frame). */
  private popFont = '';
  private popSize = 0;
  private shake = 0;
  private lastNow = 0;
  private bumpAt = -1e9;
  private hurtAt = -1e9;
  private seed = 1;
  /** The camera's place along the sky at this frame. */
  private cam = 0;

  constructor(private readonly canvas: HTMLCanvasElement, palette: Palette) {
    // `desynchronized`: the browser may show the canvas without waiting for the page's own compositing (a frame less
    // between a tap and the picture); elsewhere the hint is ignored
    const ctx = canvas.getContext('2d', { desynchronized: true });
    if (!ctx) throw new Error('Canvas 2D is not available');
    this.ctx = ctx;
    this.theme = this.pal = palette;
    this.sprites = new CollectibleSprites(collectiblePalette(palette, this.font));
    this.pops = new CollectEffects(this.sprites);
  }

  /** The raindrops as the app's stickers, drawn once per size (kit/collectibles.ts, D-179), and their pop when gathered. */
  private readonly sprites: CollectibleSprites;
  private readonly pops: CollectEffects;

  setPalette(p: Palette, font?: string) {
    this.theme = p;
    this.pal = inPlace(p, this.place);
    if (font && font !== this.font) { this.font = font; this.popSize = 0; }
    this.sprites.setPalette(collectiblePalette(p, this.font));
  }

  setConfig(cfg: GameConfig) {
    this.cfg = cfg;
    this.place = placeOf(cfg);
    this.pal = inPlace(this.theme, this.place);
    for (const p of this.particles) p.on = false;
    for (const p of this.popups) p.on = false;
    this.pops.clear();
    this.shake = 0;
    this.layout();
  }

  resize(cssW: number, cssH: number, dpr: number, bleed: Bleed = NO_BLEED) {
    this.cssW = Math.max(1, cssW);
    this.cssH = Math.max(1, cssH);
    this.bleed = bleed;
    // the canvas is the whole screen when it bleeds: its store covers it all
    const fullW = this.x1 - this.x0;
    const fullH = this.y1 - this.y0;
    // flat shapes gain nothing past two device pixels per CSS pixel, and a large tablet is capped at about four million
    // pixels, so the sky holds 60 or 120 frames a second on the screens that offer them (as Snake's board, D-133)
    const MAX_PIXELS = 4_200_000;
    // (under 1 only where the kit's governor has asked for fewer pixels, kit/run.ts)
    const wanted = Math.min(2, Math.max(0.5, dpr));
    this.dpr = Math.max(0.5, Math.min(wanted, Math.sqrt(MAX_PIXELS / (fullW * fullH))));
    // (setting a canvas's size clears it and makes its store anew, even to the size it has: only when it changes)
    const pw = Math.round(fullW * this.dpr);
    const ph = Math.round(fullH * this.dpr);
    if (this.canvas.width !== pw) this.canvas.width = pw;
    if (this.canvas.height !== ph) this.canvas.height = ph;
    this.sprites.setScale(this.dpr);
    this.layout();
  }

  private layout() {
    if (!this.cssW) return;
    // the whole sky and a strip of grass fit the board's height; a narrow board makes the cells smaller rather than
    // show less than its share of cells of sky
    this.cell = Math.max(8, Math.min(this.cssH / (SKY + 0.9), this.cssW / (this.cssH > this.cssW ? AHEAD.tall : AHEAD.wide)));
    this.at = (this.cssW / this.cell) * AT;
  }

  private rand() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0;
    return (this.seed >>> 0) / 4294967296;
  }
  private sx(x: number) { return this.cell * this.at + (x - this.cam) * this.cell; }
  private sy(y: number) { return y * this.cell; }

  /** Sparks from a place; unless `all` (a crash, the finish) none fly on ahead, so they never hide what comes (D-170). */
  private burst(x: number, y: number, color: string, count: number, speed: number, size: number, all = false) {
    if (this.reducedMotion) count = Math.ceil(count / 3);
    for (const p of this.particles) {
      if (count <= 0) break;
      if (p.on) continue;
      const a = this.rand() * TAU;
      const v = speed * (0.4 + this.rand() * 0.6);
      const ahead = Math.cos(a) * v;
      p.on = true; p.x = x - this.cam; p.y = y; p.vx = all || ahead < 0 ? ahead : -ahead * 0.6; p.vy = Math.sin(a) * v;
      p.max = p.life = 350 + this.rand() * 300; p.size = size * (0.6 + this.rand() * 0.7); p.color = color;
      count--;
    }
  }
  /** Points beside the cloud whose middle is `y` (cells down the course). */
  private popup(y: number, points: number, color: string, now: number, big = false) {
    let slot: Popup | null = null;
    let newest: Popup | null = null;
    for (const p of this.popups) {
      if (!p.on) slot ??= p;
      else if (!newest || p.born > newest.born) newest = p;
    }
    // one gathered soon after another adds to the number already showing, which pops again
    if (newest && now - newest.born < POP_MERGE_MS) {
      newest.value += points; newest.text = `+${newest.value}`; newest.born = now;
      if (big) newest.big = true;
      if (color !== this.pal.text) newest.color = color;
      return;
    }
    slot ??= newest!;
    slot.on = true; slot.y = y - POP.lift; slot.value = points; slot.text = `+${points}`; slot.color = color; slot.born = now; slot.big = big;
  }

  /** The points, behind the cloud drawn at `px` (CSS px across the board), drifting back and up (D-170). */
  private drawPopups(now: number, px: number) {
    const { ctx, pal, cell } = this;
    const base = Math.max(13, cell * 0.4);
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
      // the number is about this wide and tall: kept inside the board
      const half = base * k * 0.31 * p.text.length;
      const tall = base * k * 0.6;
      const x = clamp(px - (POP.gap + POP.drift * go) * cell - half, half + 4, this.cssW - half - 4);
      const y = clamp(this.sy(p.y) - POP.up * go * cell, tall + 4, this.cssH - tall - 8);
      ctx.globalAlpha = clamp01((1 - age) * 2.4);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(k, k);
      ctx.strokeText(p.text, 0, 0);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, 0, 0);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  /** What the simulation reported since the last frame: the sparks, the numbers that rise, the shake. */
  onEvents(events: readonly CloudEvent[], s: GameState, now: number) {
    const { pal, cell } = this;
    for (const e of events) {
      switch (e.type) {
        case 'drop':
          this.bumpAt = now;
          // the drop pops where it was (D-179), kept from the camera as the sparks are
          this.pops.spawn(this.sx(e.x), this.sy(e.y), cell * (e.golden ? 0.34 : 0.28), 'drop', e.golden ? 'golden' : 'plain', now, this.reducedMotion);
          this.popup(s.y, e.points, e.multiplier > 1 || e.golden ? pal.goldShade : pal.text, now, e.multiplier > 2 || e.golden);
          break;
        case 'power':
          this.bumpAt = now;
          this.burst(e.x, e.y, pal.power[e.power], 14, 3.6, 0.11);
          break;
        case 'puff':
          // two small puffs of himself under him, falling away
          if (!this.reducedMotion) for (let i = 0; i < 2; i++) for (const p of this.particles) {
            if (p.on) continue;
            p.on = true; p.x = e.x - this.cam - 0.15 + i * 0.3; p.y = e.y + NORI_R * 0.9;
            p.vx = -0.6 + (this.rand() - 0.5) * 0.8; p.vy = 1.6 + this.rand() * 0.8;
            p.max = p.life = 420; p.size = 0.13; p.color = pal.noriLight;
            break;
          }
          break;
        case 'grass':
          this.burst(e.x, e.y - 0.1, pal.grassEdge, 6, 2.4, 0.08);
          break;
        case 'shieldBreak':
          this.hurtAt = now;
          if (!this.reducedMotion) this.shake = Math.max(this.shake, cell * 0.2);
          this.burst(e.x, e.y, pal.power.shield, 20, 5, 0.12);
          break;
        case 'crash':
          if (!this.reducedMotion) this.shake = Math.max(this.shake, cell * 0.34);
          this.burst(e.x, e.y, rgb(pal.danger), 22, 5.5, 0.13, true);
          this.burst(e.x, e.y, pal.noriLight, 12, 4, 0.12, true);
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
    // Nori between where he was a step ago and where he is (kit/run.ts `Pose`)
    const share = live && prev ? clamp01(alpha) : 1;
    this.share = share;
    this.cam = prev ? mix(prev.x, s.dist, share) : s.dist;
    const height = prev ? mix(prev.y, s.y, share) : s.y;

    // the box's top left corner is the drawing's origin, wherever the canvas begins (D-177)
    ctx.setTransform(this.dpr, 0, 0, this.dpr, this.bleed.left * this.dpr, this.bleed.top * this.dpr);
    ctx.clearRect(this.x0, this.y0, this.x1 - this.x0, this.y1 - this.y0);
    const pad = 3;
    const W = this.cssW - pad * 2;
    const H = this.cssH - pad * 2;
    const r = Math.min(18, cell * 0.45);
    ctx.save();
    if (this.bleeds) {
      // full screen: the sky to every edge, no frame
      ctx.fillStyle = pal.sky;
      ctx.fillRect(this.x0, this.y0, this.x1 - this.x0, this.y1 - this.y0);
    } else {
      // the board: sky, with a soft drop under it
      ctx.beginPath(); ctx.roundRect(pad, pad + 4, W, H - 4, r); ctx.fillStyle = pal.frame; ctx.fill();
      ctx.beginPath(); ctx.roundRect(pad, pad, W, H - 4, r); ctx.fillStyle = pal.sky; ctx.fill();
      ctx.clip();
    }
    if (this.shake > 0.2) {
      ctx.translate((this.rand() - 0.5) * this.shake, (this.rand() - 0.5) * this.shake);
      this.shake *= Math.pow(0.0015, dt);
    } else this.shake = 0;

    const ground = this.sy(SKY);
    this.drawFar(ground, this.reducedMotion ? 0 : now / 1000);

    // the grass: everything under the sky, with a darker line along its top
    ctx.fillStyle = pal.grass;
    ctx.fillRect(this.x0, ground, this.x1 - this.x0, this.y1 - ground);
    ctx.fillStyle = pal.grassEdge;
    ctx.fillRect(this.x0, ground, this.x1 - this.x0, Math.max(3, cell * 0.12));
    this.drawFlowers(ground);

    // the finish line, where the sky has one: a chequered post from the top to the grass
    if (cfg.goal?.kind === 'distance') {
      const fx = this.sx(cfg.goal.cells + NORI_R);
      if (fx < this.x1 + cell && fx > this.x0 - cell * 2) {
        const rows = SKY * 2;
        const sq = ground / rows;
        // (from the screen's top: past the box's top the post goes on under the bar)
        for (let col = 0; col < 2; col++) for (let row = Math.floor(this.y0 / sq); row < rows; row++) {
          ctx.fillStyle = pal.check[(((col + row) % 2) + 2) % 2]!;
          ctx.fillRect(fx + col * sq, row * sq, sq + 0.5, sq + 0.5);
        }
      }
    }

    // a sliding opening is drawn where it is at this frame's own moment, between two steps
    const at = s.timeMs - (1 - share) * STEP_MS;
    for (const g of s.gates) this.drawGate(g, ground, at);
    for (const st of s.storms) this.drawStorm(st, now);
    this.trail.note(s.tick, s.items);
    for (const it of s.items) this.drawItem(it, now);
    this.drawNori(s, height, now);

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

    this.pops.draw(ctx, now);
    this.drawPopups(now, this.sx(this.cam));
    ctx.restore();

    // the frame (not when full screen: the picture runs on to the screen's edges)
    if (this.bleeds) return;
    ctx.beginPath(); ctx.roundRect(pad, pad, W, H - 4, r);
    ctx.lineWidth = 3;
    ctx.strokeStyle = pal.frame;
    ctx.stroke();
  }

  /** What is far away: the sun (the moon at night), hills on the horizon and slow clouds. None of it can be touched. `t` is seconds (0 with reduced motion). */
  private drawFar(ground: number, t: number) {
    const { ctx, pal, cell, place } = this;
    this.drawDusk();
    // (hidden in the storm, setting in the windy evening)
    if (place !== 2) {
      ctx.fillStyle = pal.sun;
      ctx.beginPath(); ctx.arc(this.cssW * 0.78, place === 3 ? ground - cell * 2.2 : cell * 1.5, cell * (place === 3 ? 1.1 : 0.75), 0, TAU); ctx.fill();
    }
    // the hills move at a fifth of the sky's pace, the clouds at a third
    ctx.fillStyle = pal.hill;
    const hw = cell * 7;
    // (each hill and cloud is known by its own number along the sky, so it keeps its shape all the way across: the
    // number was rounded from a moving sum, and every one of them changed shape halfway through its width, D-158)
    const hillsBy = this.cam * cell * 0.2;
    const hill0 = Math.floor(hillsBy / hw);
    const off = hillsBy - hill0 * hw;
    ctx.beginPath();
    for (let i = Math.floor((this.x0 + off) / hw) - 1; -off + i * hw < this.x1 + hw; i++) {
      const x = -off + i * hw;
      const k = hill0 + i;
      const tall = cell * (1.1 + noise(k * 13) * 1.3);
      ctx.moveTo(x, ground + 1); ctx.quadraticCurveTo(x + hw * 0.5, ground - tall * 2, x + hw, ground + 1);
    }
    ctx.fill();
    if (place === 3) { this.drawGusts(ground, t); return; }
    if (place === 2) this.drawBank();
    ctx.fillStyle = pal.far;
    const cw = cell * 6;
    const cloudsBy = this.cam * cell * 0.33;
    const cloud0 = Math.floor(cloudsBy / cw);
    const coff = cloudsBy - cloud0 * cw;
    ctx.beginPath();
    for (let i = Math.floor((this.x0 + coff) / cw) - 1; -coff + i * cw < this.x1 + cw; i++) {
      const x = -coff + i * cw;
      const k = cloud0 + i;
      const cy = cell * (0.9 + noise(k * 7 + 1) * 3.2);
      const cx = x + cw * (0.2 + noise(k * 7 + 2) * 0.5);
      const R = cell * (0.4 + noise(k * 7 + 3) * 0.25);
      ctx.moveTo(cx + R, cy); ctx.arc(cx, cy, R, 0, TAU);
      ctx.moveTo(cx + R * 2.05, cy + R * 0.25); ctx.arc(cx + R * 1.15, cy + R * 0.25, R * 0.8, 0, TAU);
      ctx.moveTo(cx - R * 0.2, cy + R * 0.3); ctx.arc(cx - R * 0.95, cy + R * 0.3, R * 0.7, 0, TAU);
    }
    ctx.fill();
    if (place === 2) this.drawRain(ground, t);
  }

  /** A sky that changes on the way down: thin flat bands, which cost far less than a gradient the size of the screen. */
  private drawDusk() {
    const { ctx, pal } = this;
    const n = pal.dusk.length;
    const each = Math.ceil(this.sy(SKY) / (n || 1));
    for (let i = 1; i < n; i++) {
      ctx.fillStyle = pal.dusk[i]!;
      // (the last goes on to the screen's foot)
      ctx.fillRect(this.x0, i * each, this.x1 - this.x0, i < n - 1 ? each + 1 : this.y1 - i * each);
    }
  }

  /** The storm's own ceiling: one long bank of cloud, paler than any cloud to keep clear of and without a bolt. */
  private drawBank() {
    const { ctx, pal, cell } = this;
    const by = this.cam * 0.15;
    const gap = 1.5;
    ctx.fillStyle = pal.bank;
    ctx.beginPath();
    ctx.rect(this.x0 - cell, this.y0 - cell, this.x1 - this.x0 + cell * 2, cell * 1.75 - this.y0);
    for (let k = Math.floor((by + this.x0 / cell) / gap) - 1; ; k++) {
      const x = (k * gap - by) * cell;
      const R = cell * (0.8 + noise(k * 17) * 0.55);
      if (x - R > this.x1) break;
      const y = cell * (0.55 + noise(k * 17 + 1) * 0.35);
      ctx.moveTo(x + R, y); ctx.arc(x, y, R, 0, TAU);
    }
    ctx.fill();
  }

  /** Light rain on a slant: thin strokes far behind (the drops to gather are large and blue). It hangs still with reduced motion. */
  private drawRain(ground: number, t: number) {
    const { ctx, pal, cell } = this;
    const wide = this.x1 - this.x0 + cell;
    const tall = ground - this.y0 + cell;
    const n = Math.min(140, Math.round((wide * tall) / (cell * cell * 1.1)));
    const fall = t * cell * 6;
    ctx.strokeStyle = pal.rain;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = Math.max(1, cell * 0.03);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const y = (noise(i * 3 + 500) * tall + fall * (0.85 + (i % 4) * 0.1)) % tall;
      const x = (((noise(i * 3 + 501) * wide - this.cam * cell * 0.6 - y * 0.3) % wide) + wide) % wide;
      ctx.moveTo(this.x0 + x, this.y0 + y);
      ctx.lineTo(this.x0 + x - cell * 0.1, this.y0 + y + cell * 0.34);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  /** The windy evening: clouds drawn out long, strokes of wind that end in a curl, small leaves far away, tall grass bent over. */
  private drawGusts(ground: number, t: number) {
    const { ctx, pal, cell } = this;
    const left = this.x0 / cell;
    ctx.fillStyle = pal.far;
    ctx.beginPath();
    let by = this.cam * 0.33 - t * 0.35;
    for (let k = Math.floor((by + left) / 5.5) - 1; ; k++) {
      const x = (k * 5.5 + noise(k * 7 + 2) * 2 - by) * cell;
      if (x > this.x1) break;
      const y = cell * (1 + noise(k * 7 + 1) * 3.4);
      const u = cell * (0.8 + noise(k * 7 + 3) * 0.4);
      // three long pills, one over the other
      ctx.roundRect(x, y, u * 3.2, u * 0.36, u * 0.18);
      ctx.roundRect(x + u * 0.9, y - u * 0.3, u * 1.9, u * 0.42, u * 0.21);
      ctx.roundRect(x - u * 0.7, y + u * 0.26, u * 2.6, u * 0.28, u * 0.14);
    }
    ctx.fill();

    ctx.strokeStyle = pal.gust;
    ctx.lineWidth = Math.max(2, cell * 0.07);
    ctx.lineCap = 'round';
    ctx.beginPath();
    by = this.cam * 0.4 - t * 1.1;
    for (let k = Math.floor((by + left) / 4) - 1; ; k++) {
      const x = (k * 4 + noise(k * 9 + 5) * 1.5 - by) * cell;
      if (x > this.x1) break;
      const y = cell * (2 + noise(k * 9 + 6) * (SKY - 3.4));
      const r = cell * (0.2 + noise(k * 9 + 7) * 0.1);
      const long = cell * (1.3 + noise(k * 9 + 8) * 0.8);
      ctx.moveTo(x, y); ctx.lineTo(x + long, y); ctx.arc(x + long, y - r, r, Math.PI / 2, -Math.PI * 1.05, true);
      ctx.moveTo(x + long * 0.35, y + r * 0.9); ctx.lineTo(x + long * 0.95, y + r * 0.9);
    }
    ctx.stroke();

    ctx.fillStyle = pal.blown;
    ctx.beginPath();
    by = this.cam * 0.4 - t * 1.6;
    for (let k = Math.floor((by + left) / 1.9) - 1; ; k++) {
      const x = (k * 1.9 + noise(k * 5 + 1) * 1.6 - by) * cell;
      if (x > this.x1 + cell) break;
      const y = cell * (1 + noise(k * 5 + 2) * (SKY - 2) + Math.sin(t * 1.4 + k) * 0.25);
      const a = noise(k * 5 + 3) * TAU + t * 1.5;
      const dx = Math.cos(a) * cell * 0.12;
      const dy = Math.sin(a) * cell * 0.12;
      ctx.moveTo(x - dx, y - dy);
      ctx.quadraticCurveTo(x - dy, y + dx, x + dx, y + dy);
      ctx.quadraticCurveTo(x + dy, y - dx, x - dx, y - dy);
    }
    ctx.fill();

    // (the grass stands where it grows, at the camera's own pace, and leans a little more and less)
    ctx.fillStyle = pal.reed;
    ctx.beginPath();
    for (let k = Math.floor((this.cam - this.at + left) / 0.3) - 3; ; k++) {
      const x = this.sx(k * 0.3 + noise(k * 3 + 7) * 0.2);
      if (x > this.x1) break;
      const tall = cell * (0.35 + noise(k * 3 + 8) * 0.5);
      const lean = tall * (0.95 + Math.sin(t * 2.2 + k * 0.35) * 0.18);
      ctx.moveTo(x - cell * 0.05, ground + 1);
      ctx.quadraticCurveTo(x, ground - tall * 0.75, x + lean, ground - tall);
      ctx.quadraticCurveTo(x + cell * 0.12, ground - tall * 0.6, x + cell * 0.07, ground + 1);
    }
    ctx.fill();
  }

  /** Flowers and tufts on the grass, where their place along the sky says (no state). */
  private drawFlowers(ground: number) {
    const { ctx, pal, cell } = this;
    const room = this.y1 - ground;
    if (room < cell * 0.5) return;
    const step = 1.3;
    const first = Math.floor((this.cam - this.at + this.x0 / cell) / step) - 1;
    const rows = Math.max(1, Math.round(room / (cell * 1.4)));
    for (let row = 0; row < rows; row++) for (let k = first; ; k++) {
      const key = k * 11 + row * 211;
      const x = this.sx(k * step + noise(key) * step * 0.8);
      if (x > this.x1 + cell) break;
      const y = ground + cell * 0.35 + ((row + noise(key + 2) * 0.7) / rows) * (room - cell * 0.5);
      if (noise(key + 1) < 0.45 && this.place === 2) {
        // a puddle
        ctx.fillStyle = pal.sky;
        ctx.beginPath(); ctx.ellipse(x, y, cell * 0.34, cell * 0.09, 0, 0, TAU); ctx.fill();
      } else if (noise(key + 1) < 0.45) {
        ctx.fillStyle = pal.flowers[Math.floor(noise(key + 4) * pal.flowers.length)]!;
        const d = Math.max(1.5, cell * 0.05);
        ctx.beginPath();
        for (const [fx, fy] of [[0, 0], [3, 1.4], [1.2, -2.6]] as const) { ctx.moveTo(x + d * (fx + 1), y + d * fy); ctx.arc(x + d * fx, y + d * fy, d, 0, TAU); }
        ctx.fill();
      } else {
        ctx.strokeStyle = pal.grassEdge;
        ctx.lineWidth = Math.max(1.5, cell * 0.045);
        ctx.lineCap = 'round';
        const size = cell * 0.2;
        ctx.beginPath();
        for (const a of [-0.5, 0, 0.5]) { ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(a) * size, y - Math.cos(a) * size); }
        ctx.stroke();
      }
    }
  }

  /** A gate: a tree from the grass up to the opening, and a leafy bough from the top of the sky down to it. */
  private drawGate(g: Gate, ground: number, timeMs: number) {
    const { ctx, pal, cell } = this;
    const open = g.amp ? openingAt(g, timeMs) : g;
    const x = this.sx(g.x);
    if (x < this.x0 - cell * 2 || x > this.x1 + cell * 2) return;
    const w = GATE_LEN * cell;
    const lo = this.sy(open.lo);
    const hi = this.sy(open.hi);
    const R = w * 0.62;
    // the tree: its trunk to the grass, its crown ending at the opening's lower edge
    ctx.fillStyle = pal.trunk;
    ctx.beginPath(); ctx.roundRect(x - w * 0.2, hi + R, w * 0.4, ground - hi - R + 2, w * 0.1); ctx.fill();
    ctx.fillStyle = pal.leaf;
    ctx.beginPath();
    ctx.arc(x, hi + R, R, 0, TAU);
    ctx.moveTo(x - R * 0.45 + R * 0.72, hi + R * 2.05); ctx.arc(x - R * 0.45, hi + R * 2.05, R * 0.72, 0, TAU);
    ctx.moveTo(x + R * 0.5 + R * 0.66, hi + R * 2.1); ctx.arc(x + R * 0.5, hi + R * 2.1, R * 0.66, 0, TAU);
    ctx.fill();
    ctx.fillStyle = pal.leafLight;
    ctx.beginPath(); ctx.arc(x - R * 0.28, hi + R * 0.72, R * 0.4, 0, TAU); ctx.fill();
    // the bough: a branch from the top of the sky (of the screen, when it is drawn full screen), leaves hanging to the
    // opening's upper edge
    if (lo > 2) {
      ctx.fillStyle = pal.trunk;
      ctx.beginPath(); ctx.roundRect(x - w * 0.16, this.y0 - 4, w * 0.32, Math.max(0, lo - R) - this.y0 + 4, w * 0.1); ctx.fill();
      ctx.fillStyle = pal.leaf;
      ctx.beginPath();
      ctx.arc(x, lo - R, R, 0, TAU);
      ctx.moveTo(x - R * 0.5 + R * 0.7, lo - R * 2.05); ctx.arc(x - R * 0.5, lo - R * 2.05, R * 0.7, 0, TAU);
      ctx.moveTo(x + R * 0.45 + R * 0.66, lo - R * 2.1); ctx.arc(x + R * 0.45, lo - R * 2.1, R * 0.66, 0, TAU);
      ctx.fill();
      ctx.fillStyle = pal.leafLight;
      ctx.beginPath(); ctx.arc(x - R * 0.25, lo - R * 1.25, R * 0.38, 0, TAU); ctx.fill();
    }
  }

  /** A storm cloud: three dark rounds and a bolt under it, flickering. */
  private drawStorm(st: Storm, now: number) {
    const { ctx, pal, cell } = this;
    const x = this.sx(st.x);
    if (x < this.x0 - cell * 2 || x > this.x1 + cell * 2) return;
    const y = this.sy(st.y);
    const R = st.r * cell;
    ctx.fillStyle = pal.storm;
    ctx.beginPath();
    ctx.arc(x, y - R * 0.1, R * 0.72, 0, TAU);
    ctx.moveTo(x - R * 0.5 + R * 0.5, y + R * 0.2); ctx.arc(x - R * 0.5, y + R * 0.2, R * 0.5, 0, TAU);
    ctx.moveTo(x + R * 0.5 + R * 0.52, y + R * 0.18); ctx.arc(x + R * 0.5, y + R * 0.18, R * 0.52, 0, TAU);
    ctx.fill();
    ctx.fillStyle = pal.stormLight;
    ctx.beginPath(); ctx.arc(x - R * 0.15, y - R * 0.3, R * 0.3, 0, TAU); ctx.fill();
    if (this.reducedMotion || Math.floor(now / 260 + st.id) % 3 !== 0) {
      ctx.fillStyle = pal.bolt;
      ctx.beginPath();
      ctx.moveTo(x + R * 0.12, y + R * 0.3); ctx.lineTo(x - R * 0.2, y + R * 0.78); ctx.lineTo(x + R * 0.02, y + R * 0.78);
      ctx.lineTo(x - R * 0.12, y + R * 1.15); ctx.lineTo(x + R * 0.3, y + R * 0.62); ctx.lineTo(x + R * 0.08, y + R * 0.62);
      ctx.closePath(); ctx.fill();
    }
  }

  private drawItem(it: Item, now: number) {
    const { ctx, pal, cell } = this;
    const x = this.sx(this.trail.x(it, this.share));
    if (x < this.x0 - cell || x > this.x1 + cell) return;
    const still = this.reducedMotion;
    ctx.save();
    // a gentle bob and sway, the same for every game's things (kit/collectibles.ts, D-179)
    ctx.translate(x, this.sy(this.trail.y(it, this.share)) + bob(now, it.id, still) * cell * 0.05);
    if (it.kind === 'power') {
      ctx.rotate(sway(now, it.id, still) * 1.3);
      // the sign white in both themes (D-179)
      this.sprites.drawToken(ctx, 0, 0, cell * 0.36, it.power!, pal.power[it.power!], '#ffffff');
    } else {
      ctx.rotate(sway(now, it.id, still));
      const golden = it.kind === 'golden';
      drawGatherable(ctx, this.sprites, 'drop', golden ? 'golden' : 'plain', 0, 0, cell * (golden ? 0.34 : 0.28), now, it.id, still);
    }
    ctx.restore();
  }

  /** Nori: the cast's little cloud with his beanie, leaning with his rise and his fall, puffing up as he puffs. */
  private drawNori(s: GameState, y: number, now: number) {
    const { ctx, pal, cell } = this;
    const R = NORI_R * cell * 1.25;
    const crashed = s.status === 'lost' && s.cause === 'obstacle';
    const hurt = clamp01(1 - (now - this.hurtAt) / 500);
    const bump = this.reducedMotion ? 0 : clamp01(1 - (now - this.bumpAt) / 200);
    const puffed = this.reducedMotion ? 0 : clamp01(1 - (s.timeMs - s.puffedMs) / 220);
    const safe = s.timeMs < s.safeUntilMs;
    ctx.save();
    ctx.translate(this.sx(this.cam), this.sy(y));
    ctx.rotate(this.reducedMotion ? 0 : Math.max(-0.35, Math.min(0.45, s.vy * 0.05)));
    ctx.scale(1 + bump * 0.06 + puffed * 0.08, 1 + bump * 0.08 - puffed * 0.06);
    if (safe && Math.floor(now / 90) % 2 === 0) ctx.globalAlpha = 0.45;
    const body = crashed || hurt > 0 ? rgb(mixRGB(pal.nori, pal.danger, crashed ? 0.5 : hurt * 0.55)) : rgb(pal.nori);
    // his body: a flat-bottomed puff of three rounds
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.roundRect(-R * 1.02, -R * 0.05, R * 2.04, R * 0.95, R * 0.47);
    ctx.moveTo(-R * 0.5 + R * 0.46, -R * 0.05); ctx.arc(-R * 0.5, -R * 0.05, R * 0.46, 0, TAU);
    ctx.moveTo(R * 0.08 + R * 0.6, -R * 0.32); ctx.arc(R * 0.08, -R * 0.32, R * 0.6, 0, TAU);
    ctx.moveTo(R * 0.62 + R * 0.4, R * 0.02); ctx.arc(R * 0.62, R * 0.02, R * 0.4, 0, TAU);
    ctx.fill();
    // his beanie: a dome, a band and a pompom, tipped a little
    ctx.save();
    ctx.translate(R * 0.08, -R * 0.62);
    ctx.rotate(-0.12);
    ctx.fillStyle = pal.pompom;
    ctx.beginPath(); ctx.arc(0, -R * 0.52, R * 0.16, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.hat;
    ctx.beginPath(); ctx.moveTo(-R * 0.5, 0); ctx.bezierCurveTo(-R * 0.5, -R * 0.58, R * 0.5, -R * 0.58, R * 0.5, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = pal.hatBand;
    ctx.beginPath(); ctx.roundRect(-R * 0.58, -R * 0.14, R * 1.16, R * 0.26, R * 0.13); ctx.fill();
    ctx.restore();
    // his face: two dots, cheeks and a smile (a round mouth while he puffs)
    ctx.fillStyle = pal.cheek;
    ctx.globalAlpha *= 0.55;
    ctx.beginPath(); ctx.arc(-R * 0.42, R * 0.42, R * 0.13, 0, TAU); ctx.moveTo(R * 0.75, R * 0.42); ctx.arc(R * 0.62, R * 0.42, R * 0.13, 0, TAU); ctx.fill();
    ctx.globalAlpha = safe && Math.floor(now / 90) % 2 === 0 ? 0.45 : 1;
    ctx.fillStyle = pal.eye;
    ctx.beginPath(); ctx.arc(-R * 0.16, R * 0.22, R * 0.085, 0, TAU); ctx.moveTo(R * 0.47, R * 0.22); ctx.arc(R * 0.385, R * 0.22, R * 0.085, 0, TAU); ctx.fill();
    if (puffed > 0.2) { ctx.beginPath(); ctx.arc(R * 0.11, R * 0.5, R * 0.09, 0, TAU); ctx.fill(); }
    else { ctx.strokeStyle = pal.eye; ctx.lineWidth = Math.max(1.4, R * 0.07); ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(R * 0.11, R * 0.4, R * 0.13, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
    ctx.globalAlpha = 1;

    // the power-ups he carries: a ring each, emptying as the time goes
    let ring = R * 1.45;
    for (const p of ['shield', 'magnet', 'slow', 'double'] as const) {
      if (!powerOn(s, p)) continue;
      const left = powerLeft(s, p);
      ctx.lineWidth = Math.max(2.5, cell * 0.07);
      ctx.lineCap = 'round';
      ctx.strokeStyle = pal.power[p];
      ctx.globalAlpha = p === 'shield' ? 0.95 : 0.8;
      ctx.beginPath(); ctx.arc(0, R * 0.1, ring, -Math.PI / 2, -Math.PI / 2 + TAU * left); ctx.stroke();
      if (p === 'shield') { ctx.globalAlpha = 0.14; ctx.fillStyle = pal.power.shield; ctx.beginPath(); ctx.arc(0, R * 0.1, ring, 0, TAU); ctx.fill(); }
      ring += cell * 0.11;
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
}
