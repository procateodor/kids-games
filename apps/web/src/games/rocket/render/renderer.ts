import { BLACK, mixRGB, parseColor, rgb } from '../../kit/palette';
import { NO_BLEED, mix, type Bleed, type Pose } from '../../kit/run';
import { CollectEffects, CollectibleSprites, bob, collectiblePalette, drawGatherable, drawRingHalf, sway, tone, type Tone } from '../../kit/collectibles';
import { inPlace, placeOf, type Place } from '../../kit/place';
import { BURR_R, RING_R, ROUND, START_X, STEP_MS, WORLD_H, burrY, guideY, powerLeft, powerOn } from '../engine/game';
import type { Burr, GameConfig, GameState, Item, Pad, Ring, RocketEvent } from '../engine/types';
import type { Palette } from './palette';
import { Trail } from '../../kit/trail';

/**
 * The Rocket's picture (Canvas 2D), flat as the cast and the icons are: plain shapes in the theme's colours, no
 * outlines, no shading. The sky is as tall as the board allows and the course runs to the right; whatever height is
 * left under it is grass, so the same sky suits a wide board and a tall phone (where the grass is where the thumbs
 * rest). On a board much wider than tall (a phone on its side) the whole sky would make the rocket a speck, so the
 * cells stay large and the picture follows the rocket up and down instead. The simulation steps 60 times a second; each frame is drawn a part of a step back along every speed
 * (`alpha`), so the flight glides at the display's own rate. Behind the play each unit has its place (kit/place.ts): the
 * meadow, the cave, the sky among the clouds; the rocks and everything that is played with look the same in all three.
 */

const TAU = Math.PI * 2;
const DT = STEP_MS / 1000;
const MAX_PARTICLES = 140;
const MAX_POPUPS = 4;
/**
 * The points for what is gathered (D-170): behind the rocket and a little above it, drifting back and up, away from
 * what comes, so they never cover the rocket or the way ahead. A run gathered close together is one number that grows
 * (+10, +20 …) rather than a stack, and each is gone soon.
 */
const POP_MS = 650;
const POP_MERGE_MS = 450;
/** Cells: from the rocket's middle to the number's near side, how far above its middle it is made, how far it drifts back and up. */
const POP = { gap: 0.75, lift: 0.35, drift: 0.6, up: 0.3 } as const;
/**
 * The least the board shows along the course, in cells (a wider canvas shows more), and how far from its left edge
 * the rocket flies. A canvas taller than wide (a phone held upright) shows less of the course, so nothing is a speck.
 */
const VIEW = { wide: { cells: 16, at: 4.4 }, tall: { cells: 9.5, at: 2.7 } } as const;
/** The most a wide board shows along the course: past this the cells stop shrinking and the picture scrolls up and down. */
const MOST_CELLS = 24;
/** The sky's margin above its top, and the least grass under it, in cells. */
const SKY_MARGIN = 0.15;
const GRASS_MIN = 0.95;
/** Everything there is from top to bottom, in cells. */
const TALL = WORLD_H + GRASS_MIN + SKY_MARGIN;
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const easeOutBack = (t: number) => { const c = 1.70158; const u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };

/** A spark or a puff, in cells (it stays where it was made while the camera moves on). */
interface Particle { on: boolean; x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; drag: number }
/** A number behind the rocket: its height is where it was made; along the course it keeps its place from the rocket. */
interface Popup { on: boolean; y: number; value: number; text: string; color: string; born: number; big: boolean }

