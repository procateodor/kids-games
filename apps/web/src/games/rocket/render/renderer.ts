import { BLACK, mixRGB, parseColor, rgb } from '../../kit/palette';
import { clamp, clamp01, easeOutBack, easeOutCubic, noise, TAU } from '../../kit/canvas';
import { NO_BLEED, mix, type Bleed, type Pose } from '../../kit/run';
import { CollectEffects, CollectibleSprites, bob, collectiblePalette, drawGatherable, drawRingHalf, sway, tone, type Tone } from '../../kit/collectibles';
import type { Ghost, Half } from '../../kit/duel';
import { inPlace, placeOf, type Place } from '../../kit/place';
import { BURR_R, LANTERN, RING_R, ROCKET_R, ROUND, START_X, STEP_MS, WORLD_H, burrY, guideY, powerLeft, powerOn } from '../engine/game';
import type { Burr, GameConfig, GameState, Item, Pad, Ring, RocketEvent } from '../engine/types';
import type { Palette } from './palette';
import { drawBurr, drawOtherRocket, drawRocket, drawRocks, type RockBox, type RocketLook } from './actors';
import { drawBloom, drawFalling, drawLantern, drawLight, lanternSign } from './lantern';
import { drawFarTrees, drawGround, drawStars, drawSun, type Seen } from './sky';
import { Swarm } from './swarm';
import { drawPhew } from '../../kit/phew';
import { drawVillage, type Watch } from './village';
import { Trail } from '../../kit/trail';
import type { FirstKeys } from '../../kit/firstKeys';
import { Milestones, drawFlag } from '../../kit/milestone';

/**
 * The Rocket's picture (Canvas 2D), flat as the cast and the icons are: plain shapes in the theme's colours, no
 * outlines, no shading. The sky is as tall as the board allows and the course runs to the right; whatever height is
 * left under it is grass, so the same sky suits a wide board and a tall phone (where the grass is where the thumbs
 * rest). On a board much wider than tall (a phone on its side) the whole sky would make the rocket a speck, so the
 * cells stay large and the picture follows the rocket up and down instead. The simulation steps 60 times a second; each frame is drawn a part of a step back along every speed
 * (`alpha`), so the flight glides at the display's own rate. Behind the play each unit has its place (kit/place.ts): the
 * meadow, the cave, the sky among the clouds; the rocks and everything that is played with look the same in all three.
 */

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
/** The rocket's outermost points as `drawRocket` draws it, right of its axis and down it, in cells: base, pod, shoulder, nose and ear. */
const OUTLINE = [[0, 0.48], [0.455, 0.45], [0.47, 0.12], [0.27, -0.13], [0, -0.55], [0.19, -0.89]] as const;
/** How far below its middle the rocket reaches when it leans by `tilt`; upright, that is its foot. */
const reachDown = (tilt: number) => OUTLINE.reduce((most, [x, y]) => Math.max(most, y * Math.cos(tilt) + x * Math.abs(Math.sin(tilt))), 0);
const FOOT = 0.48;

/**
 * The other child's rocket once it is out of sight (the two fly each their own way, and soon part): at the edge they are
 * past, at their height, this much smaller and leaning as they do; with room for the bar above and the keys below, in px.
 */
const EDGE = { size: 0.62, top: 96, bottom: 108, mark: 15 } as const;

/** A spark or a puff, in cells (it stays where it was made while the camera moves on). */
interface Particle { on: boolean; paper: boolean; x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; drag: number }
/** A number behind the rocket: its height is where it was made; along the course it keeps its place from the rocket. */
interface Popup { on: boolean; y: number; value: number; text: string; color: string; born: number; big: boolean }

