import { mixRGB, rgb } from '../../kit/palette';
import { clamp, clamp01, easeOutBack, noise, starPath, TAU } from '../../kit/canvas';
import { NO_BLEED, mix, type Bleed, type Pose } from '../../kit/run';
import { turnWatch, type Ghost, type Half } from '../../kit/duel';
import { CollectEffects, CollectibleSprites, bob, collectiblePalette, drawGatherable, sway } from '../../kit/collectibles';
import { inPlace, placeOf, type Place } from '../../kit/place';
import { drawBloom, drawShower, drawSwallow, rainSign } from './shower';
import { GATE_LEN, NORI_R, SKY, flockLine, flowAt, powerLeft, powerOn, openingAt } from '../engine/game';
import type { CloudEvent, GameConfig, GameState, Gate, Item, Storm } from '../engine/types';
import type { Palette } from './palette';
import { drawPhew } from '../../kit/phew';
import { Foliage, HAT, drawBeanie, drawGate, drawNori, drawStorm, type NoriLook } from './actors';
import { tumble, type Tumble } from './tumble';
import { drawFarTrees, drawGround, drawHills, drawHouse, drawStars, drawSun, type Seen } from './sky';
import { Trail } from '../../kit/trail';
import type { FirstKeys } from '../../kit/firstKeys';
import { Milestones, drawFlag } from '../../kit/milestone';
import { drawWatcher, type Feeling } from '../../kit/watchers';

/**
 * The Little Cloud's picture (Canvas 2D), flat as the cast and the icons are: plain shapes in the theme's colours, no
 * outlines, no shading. The sky runs left to right; its whole height is always on the board, from the top down, and
 * whatever the board has left under it is grass (on a tall phone, where the thumb is). A narrow board shows less of
 * the sky ahead but never fewer than `AHEAD` cells of it, so there is always time to see a gate coming. The simulation
 * steps 60 times a second; each frame is drawn a part of a step back along every speed (`alpha`).
 * Behind the play each unit has its place (kit/place.ts): the clear sky, the storm, the windy evening.
 */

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
/** Where two play at once: how far behind its place the other's Nori is drawn, in cells, and how he looks. */
const BEHIND = 0.6;
const OTHER: NoriLook = { mood: 'calm', blink: 0, lag: 0, bare: false, askew: 0 };

interface Particle { on: boolean; x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; paper: boolean; fall: number }
/** A number behind the cloud: its height is where it was made; along the course it keeps its place from the cloud. */
interface Popup { on: boolean; y: number; value: number; text: string; color: string; born: number; big: boolean }

