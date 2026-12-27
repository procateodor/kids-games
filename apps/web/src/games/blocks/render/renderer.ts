import { inPlace, placeOf, type Place } from '../../kit/place';
import { NO_BLEED, type Bleed } from '../../kit/run';
import { blinkAt, drawFriend, newFace } from '../../kit/cast';
import { fence, planting, type Keep } from './garden';
import { FULL, N } from '../engine/plot';
import { CAN, shapeAt } from '../engine/shapes';
import { FREE, SUN, WEED, type BlocksEvent, type GameState, type Shape } from '../engine/types';
import { heldOrigin, layoutFor, trayCellFor, type Layout } from './layout';
import type { Palette } from './palette';
import { drawSeed, drawSprout, drawSun, type SunFace } from './sun';

/**
 * The garden's picture (Canvas 2D; D-164), flat as the cast and the icons are: the plot is a bed dug straight into the
 * lawn, a square of earth for every free cell with the grass showing between them, and the tray's places are worn
 * rounds of the lawn (D-178: no slab, card or frame round where the game is played); a planted cell is a small slab in
 * its seedling's colour with a darker lip and a sprout on it; a weed is a dark slab with a tuft. The slabs are drawn once into small pictures of their own (when the board
 * changes size or the theme changes) and stamped from there, so a frame is a few dozen stamps and nothing is built
 * while it is drawn.
 *
 * A frame is drawn only when something has changed (`View.rev`) or while something is still moving (a patch settling, a
 * bed in bloom, a patch gliding back, a patch of the tray hopping once after some quiet seconds): a garden that is being
 * looked at costs next to nothing.
 */

/** What the screen holds beside the engine's state: the patch in hand and where it would go. The play component owns it and raises `rev` whenever it changes it. */
export interface View {
  rev: number;
  /** The tray's place whose patch is in hand, or -1. */
  slot: number;
  /** A number of its own for every taking in hand, so the picture knows a new one from the last. */
  holdId: number;
  /** In hand and carried: drawn at (`px`, `py`), over everything. Otherwise it waits in its place of the tray, marked. */
  carried: boolean;
  px: number;
  py: number;
  /** Carried by a finger: drawn above it. */
  lifted: boolean;
  /** Where it would be planted (its top left cell), or `gx` -1 for nowhere; `fits` is false for a place the keys moved it to where it cannot go. */
  gx: number;
  gy: number;
  fits: boolean;
  /** All the beds that would bloom there (as the engine's `fullBeds`), those it completes itself, and the place where a sunflower would grow (-1: nowhere). */
  lit: number;
  own: number;
  bud: number;
  /** Let go over its place: drawn planted until the next step plants it. */
  planting: boolean;
  /** Show each place's key (1, 2, 3) in its corner. */
  keys: boolean;
}

export const newView = (): View => ({ rev: 1, slot: -1, holdId: 0, carried: false, px: 0, py: 0, lifted: false, gx: -1, gy: 0, fits: false, lit: 0, own: 0, bud: -1, planting: false, keys: false });

const TAU = Math.PI * 2;
const SETTLE_MS = 260;
const BLOOM_MS = 440;
const BLOOM_STAGGER_MS = 24;
const DEAL_MS = 230;
const DEAL_STAGGER_MS = 55;
const GLIDE_MS = 170;
const LIFT_MS = 90;
const POPUP_MS = 950;
const MAX_PETALS = 96;
/** A sunflower whose bed is picked: when it starts, how long it goes round, and then the seeds that fall a place further each time and come up; the next one it reaches starts so long after it. A new one grows where the patch lay. */
export const SUN_WAIT_MS = 170;
export const TURN_MS = 330;
const SOW_MS = 44;
const FALL_MS = 210;
const SPROUT_MS = 230;
export const NEXT_MS = 640;
const GROW_MS = 460;
const NOD_MS = 150;
const CALM_MS = 1150;
/** Of these the last so many the whole of it goes, all together. */
const CALM_GO_MS = 260;
/** It drinks before it turns; and when nothing fits any more there is a moment to see that before one helps by itself. */
const RAIN_MS = 380;
const HELP_MS = 420;
/** The light that runs along a bed as it is picked, the ring round a rescue; at a win the whole garden flowers, and at a loss what is left over shakes its head. */
const RUN_MS = 420;
const RESCUE_MS = 900;
const FLOWER_MS = 420;
const PARTY_MS = 6000;
/** Nobody playing: a patch of the tray hops once; or, for a first garden, it goes to a place where it fits, waits and fades. */
const HOP_MS = 520;
const SHOW_MS = 2600;
const SHOW_GO = 0.42;
const LOSS_MS = 700;
const DEW_MS = 420;
/** What is picked flies to the basket; Ilinca hops for it; the watering can tips for what is planted; now and then a butterfly comes by. */
const FLY_MS = 560;
const BUMP_MS = 300;
const HOP_FOR_MS = 460;
const POUR_MS = 760;
const VISIT_MS = 8200;
const VISIT_EVERY_MS = 21000;
/** Full screen (D-177): the lawn round the garden is laid out on a lattice of this many CSS pixels, from the screen's top left corner. */
const LAWN_CELL = 74;
/** A tuft's three blades: how far each leans and how tall it is, in CSS pixels. */
const TUFT = [[-7, 11], [0, 16], [7, 12]] as const;