export class RocketRenderer {
  /** Where the things were at the step before (kit/trail.ts, D-175), and how far between the two steps this frame is. */
  private readonly trail = new Trail();
  private share = 1;
  reducedMotion = false;
  /** Where two play at once: this child's own colour, as the band round the rocket (the two are alike). */
  ink: Half['ink'] | null = null;
  /** One cell in CSS pixels. */
  cell = 40;
  private readonly ctx: CanvasRenderingContext2D;
  /** The theme's palette, the place this run is drawn in, and the palette as it is there. */
  private theme: Palette;
  private place: Place = 1;
  /** How far a long run has come (kit/milestone.ts). */
  readonly marks = new Milestones(100);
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
  private readonly particles: Particle[] = Array.from({ length: MAX_PARTICLES }, () => ({ on: false, paper: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 1, color: '', drag: 0.02 }));
  private readonly popups: Popup[] = Array.from({ length: MAX_POPUPS }, () => ({ on: false, y: 0, value: 0, text: '', color: '', born: 0, big: false }));
  /** The numbers' font at their base size (made only when the size or the font changes, not every frame). */
  private popFont = '';
  private popSize = 0;
  private shake = 0;
  private lastNow = 0;
  private hurtAt = -1e9;
  /** When the rocket met the burr, was knocked and landed, and how hard the last knock was (0 to 1). */
  private crashAt = -1e9;
  private bumpAt = -1e9;
  private bumpBy = 0;
  private smokeAt = 0;
  /** When each ring was flown through: it swells once. */
  private ringAt = -1e9;
  private readonly look: RocketLook = { left: false, right: false, flick: 1, lean: 0, mood: 'calm', blink: 0, lx: 0 };
  private readonly boxes: RockBox[] = Array.from({ length: 32 }, () => ({ id: 0, x: 0, y: 0, w: 0, h: 0, root: 'none' as const }));
  private readonly seen: Seen = { x0: 0, x1: 0, y0: 0, y1: 0, cell: 1, cam: 0, now: 0, still: false };
  private readonly watch: Watch = { x: 0, y: 0, down: 0, joy: 0, gasp: false, won: false };
  /** The caught fireflies, flying along. */
  private readonly swarm = new Swarm();
  /** A near miss: a small sign beside the rocket and a soft sound (`onNear`), worth nothing. The burr the rocket is beside, how close it came and from where. */
  onNear: (() => void) | null = null;
  private nearAt = -1e9;
  private nearFrom = 0;
  private closeTo = -1;
  private closest = 9;
  private closeFrom = 0;
  private puffAt = 0;
  private seed = 1;
  /** The course's place at the canvas's left edge at this frame, and the furthest the rocket has been seen. */
  private cam = 0;
  /** Where the rocket was drawn last (cells). */
  private rocketX = 0;
  private rocketY = 0;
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
    this.marks.begin(cfg.mode === 'endless');
    this.pal = inPlace(this.theme, this.place);
    for (const p of this.particles) p.on = false;
    for (const p of this.popups) p.on = false;
    this.pops.clear();
    this.swarm.begin();
    this.shake = 0;
    this.crashAt = this.bumpAt = this.hurtAt = this.ringAt = this.nearAt = -1e9;
    this.closeTo = -1;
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