/** A whole number scrambled into [0, 1): the clouds, hills and flowers come from their place along the course. */
function noise(n: number): number {
  let h = Math.imul(n | 0, 0x9e3779b1);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

export class RocketRenderer {
  /** Where the things were at the step before (kit/trail.ts, D-175), and how far between the two steps this frame is. */
  private readonly trail = new Trail();
  private share = 1;
  reducedMotion = false;
  /** One cell in CSS pixels. */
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
  /**
   * How far the screen goes past the box (D-177): the sky, the grass and whatever flies are drawn on into it, so what
   * comes is seen in the margins before it reaches the box; nothing is played there.
   */
  private bleed: Bleed = NO_BLEED;
  private get bleeds() { const b = this.bleed; return b.top + b.right + b.bottom + b.left > 0; }
  /** What is on screen, in the box's own coordinates: from x0, y0 (≤ 0) to x1, y1 (≥ the box's width and height). */
  private get x0() { return -this.bleed.left; }
  private get x1() { return this.cssW + this.bleed.right; }
  private get y0() { return -this.bleed.top; }
  private get y1() { return this.cssH + this.bleed.bottom; }
  /** Room the ground's fills keep past the screen's edges, so a shake never shows the sky behind them (none in the box, whose clip hides it). */
  private get slack() { return this.bleeds ? this.cell : 0; }
  /** Where the sky's top is on the canvas, and how far from the left edge the rocket flies (cells). */
  private top = 0;
  private at: number = VIEW.wide.at;
  private readonly particles: Particle[] = Array.from({ length: MAX_PARTICLES }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 1, color: '', drag: 0.02 }));
  private readonly popups: Popup[] = Array.from({ length: MAX_POPUPS }, () => ({ on: false, y: 0, value: 0, text: '', color: '', born: 0, big: false }));
  /** The numbers' font at their base size (made only when the size or the font changes, not every frame). */
  private popFont = '';
  private popSize = 0;
  private shake = 0;
  private lastNow = 0;
  private hurtAt = -1e9;
  private puffAt = 0;
  private seed = 1;
  /** The course's place at the canvas's left edge at this frame, and the furthest the rocket has been seen. */
  private cam = 0;
  private lead = 0;
  /** How far down the picture has scrolled, in cells (0 where the whole sky fits), and whether to jump there at once. */
  private camY = 0;
  private snap = true;

  constructor(private readonly canvas: HTMLCanvasElement, palette: Palette) {
    // `desynchronized`: the browser may show the canvas without waiting for the page's own compositing (a frame less
    // between a key press and the picture); elsewhere the hint is ignored
    const ctx = canvas.getContext('2d', { desynchronized: true });
    if (!ctx) throw new Error('Canvas 2D is not available');
    this.ctx = ctx;
    this.theme = this.pal = palette;
    this.sprites = new CollectibleSprites(collectiblePalette(palette, this.font));
    this.pops = new CollectEffects(this.sprites);
    this.rings = ringTones(palette);
  }

  /**
   * The fireflies as the app's stickers, drawn once per size (kit/collectibles.ts, D-179), and their pop when caught;
   * the rings' tones in the same recipe (to fly through, flown through, missed).
   */
  private readonly sprites: CollectibleSprites;
  private readonly pops: CollectEffects;
  private rings: { open: Tone; done: Tone; missed: Tone };

  setPalette(p: Palette, font?: string) {
    this.theme = p;
    this.pal = inPlace(p, this.place);
    if (font && font !== this.font) { this.font = font; this.popSize = 0; }
    this.sprites.setPalette(collectiblePalette(p, this.font));
    this.rings = ringTones(p);
  }

  setConfig(cfg: GameConfig) {
    this.cfg = cfg;
    this.place = placeOf(cfg);
    this.pal = inPlace(this.theme, this.place);
    for (const p of this.particles) p.on = false;
    for (const p of this.popups) p.on = false;
    this.pops.clear();
    this.shake = 0;
    this.cam = 0;
    this.lead = 0;
    this.snap = true;
    this.layout();
  }

  resize(cssW: number, cssH: number, dpr: number, bleed: Bleed = NO_BLEED) {
    this.cssW = Math.max(1, cssW);
    this.cssH = Math.max(1, cssH);
    this.bleed = bleed;
    // the canvas is the whole screen when it bleeds: its store covers it all (the layout below is still the box's)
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
    const view = this.cssW >= this.cssH ? VIEW.wide : VIEW.tall;
    this.at = view.at;
    const whole = this.cssH / TALL;
    this.cell = Math.max(8, Math.min(this.cssW / view.cells, view === VIEW.wide ? Math.max(whole, this.cssW / MOST_CELLS) : whole));
    // the sky's top is the board's top; the height left over is grass (`draw` moves it where the picture scrolls)
    this.top = SKY_MARGIN * this.cell + 3;
  }

  private rand() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0;
    return (this.seed >>> 0) / 4294967296;
  }
  private sx(x: number) { return (x - this.cam) * this.cell; }
  private sy(y: number) { return this.top + y * this.cell; }

  private spawn(x: number, y: number, vx: number, vy: number, life: number, size: number, color: string, drag = 0.02) {
    for (const p of this.particles) {
      if (p.on) continue;
      p.on = true; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.max = p.life = life; p.size = size; p.color = color; p.drag = drag;
      return;
    }
  }
  /** Sparks from a place; unless `all` (a crash, the finish) none fly on ahead, so they never hide what comes (D-170). */
  private burst(x: number, y: number, color: string, count: number, speed: number, size: number, all = false) {
    if (this.reducedMotion) count = Math.ceil(count / 3);
    for (let i = 0; i < count; i++) {
      const a = this.rand() * TAU;
      const v = speed * (0.4 + this.rand() * 0.6);
      const ahead = Math.cos(a) * v;
      this.spawn(x, y, all || ahead < 0 ? ahead : -ahead * 0.6, Math.sin(a) * v, 350 + this.rand() * 300, size * (0.6 + this.rand() * 0.7), color);
    }
  }
  /** Points beside the rocket whose middle is `y` (cells down the course). */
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

  /** The points, behind the rocket drawn at `px` (CSS px across the board), drifting back and up (D-170). */
  private drawPopups(now: number, px: number) {
    const { ctx, pal, cell } = this;
    const base = Math.max(13, cell * 0.38);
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
      const k = (p.big ? 1.3 : 1) * (still ? 1 : 0.75 + 0.25 * easeOutBack(clamp01(age * 5)));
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
  onEvents(events: readonly RocketEvent[], s: GameState, now: number) {
    const { pal, cell } = this;
    for (const e of events) {
      switch (e.type) {
        case 'firefly':
          // the firefly pops where it was in the sky (D-179): in cells times the cell, drawn from the camera (see `draw`)
          this.pops.spawn(e.x * cell, e.y * cell, cell * 0.26, 'firefly', 'plain', now, this.reducedMotion);
          this.popup(s.y, e.points, e.multiplier > 1 ? pal.goldShade : pal.text, now, e.multiplier > 2);
          break;
        case 'ring':
          this.burst(e.x, e.y, pal.ring, 14, 4, 0.1);
          this.popup(s.y, e.points, pal.goldShade, now, true);
          break;
        case 'power':
          this.burst(e.x, e.y, pal.power[e.power], 14, 3.6, 0.11);
          break;
        case 'bump':
          if (!this.reducedMotion) this.shake = Math.max(this.shake, cell * Math.min(0.2, 0.05 * e.speed));
          this.burst(e.x, e.y, pal.rockSpot, 8, 2.6, 0.1);
          break;
        case 'shieldBreak':
          this.hurtAt = now;
          if (!this.reducedMotion) this.shake = Math.max(this.shake, cell * 0.2);
          this.burst(e.x, e.y, pal.power.shield, 18, 5, 0.12);
          this.burst(e.x, e.y, pal.burr, 10, 4, 0.1);
          break;
        case 'crash':
          if (!this.reducedMotion) this.shake = Math.max(this.shake, cell * 0.34);
          this.burst(e.x, e.y, pal.burr, 20, 5.5, 0.13, true);
          this.burst(e.x, e.y, rgb(pal.danger), 12, 4.5, 0.11, true);
          break;
        case 'land':
          this.popup(s.y, e.points, pal.goldShade, now, true);
          break;
        case 'win':
          for (let i = 0; i < 5; i++) this.burst(s.x - 2 + i, s.y - 1 - (i % 2), pal.flowers[i % pal.flowers.length]!, 9, 4.5, 0.11, true);
          break;
        default:
      }
    }
  }

  /** Draws the state as it was `1 − alpha` of a step ago. `now` is wall-clock ms. */
  draw(s: GameState, alpha: number, now: number, prev?: Pose) {
    const { ctx, pal, cell } = this;
    if (!this.cfg) return;
    const dt = Math.min(0.05, Math.max(0, (now - this.lastNow) / 1000));
    this.lastNow = now;
    const live = s.status === 'playing';
    const back = live ? (1 - clamp01(alpha)) * DT : 0;
    // the rocket between where it was a step ago and where it is (kit/run.ts `Pose`)
    const share = live && prev ? clamp01(alpha) : 1;
    this.share = share;
    const rx = prev ? mix(prev.x, s.x, share) : s.x;
    const ry = prev ? mix(prev.y, s.y, share) : s.y;
    const tilt = prev ? mix(prev.a, s.tilt, share) : s.tilt;
    const cells = this.cssW / cell;

    // the camera never goes back, and stops with the pad a little right of the middle
    this.lead = Math.max(this.lead, rx);
    let cam = this.lead - this.at;
    if (s.pad) cam = Math.min(cam, s.pad.x - cells * 0.55);
    this.cam = Math.max(0, cam);

    // where the whole sky does not fit, the picture follows the rocket up and down, leaning towards where the way goes
    const shown = (this.cssH - 6) / cell;
    const room = Math.max(0, TALL - shown);
    let down = 0;
    if (room > 0) {
      const edge = Math.min(1.6, shown / 4);
      const middle = clamp((ry + guideY(s, rx + 3)) / 2, ry - (shown / 2 - edge), ry + (shown / 2 - edge));
      down = clamp(middle + SKY_MARGIN - shown / 2, 0, room);
    }
    this.camY = this.snap ? down : this.camY + (down - this.camY) * (1 - Math.exp(-dt * 5));
    this.snap = false;
    this.top = (SKY_MARGIN - this.camY) * cell + 3;

    // the box's top left corner is the drawing's origin, wherever the canvas begins (D-177)
    ctx.setTransform(this.dpr, 0, 0, this.dpr, this.bleed.left * this.dpr, this.bleed.top * this.dpr);
    ctx.clearRect(this.x0, this.y0, this.x1 - this.x0, this.y1 - this.y0);
    const inset = 3;
    const W = this.cssW - inset * 2;
    const H = this.cssH - inset * 2;
    const r = Math.min(18, cell * 0.45);
    ctx.save();
    if (this.bleeds) {
      // full screen: the sky to every edge, no frame
      ctx.fillStyle = pal.sky;
      ctx.fillRect(this.x0, this.y0, this.x1 - this.x0, this.y1 - this.y0);
    } else {
      // the board: sky, with a soft drop under it
      ctx.beginPath(); ctx.roundRect(inset, inset + 4, W, H - 4, r); ctx.fillStyle = pal.frame; ctx.fill();
      ctx.beginPath(); ctx.roundRect(inset, inset, W, H - 4, r); ctx.fillStyle = pal.sky; ctx.fill();
      ctx.clip();
    }
    if (this.shake > 0.2) {
      ctx.translate((this.rand() - 0.5) * this.shake, (this.rand() - 0.5) * this.shake);
      this.shake *= Math.pow(0.0015, dt);
    } else this.shake = 0;

    const ground = this.sy(WORLD_H);
    if (this.place === 2) this.drawCave(ground);
    else this.drawFar(ground);
    for (const w of s.winds) this.drawWind(w.x0, w.x1, w.ay, ground, now);

    // the rocks, all in one shape so none shows a seam (D-142), then their moss and their marks
    const R = ROUND * cell;
    ctx.fillStyle = pal.rock;
    ctx.beginPath();
    for (const k of s.rocks) {
      const x = this.sx(k.x0);
      const w = (k.x1 - k.x0) * cell;
      if (x > this.x1 || x + w < this.x0) continue;
      if (k.rooted === 'floor') ctx.roundRect(x, this.sy(k.y0), w, (k.y1 - k.y0) * cell + cell * 0.5, [R, R, 0, 0]);
      // (a rock from the roof hangs from the screen's top, under the bar, when it is drawn full screen)
      else if (k.rooted === 'roof') ctx.roundRect(x, this.y0 - cell, w, this.sy(k.y1) - this.y0 + cell, [0, 0, R, R]);
      else ctx.roundRect(x, this.sy(k.y0), w, (k.y1 - k.y0) * cell, R);
    }
    if (s.pad) this.padBody(s.pad);
    ctx.fill();
    ctx.fillStyle = pal.rockSpot;
    ctx.beginPath();
    for (const k of s.rocks) {
      const x = this.sx(k.x0);
      const w = (k.x1 - k.x0) * cell;
      if (x > this.x1 || x + w < this.x0) continue;
      const tall = k.y1 - k.y0;
      for (let i = 0; i < 3; i++) {
        const py = k.y0 + 0.55 + i * 1.15 + noise(k.id * 13 + i) * 0.4;
        if (py > k.y1 - 0.5 || tall < 1.3) break;
        const pw = cell * (0.16 + noise(k.id * 7 + i) * 0.2);
        const px = x + w * (0.22 + noise(k.id * 5 + i * 3) * 0.5);
        ctx.roundRect(px, this.sy(py), pw, cell * 0.1, cell * 0.05);
      }
    }
    ctx.fill();
    ctx.fillStyle = pal.moss;
    ctx.beginPath();
    for (const k of s.rocks) {
      if (k.rooted === 'roof') continue;
      const x = this.sx(k.x0);
      const w = (k.x1 - k.x0) * cell;
      if (x > this.x1 || x + w < this.x0) continue;
      const lip = cell * 0.07;
      ctx.roundRect(x - lip, this.sy(k.y0) - cell * 0.05, w + lip * 2, cell * 0.33, [R, R, cell * 0.16, cell * 0.16]);
    }
    ctx.fill();

    // the grass over the rocks' feet, then what stands on it
    this.drawGrass(ground);
    this.drawLaunch(ground);
    if (s.pad) this.drawPad(s.pad, now);

    // rings (their far halves), what floats, the burrs, the rocket, then the rings' near halves over it
    for (const ring of s.rings) this.drawRing(ring, false);
    this.trail.note(s.tick, s.items);
    for (const it of s.items) this.drawItem(it, now);
    for (const b of s.burrs) this.drawBurr(b, burrY(b, s.timeMs - back * 1000), rx, ry, now);
    this.drawRocket(s, rx, ry, tilt, now, dt);
    for (const ring of s.rings) this.drawRing(ring, true);

    // sparks and puffs
    for (const p of this.particles) {
      if (!p.on) continue;
      p.life -= dt * 1000;
      if (p.life <= 0) { p.on = false; continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      const keep = Math.pow(p.drag, dt);
      p.vx *= keep; p.vy *= keep;
      const k = p.life / p.max;
      ctx.globalAlpha = Math.min(1, k * 1.6);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(this.sx(p.x), this.sy(p.y), Math.max(1, p.size * cell * (0.5 + k * 0.5)), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // the caught fireflies' pops, where they were in the sky
    if (this.pops.active) {
      ctx.save();
      ctx.translate(-this.cam * cell, this.top);
      this.pops.draw(ctx, now);
      ctx.restore();
    }

    this.drawPopups(now, this.sx(rx));
    ctx.restore();

    // the frame (not when full screen: the picture runs on to the screen's edges)
    if (this.bleeds) return;
    ctx.beginPath(); ctx.roundRect(inset, inset, W, H - 4, r);
    ctx.lineWidth = 3;
    ctx.strokeStyle = pal.frame;
    ctx.stroke();
  }

  /** Far away: the sun (the moon at night), clouds that drift by slowly, and hills behind the grass (peaks behind the clouds, up there). */
  private drawFar(ground: number) {
    const { ctx, pal, cell } = this;
    const high = this.place === 3;
    this.drawDusk();
    ctx.fillStyle = pal.sun;
    // (among the clouds it is low and large, coming up out of them)
    ctx.beginPath(); ctx.arc(this.cssW - cell * (high ? 3.4 : 2.2), high ? ground - cell * 1.9 : this.top + cell * 1.7, cell * (high ? 1.3 : 0.8), 0, TAU); ctx.fill();

    // clouds: three rounds on a flat base, a third of the camera's pace
    const slow = this.cam * 0.3;
    const every = 8.5;
    ctx.fillStyle = pal.cloud;
    ctx.beginPath();
    for (let k = Math.floor((slow + this.x0 / cell) / every) - 1; ; k++) {
      const x = (k * every + noise(k * 3 + 1) * 5 - slow) * cell;
      if (x > this.x1 + cell * 3) break;
      const y = this.top + (0.9 + noise(k * 3 + 2) * 3.4) * cell;
      const u = cell * (0.42 + noise(k * 3 + 3) * 0.3);
      ctx.moveTo(x + u, y); ctx.arc(x, y, u, 0, TAU);
      ctx.moveTo(x + u * 2.4, y - u * 0.35); ctx.arc(x + u * 1.15, y - u * 0.35, u * 1.25, 0, TAU);
      ctx.moveTo(x + u * 3.4, y); ctx.arc(x + u * 2.4, y, u, 0, TAU);
      ctx.rect(x, y, u * 2.4, u);
    }
    ctx.fill();

    if (high) {
      this.drawPeaks(ground);
      this.rounds(pal.hill, ground, 0.55, 1.7, 0.9, 0.7);
    } else this.rounds(pal.hill, ground, 0.55, 5.5, 2.2, 2);
  }

  /** A sky that changes on the way down: thin flat bands, which cost far less than a gradient the size of the screen. */
  private drawDusk() {
    const { ctx, pal } = this;
    const n = pal.dusk.length;
    const each = Math.ceil(Math.min(this.cssH, TALL * this.cell) / (n || 1));
    for (let i = 1; i < n; i++) {
      ctx.fillStyle = pal.dusk[i]!;
      // (the last goes on to the screen's foot)
      ctx.fillRect(this.x0, i * each, this.x1 - this.x0, i < n - 1 ? each + 1 : this.y1 - i * each);
    }
  }

  /**
   * The tops of big rounds along `y`, moving at a share of the camera's pace: hills, or a bank of clouds. One stands
   * every `gap` cells, from `least` cells large to `more` larger.
   */
  private rounds(color: string, y: number, pace: number, gap: number, least: number, more: number) {
    const { ctx, cell } = this;
    const by = this.cam * pace;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let k = Math.floor((by + this.x0 / cell) / gap) - 2; ; k++) {
      const big = cell * (least + noise(k * 5 + 7) * more);
      const x = (k * gap + noise(k * 5 + 8) * gap * 0.45 - by) * cell;
      if (x - big > this.x1) break;
      const cy = y + big * (0.45 + noise(k * 5 + 9) * 0.2);
      ctx.moveTo(x + big, cy); ctx.arc(x, cy, big, 0, TAU);
    }
    ctx.fill();
  }

  /** Mountains whose tops come up through the clouds, each with its snow. */
  private drawPeaks(ground: number) {
    const { ctx, pal, cell } = this;
    const by = this.cam * 0.4;
    const gap = 6.5;
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass ? pal.snow : pal.far;
      ctx.beginPath();
      for (let k = Math.floor((by + this.x0 / cell) / gap) - 1; ; k++) {
        const x = (k * gap + noise(k * 9 + 1) * 3 - by) * cell;
        const tall = cell * (1.7 + noise(k * 9 + 2) * 1.3);
        if (x - tall > this.x1) break;
        const y = ground - tall;
        // the snow is the top third of the same sides, with a wavy foot
        const d = pass ? tall * 0.34 : tall;
        ctx.moveTo(x - d * 0.95, y + d);
        ctx.quadraticCurveTo(x - d * 0.2, y + d * 0.1, x, y);
        ctx.quadraticCurveTo(x + d * 0.2, y + d * 0.1, x + d * 0.95, y + d);
        if (pass) { ctx.lineTo(x + d * 0.4, y + d * 0.75); ctx.lineTo(x + d * 0.05, y + d * 1.15); ctx.lineTo(x - d * 0.4, y + d * 0.75); }
        ctx.closePath();
      }
      ctx.fill();
    }
  }

  /** The cave: two rows of rock drips far behind, from the roof and from the floor, and crystals that glow at their feet. */
  private drawCave(ground: number) {
    const { ctx, pal, cell } = this;
    this.drips(pal.far, ground, 0.3, 2.6, 1.5, 2.4);
    this.drips(pal.hill, ground, 0.55, 3.4, 0.7, 1.6);
    const by = this.cam * 0.55;
    const gap = 6.8;
    // their light in three soft steps, then the shards, then the lit side of each
    for (let pass = -2; pass < 3; pass++) {
      ctx.fillStyle = pass === 1 ? pal.crystal : pal.crystalLight;
      ctx.globalAlpha = pass > 0 ? 1 : 0.055;
      ctx.beginPath();
      for (let k = Math.floor((by + this.x0 / cell) / gap) - 1; ; k++) {
        const x = (k * gap + noise(k * 11 + 1) * 3.5 - by) * cell;
        if (x - cell * 2 > this.x1) break;
        const u = cell * (0.55 + noise(k * 11 + 2) * 0.3);
        const lit = u * (1.3 - pass * 0.45);
        if (pass <= 0) { ctx.moveTo(x + lit, ground - u * 0.3); ctx.arc(x, ground - u * 0.3, lit, 0, TAU); continue; }
        for (let i = -1; i < 2; i++) {
          const tall = u * (i ? 0.62 : 1);
          const w = u * 0.17;
          const foot = x + i * u * 0.24;
          const tip = foot + i * u * 0.26;
          ctx.moveTo(foot, ground);
          if (pass === 1) ctx.lineTo(foot - w, ground);
          ctx.lineTo(tip - (pass === 1 ? w : 0), ground - tall * 0.76);
          ctx.lineTo(tip, ground - tall);
          ctx.lineTo(tip + w, ground - tall * 0.76);
          ctx.lineTo(foot + w, ground);
          ctx.closePath();
        }
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /** A row of stalactites under the cave's roof and of stalagmites on its floor, from `least` cells long to `more` longer. */
  private drips(color: string, ground: number, pace: number, gap: number, least: number, more: number) {
    const { ctx, cell } = this;
    const by = this.cam * pace;
    const roof = this.top + cell * 0.6;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.rect(this.x0 - cell, this.y0 - cell, this.x1 - this.x0 + cell * 2, roof - this.y0 + cell + 1);
    for (let k = Math.floor((by + this.x0 / cell) / gap) - 1; ; k++) {
      const x = (k * gap - by) * cell;
      if (x - gap * cell > this.x1) break;
      for (let side = 0; side < 2; side++) {
        const mid = x + noise(k * 6 + side) * gap * 0.6 * cell;
        const long = cell * (least + noise(k * 6 + side + 2) * more) * (side ? 0.75 : 1);
        // (drawn round the way the roof is, so the two make one shape where they meet)
        const half = cell * (0.55 + noise(k * 6 + side + 4) * 0.5) * (side ? 1 : -1);
        const y = side ? ground : roof;
        const tip = side ? y - long : y + long;
        ctx.moveTo(mid - half * 1.7, y);
        ctx.quadraticCurveTo(mid - half * 0.4, y + (tip - y) * 0.15, mid - half * 0.12, tip);
        ctx.quadraticCurveTo(mid, tip + (tip - y) * 0.04, mid + half * 0.12, tip);
        ctx.quadraticCurveTo(mid + half * 0.4, y + (tip - y) * 0.15, mid + half * 1.7, y);
        ctx.closePath();
      }
    }
    ctx.fill();
  }

  /** A current of air: a pale band, and chevrons that move the way it pushes. */
  private drawWind(x0: number, x1: number, ay: number, ground: number, now: number) {
    const { ctx, pal, cell } = this;
    const left = this.sx(x0);
    const right = this.sx(x1);
    if (right < this.x0 || left > this.x1) return;
    const dir = ay < 0 ? -1 : 1;
    ctx.save();
    ctx.globalAlpha = this.pal.dark ? 0.07 : 0.3;
    ctx.fillStyle = pal.wind;
    // (from the screen's top: the current goes on up under the bar when the sky is drawn full screen)
    ctx.fillRect(left, this.y0, right - left, ground - this.y0);
    ctx.globalAlpha = this.pal.dark ? 0.4 : 0.85;
    ctx.strokeStyle = pal.wind;
    ctx.lineWidth = Math.max(2, cell * 0.1);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const rows = 1.7;
    const cols = Math.max(1, Math.round((x1 - x0) / 1.4));
    const slide = this.reducedMotion ? 0 : ((now / 1000) * 2.2 * dir) % rows;
    const a = cell * 0.2;
    // the first row of chevrons; drawn full screen, a whole number of rows further up, far enough to reach the screen's top
    const from = this.bleeds ? -rows * (2 + Math.max(0, Math.ceil((this.top - this.y0) / cell / rows))) : -rows;
    ctx.beginPath();
    for (let c = 0; c < cols; c++) {
      const x = left + ((c + 0.5) / cols) * (right - left);
      const shift = noise(c * 17 + Math.round(x0 * 10)) * rows;
      for (let y = from; y < WORLD_H + rows; y += rows) {
        const py = this.sy(y + shift + slide);
        if (py < this.y0 - a || py > ground) continue;
        ctx.moveTo(x - a, py + a * 0.6 * dir * -1);
        ctx.lineTo(x, py + a * 0.6 * dir);
        ctx.lineTo(x + a, py + a * 0.6 * dir * -1);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  /** The grass, and what grows on it where its place along the course says (no state). */
  private drawGrass(ground: number) {
    const { ctx, pal, cell } = this;
    const m = this.slack;
    ctx.fillStyle = pal.grass;
    ctx.fillRect(this.x0 - m, ground, this.x1 - this.x0 + m * 2, this.y1 + m - ground);
    // rows of plants at set depths under the grass's edge: as the picture follows the rocket up and down, more or
    // fewer rows show, and none of them moves (they were spread over the room left, so all of them shifted, D-158)
    const room = this.y1 - ground;
    const deep = cell * 1.4;
    const rows = Math.max(1, Math.ceil(room / deep));
    if (this.place === 3) {
      // no grass up there: banks of cloud, each a little in front of the one before
      for (let row = 0; row < rows; row++) this.rounds(row % 2 ? pal.tuft : pal.grass, ground + deep * row + cell * 0.12, 1, 1.1, 0.7, 0.4);
      return;
    }
    const cave = this.place === 2;
    const step = 1.7;
    const first = Math.floor((this.cam + this.x0 / cell) / step) - 1;
    for (let row = 0; row < rows; row++) for (let k = first; ; k++) {
      const key = k * 7 + row * 101;
      const x = this.sx(k * step + noise(key) * step * 0.8);
      if (x > this.x1 + cell) break;
      const y = ground + deep * (row + 0.3 + noise(key + 2) * 0.5);
      const size = cell * (0.2 + noise(key + 3) * 0.16);
      if (cave) {
        // small mushrooms, and pebbles between them
        const d = size * 0.7;
        const cap = noise(key + 1) < 0.4;
        ctx.fillStyle = pal.tuft;
        ctx.beginPath();
        if (cap) ctx.roundRect(x - d * 0.18, y - d * 0.2, d * 0.36, d, d * 0.18);
        else ctx.ellipse(x, y, d, d * 0.45, 0, 0, TAU);
        ctx.fill();
        if (!cap) continue;
        ctx.fillStyle = pal.flowers[Math.floor(noise(key + 4) * pal.flowers.length)]!;
        ctx.beginPath(); ctx.arc(x, y, d * 0.62, Math.PI, 0); ctx.closePath(); ctx.fill();
      } else if (noise(key + 1) < 0.4) {
        // flowers: three dots
        ctx.fillStyle = pal.flowers[Math.floor(noise(key + 4) * pal.flowers.length)]!;
        const d = Math.max(1.5, cell * 0.05);
        ctx.beginPath();
        for (const [fx, fy] of [[0, 0], [3, 1.4], [1.2, -2.6]] as const) { ctx.moveTo(x + d * (fx + 1), y + d * fy); ctx.arc(x + d * fx, y + d * fy, d, 0, TAU); }
        ctx.fill();
      } else {
        // a tuft: three short blades
        ctx.strokeStyle = pal.tuft;
        ctx.lineWidth = Math.max(1.5, cell * 0.05);
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (const a of [-0.5, 0, 0.5]) { ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(a) * size * 0.7, y - Math.cos(a) * size * 0.7); }
        ctx.stroke();
      }
    }
  }

  /** The slab the rocket starts from. */
  private drawLaunch(ground: number) {
    const { ctx, pal, cell } = this;
    const x = this.sx(START_X);
    if (x < this.x0 - cell * 2) return;
    ctx.fillStyle = pal.rock;
    ctx.beginPath(); ctx.roundRect(x - cell * 1.1, ground - cell * 0.03, cell * 2.2, cell * 0.2, cell * 0.1); ctx.fill();
  }

  /** The pad's table, added to the rocks' own shape. */
  private padBody(pad: Pad) {
    const { ctx, cell } = this;
    const inset = 0.22;
    ctx.roundRect(this.sx(pad.x - pad.half + inset), this.sy(pad.top), (pad.half - inset) * 2 * cell, (WORLD_H - pad.top + 0.5) * cell, 0);
  }

  /** The pad's deck in the finish's squares, and its flag. */
  private drawPad(pad: Pad, now: number) {
    const { ctx, pal, cell } = this;
    const x = this.sx(pad.x - pad.half);
    const w = pad.half * 2 * cell;
    if (x > this.x1 + cell || x + w < this.x0 - cell) return;
    const y = this.sy(pad.top);
    const h = cell * 0.3;
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x, y, w, h, cell * 0.1);
    ctx.fillStyle = pal.check[0];
    ctx.fill();
    ctx.clip();
    const sq = h / 2;
    ctx.fillStyle = pal.check[1];
    ctx.beginPath();
    for (let c = 0; c * sq < w; c++) ctx.rect(x + c * sq, y + (c % 2) * sq, sq + 0.5, sq + 0.5);
    ctx.fill();
    ctx.restore();
    // the flag: a pole and a pennant that waves
    const px = x + w - cell * 0.3;
    const wave = this.reducedMotion ? 0 : Math.sin(now / 260) * cell * 0.05;
    ctx.fillStyle = pal.rock;
    ctx.beginPath(); ctx.roundRect(px - cell * 0.04, y - cell * 1.5, cell * 0.08, cell * 1.5, cell * 0.04); ctx.fill();
    ctx.fillStyle = pal.flag;
    ctx.beginPath();
    ctx.moveTo(px, y - cell * 1.46);
    ctx.quadraticCurveTo(px - cell * 0.35, y - cell * 1.36 + wave, px - cell * 0.75, y - cell * 1.2 + wave);
    ctx.quadraticCurveTo(px - cell * 0.35, y - cell * 1.1 + wave, px, y - cell * 0.92);
    ctx.closePath();
    ctx.fill();
  }

  /** A ring, seen a little from the side: its far half is drawn before the rocket and its near half after (in the sticker recipe, D-179). */
  private drawRing(ring: Ring, near: boolean) {
    const { ctx, cell } = this;
    const x = this.sx(ring.x);
    if (x < this.x0 - cell * 2 || x > this.x1 + cell * 2) return;
    ctx.save();
    if (ring.state < 0) ctx.globalAlpha = 0.6;
    const t = ring.state > 0 ? this.rings.done : ring.state < 0 ? this.rings.missed : this.rings.open;
    drawRingHalf(ctx, x, this.sy(ring.y), cell * 0.34, cell * RING_R, near, t, Math.max(3, cell * 0.17));
    ctx.restore();
  }

  private drawItem(it: Item, now: number) {
    const { ctx, pal, cell } = this;
    const x = this.sx(this.trail.x(it, this.share));
    if (x < this.x0 - cell || x > this.x1 + cell) return;
    const still = this.reducedMotion;
    ctx.save();
    // a gentle bob and sway, the same for every game's things (kit/collectibles.ts, D-179)
    ctx.translate(x, this.sy(this.trail.y(it, this.share)) + bob(now, it.id, still) * cell * 0.04);
    if (it.kind === 'power') {
      ctx.rotate(sway(now, it.id, still) * 1.3);
      this.sprites.drawToken(ctx, 0, 0, cell * 0.36, it.power!, pal.power[it.power!], pal.white);
    } else {
      ctx.rotate(sway(now, it.id, still));
      drawGatherable(ctx, this.sprites, 'firefly', 'plain', 0, 0, cell * 0.26, now, it.id, still);
    }
    ctx.restore();
  }

  /** A thistle burr: spikes that turn slowly, a round face, and eyes that follow the rocket. */
  private drawBurr(b: Burr, by: number, rx: number, ry: number, now: number) {
    const { ctx, pal, cell } = this;
    const x = this.sx(b.x);
    if (x < this.x0 - cell || x > this.x1 + cell) return;
    const u = BURR_R * cell;
    ctx.save();
    ctx.translate(x, this.sy(by));
    const turn = this.reducedMotion ? b.id : now / 1600 + b.id;
    ctx.fillStyle = pal.burrSpike;
    ctx.beginPath();
    const spikes = 9;
    for (let i = 0; i < spikes * 2; i++) {
      const a = turn + (i / (spikes * 2)) * TAU;
      const d = i % 2 ? u * 0.74 : u * 1.14;
      ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = pal.burr;
    ctx.beginPath(); ctx.arc(0, 0, u * 0.76, 0, TAU); ctx.fill();
    // its eyes, turned to the rocket, under a frown
    const dx = rx - b.x;
    const dy = ry - by;
    const d = Math.hypot(dx, dy) || 1;
    const lx = (dx / d) * u * 0.07;
    const ly = (dy / d) * u * 0.07;
    ctx.fillStyle = pal.eyeWhite;
    ctx.beginPath();
    ctx.arc(-u * 0.27, 0, u * 0.2, 0, TAU);
    ctx.moveTo(u * 0.47, 0); ctx.arc(u * 0.27, 0, u * 0.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = pal.pupil;
    ctx.beginPath();
    ctx.arc(-u * 0.27 + lx, ly, u * 0.1, 0, TAU);
    ctx.moveTo(u * 0.37 + lx, ly); ctx.arc(u * 0.27 + lx, ly, u * 0.1, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = pal.burrSpike;
    ctx.lineWidth = Math.max(1.5, u * 0.13);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-u * 0.5, -u * 0.34); ctx.lineTo(-u * 0.12, -u * 0.2);
    ctx.moveTo(u * 0.5, -u * 0.34); ctx.lineTo(u * 0.12, -u * 0.2);
    ctx.stroke();
    ctx.restore();
  }

  private drawRocket(s: GameState, rx: number, ry: number, tilt: number, now: number, dt: number) {
    const { ctx, pal, cell } = this;
    const live = s.status === 'playing';
    const firing = live || s.status === 'won' ? { left: s.left && live, right: s.right && live } : { left: false, right: false };
    const sin = Math.sin(tilt);
    const cos = Math.cos(tilt);

    // puffs behind each thruster that fires
    if (live && !this.reducedMotion && (firing.left || firing.right) && now - this.puffAt > 34) {
      this.puffAt = now;
      for (const side of [-1, 1] as const) {
        if (side < 0 ? !firing.left : !firing.right) continue;
        const lx = side * 0.33;
        const ly = 0.62;
        this.spawn(rx + lx * cos - ly * sin, ry + lx * sin + ly * cos, s.vx * 0.3 - sin * 3.2 + (this.rand() - 0.5) * 0.9, s.vy * 0.3 + cos * 3.2 + (this.rand() - 0.5) * 0.9, 260 + this.rand() * 200, 0.07 + this.rand() * 0.05, pal.puff, 0.08);
      }
    }
    void dt;

    const safe = live && s.timeMs < s.safeUntilMs;
    ctx.save();
    ctx.translate(this.sx(rx), this.sy(ry));
    if (safe && !this.reducedMotion && Math.floor(now / 90) % 2) ctx.globalAlpha = 0.45;
    if (s.status === 'lost' && s.cause === 'burr') ctx.rotate(0.5);
    ctx.rotate(tilt);
    const flick = this.reducedMotion ? 1 : 0.82 + 0.18 * Math.sin(now / 38) + 0.08 * Math.sin(now / 13);
    // the ears stream back from the way it flies
    const lean = clamp(-s.vx * 0.17, -0.7, 0.7) + (this.reducedMotion ? 0 : Math.sin(now / 210) * 0.05);
    drawRocket(ctx, cell, pal, firing.left, firing.right, flick, lean);
    ctx.restore();

    // the shield: a ring round the rocket that blinks as it runs out
    if (live && powerOn(s, 'shield')) {
      const left = powerLeft(s, 'shield');
      if (left > 0.2 || this.reducedMotion || Math.floor(now / 140) % 2) {
        ctx.save();
        ctx.globalAlpha = 0.6;
        ctx.strokeStyle = pal.power.shield;
        ctx.lineWidth = Math.max(2, cell * 0.08);
        ctx.beginPath(); ctx.arc(this.sx(rx), this.sy(ry), cell * 0.8, 0, TAU); ctx.stroke();
        ctx.restore();
      }
    }
    if (now - this.hurtAt < 260) {
      ctx.save();
      ctx.globalAlpha = 0.5 * (1 - (now - this.hurtAt) / 260);
      ctx.fillStyle = pal.power.shield;
      ctx.beginPath(); ctx.arc(this.sx(rx), this.sy(ry), cell * (0.8 + (now - this.hurtAt) / 260), 0, TAU); ctx.fill();
      ctx.restore();
    }
  }
}

/**
 * The rocket, upright at the origin, `u` pixels to a cell: two thruster pods with their flames, the body with its
 * round window (Țup looks out), and his ears out of the nose, as they are out of his car's roof.
 */
export function drawRocket(ctx: CanvasRenderingContext2D, u: number, pal: Palette, left: boolean, right: boolean, flick: number, lean: number) {
  // flames: a long drop of orange with a shorter one of pale gold inside
  for (const side of [-1, 1] as const) {
    if (side < 0 ? !left : !right) continue;
    const x = side * 0.33 * u;
    const y = 0.4 * u;
    const len = 0.5 * u * flick;
    ctx.fillStyle = pal.flame;
    ctx.beginPath();
    ctx.moveTo(x - 0.1 * u, y);
    ctx.quadraticCurveTo(x - 0.13 * u, y + len * 0.5, x, y + len);
    ctx.quadraticCurveTo(x + 0.13 * u, y + len * 0.5, x + 0.1 * u, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = pal.flameCore;
    ctx.beginPath();
    ctx.moveTo(x - 0.055 * u, y);
    ctx.quadraticCurveTo(x - 0.07 * u, y + len * 0.3, x, y + len * 0.58);
    ctx.quadraticCurveTo(x + 0.07 * u, y + len * 0.3, x + 0.055 * u, y);
    ctx.closePath();
    ctx.fill();
  }

  // the ears, behind the body
  for (const side of [-1, 1] as const) {
    ctx.save();
    ctx.translate(side * 0.09 * u, -0.4 * u);
    ctx.rotate(side * 0.22 + lean);
    ctx.fillStyle = pal.ear;
    ctx.beginPath(); ctx.ellipse(0, -0.2 * u, 0.075 * u, 0.25 * u, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.earInner;
    ctx.beginPath(); ctx.ellipse(0, -0.2 * u, 0.034 * u, 0.16 * u, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // the pods: a nozzle under each
  ctx.fillStyle = pal.nozzle;
  ctx.beginPath();
  ctx.roundRect(-0.42 * u, 0.3 * u, 0.18 * u, 0.13 * u, 0.03 * u);
  ctx.roundRect(0.24 * u, 0.3 * u, 0.18 * u, 0.13 * u, 0.03 * u);
  ctx.fill();
  ctx.fillStyle = pal.pod;
  ctx.beginPath();
  ctx.roundRect(-0.46 * u, 0.02 * u, 0.26 * u, 0.34 * u, 0.1 * u);
  ctx.roundRect(0.2 * u, 0.02 * u, 0.26 * u, 0.34 * u, 0.1 * u);
  ctx.fill();

  // the body: a rounded nose, straight sides, a rounded base
  ctx.fillStyle = rgb(pal.rocket);
  ctx.beginPath();
  ctx.moveTo(-0.27 * u, 0.3 * u);
  ctx.lineTo(-0.27 * u, -0.14 * u);
  ctx.bezierCurveTo(-0.27 * u, -0.4 * u, -0.12 * u, -0.54 * u, 0, -0.54 * u);
  ctx.bezierCurveTo(0.12 * u, -0.54 * u, 0.27 * u, -0.4 * u, 0.27 * u, -0.14 * u);
  ctx.lineTo(0.27 * u, 0.3 * u);
  ctx.quadraticCurveTo(0.27 * u, 0.42 * u, 0.15 * u, 0.42 * u);
  ctx.lineTo(-0.15 * u, 0.42 * u);
  ctx.quadraticCurveTo(-0.27 * u, 0.42 * u, -0.27 * u, 0.3 * u);
  ctx.closePath();
  ctx.fill();

  // the window, and who looks out of it
  ctx.fillStyle = pal.glass;
  ctx.beginPath(); ctx.arc(0, -0.1 * u, 0.16 * u, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = pal.ear;
  ctx.beginPath(); ctx.arc(0, -0.07 * u, 0.1 * u, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = pal.pupil;
  ctx.beginPath();
  ctx.arc(-0.04 * u, -0.09 * u, 0.018 * u, 0, Math.PI * 2);
  ctx.moveTo(0.058 * u, -0.09 * u); ctx.arc(0.04 * u, -0.09 * u, 0.018 * u, 0, Math.PI * 2);
  ctx.fill();
}

/** The rings' tones (D-179): each colour the Rocket's palette gives a ring, with a darker edge and a light sheen. */
function ringTones(p: Palette): { open: Tone; done: Tone; missed: Tone } {
  const { orange, green } = p.hue;
  const missed = parseColor(p.ringMissed) ?? p.ink;
  return { open: tone(orange[500], orange[700]), done: tone(green[500], green[700]), missed: tone(missed, mixRGB(missed, BLACK, 0.25)) };
}