/** A whole number scrambled into [0, 1): what grows in a cell of the lawn comes from the cell's own place. */
function noise(n: number): number {
  let h = Math.imul(n | 0, 0x9e3779b1);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const easeOut = (t: number) => 1 - (1 - t) * (1 - t) * (1 - t);
const easeOutBack = (t: number) => { const c = 1.70158; const u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };

interface Bloom { on: boolean; x: number; y: number; cell: number; from: number; gold: boolean }
interface Turning { on: boolean; x: number; y: number; at: number; across: boolean; down: boolean; until: number }
interface Petal { on: boolean; color: string; x: number; y: number; vx: number; vy: number; life: number; max: number; size: number }
interface Popup { on: boolean; x: number; y: number; text: string; born: number; big: boolean }
interface Fly { on: boolean; kind: number; x: number; y: number; from: number }
interface Glide { on: boolean; shape: number; x: number; y: number; scale: number; slot: number; from: number }

export class BlocksRenderer {
  reducedMotion = false;
  layout: Layout = layoutFor(1, 1);
  private readonly ctx: CanvasRenderingContext2D;
  private pal: Palette;
  /** The theme's palette, and the chapter's lawn the run is on: `pal` is the one with the other's grass (D-205). */
  private base: Palette;
  private place: Place = 1;
  private font = 'system-ui, sans-serif';
  private dpr = 1;
  /** The slabs, one small picture each: [kind] for a cell, and the flower of a bed in bloom. */
  private tiles: Array<HTMLCanvasElement | null> = [];
  private flower: HTMLCanvasElement | null = null;
  private golden: HTMLCanvasElement | null = null;
  /** The plot with nothing on it: its cells of earth (the lawn shows between and round them). */
  private ground: HTMLCanvasElement | null = null;
  /** Full screen: the lawn to the screen's edges, drawn once (the whole canvas's size), stamped first in a frame. */
  private lawn: HTMLCanvasElement | null = null;
  /** How far the screen goes past the box (D-177): the lawn is drawn into it, nothing is played there. */
  private bleed: Bleed = NO_BLEED;
  private get bleeds() { const b = this.bleed; return b.top + b.right + b.bottom + b.left > 0; }
  /** The fonts of the keys' numbers and of the points, made when the board is (a frame builds no text). */
  private hintFont = '';
  private pointsFont = '';
  private pointsSize = 16;
  private stale = true;
  private dirty = true;
  private lastRev = -1;
  private lastNow = 0;
  private busyUntil = 0;
  private seed = 7;
  /** When each cell of the plot was planted (ms), for its settling; and the last patch planted, where the bloom starts from. */
  private readonly settled = new Float64Array(N * N).fill(-1e9);
  private lastX = 3.5;
  private lastY = 3.5;
  private readonly blooms: Bloom[] = Array.from({ length: N * N }, () => ({ on: false, x: 0, y: 0, cell: 0, from: 0, gold: false }));
  /** The sunflowers that are turning; when each place of the plot opens and when a seed falls on it, in the pick under way; from which place it came; and when the sunflowers that stand grew. */
  private readonly turning: Turning[] = Array.from({ length: 12 }, () => ({ on: false, x: 0, y: 0, at: 0, across: false, down: false, until: 0 }));
  private readonly opens = new Float64Array(N * N);
  private readonly lands = new Float64Array(N * N).fill(-1e9);
  private readonly thrown = new Int8Array(N * N);
  private readonly grew = new Float64Array(N * N).fill(-1e9);
  /** Where the sunflowers look (in cells): after the patch in hand, a little behind it; and how far they have risen to it. */
  private readonly gaze = { x: 3.5, y: 3.5, up: 0 };
  private readonly sunFace: SunFace = { x: 0, y: 0, mouth: 0, blink: 0, turn: 0 };
  private readonly petals: Petal[] = Array.from({ length: MAX_PETALS }, () => ({ on: false, color: '', x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 1 }));
  private readonly popups: Popup[] = Array.from({ length: 6 }, () => ({ on: false, x: 0, y: 0, text: '', born: 0, big: false }));
  /** The points of the last pick. */
  private pickPop = this.popups[0]!;
  private readonly glides: Glide[] = Array.from({ length: 3 }, () => ({ on: false, shape: 0, x: 0, y: 0, scale: 1, slot: 0, from: 0 }));
  /** When the tray's patches were dealt, by their ids: a patch not seen before grows in. */
  private readonly seen: number[] = [0, 0, 0];
  private readonly dealtAt: number[] = [-1e9, -1e9, -1e9];
  private readonly flies: Fly[] = Array.from({ length: 14 }, () => ({ on: false, kind: 1, x: 0, y: 0, from: 0 }));
  /** Who and what stand round the garden, in the box's pixels (`r` or `u` 0: no room for it): Ilinca at her feet, the basket and the can at their foot; the last two each a picture of their own. */
  private readonly friend = { x: 0, y: 0, u: 0, peeks: false };
  private readonly crate = { x: 0, y: 0, r: 0 };
  private readonly pail = { x: 0, y: 0, r: 0 };
  private crateArt: HTMLCanvasElement | null = null;
  private pailArt: HTMLCanvasElement | null = null;
  private readonly face = newFace();
  private bumpAt = -1e9;
  private cheerAt = -1e9;
  private cheers = 1;
  private pourAt = -1e9;
  private visitAt = 0;
  private holdId = -1;
  private heldAt = 0;
  /** The patch in hand leans after the hand: how far, and where it was. */
  private tilt = 0;
  private handX = 0;
  /** The beds being picked (the engine's bits), where from, since when, and whether the pick is one of a chain or of several. */
  private readonly runs = Array.from({ length: 8 }, () => ({ at: -1e9, rows: 0, cols: 0, x: 3.5, y: 3.5, big: false }));
  /** With motion off: the beds the sunflowers have just sown, shown for a moment. */
  private sownAt = -1e9;
  private sownBeds = 0;
  /** What stood, or was sown, on each place of that pick (-1: nothing of it). */
  private readonly sownCells = new Int8Array(N * N).fill(-1);
  /** When the last place of the pick under way has opened: the feast of a win, or of a bare plot, waits for it. */
  private bloomed = 0;
  /** When the first bed that a sunflower sows is all in flower. */
  private gilded = 0;
  /** When the next pick told begins: later than now where the can still rains, or where one follows another in the same move. */
  private starts = 0;
  private rescueAt = -1e9;
  private rescueSlot = -1;
  private dewAt = -1e9;
  private wonAt = -1e9;
  private lostAt = -1e9;
  /** A garden left bare: flowers open over all of it, from the middle out. */
  private sweptAt = -1e9;
  /** The tray's patch that hops, and the patch shown going to its place (`gx`, `gy` in cells). */
  private readonly hop = { at: -1e9, slot: 0 };
  private readonly shown = { at: -1e9, slot: 0, gx: 0, gy: 0 };

  constructor(private readonly canvas: HTMLCanvasElement, palette: Palette) {
    const ctx = canvas.getContext('2d', { desynchronized: true });
    if (!ctx) throw new Error('Canvas 2D is not available');
    this.ctx = ctx;
    this.pal = this.base = palette;
  }

  setPalette(p: Palette, font?: string) {
    this.base = p;
    this.pal = inPlace(p, this.place);
    if (font) this.font = font;
    this.stale = true;
    this.dirty = true;
  }

  resize(cssW: number, cssH: number, dpr: number, bleed: Bleed = NO_BLEED) {
    const w = Math.max(1, cssW);
    const h = Math.max(1, cssH);
    this.bleed = bleed;
    // the canvas is the whole screen when it bleeds: its store covers it all (the garden is laid out in the box alone)
    const fullW = w + bleed.left + bleed.right;
    const fullH = h + bleed.top + bleed.bottom;
    // flat shapes gain nothing past two device pixels per CSS pixel, and a large screen is capped at about four
    // million pixels (as the other boards, D-133)
    const wanted = Math.min(2, Math.max(0.5, dpr));
    this.dpr = Math.max(0.5, Math.min(wanted, Math.sqrt(4_200_000 / (fullW * fullH))));
    const pw = Math.round(fullW * this.dpr);
    const ph = Math.round(fullH * this.dpr);
    if (this.canvas.width !== pw) this.canvas.width = pw;
    if (this.canvas.height !== ph) this.canvas.height = ph;
    this.layout = layoutFor(w, h);
    this.stale = true;
    this.dirty = true;
  }

  /** A new run: nothing left over from the last one. */
  reset() {
    this.settled.fill(-1e9);
    for (const b of this.blooms) b.on = false;
    for (const t of this.turning) t.on = false;
    this.lands.fill(-1e9);
    this.grew.fill(-1e9);
    this.sownAt = -1e9;
    for (const p of this.petals) p.on = false;
    for (const p of this.popups) p.on = false;
    for (const g of this.glides) g.on = false;
    for (const f of this.flies) f.on = false;
    this.bumpAt = this.cheerAt = this.pourAt = -1e9;
    this.seen.fill(0);
    this.dealtAt.fill(-1e9);
    this.busyUntil = this.bloomed = this.gilded = this.starts = 0;
    for (const q of this.runs) q.at = -1e9;
    this.rescueAt = this.wonAt = this.lostAt = this.sweptAt = this.hop.at = this.shown.at = -1e9;
    this.tilt = 0;
    this.dirty = true;
  }

  private rand() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0;
    return (this.seed >>> 0) / 4294967296;
  }
  private busy(until: number) { if (until > this.busyUntil) this.busyUntil = until; }

  /* ---------- the slabs, drawn once ---------- */

  private sheet(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w * this.dpr));
    c.height = Math.max(1, Math.ceil(h * this.dpr));
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    return [c, ctx];
  }

  private build() {
    this.stale = false;
    const { pal } = this;
    const { cell, slab, plotX, plotY, slots } = this.layout;
    this.hintFont = `800 ${Math.max(11, Math.min(slots[0].w, slots[0].h) * 0.13)}px ${this.font}`;
    this.pointsSize = Math.max(15, cell * 0.5);
    this.pointsFont = `900 ${this.pointsSize}px ${this.font}`;
    const gap = Math.max(1, cell * 0.045);
    const foot = Math.max(2, cell * 0.11);
    const round = cell * 0.22;
    this.tiles = [null];
    for (let kind = 1; kind <= WEED; kind++) {
      const made = this.sheet(cell, cell);
      if (!made) { this.tiles.push(null); continue; }
      const [c, ctx] = made;
      const size = cell - gap * 2;
      ctx.fillStyle = pal.lip[kind]!;
      ctx.beginPath(); ctx.roundRect(gap, gap, size, size, round); ctx.fill();
      ctx.fillStyle = pal.face[kind]!;
      ctx.beginPath(); ctx.roundRect(gap, gap, size, size - foot, round); ctx.fill();
      const cx = cell / 2;
      const cy = gap + (size - foot) / 2;
      const s = cell * 0.2;
      ctx.fillStyle = pal.sprout[kind]!;
      if (kind === WEED) {
        // a weed: five blades from one foot, the outer ones bent over
        ctx.beginPath();
        for (const [lean, tall] of [[-1.3, 0.35], [-0.72, 1.35], [0, 1.95], [0.72, 1.45], [1.3, 0.45]] as const) {
          const fy = cy + s * 0.85;
          ctx.moveTo(cx + (lean * 0.3 - 0.2) * s, fy);
          ctx.quadraticCurveTo(cx + (lean * 0.45 - 0.14) * s, fy - s * tall * 0.85, cx + lean * s, fy - s * tall);
          ctx.quadraticCurveTo(cx + (lean * 0.55 + 0.3) * s, fy - s * tall * 0.55, cx + (lean * 0.3 + 0.24) * s, fy);
          ctx.closePath();
        }
        ctx.fill();
      } else {
        ctx.fillStyle = pal.gloss[kind]!;
        ctx.beginPath(); ctx.roundRect(gap + size * 0.14, gap + size * 0.07, size * 0.34, Math.max(1.5, size * 0.06), size * 0.03); ctx.fill();
        this.plant(ctx, kind, cx, cy + size * 0.02, s * 1.12);
      }
      this.tiles.push(c);
    }
    // the sunflower's own bed of leaves (the flower is drawn over it, render/sun.ts)
    const bed = this.sheet(cell, cell);
    if (bed) {
      const [c, ctx] = bed;
      const size = cell - gap * 2;
      ctx.fillStyle = pal.sunLeaf[1];
      ctx.beginPath(); ctx.roundRect(gap, gap, size, size, round); ctx.fill();
      ctx.fillStyle = pal.sunLeaf[0];
      ctx.beginPath(); ctx.roundRect(gap, gap, size, size - foot, round); ctx.fill();
      this.tiles.push(c);
    } else this.tiles.push(null);
    // the flower a picked cell opens into: five petals round a heart; and the same in gold, for a bed a sunflower sowed
    this.flower = this.daisy(pal.petal, pal.heart, foot);
    this.golden = this.daisy(pal.sunPetal[0], pal.sunDisc[0], foot);

    // the plot with nothing on it: a square of earth for every cell, straight on the lawn (D-178: the slab with its lip
    // that held them read as a card); the planted slabs cover them exactly
    const g = this.sheet(slab.w, slab.h);
    if (g) {
      const [c, ctx] = g;
      ctx.fillStyle = pal.soil;
      ctx.beginPath();
      const ox = plotX - slab.x;
      const oy = plotY - slab.y;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) ctx.roundRect(ox + x * cell + gap, oy + y * cell + gap, cell - gap * 2, cell - gap * 2, round);
      ctx.fill();
      // dug, not laid: its back edge in shade, and a crumb or two of earth
      const deep = cell * 0.08;
      ctx.fillStyle = pal.soilDeep;
      ctx.beginPath();
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const px = ox + x * cell + gap;
        const py = oy + y * cell + gap;
        const w = cell - gap * 2;
        ctx.moveTo(px, py + round); ctx.arcTo(px, py, px + round, py, round); ctx.lineTo(px + w - round, py); ctx.arcTo(px + w, py, px + w, py + round, round);
        ctx.arcTo(px + w, py + deep, px + w - round, py + deep, round); ctx.lineTo(px + round, py + deep); ctx.arcTo(px, py + deep, px, py + round, round);
        ctx.closePath();
        const id = y * N + x;
        for (let k = 0; k < 2; k++) {
          const cx = px + w * (0.22 + noise(id * 3 + k + 11) * 0.56);
          const cy = py + w * (0.34 + noise(id * 5 + k + 23) * 0.48);
          const r = cell * (0.02 + noise(id * 7 + k) * 0.022);
          ctx.moveTo(cx + r, cy); ctx.arc(cx, cy, r, 0, TAU);
        }
      }
      ctx.fill();
      this.ground = c;
    }
    this.settle();
    this.lawn = this.bleeds ? this.paintLawn() : null;
  }

  private daisy(petal: string, heart: string, foot: number): HTMLCanvasElement | null {
    const { cell } = this.layout;
    const made = this.sheet(cell, cell);
    if (!made) return null;
    const [c, ctx] = made;
    const cx = cell / 2;
    const cy = cell / 2 - foot / 2;
    ctx.fillStyle = petal;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * TAU) / 5;
      const px = cx + Math.cos(a) * cell * 0.2;
      const py = cy + Math.sin(a) * cell * 0.2;
      ctx.moveTo(px + cell * 0.15, py);
      ctx.arc(px, py, cell * 0.15, 0, TAU);
    }
    ctx.fill();
    ctx.fillStyle = heart;
    ctx.beginPath(); ctx.arc(cx, cy, cell * 0.12, 0, TAU); ctx.fill();
    return c;
  }

  /** The plant each kind of patch grows, on its slab in the kind's light tone, `s` about half its height: one plant a kind, so they differ by more than colour. */
  private plant(ctx: CanvasRenderingContext2D, kind: number, cx: number, cy: number, s: number) {
    const { pal } = this;
    const light = pal.sprout[kind]!;
    const deep = pal.lip[kind]!;
    const oval = (x: number, y: number, rx: number, ry: number, turn = 0) => {
      ctx.moveTo(cx + x * s + rx * s * Math.cos(turn), cy + y * s + rx * s * Math.sin(turn));
      ctx.ellipse(cx + x * s, cy + y * s, rx * s, ry * s, turn, 0, TAU);
    };
    const stem = (h: number) => { ctx.roundRect(cx - s * 0.12, cy + s * (0.95 - h), s * 0.24, s * h, s * 0.12); };
    ctx.fillStyle = light;
    ctx.beginPath();
    switch (kind) {
      case 1: // a sprout of two leaves
        stem(1.05); oval(-0.62, -0.32, 0.68, 0.36, 0.55); oval(0.62, -0.32, 0.68, 0.36, -0.55);
        ctx.fill();
        break;
      case 2: // three blueberries and a leaf
        oval(-0.45, 0.35, 0.5, 0.5); oval(0.52, 0.4, 0.46, 0.46); oval(0.08, -0.45, 0.48, 0.48); oval(0.82, -0.56, 0.42, 0.2, -0.5);
        ctx.fill();
        ctx.fillStyle = deep;
        ctx.beginPath(); oval(-0.45, 0.3, 0.15, 0.15); oval(0.52, 0.35, 0.14, 0.14); oval(0.08, -0.5, 0.14, 0.14); ctx.fill();
        break;
      case 3: // a carrot, its leaves up
        ctx.moveTo(cx - s * 0.52, cy - s * 0.18); ctx.quadraticCurveTo(cx, cy - s * 0.52, cx + s * 0.52, cy - s * 0.18); ctx.quadraticCurveTo(cx + s * 0.34, cy + s * 0.66, cx, cy + s * 1.05); ctx.quadraticCurveTo(cx - s * 0.34, cy + s * 0.66, cx - s * 0.52, cy - s * 0.18);
        oval(0, -0.72, 0.4, 0.16, Math.PI / 2); oval(-0.36, -0.62, 0.38, 0.14, 0.85); oval(0.36, -0.62, 0.38, 0.14, -0.85);
        ctx.fill();
        ctx.fillStyle = deep;
        ctx.beginPath(); ctx.roundRect(cx - s * 0.4, cy + s * 0.08, s * 0.36, s * 0.1, s * 0.05); ctx.roundRect(cx + s * 0.02, cy + s * 0.36, s * 0.26, s * 0.1, s * 0.05); ctx.fill();
        break;
      case 4: // a tulip
        stem(0.9); oval(-0.42, 0.5, 0.42, 0.15, 0.75); oval(0.42, 0.5, 0.42, 0.15, -0.75);
        ctx.moveTo(cx - s * 0.56, cy - s * 0.95); ctx.lineTo(cx - s * 0.26, cy - s * 0.6); ctx.lineTo(cx, cy - s * 1.02); ctx.lineTo(cx + s * 0.26, cy - s * 0.6); ctx.lineTo(cx + s * 0.56, cy - s * 0.95);
        ctx.quadraticCurveTo(cx + s * 0.72, cy + s * 0.18, cx, cy + s * 0.2); ctx.quadraticCurveTo(cx - s * 0.72, cy + s * 0.18, cx - s * 0.56, cy - s * 0.95);
        ctx.fill();
        break;
      case 5: // an aubergine under its cap
        oval(0.02, 0.42, 0.6, 0.62); oval(-0.02, -0.06, 0.42, 0.5);
        ctx.fill();
        ctx.fillStyle = deep;
        ctx.beginPath(); oval(-0.28, -0.42, 0.34, 0.16, 0.5); oval(0.26, -0.42, 0.34, 0.16, -0.5); ctx.roundRect(cx - s * 0.1, cy - s * 0.98, s * 0.2, s * 0.56, s * 0.1); ctx.fill();
        break;
      case 6: // a cob of maize in its leaves (the sunflower is a plant of its own, D-283)
        oval(0, -0.2, 0.46, 0.86);
        ctx.fill();
        ctx.fillStyle = deep;
        ctx.beginPath();
        for (let r = 0; r < 4; r++) for (let c = -1; c <= 1; c++) if (r || !c) oval(c * 0.26, -0.72 + r * 0.3, 0.09, 0.1);
        ctx.fill();
        ctx.fillStyle = light;
        ctx.beginPath(); oval(-0.4, 0.42, 0.66, 0.25, 1.05); oval(0.4, 0.42, 0.66, 0.25, -1.05); ctx.fill();
        ctx.strokeStyle = pal.face[6]!;
        ctx.lineWidth = s * 0.13;
        ctx.beginPath(); ctx.moveTo(cx - s * 0.62, cy - s * 0.1); ctx.quadraticCurveTo(cx - s * 0.2, cy + s * 0.3, cx, cy + s * 0.98); ctx.quadraticCurveTo(cx + s * 0.2, cy + s * 0.3, cx + s * 0.62, cy - s * 0.1); ctx.stroke();
        break;
      default: // a tomato
        oval(-0.26, 0.2, 0.66, 0.68); oval(0.26, 0.2, 0.66, 0.68);
        ctx.fill();
        ctx.fillStyle = deep;
        ctx.beginPath();
        for (let i = -2; i <= 2; i++) oval(i * 0.2, -0.4 + Math.abs(i) * 0.04, 0.26, 0.1, Math.PI / 2 - i * 0.5);
        ctx.roundRect(cx - s * 0.08, cy - s * 0.88, s * 0.16, s * 0.4, s * 0.08);
        ctx.fill();
    }
  }

  /**
   * The lawn round the garden, full screen (D-177): a ground to every edge with darker patches, tufts and a few muted
   * flowers, each at a fixed place of its own on the screen. Nothing grows on or close to the plot and the tray, so
   * they stay the things that are played; nothing here moves.
   */
  private paintLawn(): HTMLCanvasElement | null {
    const { pal, bleed } = this;
    const l = this.layout;
    const fullW = l.w + bleed.left + bleed.right;
    const fullH = l.h + bleed.top + bleed.bottom;
    const made = this.sheet(fullW, fullH);
    if (!made) return null;
    const [c, g] = made;
    g.fillStyle = pal.lawn;
    g.fillRect(0, 0, fullW, fullH);
    this.edges(g);
    // what to keep clear, in the screen's coordinates: the plot, and the tray, with a little air round both
    const clear = 14;
    const ax = bleed.left;
    const ay = bleed.top;
    const last = l.slots[2];
    const keep = [
      [ax + l.slab.x - clear, ay + l.slab.y - clear, ax + l.slab.x + l.slab.w + clear, ay + l.slab.y + l.slab.h + clear],
      [ax + l.slots[0].x - clear, ay + l.slots[0].y - clear, ax + last.x + last.w + clear, ay + last.y + last.h + clear],
    ] as Keep[];
    const back = ay + l.slab.y;
    if (back > 50) fence(g, pal, this.place, fullW, back - 6, Math.min(46, back * 0.24));
    const { friend, crate, pail } = this;
    if (friend.u) keep.push([ax + friend.x - friend.u * 1.7, ay + friend.y - friend.u * 2.8, ax + friend.x + friend.u * 1.9, ay + friend.y + 6]);
    for (const b of [crate, pail]) if (b.r) keep.push([ax + b.x - b.r * 1.5, ay + b.y - b.r * 1.7, ax + b.x + b.r * 1.5, ay + b.y + b.r * 0.4]);
    planting(g, pal, this.place, fullW, fullH, back, keep);
    const cols = Math.ceil(fullW / LAWN_CELL) + 1;
    const rows = Math.ceil(fullH / LAWN_CELL) + 1;
    for (let r = 0; r < rows; r++) for (let col = 0; col < cols; col++) {
      const id = r * 7919 + col * 104729;
      const what = noise(id);
      if (what >= 0.7) continue;
      const x = (col + 0.2 + noise(id + 1) * 0.6) * LAWN_CELL;
      const y = (r + 0.2 + noise(id + 2) * 0.6) * LAWN_CELL;
      const big = what < 0.24 ? 1.5 * (22 + noise(id + 3) * 18) : 14;
      if (keep.some(([kx0, ky0, kx1, ky1]) => x + big > kx0 && x - big < kx1 && y + big > ky0 && y - big < ky1)) continue;
      if (what < 0.24) {
        // a darker round of grass
        const rr = 22 + noise(id + 3) * 18;
        g.fillStyle = pal.lawnPatch;
        g.beginPath(); g.ellipse(x, y, rr * 1.5, rr * 0.62, 0, 0, TAU); g.fill();
      } else if (what < 0.58) {
        // a tuft: three blades from one foot
        const k = 0.8 + noise(id + 3) * 0.5;
        g.fillStyle = pal.tuft;
        g.beginPath();
        this.tuft(g, x, y, k);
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
    // (the shade that each who stands here casts on the grass)
    g.fillStyle = pal.lawnPatch;
    g.beginPath();
    if (friend.u && !friend.peeks) { g.ellipse(ax + friend.x + friend.u * 0.2, ay + friend.y + friend.u * 0.02, friend.u * 1.5, friend.u * 0.26, 0, 0, TAU); g.closePath(); }
    for (const b of [crate, pail]) if (b.r) { g.moveTo(ax + b.x + b.r * 1.22, ay + b.y); g.ellipse(ax + b.x, ay + b.y + b.r * 0.02, b.r * 1.22, b.r * 0.22, 0, 0, TAU); }
    g.fill();
    return c;
  }

  /**
   * Where Ilinca, the basket and the can stand (full screen only): beside the garden where the screen is wide, on the
   * strip behind it on a phone held upright, and where even that is thin she looks over the garden's back edge.
   */
  private settle() {
    const { friend, crate, pail, bleed } = this;
    const l = this.layout;
    friend.u = crate.r = pail.r = 0;
    friend.peeks = false;
    this.crateArt = this.pailArt = null;
    if (!this.bleeds) return;
    const last = l.slots[2];
    const left = bleed.left + l.slab.x;
    const right = l.w + bleed.right - (last.x + last.w);
    if (!l.under && Math.min(left, right) > 76) {
      pail.x = left * 0.48 - bleed.left; pail.y = l.h - 26; pail.r = Math.min(52, left * 0.3);
      crate.x = l.w + bleed.right - right * 0.48; crate.y = l.h - 26; crate.r = Math.min(56, right * 0.34);
      friend.u = Math.min(44, left * 0.21, (l.h - 26) * 0.13); friend.x = left * 0.46 - bleed.left; friend.y = pail.y - pail.r * 1.35 - friend.u * 0.5;
    } else {
      friend.u = Math.max(17, Math.min(30, l.slab.y * 0.29, l.slab.w * 0.075));
      friend.x = l.slab.x + l.slab.w * 0.8;
      friend.peeks = friend.u * 2.5 > l.slab.y;
      if (friend.peeks) friend.u = Math.max(18, Math.min(30, (l.slab.y + bleed.top) * 0.24));
      friend.y = friend.peeks ? l.slab.y + friend.u * 0.72 : l.slab.y - 5;
      if (!friend.peeks) { crate.x = l.slab.x + l.slab.w * 0.17; crate.y = l.slab.y - 6; crate.r = Math.min(36, friend.u * 1.3); }
    }
    const art = (r: number, paint: (g: CanvasRenderingContext2D) => void) => {
      const made = r ? this.sheet(r * 3, r * 2) : null;
      if (!made) return null;
      paint(made[1]);
      return made[0];
    };
    this.crateArt = art(crate.r, (g) => this.basket(g, crate.r * 1.5, crate.r * 1.8, crate.r));
    this.pailArt = art(pail.r, (g) => { g.translate(pail.r * 3, 0); g.scale(-1, 1); this.can(g, pail.r * 1.5, pail.r * 1.8, pail.r); });
  }

  /** Ilinca, the basket and the can as they are at this moment. She looks at what is in hand, stands on her toes when a bed is about to be done, and hops when it is. */
  private bystanders(s: GameState, view: View, now: number) {
    const { ctx, friend, crate, pail, face } = this;
    const still = this.reducedMotion;
    if (this.pailArt) {
      const t = (now - this.pourAt) / POUR_MS;
      const tip = t > 0 && t < 1 ? Math.sin(Math.min(1, t * 1.25) * Math.PI) : 0;
      ctx.save();
      ctx.translate(pail.x + pail.r * 0.3, pail.y); ctx.rotate(tip * 0.42);
      ctx.drawImage(this.pailArt, -pail.r * 1.8, -pail.r * 1.8, pail.r * 3, pail.r * 2);
      ctx.restore();
      if (tip > 0.35) {
        ctx.fillStyle = this.pal.face[2]!;
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const f = (t * 3.2 + i * 0.2) % 1;
          const dx = pail.x + pail.r * (1.5 + i * 0.05 + f * 0.16);
          const dy = pail.y - pail.r * (0.72 - f * 0.78);
          ctx.moveTo(dx, dy - pail.r * 0.1); ctx.quadraticCurveTo(dx + pail.r * 0.09, dy + pail.r * 0.07, dx, dy + pail.r * 0.07); ctx.quadraticCurveTo(dx - pail.r * 0.09, dy + pail.r * 0.07, dx, dy - pail.r * 0.1);
        }
        ctx.fill();
      }
    }
    if (this.crateArt) {
      const t = (now - this.bumpAt) / BUMP_MS;
      const k = t >= 0 && t < 1 ? Math.sin(t * Math.PI * 2) * (1 - t) * 0.16 : 0;
      const w = crate.r * 3 * (1 + k * 0.6);
      const h = crate.r * 2 * (1 - k);
      ctx.drawImage(this.crateArt, crate.x - w / 2, crate.y - h * 0.9, w, h);
    }
    if (!friend.u) return;
    const { u } = friend;
    const l = this.layout;
    let hop = 0;
    face.mood = 0.4; face.stretch = 1; face.lookX = face.lookY = 0;
    face.blink = still ? 0 : blinkAt(now, 0.7);
    const seeX = view.carried ? view.px : view.slot >= 0 && view.gx >= 0 ? l.plotX + (view.gx + 1) * l.cell : l.plotX + (this.lastX + 0.5) * l.cell;
    const seeY = view.carried ? view.py : view.slot >= 0 && view.gx >= 0 ? l.plotY + (view.gy + 1) * l.cell : l.plotY + (this.lastY + 0.5) * l.cell;
    if (view.slot >= 0 || now - this.pourAt < POUR_MS) {
      const d = Math.max(1, Math.hypot(seeX - friend.x, seeY - friend.y));
      face.lookX = (seeX - friend.x) / d; face.lookY = (seeY - friend.y) / d;
    }
    const cheer = (now - this.cheerAt) / HOP_FOR_MS;
    if (s.status === 'lost') { face.mood = -0.7; face.lookY = 0.8; face.stretch = 0.95; }
    else if ((s.status === 'won' && now >= this.wonAt) || (cheer >= 0 && cheer < this.cheers + 0.6)) {
      face.mood = 1;
      const over = s.status === 'won' && now >= this.wonAt;
      const t = over ? (now - this.wonAt) / 520 : cheer;
      if (!still && (over ? now - this.wonAt < PARTY_MS : t < this.cheers)) { const p = t % 1; hop = Math.sin(p * Math.PI); face.stretch = 1 + 0.13 * Math.sin(p * Math.PI) - 0.12 * Math.max(0, 1 - Math.min(p, 1 - p) * 7); }
    } else if (view.slot >= 0 && view.fits && view.lit) { face.mood = 2; face.stretch = still ? 1 : 1.09; }
    else if (!still && now - this.pourAt < SETTLE_MS) { const t = (now - this.pourAt) / SETTLE_MS; face.stretch = 1 - 0.1 * Math.sin(t * Math.PI); face.mood = 1; }
    if (friend.peeks) { ctx.save(); ctx.beginPath(); ctx.rect(friend.x - u * 3, l.slab.y - u * 6, u * 6, u * 6 + l.cell * 0.06); ctx.clip(); }
    drawFriend(ctx, 'ilinca', friend.x, friend.y - u - hop * u * 0.62, u, face, 0);
    if (friend.peeks) ctx.restore();
  }

  /** Keeps the calm life going: she blinks, and a butterfly crosses the garden's back now and then. Between them nothing is drawn. */
  private ambient(now: number) {
    if (this.reducedMotion || !this.friend.u) return;
    if (blinkAt(now, 0.7) || blinkAt(now - 40, 0.7)) this.busy(now + 20);
    if (!this.visitAt) this.visitAt = now + 6000;
    if (now > this.visitAt + VISIT_MS) this.visitAt = now + VISIT_EVERY_MS - VISIT_MS;
    if (now >= this.visitAt) this.busy(now + 20);
  }

  private butterfly(now: number) {
    const t = (now - this.visitAt) / VISIT_MS;
    if (this.reducedMotion || t <= 0 || t >= 1) return;
    const { ctx, pal, bleed } = this;
    const l = this.layout;
    const w = l.w + bleed.left + bleed.right + 60;
    const x = -bleed.left - 30 + w * (t + Math.sin(t * 19) * 0.016);
    const r = Math.max(6, Math.min(12, l.cell * 0.17));
    const y = l.slab.y - r * 2.6 + Math.sin(t * 27) * r * 1.5 + Math.sin(t * 71) * r * 0.5;
    const open = 0.3 + 0.7 * Math.abs(Math.sin(now / 85));
    ctx.save();
    ctx.translate(x, y); ctx.rotate(0.35 + Math.cos(t * 27) * 0.25);
    ctx.fillStyle = pal.wing;
    ctx.beginPath();
    for (const s of [-1, 1]) { ctx.ellipse(s * r * 0.55 * open, -r * 0.4, r * 0.62 * open, r * 0.66, s * 0.4, 0, TAU); ctx.closePath(); ctx.ellipse(s * r * 0.42 * open, r * 0.42, r * 0.44 * open, r * 0.44, 0, 0, TAU); ctx.closePath(); }
    ctx.fill();
    ctx.fillStyle = pal.pupil;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.14, r * 0.72, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }

  /** What was picked, on its way to the basket (or to her, where there is none). */
  private harvest(now: number) {
    const { ctx, crate, friend } = this;
    const { cell, plotX, plotY } = this.layout;
    const tx = crate.r ? crate.x : friend.x - friend.u * 0.2;
    const ty = crate.r ? crate.y - crate.r * 0.8 : friend.y - friend.u * 0.9;
    for (const f of this.flies) {
      if (!f.on) continue;
      const t = (now - f.from) / FLY_MS;
      if (t < 0) continue;
      if (t >= 1) { f.on = false; this.bumpAt = now; this.busy(now + BUMP_MS); continue; }
      const k = t * t * (1.6 - 0.6 * t);
      const x0 = plotX + (f.x + 0.5) * cell;
      const y0 = plotY + (f.y + 0.5) * cell;
      const size = cell * (0.62 - (crate.r ? 0.26 : 0.42) * k);
      ctx.save();
      ctx.translate(x0 + (tx - x0) * k, y0 + (ty - y0) * k - Math.sin(t * Math.PI) * cell * 1.1);
      ctx.rotate((tx > x0 ? 1 : -1) * k * 2.4);
      if (f.kind === FREE) { if (this.golden) ctx.drawImage(this.golden, -size * 0.65, -size * 0.65, size * 1.3, size * 1.3); } else this.stamp(f.kind, -size / 2, -size / 2, size);
      ctx.restore();
    }
  }

  /** A tuft added to the path: three blades from one foot. */
  private tuft(g: CanvasRenderingContext2D, x: number, y: number, k: number) {
    for (const [lean, tall] of TUFT) {
      g.moveTo(x + (lean * 0.5 - 3) * k, y);
      g.quadraticCurveTo(x + (lean * 0.7 - 2) * k, y - tall * 0.6 * k, x + lean * k, y - tall * k);
      g.quadraticCurveTo(x + (lean * 0.7 + 2.4) * k, y - tall * 0.5 * k, x + (lean * 0.5 + 3) * k, y);
      g.closePath();
    }
  }

  /** The grass growing over the edges of the plot and of the tray's places, so both lie in the lawn: tufts from behind their far edges and along the near ones. */
  private edges(g: CanvasRenderingContext2D) {
    const { pal, bleed } = this;
    const { plotX, plotY, slots, cell } = this.layout;
    const k = Math.max(0.55, Math.min(1.1, cell / 62));
    g.save();
    g.translate(bleed.left, bleed.top);
    g.fillStyle = pal.tuft;
    g.beginPath();
    for (let i = 0; i < N * 2; i++) {
      const along = (i + 0.5 + (noise(i * 13 + 5) - 0.5) * 0.6) * cell * 0.5;
      if (noise(i * 13 + 7) < 0.55) this.tuft(g, plotX + along, plotY + cell * 0.12, k * (0.8 + noise(i + 60) * 0.5));
      if (noise(i * 13 + 9) < 0.4) this.tuft(g, plotX + along, plotY + cell * N + 9 * k, k * (0.5 + noise(i + 90) * 0.3));
      if (noise(i * 13 + 11) < 0.3) this.tuft(g, plotX - 1, plotY + along, k * 0.7);
      if (noise(i * 13 + 15) < 0.3) this.tuft(g, plotX + cell * N + 1, plotY + along, k * 0.7);
    }
    for (let t = 0; t < slots.length; t++) {
      const b = slots[t]!;
      for (let i = 0; i < 14; i++) {
        if (noise(i * 19 + t * 211) < 0.3) continue;
        const a = ((i + (noise(i * 23 + t * 97) - 0.5) * 0.7) / 14) * TAU;
        const up = Math.sin(a);
        // (the place is drawn over the lawn: a tuft on its near side stands wholly below it, or it would be cut in half)
        if (up > 0.1 && up < 0.75) continue;
        const near = up > 0;
        const size = k * (near ? 0.6 : 0.7 + noise(i + t * 41) * 0.45);
        this.tuft(g, b.x + b.w / 2 + Math.cos(a) * (b.w / 2 - 1), b.y + b.h / 2 + (up * b.h) / 2 + (near ? 15 * size : 4 * k), size);
      }
    }
    g.fill();
    g.restore();
  }

  /** A watering can on the grass, `r` about half its width, standing on (x, y). */
  private can(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
    const { pal } = this;
    const face = pal.face[2]!;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = pal.lip[2]!;
    g.lineWidth = r * 0.17;
    g.beginPath(); g.arc(x + r * 0.42, y - r * 0.62, r * 0.48, -Math.PI * 0.55, Math.PI * 0.42); g.stroke();
    g.beginPath(); g.moveTo(x - r * 0.4, y - r * 0.32); g.lineTo(x - r * 0.98, y - r * 1.02); g.stroke();
    g.fillStyle = pal.lip[2]!;
    g.beginPath(); g.roundRect(x - r * 0.6, y - r, r * 1.2, r, r * 0.16); g.fill();
    g.fillStyle = face;
    g.beginPath(); g.roundRect(x - r * 0.6, y - r, r * 1.2, r * 0.9, r * 0.16); g.fill();
    g.fillStyle = pal.gloss[2]!;
    g.beginPath(); g.roundRect(x - r * 0.46, y - r * 0.84, r * 0.5, r * 0.11, r * 0.05); g.fill();
    // its rose, and the flower painted on it
    g.save(); g.translate(x - r * 1.04, y - r * 1.1); g.rotate(-0.87);
    g.beginPath(); g.ellipse(0, 0, r * 0.3, r * 0.13, 0, 0, TAU); g.fill();
    g.restore();
    g.fillStyle = pal.sprout[2]!;
    g.beginPath();
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - Math.PI / 2; const px = x + Math.cos(a) * r * 0.17; const py = y - r * 0.42 + Math.sin(a) * r * 0.17; g.moveTo(px + r * 0.12, py); g.arc(px, py, r * 0.12, 0, TAU); }
    g.fill();
    g.fillStyle = pal.heart;
    g.beginPath(); g.arc(x, y - r * 0.42, r * 0.1, 0, TAU); g.fill();
  }

  /** A basket with what the garden has given, `r` about half its width, standing on (x, y). */
  private basket(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
    const { pal } = this;
    // a tomato, a carrot and an aubergine over the rim
    g.fillStyle = pal.face[1]!;
    g.beginPath(); g.ellipse(x + r * 0.02, y - r * 1.2, r * 0.32, r * 0.13, Math.PI / 2, 0, TAU); g.ellipse(x + r * 0.2, y - r * 1.12, r * 0.3, r * 0.12, -0.9, 0, TAU); g.fill();
    g.fillStyle = pal.face[3]!;
    g.beginPath(); g.ellipse(x + r * 0.04, y - r * 0.76, r * 0.26, r * 0.36, 0, 0, TAU); g.fill();
    g.fillStyle = pal.face[7]!;
    g.beginPath(); g.arc(x - r * 0.46, y - r * 0.8, r * 0.34, 0, TAU); g.fill();
    g.fillStyle = pal.face[5]!;
    g.beginPath(); g.ellipse(x + r * 0.54, y - r * 0.82, r * 0.26, r * 0.4, 0.35, 0, TAU); g.fill();
    g.fillStyle = pal.lip[1]!;
    g.beginPath(); g.ellipse(x - r * 0.46, y - r * 1.1, r * 0.2, r * 0.07, 0, 0, TAU); g.ellipse(x + r * 0.66, y - r * 1.16, r * 0.17, r * 0.08, 0.35, 0, TAU); g.fill();
    const side = (inset: number, from: number) => { g.beginPath(); g.moveTo(x - r + inset, y - r * 0.62 + from); g.lineTo(x + r - inset, y - r * 0.62 + from); g.quadraticCurveTo(x + r * 0.82 - inset, y, x + r * 0.6 - inset, y); g.lineTo(x - r * 0.6 + inset, y); g.quadraticCurveTo(x - r * 0.82 + inset, y, x - r + inset, y - r * 0.62 + from); g.closePath(); g.fill(); };
    g.fillStyle = pal.wicker[1];
    side(0, 0);
    g.strokeStyle = pal.wicker[0];
    g.lineCap = 'round';
    g.lineWidth = r * 0.11;
    g.beginPath();
    for (let row = 0; row < 3; row++) for (let i = -3; i <= 3; i++) { const cx = x + (i + (row % 2 ? 0.5 : 0)) * r * 0.26; if (Math.abs(cx - x) < r * (0.86 - row * 0.12)) { g.moveTo(cx - r * 0.07, y - r * (0.44 - row * 0.15)); g.lineTo(cx + r * 0.07, y - r * (0.44 - row * 0.15)); } }
    g.stroke();
    g.fillStyle = pal.wicker[0];
    g.beginPath(); g.roundRect(x - r * 1.06, y - r * 0.72, r * 2.12, r * 0.2, r * 0.1); g.fill();
  }

  /* ---------- what the simulation reports ---------- */

  onEvents(events: readonly BlocksEvent[], now: number) {
    this.dirty = true;
    for (const e of events) {
      switch (e.type) {
        case 'plant': {
          const shape = shapeAt(e.shape);
          this.lastX = e.x + shape.w / 2 - 0.5;
          this.lastY = e.y + shape.h / 2 - 0.5;
          for (const [cx, cy] of shape.cells) {
            const i = (e.y + cy) * N + e.x + cx;
            // (a cell planted again while its last bloom is still closing: the bloom gives way)
            this.blooms[i]!.on = false;
            this.lands[i] = -1e9;
            if (this.reducedMotion) continue;
            this.settled[i] = now;
            // crumbs of earth fly from under it
            this.puff(e.x + cx + 0.15 + this.rand() * 0.7, e.y + cy + 0.85, 0, this.pal.crumb, 0.7);
          }
          this.busy(now + SETTLE_MS);
          if (!this.reducedMotion && this.friend.u) { this.pourAt = now; this.busy(now + POUR_MS + 40); }
          break;
        }
        case 'pick': {
          let sx = 0;
          let sy = 0;
          const big = e.beds > 1 || e.chain > 1;
          if (!this.reducedMotion) {
            this.light(now, e.waves[0]!, this.lastX + 0.5, this.lastY + 0.5, big);
            this.plan(e, now);
          }
          for (let i = 0; i < e.cells.length; i++) {
            const c = e.cells[i]!;
            sx += c.x; sy += c.y;
            this.settled[c.y * N + c.x] = -1e9;
            if (this.reducedMotion) continue;
            const b = this.blooms[c.y * N + c.x]!;
            b.on = true; b.x = c.x; b.y = c.y; b.cell = c.cell; b.from = this.opens[c.y * N + c.x]!;
            b.gold = !(e.waves[0]! & (1 << c.y)) && !((e.waves[0]! >> N) & (1 << c.x));
            this.busy(b.from + BLOOM_MS);
            // (the longer the chain, the more petals, and golden ones among them)
            const many = Math.min(3, Math.max(e.beds, e.chain));
            for (let k = 0; k < many && c.cell !== SUN; k++) if ((i + k) % 2 === 0) this.puff(c.x + 0.5, c.y + 0.5, b.from + BLOOM_MS * 0.3 - now, b.gold ? this.pal.sunPetal[k % 2 ? 0 : 2] : k % 2 ? this.pal.heart : this.pal.petal, 1 + k * 0.2);
          }
          if (this.reducedMotion && e.waves.length > 1) { this.sownAt = now; this.sownBeds = e.waves.at(-1)! & ~e.waves[0]!; this.sownCells.fill(-1); for (const c of e.cells) this.sownCells[c.y * N + c.x] = c.cell; this.busy(now + CALM_MS + 20); }
          // (a sunflower that began by itself has nothing to show for it until its seeds bloom)
          const won = e.waves[0] || this.reducedMotion ? now : this.gilded;
          this.cheer(won, big ? 2 : 1);
          this.gather(e.cells);
          this.pickPop = this.popup(sx / e.cells.length + 0.5, sy / e.cells.length + 0.5, `+${e.points}`, won, big);
          for (const c of e.cells) if (c.cell === SUN) this.aside(c.x, c.y, true);
          break;
        }
        case 'sun': {
          const i = e.y * N + e.x;
          this.settled[i] = -1e9;
          // (out of the bloom of the patch it grew from)
          this.grew[i] = this.reducedMotion ? -1e9 : Math.max(now, this.blooms[i]!.from + BLOOM_MS * 0.55);
          this.busy(this.grew[i]! + GROW_MS);
          this.aside(e.x, e.y);
          break;
        }
        case 'dew':
          if (!this.reducedMotion) { this.dewAt = now; this.busy(now + DEW_MS + 40); }
          break;
        case 'dewPicked':
          if (!this.reducedMotion) for (let k = 0; k < 12; k++) this.puff(e.x + 0.5, e.y + 0.5, 0, this.pal.face[2], 1.5);
          break;
        case 'water': {
          this.starts = now + RAIN_MS;
          // it rains on the nine cells, and what stood there closes in flowers
          if (!this.reducedMotion) {
            for (let k = 0; k < 27; k++) this.puff(e.x + (k % 3) + 0.2 + this.rand() * 0.6, e.y + ((k / 3) | 0) % 3 + 0.2, k * 14, this.pal.face[2], 1.2);
            for (const c of e.cells) {
              this.settled[c.y * N + c.x] = -1e9;
              const b = this.blooms[c.y * N + c.x]!;
              b.on = true; b.gold = false; b.x = c.x; b.y = c.y; b.cell = c.cell; b.from = now + 120 + (c.x - e.x + c.y - e.y) * 50;
              this.busy(b.from + BLOOM_MS);
            }
          }
          this.cheer(now, 1);
          if (e.points) this.popup(e.x + 1.5, e.y + 1.5, `+${e.points}`, now, false);
          break;
        }
        case 'sweep':
          this.cheer(now, 3);
          this.popup(N / 2, N / 2 - 1.2, `+${e.points}`, now + 1, true);
          if (!this.reducedMotion) { this.sweptAt = Math.max(now, this.bloomed) + 260; this.busy(this.sweptAt + 1500); }
          break;
        case 'win':
          this.wonAt = this.reducedMotion ? now : Math.max(now, this.bloomed);
          if (!this.reducedMotion) this.busy(this.wonAt + PARTY_MS);
          break;
        case 'lose':
          this.lostAt = now;
          if (!this.reducedMotion) this.busy(now + LOSS_MS);
          break;
        case 'rescue': {
          if (e.kind === 'sun') { this.starts = Math.max(now, this.bloomed) + HELP_MS; break; }
          if (!this.reducedMotion) {
            this.rescueAt = now; this.rescueSlot = e.kind === 'seedling' ? e.slot : -1;
            this.busy(now + RESCUE_MS);
            if (e.kind === 'clearing') {
              this.light(now, 1 << e.row, 0, e.row + 0.5, true);
            }
          }
          // a row cleared by the boost (D-174): its cells bloom away as a pick's do, with no points to show
          if (e.kind !== 'clearing') break;
          for (let i = 0; i < e.cells.length; i++) {
            const c = e.cells[i]!;
            this.settled[c.y * N + c.x] = -1e9;
            if (this.reducedMotion) continue;
            const b = this.blooms[c.y * N + c.x]!;
            b.on = true; b.gold = false; b.x = c.x; b.y = c.y; b.cell = c.cell; b.from = now + c.x * BLOOM_STAGGER_MS;
            this.busy(b.from + BLOOM_MS);
            this.puff(c.x + 0.5, c.y + 0.5, b.from + BLOOM_MS * 0.3 - now);
          }
          break;
        }
        default:
      }
    }
  }

  /** The light along the beds `mask`, from (`x`, `y`) on. */
  private light(at: number, mask: number, x: number, y: number, big: boolean) {
    const q = this.runs.reduce((a, b) => (a.at < b.at ? a : b));
    q.at = at; q.rows = mask & FULL; q.cols = mask >> N; q.x = x; q.y = y; q.big = big;
    this.busy(at + RUN_MS);
  }

  /**
   * When each place of a pick opens: the patch's own beds from the patch outwards; then, turn by turn, each bed a
   * sunflower sows, from the sunflower outwards: a seed falls on its free places, comes up, and the bed opens behind it.
   */
  private plan(e: Extract<BlocksEvent, { type: 'pick' }>, now: number) {
    now = Math.max(now, this.starts);
    const { opens, lands, thrown } = this;
    const what = new Int8Array(N * N).fill(-1);
    for (const c of e.cells) what[c.y * N + c.x] = c.cell;
    opens.fill(Infinity);
    const inBeds = (mask: number, i: number) => !!(mask & (1 << ((i / N) | 0))) || !!((mask >> N) & (1 << (i % N)));
    for (let i = 0; i < N * N; i++) if (inBeds(e.waves[0]!, i)) opens[i] = now + Math.max(Math.abs((i % N) - this.lastX), Math.abs(((i / N) | 0) - this.lastY)) * BLOOM_STAGGER_MS;
    const turned = new Set<number>();
    let at = now + SUN_WAIT_MS;
    for (let k = 0; k < e.waves.length; k++, at += NEXT_MS) {
      const before = e.waves[k]!;
      const fresh = (e.waves[k + 1] ?? before) & ~before;
      for (let i = 0; i < N * N; i++) {
        // (the first to turn may do it by itself, in no bed that is picked: both its beds are then sown)
        const alone = !before && !!(fresh & (1 << ((i / N) | 0))) && !!((fresh >> N) & (1 << (i % N)));
        if (what[i] !== SUN || turned.has(i) || !(inBeds(before, i) || alone)) continue;
        turned.add(i);
        const [x, y] = [i % N, (i / N) | 0];
        const t = this.turning.find((q) => !q.on);
        if (t) { t.on = true; t.x = x; t.y = y; t.at = at; t.across = !!(fresh & (1 << y)); t.down = !!((fresh >> N) & (1 << x)); t.until = at + TURN_MS + SOW_MS * 7 + 180; this.busy(t.until + FLY_MS + BUMP_MS); }
        opens[i] = at + TURN_MS + SOW_MS * 7;
      }
      for (let b = 0; b < N * 2; b++) {
        if (!(fresh & (1 << b))) continue;
        const cell = (i: number) => (b < N ? b * N + i : i * N + b - N);
        // it is sown from its sunflowers; or, where it only lacked a place that another bed sowed, it opens from there
        const from: number[] = [];
        for (let i = 0; i < N; i++) if (turned.has(cell(i))) from.push(i);
        const sower = from.length > 0;
        if (!sower) for (let i = 0; i < N; i++) if (what[cell(i)] === FREE) from.push(i);
        for (let i = 0; i < N; i++) {
          const c = cell(i);
          let far = N;
          let o = 0;
          for (const f of from) if (Math.abs(f - i) < far) { far = Math.abs(f - i); o = f; }
          if (what[c] === SUN && turned.has(c)) continue;
          const lands_ = at + TURN_MS + far * SOW_MS;
          if (what[c] === FREE && sower && (lands[c]! < now || lands_ < lands[c]!)) { lands[c] = lands_; thrown[c] = cell(o); }
          if (!inBeds(before, c)) opens[c] = Math.min(opens[c]!, lands_ + SPROUT_MS + (sower ? 0 : 120));
        }
        const mid = from[0] ?? 3;
        this.light(at + TURN_MS, 1 << b, b < N ? mid + 0.5 : b - N + 0.5, b < N ? b + 0.5 : mid + 0.5, true);
      }
    }
    this.bloomed = e.waves.length > 1 ? at + TURN_MS : now;
    this.gilded = now + SUN_WAIT_MS + TURN_MS + SOW_MS * 5 + SPROUT_MS;
    this.starts = 0;
  }

  private cheer(now: number, times: number) {
    if (!this.friend.u) return;
    this.cheerAt = now; this.cheers = times;
    this.busy(now + HOP_FOR_MS * (times + 0.6) + 40);
  }

  /** Some of a pick's cells go to the basket as their flowers close (one in two, as many as there is room for; a weed does not), and of the golden flowers one in three. */
  private gather(cells: ReadonlyArray<{ x: number; y: number; cell: number }>) {
    if (this.reducedMotion || !this.friend.u) return;
    let free = 0;
    let sown = 0;
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i]!;
      if (c.cell === WEED || c.cell === SUN || (c.cell === FREE ? sown++ % 3 !== 1 : i % 2)) continue;
      while (free < this.flies.length && this.flies[free]!.on) free++;
      const f = this.flies[free];
      if (!f) return;
      f.on = true; f.kind = c.cell; f.x = c.x; f.y = c.y; f.from = this.blooms[c.y * N + c.x]!.from + BLOOM_MS * 0.55 + i * 14;
      this.busy(f.from + FLY_MS + BUMP_MS);
    }
  }

  /** A petal flying off a picked cell, `wait` ms from now (its life counts down from before it shows). */
  private puff(x: number, y: number, wait: number, color = this.pal.petal, force = 1) {
    for (const p of this.petals) {
      if (p.on) continue;
      const a = this.rand() * TAU;
      const v = (1.4 + this.rand() * 1.8) * force;
      p.on = true; p.color = color; p.x = x; p.y = y; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v - 1.2 * force;
      p.max = 520 + this.rand() * 260; p.life = p.max + Math.max(0, wait); p.size = 0.09 + this.rand() * 0.06;
      this.busy(this.lastNow + p.life + 400);
      return;
    }
  }

  /** The points of the pick make room for the face of the sunflower on (`x`, `y`): over it, or beside it where there is no room over it; one that `sows` has its column in flower, so there they stand beside that. */
  private aside(x: number, y: number, sows = false) {
    const p = this.pickPop;
    if (Math.abs(p.x - x - 0.5) > 1.9 || (!sows && (p.y < y - 0.9 || p.y > y + 2.2))) return;
    if (sows) { p.x = x + 0.5 + (x < N / 2 ? 2 : -2); p.y = y >= 1 ? y - 0.5 : y + 1.9; } else if (y >= 2) { p.y = y - 0.8; p.x = x + 0.5; } else { p.y = y + 1; p.x = x + (x < N / 2 ? 2.6 : -1.6); }
  }

  private popup(x: number, y: number, text: string, now: number, big: boolean): Popup {
    const slot = this.popups.find((p) => !p.on) ?? this.popups.reduce((a, b) => (a.born < b.born ? a : b));
    slot.on = true; slot.x = x; slot.y = y; slot.text = text; slot.born = now; slot.big = big;
    this.busy(now + POPUP_MS);
    return slot;
  }

  /** Something of the garden is touched: a plant wobbles as it did when it was planted, Ilinca hops. Whether there was one. */
  pet(s: GameState, x: number, y: number, now: number): boolean {
    const { plotX, plotY, cell } = this.layout;
    const { friend } = this;
    if (friend.u && Math.abs(x - friend.x) < friend.u * 1.3 && y < friend.y && y > friend.y - friend.u * 2.4) { if (!this.reducedMotion) this.cheer(now, 1); return true; }
    const [cx, cy] = [Math.floor((x - plotX) / cell), Math.floor((y - plotY) / cell)];
    if (cx < 0 || cy < 0 || cx >= N || cy >= N || s.cells[cy * N + cx] === FREE) return false;
    if (!this.reducedMotion) { this.settled[cy * N + cx] = now; this.busy(now + SETTLE_MS); }
    return true;
  }

  /** The record falls: a fountain of golden petals from the plot's lower corners. */
  record(now: number) {
    if (this.reducedMotion) return;
    this.lastNow = now;
    for (let i = 0; i < 28; i++) this.puff(i % 2 ? N - 0.6 : 0.6, N - 0.5, i * 14, i % 4 === 1 ? this.pal.petal : this.pal.heart, 2.4);
  }

  /** Nobody has played for a while: a patch of the tray hops once. */
  hopPatch(slot: number, now: number) {
    if (this.reducedMotion) return;
    this.hop.at = now; this.hop.slot = slot;
    this.busy(now + HOP_MS);
  }

  /** A first garden, and nobody plays: the patch in `slot` is seen going to a place where it fits (with reduced motion it only shows there). */
  showMove(slot: number, gx: number, gy: number, now: number) {
    const q = this.shown;
    q.at = now; q.slot = slot; q.gx = gx; q.gy = gy;
    this.busy(now + SHOW_MS);
  }

  /** The child plays: what was being shown goes at once. */
  hush() { this.shown.at = this.hop.at = -1e9; }

  /** A patch let go where it does not fit: it glides from where it was (its top left corner in pixels, a cell `scale` pixels) back to its place of the tray. */
  glideBack(slot: number, shape: number, x: number, y: number, scale: number, now: number) {
    this.dirty = true;
    if (this.reducedMotion) return;
    const g = this.glides[slot]!;
    g.on = true; g.shape = shape; g.x = x; g.y = y; g.scale = scale; g.slot = slot; g.from = now;
    this.busy(now + GLIDE_MS);
  }

  /** Where a carried patch is drawn: its top left corner in pixels and the size of its cells (it grows from the tray's size as it is lifted). */
  carriedAt(view: View, shape: Shape, now: number, out: { x: number; y: number; scale: number }) {
    const l = this.layout;
    const o = heldOrigin(l, shape, view.px, view.py, view.lifted, this.origin);
    const t = this.reducedMotion ? 1 : easeOut(clamp01((now - this.heldAt) / LIFT_MS));
    const small = trayCellFor(l, shape);
    const scale = small + (l.cell - small) * t;
    // it grows about its own middle
    out.x = l.plotX + (o.x + shape.w / 2) * l.cell - (shape.w * scale) / 2;
    out.y = l.plotY + (o.y + shape.h / 2) * l.cell - (shape.h * scale) / 2;
    out.scale = scale;
  }
  private readonly at = { x: 0, y: 0, scale: 1 };
  private readonly origin = { x: 0, y: 0 };

  /* ---------- a frame ---------- */

  private stamp(kind: number, x: number, y: number, size: number) {
    const t = this.tiles[kind];
    if (t) this.ctx.drawImage(t, x, y, size, size);
  }

  /** What a pick, a sweep or the win grows over the plot: a flower about (x, y) of the plot in cells, `k` (0 to 1 and a little over) open. */
  private bloomAt(x: number, y: number, k: number, turn: number) {
    if (!this.flower || k <= 0.02) return;
    const { ctx } = this;
    const { cell, plotX, plotY } = this.layout;
    ctx.save();
    ctx.translate(plotX + x * cell, plotY + y * cell);
    ctx.rotate(turn); ctx.scale(k, k);
    ctx.drawImage(this.flower, -cell / 2, -cell * 0.46, cell, cell);
    ctx.restore();
  }

  private patch(shape: Shape, x: number, y: number, size: number) {
    if (shape.index === CAN) { this.watering(x, y, size); return; }
    for (let i = 0; i < shape.cells.length; i++) {
      const c = shape.cells[i]!;
      this.stamp(shape.kind, x + c[0] * size, y + c[1] * size, size);
    }
  }

  /** The watering can as it is carried: the nine cells it frees, wet, each with a drop, and the can over them. */
  private watering(x: number, y: number, size: number) {
    const { ctx, pal } = this;
    const a = ctx.globalAlpha;
    ctx.fillStyle = pal.face[2]!;
    ctx.globalAlpha = a * 0.3;
    ctx.beginPath(); ctx.roundRect(x + size * 0.05, y + size * 0.05, size * 2.9, size * 2.9, size * 0.4); ctx.fill();
    ctx.globalAlpha = a;
    ctx.strokeStyle = pal.lip[2]!;
    ctx.lineWidth = Math.max(1.5, size * 0.07);
    ctx.setLineDash([size * 0.26, size * 0.2]);
    ctx.beginPath(); ctx.roundRect(x + size * 0.05, y + size * 0.05, size * 2.9, size * 2.9, size * 0.4); ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 9; i++) if (i !== 4 && i !== 1 && i !== 7) this.drop(x + ((i % 3) + 0.5) * size, y + (((i / 3) | 0) + 0.56) * size, size * 0.17);
    this.can(ctx, x + size * 1.62, y + size * 2.28, size * 0.98);
  }

  /** A drop of water about (x, y), `r` its half width, in a pale rim so that it is seen on any plant. */
  private drop(x: number, y: number, r: number) {
    const { ctx, pal } = this;
    for (let pass = 0; pass < 2; pass++) {
      const k = pass ? r : r * 1.34;
      ctx.fillStyle = pass ? pal.face[2]! : pal.pointsEdge;
      ctx.beginPath();
      ctx.moveTo(x, y - k * 1.7);
      ctx.bezierCurveTo(x + k * 0.3, y - k * 0.8, x + k, y - k * 0.3, x + k, y + k * 0.2);
      ctx.arc(x, y + k * 0.2, k, 0, Math.PI);
      ctx.bezierCurveTo(x - k, y - k * 0.3, x - k * 0.3, y - k * 0.8, x, y - k * 1.7);
      ctx.fill();
    }
    ctx.fillStyle = pal.gloss[2]!;
    ctx.beginPath(); ctx.ellipse(x - r * 0.36, y + r * 0.1, r * 0.2, r * 0.4, 0.4, 0, TAU); ctx.fill();
  }

  /** Beds filled and rimmed. */
  private beds(mask: number, fill: string, rim: string) {
    const { ctx } = this;
    const { cell, plotX, plotY } = this.layout;
    const m = Math.max(1, cell * 0.03);
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      if (mask & (1 << i)) ctx.roundRect(plotX + m, plotY + i * cell + m, cell * N - m * 2, cell - m * 2, cell * 0.24);
      if ((mask >> N) & (1 << i)) ctx.roundRect(plotX + i * cell + m, plotY + m, cell - m * 2, cell * N - m * 2, cell * 0.24);
    }
    ctx.fillStyle = fill; ctx.fill();
    if (rim) { ctx.strokeStyle = rim; ctx.lineWidth = m * 2; ctx.stroke(); }
  }

  /** What the patch in hand would bring: its own beds in white; what the sunflowers would sow in gold, the whole of it rimmed, a small plant on every place a seed would fall. */
  private shine(view: View, s: GameState) {
    const { pal, ctx } = this;
    const sown = view.lit & ~view.own;
    this.beds(view.own, pal.lit, sown ? pal.rim : '');
    if (!sown) return;
    this.beds(sown, pal.sown, pal.rim);
    const held = s.tray[view.slot];
    const shape = held && shapeAt(held.shape);
    ctx.globalAlpha = 0.75;
    for (let i = 0; i < N * N; i++) {
      const [x, y] = [i % N, (i / N) | 0];
      if (s.cells[i] !== FREE || !((sown & (1 << y)) | ((sown >> N) & (1 << x)))) continue;
      if (shape && shape.index !== CAN && ((shape.rows[y - view.gy] ?? 0) >> (x - view.gx)) & 1 && x >= view.gx) continue;
      this.sprout(x, y, 0.8);
    }
    ctx.globalAlpha = 1;
  }

  /** With motion off a pick that was sown is seen whole for a moment: its beds in gold, what stood on them, a young sunflower wherever a seed fell, and the sunflower; then all of it goes together. */
  private sownStill(s: GameState, now: number) {
    const { ctx, pal, sunFace: f } = this;
    const { cell, plotX, plotY } = this.layout;
    ctx.globalAlpha = clamp01((this.sownAt + CALM_MS - now) / CALM_GO_MS);
    this.beds(this.sownBeds, pal.sown, pal.rim);
    for (let i = 0; i < N * N; i++) {
      const was = this.sownCells[i]!;
      // (a quick child has planted there again)
      if (was < 0 || s.cells[i] !== FREE) continue;
      const [x, y] = [plotX + (i % N) * cell, plotY + ((i / N) | 0) * cell];
      if (was === FREE) this.sprout(i % N, (i / N) | 0, 1); else if (was !== SUN) this.stamp(was, x, y, cell);
    }
    for (let i = 0; i < N * N; i++) {
      if (this.sownCells[i] !== SUN || s.cells[i] !== FREE) continue;
      f.x = f.y = f.blink = f.turn = 0; f.mouth = 1;
      ctx.save();
      ctx.translate(plotX + ((i % N) + 0.5) * cell, plotY + (((i / N) | 0) + 0.45) * cell); ctx.scale(1.12, 1.12);
      drawSun(ctx, pal, cell, f);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  private sprout(x: number, y: number, k: number) {
    const { ctx } = this;
    const { cell, plotX, plotY } = this.layout;
    if (k <= 0) return;
    ctx.save();
    ctx.translate(plotX + (x + 0.5) * cell, plotY + (y + 0.88) * cell); ctx.scale(k, k);
    drawSprout(ctx, this.pal, cell);
    ctx.restore();
  }

  /** The sunflower that would grow on the patch in hand, about (x, y). */
  private bud(x: number, y: number, size: number) {
    const { ctx, sunFace: f } = this;
    f.x = f.y = 0; f.mouth = 0; f.blink = 0; f.turn = 0;
    ctx.save();
    ctx.translate(x, y); ctx.scale(0.86, 0.86);
    drawSun(ctx, this.pal, size, f);
    ctx.restore();
  }

  /** The sunflowers that stand: they look after the patch in hand, and stand up, all smiles, when it is about to set them off. */
  private suns(s: GameState, view: View, now: number, dt: number, lift: number) {
    const { ctx, gaze, sunFace: f } = this;
    const { cell, plotX, plotY } = this.layout;
    let any = false;
    for (let y = 0; y < N; y++) if (s.suns[y]) any = true;
    if (!any) return;
    const still = this.reducedMotion;
    const held = view.slot >= 0 && !view.planting;
    const tx = held && view.carried ? (view.px - plotX) / cell : held && view.gx >= 0 ? view.gx + 1 : this.lastX + 0.5;
    const ty = held && view.carried ? (view.py - plotY) / cell : held && view.gx >= 0 ? view.gy + 1 : this.lastY + 0.5;
    const near = still ? 1 : Math.min(1, dt * 11);
    gaze.x += (tx - gaze.x) * near; gaze.y += (ty - gaze.y) * near;
    gaze.up += ((lift ? 1 : 0) - gaze.up) * (still ? 1 : Math.min(1, (dt * 1000) / NOD_MS * 1.6));
    if (Math.abs(tx - gaze.x) + Math.abs(ty - gaze.y) > 0.05 || Math.abs((lift ? 1 : 0) - gaze.up) > 0.01) this.busy(now + 40);
    const blink = still ? 0 : blinkAt(now, 2.1);
    if (!still && (blink || blinkAt(now - 40, 2.1) || blinkAt(now + 40, 2.1))) this.busy(now + 20);
    for (let i = 0; i < N * N; i++) {
      if (s.cells[i] !== SUN) continue;
      const [x, y] = [i % N, (i / N) | 0];
      const born = (now - this.grew[i]!) / GROW_MS;
      if (born < 0) continue;
      const far = Math.max(1.2, Math.hypot(gaze.x - x - 0.5, gaze.y - y - 0.5));
      f.x = (gaze.x - x - 0.5) / far; f.y = (gaze.y - y - 0.5) / far;
      const off = lift && ((lift & (1 << y)) | ((lift >> N) & (1 << x))) ? gaze.up : 0;
      f.mouth = off > 0.4 || born < 1 ? 1 : 0; f.blink = blink; f.turn = f.x * 0.12 + (born < 1 ? (1 - easeOut(born)) * -2.2 : 0);
      const pet = (now - this.settled[i]!) / SETTLE_MS;
      const wob = !still && pet >= 0 && pet < 1 ? Math.sin(pet * Math.PI * 3) * (1 - pet) * 0.12 : 0;
      const k = (born < 1 ? Math.max(0, easeOutBack(clamp01(born))) : 1) * (1 + 0.16 * off);
      ctx.save();
      ctx.translate(plotX + (x + 0.5 + f.x * 0.03) * cell, plotY + (y + 0.45 - 0.08 * off + f.y * 0.02) * cell);
      ctx.rotate(wob); ctx.scale(k * (1 + wob * 0.4), k * (1 - wob * 0.4));
      drawSun(ctx, this.pal, cell, f);
      ctx.restore();
    }
  }

  /** The sunflowers whose beds are being picked: once round, cheeks full, and the seeds go; then up and away to the basket. */
  private turns(now: number) {
    const { ctx, sunFace: f, crate, friend } = this;
    const { cell, plotX, plotY } = this.layout;
    for (const t of this.turning) {
      if (!t.on) continue;
      const age = now - t.at;
      const gone = (now - t.until) / FLY_MS;
      if (gone >= 1) { t.on = false; if (friend.u) this.bumpAt = now; continue; }
      const spin = clamp01(age / TURN_MS);
      const e = spin < 0.5 ? 2 * spin * spin : 1 - (2 - 2 * spin) ** 2 / 2;
      const sowing = age > TURN_MS * 0.8 && gone < 0;
      f.turn = e * TAU; f.blink = 0; f.mouth = sowing ? 2 : 1;
      // (it looks along the bed, now one way, now the other, as fast as the seeds go)
      const side = sowing ? Math.sin((age - TURN_MS) / 38) : 0;
      f.x = t.across ? side : 0; f.y = t.down ? side : 0;
      let px = plotX + (t.x + 0.5) * cell;
      let py = plotY + (t.y + 0.45) * cell;
      let k = 1.16 + 0.16 * Math.sin(spin * Math.PI) + (sowing ? 0.05 * Math.sin((age - TURN_MS) / 24) : 0);
      let roll = 0;
      if (gone > 0) {
        const go = gone * gone * (1.6 - 0.6 * gone);
        const bx = crate.r ? crate.x : friend.u ? friend.x - friend.u * 0.2 : px;
        const by = crate.r ? crate.y - crate.r * 0.8 : friend.u ? friend.y - friend.u * 0.9 : py - cell;
        roll = (bx > px ? 1 : -1) * go * 3;
        px += (bx - px) * go; py += (by - py) * go - Math.sin(gone * Math.PI) * cell * 1.1;
        k *= 1 - 0.6 * go; f.mouth = 1;
        if (!friend.u) ctx.globalAlpha = 1 - gone;
      }
      ctx.save();
      ctx.translate(px, py); ctx.rotate(roll); ctx.scale(k, k);
      drawSun(ctx, this.pal, cell, f);
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    // the seeds, each in its own arc to its place
    for (let i = 0; i < N * N; i++) {
      const left = this.lands[i]! - now;
      if (left <= 0 || left > FALL_MS) continue;
      const t = 1 - left / FALL_MS;
      const o = this.thrown[i]!;
      const x = (o % N) + ((i % N) - (o % N)) * t;
      const y = ((o / N) | 0) + (((i / N) | 0) - ((o / N) | 0)) * t;
      const far = Math.abs((i % N) - (o % N)) + Math.abs(((i / N) | 0) - ((o / N) | 0));
      drawSeed(ctx, this.pal, plotX + (x + 0.5) * cell, plotY + (y + 0.55 - Math.sin(t * Math.PI) * (0.35 + far * 0.09)) * cell, cell * 0.13, t * 7 + i);
    }
  }

  draw(s: GameState, view: View, now: number) {
    const place = placeOf(s.cfg);
    if (place !== this.place) { this.place = place; this.pal = inPlace(this.base, place); this.stale = this.dirty = true; }
    if (view.holdId !== this.holdId) { this.holdId = view.holdId; this.heldAt = now; this.busy(now + LIFT_MS); }
    // a patch not seen before in its place of the tray grows in
    for (let i = 0; i < s.tray.length; i++) {
      const id = s.tray[i]?.id ?? 0;
      if (id === this.seen[i]) continue;
      this.seen[i] = id;
      if (id && !this.reducedMotion && s.placed > 0) { this.dealtAt[i] = now + i * DEAL_STAGGER_MS; this.busy(this.dealtAt[i]! + DEAL_MS); }
      this.dirty = true;
    }
    this.ambient(now);
    if (!this.dirty && view.rev === this.lastRev && now > this.busyUntil) { this.lastNow = now; return; }
    const dt = Math.min(0.05, Math.max(0, (now - this.lastNow) / 1000));
    const before = this.lastNow;
    this.lastNow = now;
    this.lastRev = view.rev;
    this.dirty = false;
    if (this.stale) this.build();

    const { ctx, pal } = this;
    const l = this.layout;
    const { cell, plotX, plotY, slab } = l;
    ctx.globalAlpha = 1;
    const ax = this.bleed.left;
    const ay = this.bleed.top;
    if (this.lawn) {
      // full screen: the lawn first, pixel for pixel over the whole canvas
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(this.lawn, 0, 0);
    }
    // the box's top left corner is the drawing's origin, wherever the canvas begins (D-177)
    ctx.setTransform(this.dpr, 0, 0, this.dpr, ax * this.dpr, ay * this.dpr);
    if (!this.lawn) ctx.clearRect(-ax, -ay, l.w + ax + this.bleed.right, l.h + ay + this.bleed.bottom);
    this.bystanders(s, view, now);
    if (this.ground) ctx.drawImage(this.ground, slab.x, slab.y, slab.w, slab.h);

    const moving = !this.reducedMotion;
    // (below nought while the sunflowers are still sowing)
    const won = s.status === 'won' && moving ? now - this.wonAt : -1;
    const lost = s.status === 'lost' && moving ? (now - this.lostAt) / LOSS_MS : -1;
    const lift = view.slot >= 0 && view.fits && !view.planting ? view.lit : 0;
    // what is planted (a cell just planted settles from a little larger)
    for (let i = 0; i < N * N; i++) {
      const kind = s.cells[i]!;
      if (kind === FREE || (kind === SUN && now < this.grew[i]! + GROW_MS * 0.35)) continue;
      const x = plotX + (i % N) * cell;
      const y = plotY + ((i / N) | 0) * cell;
      const age = now - this.settled[i]!;
      if (age < SETTLE_MS && age >= 0) {
        // it drops into the earth, gives and springs back
        const t = age / SETTLE_MS;
        const e = Math.cos(t * Math.PI * 2.5) * (1 - t) * (1 - t);
        const w = cell * (1 + 0.12 * e);
        const h = cell * (1 - 0.1 * e) * (1 + 0.1 * (1 - t));
        const tile = this.tiles[kind];
        if (tile) ctx.drawImage(tile, x + (cell - w) / 2, y + cell - h, w, h);
      } else if (won >= 0) {
        // at the win every plant hops as the flowers reach it
        const t = (won - this.wave(i)) / 420;
        const hop = t > 0 && t < 1 ? Math.sin(t * Math.PI) : 0;
        this.stamp(kind, x, y - hop * cell * 0.22, cell);
      } else if (lost >= 0 && lost < 1) {
        const t = clamp01(lost * 1.8 - ((i / N) | 0) * 0.1);
        this.stamp(kind, x, y + Math.sin(t * Math.PI) * cell * 0.07, cell);
      } else if (lift && ((lift & (1 << ((i / N) | 0))) || ((lift >> N) & (1 << (i % N))))) {
        // the plants of a bed that is about to be picked stand up a little
        this.stamp(kind, x - cell * 0.03, y - cell * 0.05, cell * 1.06);
      } else this.stamp(kind, x, y, cell);
    }

    // the dewdrop on its cell, planted or not; it falls there from above
    if (s.dew >= 0 && s.status === 'playing') {
      const t = clamp01((now - this.dewAt) / DEW_MS);
      const y = plotY + (((s.dew / N) | 0) + 0.56) * cell;
      ctx.globalAlpha = clamp01(t * 3);
      this.drop(plotX + ((s.dew % N) + 0.5) * cell, y - (moving && t < 1 ? (1 - t * t) * cell * 2 : 0), cell * 0.25);
      ctx.globalAlpha = 1;
    }

    const held = view.slot >= 0 ? s.tray[view.slot] : null;
    const heldShape = held ? shapeAt(held.shape) : null;

    // where the patch in hand would go: its cells, lighter, and the beds it would complete, lit
    if (heldShape && view.gx >= 0) {
      if (view.planting) this.patch(heldShape, plotX + view.gx * cell, plotY + view.gy * cell, cell);
      else {
        ctx.globalAlpha = view.fits ? 0.5 : 0.28;
        this.patch(heldShape, plotX + view.gx * cell, plotY + view.gy * cell, cell);
        ctx.globalAlpha = 1;
        if (view.fits && !view.carried) {
          // where it lands, ringed in the brand's colour: the patch carried by a pointer lies over its own place and
          // says it, but one taken by the keys or a tap shows only this
          ctx.strokeStyle = pal.ring;
          ctx.lineWidth = Math.max(2, cell * 0.07);
          ctx.beginPath();
          const inset = cell * 0.06;
          for (let i = 0; i < heldShape.cells.length; i++) { const c = heldShape.cells[i]!; ctx.roundRect(plotX + (view.gx + c[0]) * cell + inset, plotY + (view.gy + c[1]) * cell + inset, cell - inset * 2, cell - inset * 2, cell * 0.2); }
          ctx.stroke();
        } else if (!view.fits) {
          // the keys can move a patch over ground it cannot take: its outline says so
          ctx.strokeStyle = pal.blocked;
          ctx.lineWidth = Math.max(2, cell * 0.07);
          ctx.beginPath();
          const inset = cell * 0.1;
          for (let i = 0; i < heldShape.cells.length; i++) { const c = heldShape.cells[i]!; ctx.roundRect(plotX + (view.gx + c[0]) * cell + inset, plotY + (view.gy + c[1]) * cell + inset, cell - inset * 2, cell - inset * 2, cell * 0.18); }
          ctx.stroke();
        }
      }
      if (view.lit && view.fits) this.shine(view, s);
      if (view.bud >= 0 && view.fits && !view.carried && !view.planting) this.bud(plotX + ((view.bud % N) + 0.5) * cell, plotY + (((view.bud / N) | 0) + 0.45) * cell, cell);
    }
    this.suns(s, view, now, dt, lift);

    // beds in bloom: the cell's slab with a flower opening on it, then both shrinking away
    if (this.flower) for (const b of this.blooms) {
      if (!b.on) continue;
      const t = (now - b.from) / BLOOM_MS;
      if (t >= 1) { b.on = false; continue; }
      const x = plotX + b.x * cell;
      const y = plotY + b.y * cell;
      const i = b.y * N + b.x;
      if (t < 0) { if (b.cell !== FREE) this.stamp(b.cell, x, y, cell); else if (now > this.lands[i]!) this.sprout(b.x, b.y, easeOutBack(clamp01((now - this.lands[i]!) / SPROUT_MS))); continue; }
      const open = easeOutBack(clamp01(t / 0.4));
      const gone = t < 0.45 ? 0 : (t - 0.45) / 0.55;
      const k = 1 - gone * gone;
      ctx.globalAlpha = k;
      const size = cell * (0.4 + 0.6 * k);
      if (b.cell !== FREE) this.stamp(b.cell, x + (cell - size) / 2, y + (cell - size) / 2, size);
      if (b.cell === SUN) { ctx.globalAlpha = 1; continue; }
      const fs = cell * open * (0.5 + 0.5 * k) * (b.gold ? 1.12 : 1);
      ctx.drawImage((b.gold && this.golden) || this.flower, x + (cell - fs) / 2, y + (cell - fs) / 2 - gone * cell * 0.2, fs, fs);
      ctx.globalAlpha = 1;
    }

    // the light that runs along the beds as they are picked, both ways from the patch (or the sunflower) that completed them
    for (const q of this.runs) {
      const run = (now - q.at) / RUN_MS;
      if (run < 0 || run >= 1) continue;
      const k = easeOut(run) * N * 1.1;
      ctx.fillStyle = q.big ? pal.heart : pal.petal;
      ctx.globalAlpha = 0.75 * (1 - run);
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const thick = cell * (q.big ? 0.62 : 0.4) * (1 - run);
        if (q.rows & (1 << i)) { const a = Math.max(0, q.x - k); const b = Math.min(N, q.x + k); ctx.roundRect(plotX + a * cell, plotY + (i + 0.5) * cell - thick / 2, (b - a) * cell, thick, thick / 2); }
        if (q.cols & (1 << i)) { const a = Math.max(0, q.y - k); const b = Math.min(N, q.y + k); ctx.roundRect(plotX + (i + 0.5) * cell - thick / 2, plotY + a * cell, thick, (b - a) * cell, thick / 2); }
      }
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (now - this.sownAt < CALM_MS) this.sownStill(s, now);
    this.turns(now);

    // a garden left bare: a ring of flowers opens from its middle to its edges and closes again
    const swept = now - this.sweptAt;
    if (swept >= 0 && swept < 1500 && s.status === 'playing') for (let i = 0; i < N * N; i++) {
      if (s.cells[i] !== FREE) continue;
      const t = (swept - this.wave(i) * 0.8) / 760;
      if (t > 0 && t < 1) this.bloomAt((i % N) + 0.5, ((i / N) | 0) + 0.5, t < 0.5 ? easeOutBack(t * 2) : 1 - ((t - 0.5) * 2) ** 2, (t - 0.5) * 0.8);
    }
    // the win: every bare cell flowers, and the flowers sway
    const feast = s.status === 'won' && (!moving || won >= 0);
    if (feast) for (let i = 0; i < N * N; i++) {
      if (s.cells[i] !== FREE || this.blooms[i]!.on || (this.sownCells[i]! >= 0 && now - this.sownAt < CALM_MS)) continue;
      const k = won < 0 ? 1 : easeOutBack(clamp01((won - this.wave(i)) / FLOWER_MS));
      const calm = won < 0 ? 0 : clamp01((PARTY_MS - won) / 900);
      this.bloomAt((i % N) + 0.5, ((i / N) | 0) + 0.5, k * (0.82 + noise(i + 5) * 0.18), noise(i) * TAU + Math.sin(now / 420 + i) * 0.16 * calm);
    }
    if (won >= 0) for (let k = 0; k < 3; k++) {
      const at = this.wonAt + 120 + k * 520;
      if (before < at && now >= at) for (let i = 0; i < 26; i++) this.puff(this.rand() * N, this.rand() * N * 0.8, 0, i % 3 ? this.pal.face[1 + (i % 7)] : this.pal.petal, 1.7);
    }

    // the tray: its three places, each a worn round of the lawn (D-178: no card) with its patch (dim when it fits
    // nowhere), the one in hand ringed; the places are taken hold of by their boxes, as before (layout.ts)
    const stuck = s.status === 'lost';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    for (let i = 0; i < l.slots.length; i++) {
      const box = l.slots[i]!;
      const r = Math.min(box.w, box.h) * 0.14;
      const mx = box.x + box.w / 2;
      const my = box.y + box.h / 2;
      ctx.fillStyle = pal.worn;
      ctx.beginPath(); ctx.ellipse(mx, my, box.w / 2, box.h / 2, 0, 0, TAU); ctx.fill();
      const patch = s.tray[i];
      if (view.keys && patch) {
        ctx.fillStyle = pal.hint;
        ctx.font = this.hintFont;
        ctx.fillText(i === 0 ? '1' : i === 1 ? '2' : '3', box.x + r * 0.7, box.y + r * 0.55);
      }
      if (!patch) continue;
      const inHand = view.slot === i;
      if (inHand && (view.carried || view.planting)) continue;
      const glide = this.glides[i]!;
      if (glide.on) continue;
      const shape = shapeAt(patch.shape);
      let size = trayCellFor(l, shape) * (inHand ? 1.14 : 1);
      const age = now - this.dealtAt[i]!;
      if (age < 0) continue;
      if (age < DEAL_MS) { const t = age / DEAL_MS; size *= 0.5 + 0.5 * easeOutBack(t); ctx.globalAlpha = clamp01(t * 3); }
      if (inHand) {
        ctx.strokeStyle = pal.ring;
        ctx.lineWidth = Math.max(3, Math.min(6, l.trayCell * 0.12));
        const m = ctx.lineWidth / 2;
        ctx.beginPath(); ctx.ellipse(mx, my, box.w / 2 - m, box.h / 2 - m, 0, 0, TAU); ctx.stroke();
      } else if (stuck) ctx.globalAlpha *= lost >= 0 ? 1 - 0.62 * clamp01(lost * 1.6 - 0.6) : 0.38;
      else if (!this.fitsAnywhere(s, shape)) ctx.globalAlpha *= 0.38;
      // (at a loss it shakes its head before it dims: there is no room for it; one lifted by the keys bobs up)
      const up = (now - this.hop.at) / HOP_MS;
      const hop = this.hop.slot === i && up > 0 && up < 1 ? Math.abs(Math.sin(up * Math.PI * 2)) * (1 - up * 0.6) * size * 0.3 : 0;
      const no = lost >= 0 && lost < 1 ? Math.sin(lost * Math.PI * 6) * (1 - lost) * size * 0.28 : 0;
      this.patch(shape, box.x + (box.w - shape.w * size) / 2 + no, box.y + (box.h - shape.h * size) / 2 - hop, size);
      ctx.globalAlpha = 1;
    }
    // a seedling that came to help: rings and sparks round its place
    const help = (now - this.rescueAt) / RESCUE_MS;
    if (help >= 0 && help < 1 && this.rescueSlot >= 0) {
      const box = l.slots[this.rescueSlot]!;
      const mx = box.x + box.w / 2;
      const my = box.y + box.h / 2;
      ctx.strokeStyle = pal.heart;
      for (let k = 0; k < 2; k++) {
        const t = clamp01(help * 1.5 - k * 0.3);
        if (t <= 0 || t >= 1) continue;
        ctx.globalAlpha = 1 - t;
        ctx.lineWidth = Math.max(2, cell * 0.16 * (1 - t));
        ctx.beginPath(); ctx.ellipse(mx, my, box.w * (0.16 + 0.42 * easeOut(t)), box.h * (0.16 + 0.42 * easeOut(t)), 0, 0, TAU); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (this.flower) for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TAU + help * 1.6;
        const fs = cell * 0.5 * Math.sin(help * Math.PI);
        ctx.drawImage(this.flower, mx + Math.cos(a) * box.w * 0.4 - fs / 2, my + Math.sin(a) * box.h * 0.4 - fs / 2, fs, fs);
      }
    }

    // how it is played, shown to a child who has not begun: a patch goes from the tray to its place, waits and fades
    const show = (now - this.shown.at) / SHOW_MS;
    const showing = show >= 0 && show < 1 ? s.tray[this.shown.slot] : null;
    if (showing) {
      const shape = shapeAt(showing.shape);
      const box = l.slots[this.shown.slot]!;
      const go = moving ? clamp01((show - 0.06) / SHOW_GO) : 1;
      const k = go * go * (3 - 2 * go);
      const small = trayCellFor(l, shape);
      const size = small + (cell - small) * k;
      const x = box.x + (box.w - shape.w * small) / 2;
      const y = box.y + (box.h - shape.h * small) / 2;
      const px = x + (plotX + this.shown.gx * cell - x) * k;
      const py = y + (plotY + this.shown.gy * cell - y) * k;
      const seen = clamp01(show * 12) * clamp01((1 - show) * 5);
      ctx.globalAlpha = 0.72 * seen;
      this.patch(shape, px, py, size);
      if (go === 1) {
        ctx.globalAlpha = seen;
        ctx.strokeStyle = pal.ring;
        ctx.lineWidth = Math.max(2, cell * 0.07);
        const inset = cell * 0.06;
        ctx.beginPath();
        for (let i = 0; i < shape.cells.length; i++) { const c = shape.cells[i]!; ctx.roundRect(px + c[0] * cell + inset, py + c[1] * cell + inset, cell - inset * 2, cell - inset * 2, cell * 0.2); }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // patches gliding back to the tray
    for (const g of this.glides) {
      if (!g.on) continue;
      const t = (now - g.from) / GLIDE_MS;
      const patch = s.tray[g.slot];
      if (t >= 1 || !patch || patch.shape !== g.shape) { g.on = false; this.dirty = true; continue; }
      const shape = shapeAt(g.shape);
      const box = l.slots[g.slot]!;
      const k = easeOut(clamp01(t));
      const small = trayCellFor(l, shape);
      const size = g.scale + (small - g.scale) * k;
      const tx = box.x + (box.w - shape.w * small) / 2;
      const ty = box.y + (box.h - shape.h * small) / 2;
      this.patch(shape, g.x + (tx - g.x) * k, g.y + (ty - g.y) * k, size);
    }

    // the patch in hand, over everything
    if (heldShape && view.carried && !view.planting) {
      this.carriedAt(view, heldShape, now, this.at);
      const { x, y, scale } = this.at;
      // it leans after the hand, and casts its shadow on the garden
      if (moving) {
        const speed = dt > 0 ? (view.px - this.handX) / dt : 0;
        const want = Math.max(-0.09, Math.min(0.09, speed / 9000));
        this.tilt += (want - this.tilt) * Math.min(1, dt * 16);
        if (Math.abs(this.tilt) > 0.004) this.busy(now + 40); else this.tilt = 0;
      } else this.tilt = 0;
      this.handX = view.px;
      const w = (heldShape.w * scale) / 2;
      const h = (heldShape.h * scale) / 2;
      ctx.save();
      ctx.translate(x + w, y + h); ctx.rotate(this.tilt); ctx.translate(-w, -h);
      ctx.fillStyle = pal.shadow;
      ctx.beginPath();
      const off = scale * 0.16;
      if (heldShape.index !== CAN) for (let i = 0; i < heldShape.cells.length; i++) { const c = heldShape.cells[i]!; ctx.rect(c[0] * scale + off * 0.6, c[1] * scale + off, scale, scale); }
      ctx.fill();
      this.patch(heldShape, 0, 0, scale);
      if (view.bud >= 0) this.bud(((view.bud % N) - view.gx + 0.5) * scale, (((view.bud / N) | 0) - view.gy + 0.5) * scale, scale);
      ctx.restore();
    } else { this.tilt = 0; this.handX = view.px; }

    this.harvest(now);
    this.butterfly(now);
    // petals
    for (const p of this.petals) {
      if (!p.on) continue;
      ctx.fillStyle = p.color;
      p.life -= dt * 1000;
      if (p.life <= 0) { p.on = false; continue; }
      if (p.life > p.max) continue;
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 4.5 * dt;
      const k = p.life / p.max;
      ctx.globalAlpha = Math.min(1, k * 2);
      ctx.beginPath(); ctx.arc(plotX + p.x * cell, plotY + p.y * cell, Math.max(1.5, p.size * cell * (0.6 + 0.4 * k)), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // the points that rise from a pick
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.font = this.pointsFont;
    for (const p of this.popups) {
      if (!p.on) continue;
      const age = (now - p.born) / POPUP_MS;
      if (age >= 1) { p.on = false; continue; }
      if (age < 0) continue;
      // one font for all of them: a larger or a growing number is the same text drawn through a scale
      const k = (p.big ? 1.25 : 1) * (this.reducedMotion ? 1 : 0.7 + 0.3 * easeOutBack(clamp01(age * 4)));
      const size = this.pointsSize * k;
      ctx.globalAlpha = clamp01((1 - age) * 2.4);
      const x = Math.max(slab.x + size, Math.min(slab.x + slab.w - size, plotX + p.x * cell));
      const y = plotY + p.y * cell - (this.reducedMotion ? 0 : age * cell * 0.8);
      ctx.setTransform(this.dpr * k, 0, 0, this.dpr * k, (ax + x) * this.dpr, (ay + y) * this.dpr);
      ctx.lineWidth = Math.max(4, this.pointsSize * 0.28);
      ctx.strokeStyle = pal.pointsEdge;
      ctx.strokeText(p.text, 0, 0);
      ctx.fillStyle = pal.points;
      ctx.fillText(p.text, 0, 0);
    }
    ctx.setTransform(this.dpr, 0, 0, this.dpr, ax * this.dpr, ay * this.dpr);
    ctx.globalAlpha = 1;
  }

  /** How long (ms) something that spreads from the plot's middle takes to reach cell `i`. */
  private wave(i: number): number { return Math.hypot((i % N) - 3.5, ((i / N) | 0) - 3.5) * 95; }

  /** Whether `shape` fits anywhere on the plot (read from the bits: a few ANDs, nothing built). */
  private fitsAnywhere(s: GameState, shape: Shape): boolean {
    const rows = s.rows;
    for (let y = 0; y + shape.h <= N; y++) for (let x = 0; x + shape.w <= N; x++) {
      let ok = true;
      for (let j = 0; j < shape.h; j++) if (rows[y + j]! & (shape.rows[j]! << x)) { ok = false; break; }
      if (ok) return true;
    }
    return false;
  }
}