/** Where the last endless run of each difficulty ended, as long as the app is open: a friend waits there in the next one. A run shorter than `WAITS_FROM` leaves him where he was. */
const lastEnd = new Map<string, number>();
const WAITS_FROM = 40;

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
  /** Where the last endless run ended a friend waits in this one (0: nobody), and when he was passed. */
  private waits = 0;
  private metAt = -Infinity;
  private readonly feel: Feeling = { now: 0, still: false, joy: 0, gasp: false };
  /** How far a long run has come (kit/milestone.ts). */
  readonly marks = new Milestones(200);
  private pal: Palette;
  /** His beanie's colours, where two play at once: the child's own (kit/duel.ts, `Half.ink`). */
  private ink: Half['ink'] | null = null;
  private own: Palette;
  private font = 'system-ui, sans-serif';
  private cfg: GameConfig | null = null;
  private cssW = 0;
  private cssH = 0;
  private dpr = 1;
  /** How far the screen goes past the box (D-177): the sky and the grass are drawn on into it, nothing is played there. */
  private bleed: Bleed = NO_BLEED;
  private get bleeds() { const b = this.bleed; return b.top + b.right + b.bottom + b.left > 0; }
  /** Room the ground's and the sky's fills keep past the screen's edges, so a shake never shows an end to them (none in the box, whose clip hides it). */
  private get slack() { return this.bleeds ? this.cell : 0; }
  /** What is on screen, in the box's own coordinates: from x0, y0 (≤ 0) to x1, y1 (≥ the box's width and height). */
  private get x0() { return -this.bleed.left; }
  private get x1() { return this.cssW + this.bleed.right; }
  private get y0() { return -this.bleed.top; }
  private get y1() { return this.cssH + this.bleed.bottom; }
  /** Where Nori sits from the left edge, in cells. */
  private at = 2;
  private readonly particles: Particle[] = Array.from({ length: MAX_PARTICLES }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 1, color: '', paper: false, fall: 0 }));
  private readonly popups: Popup[] = Array.from({ length: MAX_POPUPS }, () => ({ on: false, y: 0, value: 0, text: '', color: '', born: 0, big: false }));
  /** The numbers' font at their base size (made only when the size or the font changes, not every frame). */
  private popFont = '';
  private popSize = 0;
  private shake = 0;
  private lastNow = 0;
  private bumpAt = -1e9;
  private hurtAt = -1e9;
  private crashAt = -1e9;
  private dripAt = 0;
  /** How far his hat lags behind his rise and fall. */
  private lag = 0;
  private readonly look: NoriLook = { mood: 'calm', blink: 0, lag: 0, bare: false, askew: 0 };
  /** After a knock: how he goes down onto the grass (tumble.ts), told once as he lands (`onLand`); and the tree he met, which shakes. */
  private readonly fall: Tumble = { back: 0, down: 0, flat: 0, turn: 0, hat: 0, hatTurn: 0, landed: false };
  onLand: (() => void) | null = null;
  private sat = false;
  private hitTree = -1;
  private readonly foliage = new Foliage();
  private readonly seen: Seen = { x0: 0, x1: 0, y0: 0, y1: 0, cell: 1, t: 0 };
  /** A near miss: a small sign beside Nori and a soft sound (`onNear`), worth nothing. The least room there was to the gate or the storm he is passing, and where it was. */
  onNear: (() => void) | null = null;
  private nearAt = -1e9;
  private nearFrom = 0;
  private beside = false;
  private closest = 1;
  private closeFrom = 0;
  private seed = 1;
  /** The camera's place along the sky at this frame. */
  private cam = 0;
  /** Where Nori was drawn last (cells from the top). */
  private height = 0;

  constructor(private readonly canvas: HTMLCanvasElement, palette: Palette) {
    // `desynchronized`: the browser may show the canvas without waiting for the page's own compositing (a frame less
    // between a tap and the picture); elsewhere the hint is ignored
    const ctx = canvas.getContext('2d', { desynchronized: true });
    if (!ctx) throw new Error('Canvas 2D is not available');
    this.ctx = ctx;
    this.theme = this.pal = this.own = palette;
    this.sprites = new CollectibleSprites(collectiblePalette(palette, this.font));
    this.pops = new CollectEffects(this.sprites);
  }

  /** The raindrops as the app's stickers, drawn once per size (kit/collectibles.ts, D-179), and their pop when gathered. */
  private readonly sprites: CollectibleSprites;
  private readonly pops: CollectEffects;

  setPalette(p: Palette, font?: string) {
    this.theme = p;
    this.dress();
    if (font && font !== this.font) { this.font = font; this.popSize = 0; }
    this.sprites.setPalette(collectiblePalette(p, this.font));
  }

  /** Whose Nori it is: his beanie in the child's colour. */
  wear(ink: Half['ink'] | null) { this.ink = ink; this.dress(); }
  private dress() {
    this.pal = inPlace(this.theme, this.place);
    this.own = this.ink ? { ...this.pal, hat: this.ink.face, hatBand: this.ink.edge, pompom: this.pal.white } : this.pal;
  }

  setConfig(cfg: GameConfig) {
    this.cfg = cfg;
    this.place = placeOf(cfg);
    this.marks.begin(cfg.mode === 'endless');
    this.waits = (cfg.mode === 'endless' && !turnWatch.on && lastEnd.get(cfg.levelId)) || 0;
    this.metAt = -Infinity;
    this.dress();
    for (const p of this.particles) p.on = false;
    for (const p of this.popups) p.on = false;
    this.pops.clear();
    this.shake = 0;
    this.lag = 0;
    this.bumpAt = this.hurtAt = this.crashAt = this.nearAt = -1e9;
    this.beside = this.sat = false;
    this.hitTree = -1;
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
      p.on = true; p.paper = false; p.fall = 0; p.x = x - this.cam; p.y = y; p.vx = all || ahead < 0 ? ahead : -ahead * 0.6; p.vy = Math.sin(a) * v;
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

  /** Coloured paper thrown up to both sides of him at the finish: it turns as it falls. */
  private confetti(y: number) {
    const { pal } = this;
    let left = this.reducedMotion ? 12 : 52;
    for (const p of this.particles) {
      if (p.on) continue;
      if (left-- <= 0) return;
      const a = -Math.PI * (0.2 + this.rand() * 0.6); const v = 4.5 + this.rand() * 5.5;
      p.on = true; p.paper = true; p.fall = 6; p.x = left % 2 ? -1 : 1; p.y = y + 0.4; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v;
      p.max = p.life = 1100 + this.rand() * 900; p.size = 0.1 + this.rand() * 0.06;
      p.color = [pal.berry, pal.gold, pal.power.shield, pal.leaf, pal.power.slow][left % 5]!;
    }
  }

  /** What he met tells what it was: a tree sheds leaves, which drift down, and a storm cloud throws sparks. */
  private met(x: number, y: number, s: GameState) {
    const { pal } = this;
    const tree = s.gates.find((g) => Math.abs(g.x - s.dist) < GATE_LEN / 2 + NORI_R && (s.y - NORI_R < g.lo || s.y + NORI_R > g.hi));
    if (!tree) { this.burst(x, y, pal.bolt, 24, 6, 0.12, true); return; }
    this.hitTree = tree.id;
    let left = this.reducedMotion ? 6 : 20;
    for (const p of this.particles) {
      if (p.on) continue;
      if (left-- <= 0) return;
      const a = -Math.PI * this.rand(); const v = 1.5 + this.rand() * 4;
      p.on = true; p.paper = true; p.fall = 5; p.x = x - this.cam + (this.rand() - 0.3) * 0.5; p.y = y + (this.rand() - 0.5) * 0.9; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v;
      p.max = p.life = 900 + this.rand() * 700; p.size = 0.09 + this.rand() * 0.07;
      p.color = [pal.leaf, pal.leafLight, pal.leafShade, pal.blossom][left % 4]!;
    }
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
        case 'flower':
          if (e.size === 2) this.popup(s.y, e.points, pal.power.rain, now);
          break;
        case 'puff':
          // two small puffs of himself under him, falling away
          if (!this.reducedMotion) for (let i = 0; i < 2; i++) for (const p of this.particles) {
            if (p.on) continue;
            p.on = true; p.x = e.x - this.cam - 0.15 + i * 0.3; p.y = e.y + NORI_R * 0.9;
            p.vx = -0.6 + (this.rand() - 0.5) * 0.8; p.vy = 1.6 + this.rand() * 0.8;
            p.max = p.life = 420; p.size = 0.13; p.color = pal.noriLight; p.paper = false; p.fall = 0;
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
          this.crashAt = now;
          if (!this.reducedMotion) this.shake = Math.max(this.shake, cell * 0.34);
          this.met(e.x, e.y, s);
          this.burst(e.x, e.y, pal.noriLight, 14, 4.5, 0.13, true);
          break;
        case 'win':
          this.confetti(s.y);
          break;
        default:
      }
    }
  }

  /** Draws the state as it was `1 − alpha` of a step ago. `now` is wall-clock ms. `other`: the child who flies the same sky in the other half (kit/duel.ts): how far, how high, and how fast up or down. */
  draw(s: GameState, alpha: number, now: number, prev?: Pose, other?: Ghost | null) {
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
    this.height = height;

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
    const see = this.seen;
    // (a little past each edge: the shake of a crash showed the end of the grass, and the sky beyond it)
    const past = this.slack;
    see.x0 = this.x0 - past; see.x1 = this.x1 + past; see.y0 = this.y0 - past; see.y1 = this.y1 + past; see.cell = cell; see.t = this.reducedMotion ? 0 : now / 1000;
    this.foliage.use(GATE_LEN * cell, this.dpr, pal);
    this.drawFar(ground, this.reducedMotion ? 0 : now / 1000);

    drawGround(ctx, pal, see, this.place, ground, this.cam - this.at);

    this.drawMark(ground, now);
    this.drawWaiting(ground, now);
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
        // a red edge down each side
        ctx.fillStyle = pal.berry;
        const edge = Math.max(2, cell * 0.08);
        ctx.fillRect(fx - edge, this.y0, edge, ground - this.y0); ctx.fillRect(fx + sq * 2, this.y0, edge, ground - this.y0);
      }
    }

    if (other) this.drawOther(other);
    // a sliding opening is drawn where it is at this frame's own moment, between two steps
    const at = flowAt(s, share);
    for (const g of s.gates) this.drawGate(g, ground, at);
    this.drawFlowers(s, ground, now);
    for (const st of s.storms) this.drawStorm(st, height);
    this.drawFlock(s, now);
    this.trail.note(s.tick, s.items);
    for (const it of s.items) this.drawItem(it, now);
    this.drawNori(s, height, now, dt);
    if (live) this.watch(s, at, now);
    const near = (now - this.nearAt) / 700;
    if (near >= 0 && near < 1) {
      ctx.save();
      ctx.translate(this.sx(this.cam), this.sy(height));
      drawPhew(ctx, this.nearFrom, NORI_R * cell * 1.45, cell * 0.44, near, this.reducedMotion, -1, pal.stormDeep, pal.white, pal.noriShade, true);
      ctx.restore();
    }

    // sparks
    for (const p of this.particles) {
      if (!p.on) continue;
      p.life -= dt * 1000;
      if (p.life <= 0) { p.on = false; continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      const keep = Math.pow(p.paper ? 0.16 : 0.02, dt);
      p.vx *= keep; p.vy *= keep;
      if (p.fall) p.vy += p.fall * dt;
      const k = p.life / p.max;
      ctx.globalAlpha = Math.min(1, k * 1.6);
      ctx.fillStyle = p.color;
      if (p.paper) {
        // a slip of paper seen now flat, now on its edge
        const w = p.size * cell * 1.5; const h = w * Math.abs(Math.sin(p.life / 110 + p.max));
        ctx.save(); ctx.translate(this.sx(this.cam + p.x), this.sy(p.y)); ctx.rotate(p.life / 260 + p.max); ctx.fillRect(-w / 2, -h / 2, w, Math.max(1, h)); ctx.restore();
        continue;
      }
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

  /** Keeps the least room there was to the gate or the storm beside him; once it is behind, a close one is a near miss (the rules know nothing of it). */
  private watch(s: GameState, flow: number, now: number) {
    let beside = false;
    const note = (room: number, from: number) => {
      if (!this.beside) { this.closest = 1; this.beside = true; }
      beside = true;
      if (room < this.closest) { this.closest = room; this.closeFrom = from; }
    };
    for (const g of s.gates) {
      if (Math.abs(g.x - s.dist) >= GATE_LEN / 2 + NORI_R) continue;
      const { lo, hi } = g.amp ? openingAt(g, flow) : g;
      const over = s.y - NORI_R - lo; const under = hi - s.y - NORI_R;
      note(Math.min(over, under), over < under ? -Math.PI / 2 : Math.PI / 2);
    }
    for (const r of s.storms) {
      const dx = r.x - s.dist; const dy = r.y - s.y;
      const room = Math.hypot(dx, dy) - NORI_R - r.r;
      if (room < 0.6) note(room, Math.atan2(dy, dx));
    }
    if (beside || !this.beside) return;
    this.beside = false;
    if (this.closest > 0.12 || now - this.nearAt < 1500 || now - this.hurtAt < 1400) return;
    this.nearAt = now; this.nearFrom = this.closeFrom;
    this.onNear?.();
  }

  /** The run ended `at` so far along: in an endless one a friend waits there next time. */
  ended(at: number): void { if (this.cfg?.mode === 'endless' && !turnWatch.on && at >= WAITS_FROM) lastEnd.set(this.cfg.levelId, at); }
  /** True at the step that passes the friend who waits where the last run ended, once. */
  meets(at: number, now: number): boolean {
    if (!this.waits || this.metAt > 0 || at < this.waits) return false;
    this.metAt = now;
    return true;
  }
  /** The friend who waits where the last run ended, with a flag. A picture only: nothing to run into. */
  private drawWaiting(ground: number, now: number) {
    const { ctx, cell, feel } = this;
    const x = this.sx(this.waits);
    if (!this.waits || x < this.x0 - cell * 2 || x > this.x1 + cell * 2) return;
    const y = ground;
    const u = cell * 0.36;
    feel.now = now; feel.still = this.reducedMotion;
    feel.joy = this.metAt > 0 ? 1 : clamp01(1.4 - Math.abs(this.waits - this.cam) / 5);
    drawFlag(ctx, 3, x + u * 1.15, y, u * 3, now, this.reducedMotion);
    drawWatcher(ctx, 'oac', x, y - u, u, 2, feel, -0.7, -0.2, 'rgba(20, 30, 40, 0.16)');
  }

  /** How far a long run has come: a flag on the ground, and the number painted there, under all that is met. */
  private drawMark(ground: number, now: number) {
    const { ctx, cell, marks } = this;
    const from = this.cam - this.at;
    const n = marks.seen(from + this.x0 / cell - 1, from + this.x1 / cell + 1);
    if (!n) return;
    const at = n * marks.every;
    const x = this.sx(at);
    const y = ground;
    marks.write(ctx, n, x, y + cell * 0.45, cell * 0.5, this.font, '#fff', 0.85);
    drawFlag(ctx, n, x, y, cell * 1.5, now, this.reducedMotion);
  }

  /** The record falls in the middle of a run (kit/run.ts `recordFalls`): a burst of gold about Nori. */
  record(_now: number): void { this.burst(this.cam, this.height, this.pal.gold, 28, 6, 0.14); }

  /** The first key (kit/firstKeys.ts): a puff, when he has sunk under the way through; drawn on the meadow, where nothing is met. */
  first(keys: FirstKeys, s: GameState, now: number) {
    if (!keys.on) return;
    let next: GameState['gates'][number] | null = null;
    for (const g of s.gates) if (!g.passed && (!next || g.x < next.x)) next = g;
    const low = s.status === 'playing' && s.y > (next ? (next.lo + next.hi) / 2 : SKY / 2);
    const size = clamp(this.cell * 0.9, 44, 64);
    const ground = this.sy(SKY);
    keys.draw(this.ctx, low ? 'up' : null, Math.max(size * 0.6, this.sx(this.cam - NORI_R) - size * 0.6), Math.min(ground + size * 0.8, this.y1 - size * 0.7), size, now, this.reducedMotion);
  }

  /** What is far away: the sun (the moon at night), hills on the horizon and slow clouds. None of it can be touched. `t` is seconds (0 with reduced motion). */
  private drawFar(ground: number, t: number) {
    const { ctx, pal, cell, place } = this;
    this.drawDusk();
    // (hidden in the storm, setting in the windy evening)
    if (place !== 2) {
      if (pal.dark) drawStars(ctx, pal, this.seen, ground);
      drawSun(ctx, pal, this.cssW * 0.78, place === 3 ? ground - cell * 2.2 : cell * 1.5, cell * (place === 3 ? 1.1 : 0.75));
    }
    // two rows of hills, a cottage on some of the nearer ones, and trees along their feet
    // (each is known by its own number along the sky, so it keeps its shape all the way across, D-158)
    drawHills(ctx, pal.farHill, this.seen, this.cam, 0.12, 8.5, 1.7, 1.2, 5, ground);
    drawHills(ctx, pal.hill, this.seen, this.cam, 0.2, 7, 0.8, 1, 0, ground, (x, y, k) => { if (((k % 2) + 2) % 2 === 0) drawHouse(ctx, pal, x, y + cell * 0.08, cell * 0.62, t && t + k); });
    drawFarTrees(ctx, pal, this.seen, this.cam, 0.3, ground, place === 3 ? 0.55 : place === 2 ? 0.2 : 0);
    if (place === 3) { this.drawGusts(ground, t); return; }
    if (place === 2) this.drawBank();
    // clouds over their shaded undersides, at a third of the sky's pace and blown on a little
    const cw = 6;
    const by = this.cam * 0.33 + t * 0.05;
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass ? pal.far : pal.farShade;
      const dy = pass ? 0 : cell * 0.09;
      ctx.beginPath();
      for (let k = Math.floor((by + this.x0 / cell) / cw) - 1; (k * cw - by) * cell < this.x1; k++) {
        const cy = cell * (0.9 + noise(k * 7 + 1) * 3.2) + dy;
        const cx = (k * cw - by + cw * (0.2 + noise(k * 7 + 2) * 0.5)) * cell;
        const R = cell * (0.4 + noise(k * 7 + 3) * 0.25);
        ctx.moveTo(cx + R, cy); ctx.arc(cx, cy, R, 0, TAU);
        ctx.moveTo(cx + R * 1.95, cy + R * 0.25); ctx.arc(cx + R * 1.15, cy + R * 0.25, R * 0.8, 0, TAU);
        ctx.moveTo(cx - R * 0.25, cy + R * 0.35); ctx.arc(cx - R * 0.95, cy + R * 0.35, R * 0.7, 0, TAU);
        ctx.rect(cx - R * 0.95, cy + R * 0.2, R * 2.1, R * 0.85);
      }
      ctx.fill();
    }
    if (place === 2) this.drawRain(ground, t);
  }

  /** A sky that changes on the way down: thin flat bands, which cost far less than a gradient the size of the screen. */
  private drawDusk() {
    const { ctx, pal } = this;
    const n = pal.dusk.length;
    const past = this.slack;
    const each = Math.ceil(this.sy(SKY) / (n || 1));
    for (let i = 1; i < n; i++) {
      ctx.fillStyle = pal.dusk[i]!;
      // (the last goes on to the screen's foot)
      ctx.fillRect(this.x0 - past, i * each, this.x1 - this.x0 + past * 2, i < n - 1 ? each + 1 : this.y1 + past - i * each);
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

  /** A gate where it stands now (a sliding opening at this frame's own moment), its leaves swaying a little. */
  private drawGate(g: Gate, ground: number, timeMs: number) {
    const { ctx, pal, cell } = this;
    const open = g.amp ? openingAt(g, timeMs) : g;
    // (the tree he ran into trembles)
    const hit = g.id === this.hitTree && !this.reducedMotion ? (this.lastNow - this.crashAt) / 1000 : 9;
    const x = this.sx(g.x) + (hit < 1 ? Math.sin(hit * 46) * Math.exp(-hit * 5.5) * cell * 0.11 : 0);
    if (x < this.x0 - cell * 2 || x > this.x1 + cell * 2) return;
    const { t } = this.seen;
    drawGate(ctx, this.foliage, pal, x, GATE_LEN * cell, this.sy(open.lo), this.sy(open.hi), this.y0, ground, g.id, t ? Math.sin(t * (this.place === 3 ? 2.4 : 1.3) + g.id) * 0.035 : 0);
  }

  /** A storm cloud: its eyes follow Nori. */
  private drawStorm(st: Storm, y: number) {
    const { ctx, pal, cell } = this;
    const x = this.sx(st.x);
    if (x < this.x0 - cell * 2 || x > this.x1 + cell * 2) return;
    drawStorm(ctx, pal, x, this.sy(st.y), st.r * cell, this.seen.t, st.id, clamp(y - st.y, -1, 1));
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
      this.sprites.drawToken(ctx, 0, 0, cell * (it.power === 'rain' ? 0.4 : 0.36), it.power === 'rain' ? rainSign : it.power!, pal.power[it.power!], '#ffffff');
    } else {
      ctx.rotate(sway(now, it.id, still));
      const golden = it.kind === 'golden';
      drawGatherable(ctx, this.sprites, 'drop', golden ? 'golden' : 'plain', 0, 0, cell * (golden ? 0.34 : 0.28), now, it.id, still);
    }
    ctx.restore();
  }

  /** Nori where he is now: leaning with his rise and his fall, puffing up as he puffs; a knock sends him down onto the grass. */
  /** What his rain has grown, and the rain itself. */
  private drawFlowers(s: GameState, ground: number, now: number) {
    const { ctx, pal, cell } = this;
    const still = this.reducedMotion;
    for (const f of s.flowers) {
      const x = this.sx(f.x);
      if (x < this.x0 - cell || x > this.x1 + cell) continue;
      const open = still ? 1 : easeOutBack(clamp01((s.timeMs - f.bornMs - 140) / 420));
      if (open > 0.02) drawBloom(ctx, pal, x, ground + cell * 0.1, cell, f.size, f.id, open, still ? 0 : Math.sin(now / 900 + f.id));
    }
    if (s.light > 0.02 && s.status === 'playing') drawShower(ctx, pal, this.sx(this.cam), this.sy(this.height + NORI_R * 0.9), ground, cell, s.light, still ? 0.3 : now / 1000);
  }

  /** The swallows: they overtake him, fly before him along their line of raindrops, and away over the trees. */
  private drawFlock(s: GameState, now: number) {
    const f = s.flock;
    if (!f || this.cam < f.x0 - 9) return;
    const come = clamp01((this.cam - f.x0 + 9) / 8);
    for (let i = 0; i < 4; i++) {
      const x = this.cam - 7 + come * (10 + i * 1.15);
      const past = Math.max(0, x - f.x1);
      const y = flockLine(f, Math.max(f.x0, Math.min(f.x1, x))) - 1 - (i % 2) * 0.75 - past * 0.55;
      if (y < -1 || this.sx(x) < this.x0 - this.cell) continue;
      drawSwallow(this.ctx, this.pal, this.sx(x), this.sy(y), this.cell, this.reducedMotion ? 0.7 : Math.sin(now / 85 + i * 1.7));
    }
  }

  /**
   * The other child's Nori, a soft shape under the trees, the clouds and all that is gathered. The two fly side by side the
   * whole round, so it is drawn a little behind: one's own is the one in front, also where the two are as high as each other.
   */
  private drawOther(g: Ghost) {
    const R = NORI_R * this.cell * 1.25;
    // (its lean in nine steps, each painted once)
    const lean = this.reducedMotion ? 0 : Math.round(clamp(g.at(2) * 0.05, -0.26, 0.33) / 0.065);
    g.figure(this.ctx, this.sx(g.at(0) - BEHIND), this.sy(g.at(1)), R * 1.7, `nori ${lean}`, (c) => { c.rotate(lean * 0.065); drawNori(c, R, this.pal, this.pal.white, OTHER); });
  }

  private drawNori(s: GameState, y: number, now: number, dt: number) {
    const { ctx, pal, cell } = this;
    const R = NORI_R * cell * 1.25;
    const still = this.reducedMotion;
    const live = s.status === 'playing';
    const crashed = s.status === 'lost' && s.cause === 'obstacle';
    const hurt = clamp01(1 - (now - this.hurtAt) / 500);
    const bump = still ? 0 : clamp01(1 - (now - this.bumpAt) / 200);
    const puffed = still ? 0 : clamp01(1 - (s.timeMs - s.puffedMs) / 220);
    const safe = live && s.timeMs < s.safeUntilMs;
    const fall = crashed && !still ? tumble((now - this.crashAt) / 1000, SKY - NORI_R - y, this.fall) : null;
    const px = this.sx(this.cam) - (fall ? fall.back * cell : 0);
    const py = this.sy(y + (fall ? fall.down : 0)) - (s.status === 'won' && !still ? Math.abs(Math.sin(now / 190)) * cell * 0.22 : 0);
    if (fall?.landed && !this.sat) {
      this.sat = true;
      this.shake = Math.max(this.shake, cell * 0.12);
      this.burst(this.cam - fall.back, SKY, pal.grassEdge, 12, 3.6, 0.1, true);
      this.onLand?.();
    }
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(still || crashed ? fall?.turn ?? 0 : Math.max(-0.35, Math.min(0.45, s.vy * 0.05)));
    // (pressed on what he met, then squashed on the grass, his foot on it)
    const flat = fall ? fall.flat * 0.24 : 0;
    ctx.translate(Math.max(0, flat) * R, Math.max(0, -flat) * R * 0.9);
    const hop = this.marks.hop(now, still);
    ctx.scale(hop * (1 + bump * 0.06 + puffed * 0.08 - flat), hop * (1 + bump * 0.08 - puffed * 0.06 + flat));
    // (while he cannot be lost after a rescue he is see-through, coming and going softly)
    if (safe) ctx.globalAlpha = still ? 0.7 : 0.72 + 0.28 * Math.cos(now / 90);
    this.lag += ((still ? 0 : clamp(-s.vy * 0.05, -0.32, 0.32)) - this.lag) * Math.min(1, dt * 11);
    const look = this.look;
    look.mood = s.status === 'won' ? 'glad' : crashed ? 'dizzy' : puffed > 0.2 ? 'puff' : 'calm';
    look.blink = still || now % 3600 > 130 ? 0 : 1;
    look.lag = this.lag;
    look.bare = !!fall && fall.hat > 0;
    look.askew = fall && !look.bare && fall.landed ? fall.hatTurn : 0;
    drawNori(ctx, R, pal, crashed || hurt > 0 ? rgb(mixRGB(pal.nori, pal.danger, (crashed ? 0.16 : hurt * 0.55))) : rgb(pal.nori), look, this.own);
    ctx.globalAlpha = 1;
    // a few of his own drops fall from him
    if (crashed && !still && now - this.dripAt > 210) {
      this.dripAt = now;
      for (const p of this.particles) {
        if (p.on) continue;
        p.on = true; p.paper = false; p.fall = 14; p.x = (this.rand() - 0.5) * 0.6 - fall!.back; p.y = y + fall!.down; p.vx = 0; p.vy = 0.6; p.max = p.life = 700; p.size = 0.075; p.color = pal.drop;
        break;
      }
    }

    // the power-ups he carries while the run lasts: a ring each, emptying as the time goes
    let ring = R * 1.45;
    for (const p of ['shield', 'magnet', 'slow', 'double'] as const) {
      if (!live || !powerOn(s, p)) continue;
      const left = powerLeft(s, p);
      ctx.lineWidth = Math.max(2.5, cell * 0.07);
      ctx.lineCap = 'round';
      ctx.strokeStyle = pal.power[p];
      ctx.globalAlpha = p === 'shield' ? 0.95 : 0.8;
      // the whole ring faintly, so what is left reads as a share of it; it comes and goes softly as it runs out
      const on = ctx.globalAlpha * (left < 0.2 && !still ? 0.65 + 0.35 * Math.cos(now / 95) : 1);
      ctx.globalAlpha = 0.2;
      ctx.beginPath(); ctx.arc(0, R * 0.1, ring, 0, TAU); ctx.stroke();
      ctx.globalAlpha = on;
      ctx.beginPath(); ctx.arc(0, R * 0.1, ring, -Math.PI / 2, -Math.PI / 2 + TAU * left); ctx.stroke();
      if (p === 'shield') { ctx.globalAlpha = 0.14; ctx.fillStyle = pal.power.shield; ctx.beginPath(); ctx.arc(0, R * 0.1, ring, 0, TAU); ctx.fill(); }
      ring += cell * 0.11;
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    if (!crashed) return;
    // his beanie on its own way up and down again
    if (look.bare) {
      ctx.save();
      ctx.translate(px + R * HAT.x, py + R * HAT.y - fall!.hat * cell); ctx.rotate(HAT.lean + fall!.hatTurn);
      drawBeanie(ctx, R, pal, 0);
      ctx.restore();
    }
    // three stars go round over his head once he sits
    if (fall && !fall.landed) return;
    ctx.fillStyle = pal.gold; ctx.strokeStyle = pal.goldShade; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1, cell * 0.035);
    for (let k = 0; k < 3; k++) {
      const a = (still ? 0.6 : now / 300) + (k * TAU) / 3;
      ctx.beginPath(); starPath(ctx, px + Math.cos(a) * R * 1.05, py - R * 1.25 + Math.sin(a) * R * 0.3, cell * 0.12, still ? 0 : now / 700); ctx.stroke(); ctx.fill();
    }
  }
}
