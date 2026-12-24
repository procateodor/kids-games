import { inPlace, placeOf, type Place } from '../../kit/place';
import { NO_BLEED, type Bleed } from '../../kit/run';
import { FULL, N } from '../engine/plot';
import { SHAPES } from '../engine/shapes';
import { FREE, WEED, type BlocksEvent, type GameState, type Shape } from '../engine/types';
import { heldOrigin, layoutFor, trayCellFor, type Layout } from './layout';
import type { Palette } from './palette';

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
  /** The beds it would complete there (as the engine's `fullBeds`). */
  lit: number;
  /** Let go over its place: drawn planted until the next step plants it. */
  planting: boolean;
  /** Show each place's key (1, 2, 3) in its corner. */
  keys: boolean;
}

export const newView = (): View => ({ rev: 1, slot: -1, holdId: 0, carried: false, px: 0, py: 0, lifted: false, gx: -1, gy: 0, fits: false, lit: 0, planting: false, keys: false });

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

interface Bloom { on: boolean; x: number; y: number; cell: number; from: number }
interface Petal { on: boolean; color: string; x: number; y: number; vx: number; vy: number; life: number; max: number; size: number }
interface Popup { on: boolean; x: number; y: number; text: string; born: number; big: boolean }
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
  private readonly blooms: Bloom[] = Array.from({ length: N * N }, () => ({ on: false, x: 0, y: 0, cell: 0, from: 0 }));
  private readonly petals: Petal[] = Array.from({ length: MAX_PETALS }, () => ({ on: false, color: '', x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 1 }));
  private readonly popups: Popup[] = Array.from({ length: 6 }, () => ({ on: false, x: 0, y: 0, text: '', born: 0, big: false }));
  private readonly glides: Glide[] = Array.from({ length: 3 }, () => ({ on: false, shape: 0, x: 0, y: 0, scale: 1, slot: 0, from: 0 }));
  /** When the tray's patches were dealt, by their ids: a patch not seen before grows in. */
  private readonly seen: number[] = [0, 0, 0];
  private readonly dealtAt: number[] = [-1e9, -1e9, -1e9];
  private holdId = -1;
  private heldAt = 0;
  /** The patch in hand leans after the hand: how far, and where it was. */
  private tilt = 0;
  private handX = 0;
  /** The beds being picked (the engine's bits), where from, since when, and whether the pick is one of a chain or of several. */
  private readonly run = { at: -1e9, rows: 0, cols: 0, x: 3.5, y: 3.5, big: false };
  private rescueAt = -1e9;
  private rescueSlot = -1;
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
    for (const p of this.petals) p.on = false;
    for (const p of this.popups) p.on = false;
    for (const g of this.glides) g.on = false;
    this.seen.fill(0);
    this.dealtAt.fill(-1e9);
    this.busyUntil = 0;
    this.run.at = this.rescueAt = this.wonAt = this.lostAt = this.sweptAt = this.hop.at = this.shown.at = -1e9;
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
    // the flower a picked cell opens into: five petals round a heart
    const fl = this.sheet(cell, cell);
    if (fl) {
      const [c, ctx] = fl;
      const cx = cell / 2;
      const cy = cell / 2 - foot / 2;
      ctx.fillStyle = pal.petal;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * TAU) / 5;
        const px = cx + Math.cos(a) * cell * 0.2;
        const py = cy + Math.sin(a) * cell * 0.2;
        ctx.moveTo(px + cell * 0.15, py);
        ctx.arc(px, py, cell * 0.15, 0, TAU);
      }
      ctx.fill();
      ctx.fillStyle = pal.heart;
      ctx.beginPath(); ctx.arc(cx, cy, cell * 0.12, 0, TAU); ctx.fill();
      this.flower = c;
    }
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
    this.lawn = this.bleeds ? this.paintLawn() : null;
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
      case 6: // a sunflower
        for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; oval(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.36, 0.22, a); }
        ctx.fill();
        ctx.fillStyle = deep;
        ctx.beginPath(); oval(0, 0, 0.44, 0.44); ctx.fill();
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
    ] as const;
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
    // where the screen is wide enough: the watering can on one side, the basket on the other
    const left = ax + l.slab.x;
    const right = fullW - (ax + last.x + last.w);
    if (!l.under && Math.min(left, right) > 76) {
      this.can(g, left * 0.52, ay + l.h - 26, Math.min(52, left * 0.3));
      this.basket(g, fullW - right * 0.48, ay + l.h - 26, Math.min(52, right * 0.32));
    }
    return c;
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
    g.fillStyle = pal.lawnPatch;
    g.beginPath(); g.ellipse(x, y + r * 0.02, r * 1.25, r * 0.22, 0, 0, TAU); g.fill();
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
    g.fillStyle = pal.lawnPatch;
    g.beginPath(); g.ellipse(x, y + r * 0.02, r * 1.2, r * 0.22, 0, 0, TAU); g.fill();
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
          const shape = SHAPES[e.shape]!;
          this.lastX = e.x + shape.w / 2 - 0.5;
          this.lastY = e.y + shape.h / 2 - 0.5;
          for (const [cx, cy] of shape.cells) {
            const i = (e.y + cy) * N + e.x + cx;
            // (a cell planted again while its last bloom is still closing: the bloom gives way)
            this.blooms[i]!.on = false;
            if (this.reducedMotion) continue;
            this.settled[i] = now;
            // crumbs of earth fly from under it
            this.puff(e.x + cx + 0.15 + this.rand() * 0.7, e.y + cy + 0.85, 0, this.pal.crumb, 0.7);
          }
          this.busy(now + SETTLE_MS);
          break;
        }
        case 'pick': {
          let sx = 0;
          let sy = 0;
          const big = e.beds > 1 || e.chain > 1;
          if (!this.reducedMotion) {
            const q = this.run;
            q.at = now; q.rows = e.rows; q.cols = e.cols; q.x = this.lastX + 0.5; q.y = this.lastY + 0.5; q.big = big;
            this.busy(now + RUN_MS);
          }
          for (let i = 0; i < e.cells.length; i++) {
            const c = e.cells[i]!;
            sx += c.x; sy += c.y;
            this.settled[c.y * N + c.x] = -1e9;
            if (this.reducedMotion) continue;
            const b = this.blooms[c.y * N + c.x]!;
            const far = Math.max(Math.abs(c.x - this.lastX), Math.abs(c.y - this.lastY));
            b.on = true; b.x = c.x; b.y = c.y; b.cell = c.cell; b.from = now + far * BLOOM_STAGGER_MS;
            this.busy(b.from + BLOOM_MS);
            // (the longer the chain, the more petals, and golden ones among them)
            const many = Math.min(3, Math.max(e.beds, e.chain));
            for (let k = 0; k < many; k++) if ((i + k) % 2 === 0) this.puff(c.x + 0.5, c.y + 0.5, b.from + BLOOM_MS * 0.3 - now, k % 2 ? this.pal.heart : this.pal.petal, 1 + k * 0.2);
          }
          this.popup(sx / e.cells.length + 0.5, sy / e.cells.length + 0.5, `+${e.points}`, now, big);
          break;
        }
        case 'sweep':
          this.popup(N / 2, N / 2 - 1.2, `+${e.points}`, now + 1, true);
          if (!this.reducedMotion) { this.sweptAt = now + 260; this.busy(this.sweptAt + 1500); }
          break;
        case 'win':
          this.wonAt = now;
          if (!this.reducedMotion) this.busy(now + PARTY_MS);
          break;
        case 'lose':
          this.lostAt = now;
          if (!this.reducedMotion) this.busy(now + LOSS_MS);
          break;
        case 'rescue': {
          if (!this.reducedMotion) {
            this.rescueAt = now; this.rescueSlot = e.kind === 'seedling' ? e.slot : -1;
            this.busy(now + RESCUE_MS);
            if (e.kind === 'clearing') {
              const q = this.run;
              q.at = now; q.rows = 1 << e.row; q.cols = 0; q.x = 0; q.y = e.row + 0.5; q.big = true;
            }
          }
          // a row cleared by the boost (D-174): its cells bloom away as a pick's do, with no points to show
          if (e.kind !== 'clearing') break;
          for (let i = 0; i < e.cells.length; i++) {
            const c = e.cells[i]!;
            this.settled[c.y * N + c.x] = -1e9;
            if (this.reducedMotion) continue;
            const b = this.blooms[c.y * N + c.x]!;
            b.on = true; b.x = c.x; b.y = c.y; b.cell = c.cell; b.from = now + c.x * BLOOM_STAGGER_MS;
            this.busy(b.from + BLOOM_MS);
            this.puff(c.x + 0.5, c.y + 0.5, b.from + BLOOM_MS * 0.3 - now);
          }
          break;
        }
        default:
      }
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

  private popup(x: number, y: number, text: string, now: number, big: boolean) {
    const slot = this.popups.find((p) => !p.on) ?? this.popups.reduce((a, b) => (a.born < b.born ? a : b));
    slot.on = true; slot.x = x; slot.y = y; slot.text = text; slot.born = now; slot.big = big;
    this.busy(now + POPUP_MS);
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
    for (let i = 0; i < shape.cells.length; i++) {
      const c = shape.cells[i]!;
      this.stamp(shape.kind, x + c[0] * size, y + c[1] * size, size);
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
    if (this.ground) ctx.drawImage(this.ground, slab.x, slab.y, slab.w, slab.h);

    const moving = !this.reducedMotion;
    const won = s.status === 'won' && moving ? now - this.wonAt : -1;
    const lost = s.status === 'lost' && moving ? (now - this.lostAt) / LOSS_MS : -1;
    const lift = view.slot >= 0 && view.fits && !view.planting ? view.lit : 0;
    // what is planted (a cell just planted settles from a little larger)
    for (let i = 0; i < N * N; i++) {
      const kind = s.cells[i]!;
      if (kind === FREE) continue;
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

    const held = view.slot >= 0 ? s.tray[view.slot] : null;
    const heldShape = held ? SHAPES[held.shape]! : null;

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
      if (view.lit && view.fits) {
        ctx.fillStyle = pal.lit;
        const rows = view.lit & FULL;
        const cols = view.lit >> N;
        ctx.beginPath();
        for (let i = 0; i < N; i++) {
          if (rows & (1 << i)) ctx.roundRect(plotX, plotY + i * cell, cell * N, cell, cell * 0.24);
          if (cols & (1 << i)) ctx.roundRect(plotX + i * cell, plotY, cell, cell * N, cell * 0.24);
        }
        ctx.fill();
      }
    }

    // beds in bloom: the cell's slab with a flower opening on it, then both shrinking away
    if (this.flower) for (const b of this.blooms) {
      if (!b.on) continue;
      const t = (now - b.from) / BLOOM_MS;
      if (t >= 1) { b.on = false; continue; }
      const x = plotX + b.x * cell;
      const y = plotY + b.y * cell;
      if (t < 0) { this.stamp(b.cell, x, y, cell); continue; }
      const open = easeOutBack(clamp01(t / 0.4));
      const gone = t < 0.45 ? 0 : (t - 0.45) / 0.55;
      const k = 1 - gone * gone;
      ctx.globalAlpha = k;
      const size = cell * (0.4 + 0.6 * k);
      this.stamp(b.cell, x + (cell - size) / 2, y + (cell - size) / 2, size);
      const fs = cell * open * (0.5 + 0.5 * k);
      ctx.drawImage(this.flower, x + (cell - fs) / 2, y + (cell - fs) / 2 - gone * cell * 0.2, fs, fs);
      ctx.globalAlpha = 1;
    }

    // the light that runs along the beds as they are picked, both ways from the patch that completed them
    const run = (now - this.run.at) / RUN_MS;
    if (run >= 0 && run < 1) {
      const q = this.run;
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

    // a garden left bare: a ring of flowers opens from its middle to its edges and closes again
    const swept = now - this.sweptAt;
    if (swept >= 0 && swept < 1500 && s.status === 'playing') for (let i = 0; i < N * N; i++) {
      if (s.cells[i] !== FREE) continue;
      const t = (swept - this.wave(i) * 0.8) / 760;
      if (t > 0 && t < 1) this.bloomAt((i % N) + 0.5, ((i / N) | 0) + 0.5, t < 0.5 ? easeOutBack(t * 2) : 1 - ((t - 0.5) * 2) ** 2, (t - 0.5) * 0.8);
    }
    // the win: every bare cell flowers, and the flowers sway
    if (s.status === 'won') for (let i = 0; i < N * N; i++) {
      if (s.cells[i] !== FREE || this.blooms[i]!.on) continue;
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
      const shape = SHAPES[patch.shape]!;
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
      const shape = SHAPES[showing.shape]!;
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
      const shape = SHAPES[g.shape]!;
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
      for (let i = 0; i < heldShape.cells.length; i++) { const c = heldShape.cells[i]!; ctx.rect(c[0] * scale + off * 0.6, c[1] * scale + off, scale, scale); }
      ctx.fill();
      this.patch(heldShape, 0, 0, scale);
      ctx.restore();
    } else { this.tilt = 0; this.handX = view.px; }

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