  private spawn(x: number, y: number, vx: number, vy: number, life: number, size: number, color: string, drag = 0.02, paper = false) {
    for (const p of this.particles) {
      if (p.on) continue;
      p.on = true; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.max = p.life = life; p.size = size; p.color = color; p.drag = drag; p.paper = paper;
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
  /** Coloured paper thrown up from the pad: it turns as it falls. */
  private confetti(x: number, y: number) {
    const { pal } = this;
    for (let i = 0; i < (this.reducedMotion ? 7 : 26); i++) {
      const a = -Math.PI * (0.2 + this.rand() * 0.6);
      const v = 4.5 + this.rand() * 5.5;
      this.spawn(x, y, Math.cos(a) * v, Math.sin(a) * v, 1100 + this.rand() * 900, 0.1 + this.rand() * 0.06, [pal.flag, pal.firefly, pal.power.shield, pal.ringDone, pal.burr][i % 5]!, 0.16, true);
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
          this.swarm.join(e.x, e.y, now);
          this.popup(s.y, e.points, e.multiplier > 1 ? pal.goldShade : pal.text, now, e.multiplier > 2);
          break;
        case 'bloom':
          this.burst(e.x, e.y, pal.firefly, 8, 2.6, 0.08);
          this.popup(s.y, e.points, e.multiplier > 1 ? pal.goldShade : pal.text, now, e.multiplier > 2);
          break;
        case 'star':
          this.burst(e.x, e.y, pal.firefly, 12, 3.4, 0.1);
          this.popup(s.y, e.points, pal.goldShade, now, true);
          break;
        case 'ring':
          this.ringAt = now;
          this.burst(e.x, e.y, pal.ring, 14, 4, 0.1);
          this.popup(s.y, e.points, pal.goldShade, now, true);
          break;
        case 'power':
          this.burst(e.x, e.y, pal.power[e.power], 14, 3.6, 0.11);
          break;
        case 'bump':
          this.bumpAt = now; this.bumpBy = clamp01(e.speed / 6);
          if (!this.reducedMotion) this.shake = Math.max(this.shake, cell * Math.min(0.2, 0.05 * e.speed));
          this.burst(e.x, e.y, pal.rockSpot, 8, 2.6, 0.1);
          break;
        case 'shieldBreak':
          this.hurtAt = now;
          this.swarm.scare(now);
          if (!this.reducedMotion) this.shake = Math.max(this.shake, cell * 0.2);
          this.burst(e.x, e.y, pal.power.shield, 18, 5, 0.12);
          this.burst(e.x, e.y, pal.burr, 10, 4, 0.1);
          break;
        case 'crash':
          this.crashAt = now;
          this.swarm.scare(now);
          this.swarm.gather(false, s.x, s.y, 0, now);
          if (!this.reducedMotion) this.shake = Math.max(this.shake, cell * 0.34);
          this.burst(e.x, e.y, pal.burr, 20, 5.5, 0.13, true);
          this.burst(e.x, e.y, rgb(pal.danger), 12, 4.5, 0.11, true);
          break;
        case 'land':
          this.popup(s.y, e.points, pal.goldShade, now, true);
          break;
        case 'win':
          this.swarm.gather(true, s.x, s.y, this.camY - SKY_MARGIN, now);
          this.confetti(s.x - 1.1, s.y + 0.3); this.confetti(s.x + 1.1, s.y + 0.3);
          break;
        default:
      }
    }
  }

  /** Draws the state as it was `1 − alpha` of a step ago. `now` is wall-clock ms. */
  draw(s: GameState, alpha: number, now: number, prev?: Pose, other?: Ghost | null) {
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
    const tilt = prev ? mix(prev.a, s.tilt, share) : s.tilt;
    // (on the grass it lies on what is lowest of it, a pod, its side or its ears, not with that part in the ground)
    const ry = Math.min(prev ? mix(prev.y, s.y, share) : s.y, WORLD_H - ROCKET_R - (reachDown(tilt) - FOOT));
    this.rocketX = rx; this.rocketY = ry;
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
    const see = this.seen;
    see.x0 = this.x0; see.x1 = this.x1; see.y0 = this.y0; see.y1 = this.y1; see.cell = cell; see.cam = this.cam; see.now = now; see.still = this.reducedMotion;
    if (this.place === 2) this.drawCave(ground);
    else this.drawFar(ground);
    for (const w of s.winds) this.drawWind(w.x0, w.x1, w.ay, ground, now);

    // the rocks that are seen (one from the roof hangs from the screen's top, under the bar, when it is drawn full screen)
    let n = 0;
    for (const k of s.rocks) {
      const x = this.sx(k.x0);
      const w = (k.x1 - k.x0) * cell;
      if (x > this.x1 + cell || x + w < this.x0 - cell || n >= this.boxes.length) continue;
      const b = this.boxes[n++]!;
      b.id = k.id; b.x = x; b.w = w; b.root = k.rooted;
      b.y = k.rooted === 'roof' ? this.y0 - cell : this.sy(k.y0);
      b.h = (k.rooted === 'floor' ? this.sy(k.y1) + cell * 0.5 : this.sy(k.y1)) - b.y;
    }
    drawRocks(ctx, cell, pal, this.boxes, n, ROUND, () => { if (s.pad) this.padBody(s.pad); });

    // the grass over the rocks' feet, then what stands on it
    this.drawGrass(ground);
    const { watch } = this;
    watch.x = rx; watch.y = ry; watch.down = this.camY; watch.won = s.status === 'won';
    watch.joy = clamp01(1 - (now - this.ringAt) / 1100);
    watch.gasp = s.status === 'lost' || now - this.hurtAt < 900;
    drawVillage(ctx, pal, see, this.place, ground, watch);
    this.drawMark(ground, now);
    this.drawLaunch(ground);
    if (s.pad) this.drawPad(s.pad, now);
    if (other) this.drawOther(other, rx, ry);
    this.swarm.step(rx, ry, WORLD_H - 0.25, dt);
    this.swarm.draw(ctx, pal, cell, this.cam, this.top, now, this.reducedMotion);

    // rings (their far halves), what floats, the burrs, the rocket, then the rings' near halves over it
    for (const ring of s.rings) this.drawRing(ring, false);
    this.trail.note(s.tick, s.items);
    if (live && powerOn(s, 'lantern')) {
      const left = powerLeft(s, 'lantern');
      ctx.save();
      ctx.translate(this.sx(rx), this.sy(ry));
      drawLight(ctx, pal, LANTERN.reach * cell, this.reducedMotion ? 1 : clamp01((s.timeMs - s.powerFrom.lantern) / 300) * (1 + Math.sin(now / 330) * 0.02), left < 0.15 ? 0.4 + left * 4 : 1);
      ctx.restore();
    }
    for (const b of s.blooms) {
      const x = this.sx(b.x);
      if (x < this.x0 - cell || x > this.x1 + cell) continue;
      const still = this.reducedMotion;
      const up = still ? 1 : clamp01((s.timeMs - b.bornMs) / 350);
      ctx.save();
      ctx.translate(x, this.sy(b.y) + bob(now, b.id, still) * cell * 0.04);
      ctx.rotate(sway(now, b.id, still));
      drawBloom(ctx, pal, BURR_R * cell * (b.openMs ? 1 : 0.95 * easeOutBack(up)), b.openMs ? (still ? 1 : Math.max(0.06, easeOutBack(clamp01((s.timeMs - b.openMs) / 380)))) : 0, b.id);
      ctx.restore();
    }
    for (const it of s.items) this.drawItem(it, now);
    for (const b of s.burrs) this.drawBurr(b, burrY(b, s.timeMs - back * 1000), rx, ry, now, s.crashId === b.id && s.status === 'lost');
    this.drawRocket(s, rx, ry, tilt, now, dt);
    if (live) this.brush(s, rx, ry, now);
    const near = (now - this.nearAt) / 700;
    if (near >= 0 && near < 1) {
      ctx.save();
      ctx.translate(this.sx(rx), this.sy(ry));
      drawPhew(ctx, this.nearFrom, ROCKET_R * cell * 1.35, cell * 0.46, near, this.reducedMotion, -1, pal.burrSpike, pal.drop, pal.white);
      ctx.restore();
    }
    for (const ring of s.rings) this.drawRing(ring, true);

    // sparks and puffs
    for (const p of this.particles) {
      if (!p.on) continue;
      p.life -= dt * 1000;
      if (p.life <= 0) { p.on = false; continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      const keep = Math.pow(p.drag, dt);
      p.vx *= keep; p.vy *= keep;
      if (p.paper) p.vy += 6 * dt;
      const k = p.life / p.max;
      ctx.globalAlpha = Math.min(1, k * 1.6);
      ctx.fillStyle = p.color;
      if (p.paper) {
        // a slip of paper seen now flat, now on its edge
        const w = p.size * cell * 1.5; const h = w * Math.abs(Math.sin(p.life / 110 + p.max));
        ctx.save(); ctx.translate(this.sx(p.x), this.sy(p.y)); ctx.rotate(p.life / 260 + p.max); ctx.fillRect(-w / 2, -h / 2, w, Math.max(1, h)); ctx.restore();
        continue;
      }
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

  /** Keeps how close the rocket came to the burr it is beside; once it is away from it again, a close one is a near miss (the rules know nothing of it). */
  private brush(s: GameState, x: number, y: number, now: number) {
    let beside = false;
    for (const b of s.burrs) {
      const dx = b.x - x; const dy = burrY(b, s.timeMs) - y;
      const room = Math.hypot(dx, dy) - ROCKET_R - BURR_R;
      if (room > 0.7) continue;
      beside = true;
      if (this.closeTo !== b.id) { this.closeTo = b.id; this.closest = 9; }
      if (room < this.closest) { this.closest = room; this.closeFrom = Math.atan2(dy, dx); }
      break;
    }
    if (beside || this.closeTo < 0) return;
    this.closeTo = -1;
    if (this.closest > 0.22 || now - this.nearAt < 1500 || now - this.hurtAt < 900) return;
    this.nearAt = now; this.nearFrom = this.closeFrom;
    this.onNear?.();
  }

  /** How far a long run has come: a flag on the ground, and the number painted there, under all that is met. */
  private drawMark(ground: number, now: number) {
    const { ctx, cell, marks } = this;
    const from = this.cam - START_X;
    const n = marks.seen(from + this.x0 / cell - 1, from + this.x1 / cell + 1);
    if (!n) return;
    const at = START_X + n * marks.every;
    const x = this.sx(at);
    const y = ground;
    marks.write(ctx, n, x, y + cell * 0.45, cell * 0.5, this.font, '#fff', 0.85);
    drawFlag(ctx, n, x, y, cell * 1.5, now, this.reducedMotion);
  }

  /** The record falls in the middle of a run (kit/run.ts `recordFalls`): a burst of gold about the rocket. */
  record(_now: number): void { this.burst(this.rocketX, this.rocketY, this.pal.firefly, 28, 6, 0.14, true); }

  /** The first key (kit/firstKeys.ts): both thrusters, while the rocket lies under the way through; drawn on the meadow, where nothing is met. */
  first(keys: FirstKeys, s: GameState, now: number) {
    if (!keys.on) return;
    const low = s.status === 'playing' && s.y > guideY(s, s.x + 3) + 0.3;
    const size = clamp(this.cell * 0.9, 44, 64);
    const touch = keys.by === 'touch';
    keys.draw(this.ctx, low ? 'both' : null, touch ? this.cssW / 2 : Math.max(size * 0.6, this.sx(s.x) - this.cell * 0.9 - size * 0.6), Math.min(this.sy(WORLD_H) + size * 0.9, this.y1 - size * 0.7), size, now, this.reducedMotion, this.cssW * 0.34);
  }

  /** Far away: the sun (the moon at night), clouds that drift by slowly, and hills behind the grass (peaks behind the clouds, up there). */
  private drawFar(ground: number) {
    const { ctx, pal, cell } = this;
    const high = this.place === 3;
    this.drawDusk();
    if (pal.dark) drawStars(ctx, pal, this.seen, ground);
    // (among the clouds it is low and large, coming up out of them)
    drawSun(ctx, pal, this.cssW - cell * (high ? 3.4 : 2.2), high ? ground - cell * 1.9 : this.top + cell * 1.7, cell * (high ? 1.3 : 0.8));

    // clouds: three rounds on a flat base over their shaded undersides, a third of the camera's pace and a little wind
    const slow = this.cam * 0.3 + (this.reducedMotion ? 0 : this.seen.now / 15000);
    const every = 8.5;
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass ? pal.cloud : pal.cloudShade;
      const dy = pass ? 0 : cell * 0.1;
      ctx.beginPath();
      for (let k = Math.floor((slow + this.x0 / cell) / every) - 1; ; k++) {
        const x = (k * every + noise(k * 3 + 1) * 5 - slow) * cell;
        if (x > this.x1 + cell * 3) break;
        const y = this.top + (0.9 + noise(k * 3 + 2) * 3.4) * cell + dy;
        const u = cell * (0.42 + noise(k * 3 + 3) * 0.3);
        ctx.moveTo(x + u, y); ctx.arc(x, y, u, 0, TAU);
        ctx.moveTo(x + u * 2.4, y - u * 0.35); ctx.arc(x + u * 1.15, y - u * 0.35, u * 1.25, 0, TAU);
        ctx.moveTo(x + u * 3.4, y); ctx.arc(x + u * 2.4, y, u, 0, TAU);
        ctx.rect(x, y, u * 2.4, u);
      }
      ctx.fill();
    }

    if (high) {
      this.drawPeaks(ground);
      this.rounds(pal.hill, ground, 0.55, 1.7, 0.9, 0.7);
    } else {
      this.rounds(pal.far, ground, 0.35, 6.5, 2.8, 2.4);
      // trees along the nearer hills' feet, behind and before them
      drawFarTrees(ctx, pal, this.seen, 0.45, () => ground - cell * 0.5);
      this.rounds(pal.hill, ground, 0.55, 5.5, 1.3, 1.2);
    }
  }

  /** A sky that changes on the way down: thin flat bands, which cost far less than a gradient the size of the screen. */
  private drawDusk() {
    const { ctx, pal } = this;
    const n = pal.dusk.length;
    const past = this.slack;
    const each = Math.ceil(Math.min(this.cssH, TALL * this.cell) / (n || 1));
    for (let i = 1; i < n; i++) {
      ctx.fillStyle = pal.dusk[i]!;
      // (the last goes on to the screen's foot)
      ctx.fillRect(this.x0 - past, i * each, this.x1 - this.x0 + past * 2, i < n - 1 ? each + 1 : this.y1 + past - i * each);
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
    // thin streaks that run faster than the arrows, near the current's sides
    ctx.save();
    ctx.globalAlpha *= 0.55;
    ctx.lineWidth = Math.max(1.5, cell * 0.055);
    ctx.beginPath();
    const tall = ground - this.y0;
    const run = this.reducedMotion ? 0 : (now / 1000) * 5.5 * cell * dir;
    for (let i = 0; i < 6; i++) {
      const x = left + (right - left) * (0.06 + 0.88 * noise(i * 5 + Math.round(x0 * 10)));
      const long = cell * (0.7 + noise(i * 5 + 1) * 0.9);
      const y = this.y0 + ((((noise(i * 5 + 2) * tall + run) % tall) + tall) % tall);
      ctx.moveTo(x, y); ctx.lineTo(x, clamp(y - long * dir, this.y0, ground));
    }
    ctx.stroke();
    ctx.restore();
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
    const { ctx, pal, cell, place } = this;
    const m = this.slack;
    if (place !== 3) { drawGround(ctx, pal, this.seen, place, ground, m); return; }
    // no grass up there: banks of cloud, each a little in front of the one before (rows at set depths under the first,
    // so none moves as the picture follows the rocket up and down, D-158)
    ctx.fillStyle = pal.grass;
    ctx.fillRect(this.x0 - m, ground, this.x1 - this.x0 + m * 2, this.y1 + m - ground);
    const deep = cell * 1.4;
    const rows = Math.max(1, Math.ceil((this.y1 - ground) / deep));
    for (let row = 0; row < rows; row++) {
      this.rounds(row % 2 ? pal.tuft : pal.grass, ground + deep * row + cell * 0.12, 1, 1.1, 0.7, 0.4);
      // curls in the cloud
      ctx.strokeStyle = row % 2 ? pal.grass : pal.tuft;
      ctx.lineWidth = Math.max(2, cell * 0.075);
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let k = Math.floor((this.cam + this.x0 / cell) / 3.1) - 1; ; k++) {
        const x = this.sx(k * 3.1 + noise(k * 23 + row * 41) * 2);
        if (x > this.x1 + cell) break;
        if (noise(k * 23 + row * 41 + 1) < 0.3) continue;
        const u = cell * (0.17 + noise(k * 23 + row * 41 + 2) * 0.1);
        const y = ground + deep * row + cell * (0.42 + noise(k * 23 + row * 41 + 3) * 0.2);
        ctx.moveTo(x - u * 2.6, y + u); ctx.lineTo(x, y + u); ctx.arc(x, y, u, Math.PI / 2, -Math.PI * 0.85, true);
      }
      ctx.stroke();
    }
  }

  /** The slab the rocket starts from. */
  private drawLaunch(ground: number) {
    const { ctx, pal, cell } = this;
    const x = this.sx(START_X);
    if (x < this.x0 - cell * 2) return;
    ctx.fillStyle = pal.rock;
    ctx.beginPath(); ctx.roundRect(x - cell * 1.1, ground - cell * 0.03, cell * 2.2, cell * 0.24, cell * 0.1); ctx.fill();
    ctx.fillStyle = pal.rockLight;
    ctx.beginPath(); ctx.roundRect(x - cell * 1.02, ground, cell * 2.04, cell * 0.06, cell * 0.03); ctx.fill();
    // yellow and dark marks along it, and two lamps at its ends
    ctx.fillStyle = pal.firefly;
    ctx.beginPath();
    for (let i = 0; i < 7; i++) { const px = x + (i - 3) * cell * 0.28; ctx.moveTo(px - cell * 0.02, ground + cell * 0.18); ctx.lineTo(px + cell * 0.05, ground + cell * 0.09); ctx.lineTo(px + cell * 0.15, ground + cell * 0.09); ctx.lineTo(px + cell * 0.08, ground + cell * 0.18); ctx.closePath(); }
    ctx.fill();
    this.lamps(x, cell * 0.98, ground - cell * 0.03);
  }

  /** A lamp to each side of a platform, on a short post, its light coming and going slowly. */
  private lamps(x: number, reach: number, y: number) {
    const { ctx, pal, cell } = this;
    const { now, still } = this.seen;
    for (let side = -1; side <= 1; side += 2) {
      const lx = x + side * reach; const ly = y - cell * 0.24;
      ctx.fillStyle = pal.rockCrack;
      ctx.beginPath(); ctx.roundRect(lx - cell * 0.03, ly, cell * 0.06, cell * 0.26, cell * 0.02); ctx.fill();
      ctx.fillStyle = pal.firefly;
      ctx.globalAlpha = still ? 0.25 : 0.22 + 0.16 * Math.sin(now / 420 + side);
      ctx.beginPath(); ctx.arc(lx, ly, cell * 0.2, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(lx, ly, cell * 0.085, 0, TAU); ctx.fill();
    }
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
    // light along the deck's edge, struts under it, a lamp at its left end
    ctx.fillStyle = pal.flag;
    ctx.beginPath(); ctx.roundRect(x, y + h - cell * 0.02, w, cell * 0.08, cell * 0.04); ctx.fill();
    ctx.strokeStyle = pal.rockShade; ctx.lineWidth = cell * 0.09; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + cell * 0.12, y + h + cell * 0.1); ctx.lineTo(x + cell * 0.32, y + h + cell * 0.42); ctx.moveTo(x + w - cell * 0.12, y + h + cell * 0.1); ctx.lineTo(x + w - cell * 0.32, y + h + cell * 0.42); ctx.stroke();
    this.lamps(x + w / 2, w / 2 - cell * 0.12, y);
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
    // flown through just now: it swells once and settles
    const age = (this.seen.now - this.ringAt) / 420;
    const k = ring.state > 0 && age < 1 && !this.reducedMotion ? 1 + 0.16 * Math.sin(age * Math.PI) : 1;
    const t = ring.state > 0 ? this.rings.done : ring.state < 0 ? this.rings.missed : this.rings.open;
    drawRingHalf(ctx, x, this.sy(ring.y), cell * 0.34 * k, cell * RING_R * k, near, t, Math.max(3, cell * 0.17));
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
      this.sprites.drawToken(ctx, 0, 0, cell * (it.power === 'lantern' ? 0.4 : 0.36), it.power === 'lantern' ? lanternSign : it.power!, pal.power[it.power!], pal.white);
    } else if (it.kind === 'star') {
      drawFalling(ctx, pal, cell * 0.34, still ? 0 : now / 700 + it.id);
    } else {
      ctx.rotate(sway(now, it.id, still));
      drawGatherable(ctx, this.sprites, 'firefly', 'plain', 0, 0, cell * 0.26, now, it.id, still);
    }
    ctx.restore();
  }

  /** A thistle burr, where it is now; its eyes follow the rocket, and it leans towards it when it is near. */
  private drawBurr(b: Burr, by: number, rx: number, ry: number, now: number, pleased: boolean) {
    const { ctx, pal, cell } = this;
    const x = this.sx(b.x);
    if (x < this.x0 - cell || x > this.x1 + cell) return;
    const still = this.reducedMotion;
    const dx = rx - b.x;
    const dy = ry - by;
    const d = Math.hypot(dx, dy) || 1;
    ctx.save();
    ctx.translate(x, this.sy(by));
    if (!still && pleased) ctx.translate(0, -Math.abs(Math.sin(now / 160)) * cell * 0.08);
    drawBurr(ctx, BURR_R * cell, pal, still ? b.id : now / 1600 + b.id, dx / d, dy / d, !still && (now + b.id * 977) % 3300 < 120 ? 1 : 0, pleased);
    ctx.restore();
  }

  /** The other child's rocket, a soft shape under all that is gathered or met, where they are in the same sky; out of sight, small at its edge beside a sign that points to them. */
  private drawOther(g: Ghost, rx: number, ry: number) {
    const { ctx, cell, cssW, cssH } = this;
    const [gx, gy, tilt] = [g.at(0), g.at(1), g.at(2)];
    // (in one place the one would cover the other: there it is drawn a little behind)
    const x = this.sx(gx - 0.55 * clamp01(1.5 - Math.hypot(gx - rx, gy - ry)));
    const y = this.sy(gy);
    const r = cell * 0.98;
    // the lean in steps, each painted once: small ones about upright, where it nearly always is
    const lean = Math.abs(tilt) < 1 ? Math.round(tilt * 10) / 10 : Math.round(tilt * 3) / 3;
    const out = x < -r * 0.3 || x > cssW + r * 0.3 ? Math.sign(x) : 0;
    const off = y < -r * 0.3 || y > cssH + r * 0.3 ? Math.sign(y) : 0;
    const [far, k] = [EDGE.mark * 1.7 + r * EDGE.size * 0.7, out || off ? EDGE.size : 1];
    const px = out ? (out < 0 ? far : cssW - far) : off ? clamp(x, far, cssW - far) : x;
    const py = off ? (off < 0 ? EDGE.top + far : cssH - EDGE.bottom - far) : out ? clamp(y, Math.min(EDGE.top, cssH / 2), Math.max(cssH / 2, cssH - EDGE.bottom)) : y;
    g.figure(ctx, px, py, r, `rocket ${lean}`, (c) => { c.rotate(lean); drawOtherRocket(c, cell); }, k, this.pal.other);
    if (out) g.mark(ctx, out < 0 ? EDGE.mark : cssW - EDGE.mark, py, out < 0 ? Math.PI : 0);
    else if (off) g.mark(ctx, px, py + off * far * 0.8, (off * Math.PI) / 2);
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
    const still = this.reducedMotion;
    const safe = live && s.timeMs < s.safeUntilMs;
    const px = this.sx(rx);
    const py = this.sy(ry);
    if (live && powerOn(s, 'lantern')) { ctx.save(); ctx.translate(px, py); drawLantern(ctx, pal, cell, still ? 0 : clamp(s.vx * 0.12, -0.5, 0.5) + Math.sin(now / 260) * 0.08); ctx.restore(); }
    ctx.save();
    ctx.translate(px, py);
    // (while it cannot be lost after a rescue it is see-through, coming and going softly)
    if (safe) ctx.globalAlpha = still ? 0.7 : 0.72 + 0.28 * Math.cos(now / 90);
    const fallen = s.status === 'lost' && s.cause === 'burr';
    // it tips over where it met the burr
    if (fallen) ctx.rotate(0.55 * (still ? 1 : easeOutCubic(clamp01((now - this.crashAt) / 380))));
    ctx.rotate(tilt);
    const hop = this.marks.hop(now, still);
    ctx.scale(hop, hop);
    // a knock squeezes it, and it springs back
    const since = (now - this.bumpAt) / 380;
    if (since >= 0 && since < 1 && !still) { const give = Math.sin(since * Math.PI * 2.4) * (1 - since) * (0.05 + 0.12 * this.bumpBy); ctx.scale(1 + give, 1 - give); }
    const look = this.look;
    look.left = firing.left; look.right = firing.right;
    look.flick = still ? 1 : 0.86 + 0.16 * Math.sin(now / 38) + 0.08 * Math.sin(now / 13);
    // the ears stream back from the way it flies, and rise when it falls
    look.lean = clamp(-s.vx * 0.17, -0.7, 0.7) + (still ? 0 : Math.sin(now / 210) * 0.05 + (s.status === 'won' ? Math.sin(now / 120) * 0.16 : 0));
    look.mood = s.status === 'won' ? 'glad' : fallen ? 'dizzy' : live && (s.vy > 4.2 || now - this.bumpAt < 420) ? 'wow' : 'calm';
    look.blink = still || now % 3900 > 130 ? 0 : 1;
    look.lx = clamp(s.vx * 0.5, -1, 1);
    drawRocket(ctx, cell, pal, look, this.ink?.face);
    ctx.restore();
    // a thread of smoke, and stars that go round, after a burr
    if (fallen) {
      if (!still && now - this.smokeAt > 170) { this.smokeAt = now; this.spawn(rx + (this.rand() - 0.5) * 0.3, ry - 0.2, (this.rand() - 0.5) * 0.4, -1 - this.rand() * 0.5, 900, 0.1 + this.rand() * 0.08, pal.rockSpot, 0.5); }
      ctx.fillStyle = pal.firefly; ctx.strokeStyle = pal.goldShade; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1, cell * 0.04);
      for (let k = 0; k < 3; k++) {
        const a = (still ? 0 : now / 420) + (k * TAU) / 3;
        ctx.beginPath(); star(ctx, px + Math.cos(a) * cell * 0.62 + cell * 0.2, py - cell * 0.85 + Math.sin(a) * cell * 0.17, cell * 0.15); ctx.stroke(); ctx.fill();
      }
    }

    // what is on: the shield's bubble, the magnet's pull, a glitter of double points; each comes and goes softly as it runs out
    if (live) {
      const ending = (left: number) => (left < 0.2 && !still ? 0.65 + 0.35 * Math.cos(now / 95) : 1);
      ctx.save();
      if (powerOn(s, 'magnet')) {
        ctx.globalAlpha = 0.45 * ending(powerLeft(s, 'magnet'));
        ctx.strokeStyle = pal.power.magnet;
        ctx.lineWidth = Math.max(2, cell * 0.06);
        ctx.setLineDash([cell * 0.18, cell * 0.22]);
        ctx.lineDashOffset = still ? 0 : -now / 30;
        ctx.beginPath(); ctx.arc(px, py, cell * 1.12, 0, TAU); ctx.stroke();
        ctx.setLineDash([]);
      }
      if (powerOn(s, 'shield')) {
        const on = ending(powerLeft(s, 'shield')); const r = cell * 0.86;
        ctx.fillStyle = ctx.strokeStyle = pal.power.shield;
        ctx.globalAlpha = 0.15 * on;
        ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
        ctx.globalAlpha = 0.72 * on;
        ctx.lineWidth = Math.max(2, cell * 0.08);
        ctx.stroke();
        ctx.strokeStyle = pal.white;
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(2, cell * 0.06);
        ctx.beginPath(); ctx.arc(px, py, r * 0.84, Math.PI * 1.12, Math.PI * 1.36); ctx.stroke();
      }
      ctx.restore();
      if (powerOn(s, 'double') && !still && this.rand() < dt * 12) this.spawn(rx - 0.5 + this.rand(), ry - 0.4 + this.rand() * 0.8, -0.5, -0.7 - this.rand(), 420, 0.065, pal.firefly);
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

/** A five-pointed star about (x, y), `r` to its points, on the current path. */
function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k / 10) * TAU; const rr = k % 2 ? r * 0.48 : r;
    if (k) ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}

/** The rings' tones (D-179): each colour the Rocket's palette gives a ring, with a darker edge and a light sheen. */
function ringTones(p: Palette): { open: Tone; done: Tone; missed: Tone } {
  const { orange, green } = p.hue;
  const missed = parseColor(p.ringMissed) ?? p.ink;
  return { open: tone(orange[500], orange[700]), done: tone(green[500], green[700]), missed: tone(missed, mixRGB(missed, BLACK, 0.25)) };
}
