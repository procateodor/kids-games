import { NO_BLEED, type Bleed } from '../../kit/run';
import { BLACK, WHITE, mixRGB, readThemePalette, rgb } from '../../kit/palette';
import type { Layout } from './layout';

/*
 * The ground the baskets stand on (D-177), drawn on the stage's canvas, which lies under the baskets (they are DOM,
 * Board.tsx) and, full screen, under the bar and the keys too: a meadow to the screen's edges, flat as the cast is, and
 * a picnic cloth under the baskets, a slab with a darker lip that frames where the game is played. Nothing here moves
 * and nothing takes a touch: the picture is painted when the screen's size, the baskets' places or the theme change,
 * never once a frame.
 */

const TAU = Math.PI * 2;
/** The meadow is laid out on a lattice of this many CSS pixels, from the screen's top left corner. */
const CELL = 92;
/** A tuft's three blades: how far each leans and how tall it is, in CSS pixels. */
const TUFT = [[-7, 11], [0, 16], [7, 12]] as const;

/** A whole number scrambled into [0, 1): what grows in a cell of the meadow comes from the cell's own place. */
function noise(n: number): number {
  let h = Math.imul(n | 0, 0x9e3779b1);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

export interface GroundPalette {
  meadow: string;
  patch: string;
  tuft: string;
  flowers: readonly string[];
  heart: string;
  /** The picnic cloth: its face, the band round its edge, and the darker lip under it. */
  cloth: string;
  clothBand: string;
  clothLip: string;
}

/** Reads the ground's colours from `el`'s computed custom properties, so it follows the brand theme and the night theme. */
export function readGroundPalette(el: Element): GroundPalette {
  const { card, hue, brand, dark } = readThemePalette(el);
  // the cloth is a warm pale rose by day and a dim plum at night: quiet beside the straw of the baskets and the treats
  const cloth = dark ? mixRGB(card, hue.pink[500], 0.12) : mixRGB(hue.pink[500], WHITE, 0.86);
  return {
    meadow: rgb(dark ? mixRGB(card, brand[700], 0.16) : mixRGB(brand[100], WHITE, 0.45)),
    patch: rgb(dark ? mixRGB(card, brand[700], 0.26) : mixRGB(brand[100], brand[300], 0.1)),
    tuft: rgb(dark ? mixRGB(card, brand[700], 0.5) : mixRGB(brand[100], brand[300], 0.55)),
    flowers: dark
      ? [rgb(mixRGB(hue.pink[500], card, 0.5)), rgb(mixRGB(WHITE, card, 0.5))]
      : [rgb(mixRGB(hue.pink[500], WHITE, 0.45)), rgb(WHITE)],
    heart: rgb(dark ? mixRGB(hue.gold[500], card, 0.45) : mixRGB(hue.gold[500], WHITE, 0.2)),
    cloth: rgb(cloth),
    clothBand: rgb(dark ? mixRGB(cloth, hue.pink[500], 0.14) : mixRGB(hue.pink[500], WHITE, 0.7)),
    clothLip: rgb(dark ? mixRGB(cloth, BLACK, 0.4) : mixRGB(hue.pink[500], WHITE, 0.55)),
  };
}

export class GroundRenderer {
  private readonly ctx: CanvasRenderingContext2D;
  private pal: GroundPalette;
  private layout: Layout | null = null;
  private cssW = 0;
  private cssH = 0;
  private dpr = 1;
  private bleed: Bleed = NO_BLEED;

  constructor(private readonly canvas: HTMLCanvasElement, palette: GroundPalette) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Baskets: no 2D canvas');
    this.ctx = ctx;
    this.pal = palette;
  }

  setPalette(palette: GroundPalette): void {
    this.pal = palette;
    this.paint();
  }

  /** The baskets' places, in the box's own coordinates (`layoutFor`). */
  setLayout(layout: Layout | null): void {
    this.layout = layout;
    this.paint();
  }

  resize(width: number, height: number, dpr: number, bleed: Bleed = NO_BLEED): void {
    this.bleed = bleed;
    // the canvas is the whole screen when it bleeds: its store covers it all
    const fullW = Math.max(1, width + bleed.left + bleed.right);
    const fullH = Math.max(1, height + bleed.top + bleed.bottom);
    // flat shapes gain nothing past two device pixels per CSS pixel, and a large screen is capped at about four million
    // pixels (as the other boards, D-133)
    this.dpr = Math.max(0.5, Math.min(2, dpr, Math.sqrt(4_200_000 / (fullW * fullH))));
    const w = Math.max(1, Math.round(fullW * this.dpr));
    const h = Math.max(1, Math.round(fullH * this.dpr));
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    this.cssW = fullW;
    this.cssH = fullH;
    this.paint();
  }

  /** The cloth under the baskets, in the screen's coordinates: round the baskets, their keys' reach and the room over them. */
  private cloth(): { x: number; y: number; w: number; h: number; r: number } | null {
    const l = this.layout;
    if (!l || !l.baskets.length) return null;
    let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
    for (const b of l.baskets) {
      x0 = Math.min(x0, b.x); x1 = Math.max(x1, b.x + l.basketW);
      y0 = Math.min(y0, b.y - l.headroom); y1 = Math.max(y1, b.y + l.basketH);
    }
    // a little round the baskets, but never past the box: the cloth is where the game is played, and the bar and the keys
    // lie round it on the meadow
    const pad = l.cell * 0.45;
    const bx0 = Math.max(2, x0 - pad);
    const by0 = Math.max(2, y0 - pad * 0.4);
    const bx1 = Math.min(l.width - 2, x1 + pad);
    const by1 = Math.min(l.height - 6, y1 + pad);
    return { x: this.bleed.left + bx0, y: this.bleed.top + by0, w: bx1 - bx0, h: by1 - by0, r: Math.min(36, l.cell * 0.45) };
  }

  private paint(): void {
    if (!this.cssW) return;
    const { ctx, pal } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = pal.meadow;
    ctx.fillRect(0, 0, this.cssW, this.cssH);
    const cloth = this.cloth();
    const clear = 14;
    const cols = Math.ceil(this.cssW / CELL) + 1;
    const rows = Math.ceil(this.cssH / CELL) + 1;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const id = r * 7919 + c * 104729;
      const what = noise(id);
      if (what >= 0.7) continue;
      const x = (c + 0.2 + noise(id + 1) * 0.6) * CELL;
      const y = (r + 0.2 + noise(id + 2) * 0.6) * CELL;
      const big = what < 0.24 ? 1.5 * (22 + noise(id + 3) * 18) : 14;
      // nothing grows under the cloth or close to it
      if (cloth && x + big > cloth.x - clear && x - big < cloth.x + cloth.w + clear && y + big > cloth.y - clear && y - big < cloth.y + cloth.h + clear) continue;
      if (what < 0.24) this.patch(x, y, 22 + noise(id + 3) * 18);
      else if (what < 0.58) this.tuft(x, y, 0.8 + noise(id + 3) * 0.5);
      else this.flower(x, y, pal.flowers[Math.floor(noise(id + 3) * pal.flowers.length)]!, 0.7 + noise(id + 4) * 0.3);
    }
    if (cloth) {
      const { x, y, w, h, r } = cloth;
      const lip = Math.max(4, r * 0.18);
      ctx.fillStyle = pal.clothLip;
      ctx.beginPath(); ctx.roundRect(x, y + lip, w, h, r); ctx.fill();
      ctx.fillStyle = pal.cloth;
      ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
      // a band a little in from the edge: a hem, so it reads as a cloth and not a card
      const inset = Math.max(6, r * 0.32);
      ctx.strokeStyle = pal.clothBand;
      ctx.lineWidth = Math.max(3, r * 0.16);
      ctx.beginPath(); ctx.roundRect(x + inset, y + inset, w - inset * 2, h - inset * 2, Math.max(4, r - inset)); ctx.stroke();
    }
  }

  /** A darker round of grass. */
  private patch(x: number, y: number, r: number): void {
    const { ctx } = this;
    ctx.fillStyle = this.pal.patch;
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.5, r * 0.62, 0, 0, TAU); ctx.fill();
  }

  /** A tuft: three blades from one foot, one shape. */
  private tuft(x: number, y: number, k: number): void {
    const { ctx } = this;
    ctx.fillStyle = this.pal.tuft;
    ctx.beginPath();
    for (const [lean, tall] of TUFT) {
      ctx.moveTo(x + (lean * 0.5 - 3) * k, y);
      ctx.quadraticCurveTo(x + (lean * 0.7 - 2) * k, y - tall * 0.6 * k, x + lean * k, y - tall * k);
      ctx.quadraticCurveTo(x + (lean * 0.7 + 2.4) * k, y - tall * 0.5 * k, x + (lean * 0.5 + 3) * k, y);
      ctx.closePath();
    }
    ctx.fill();
  }

  /** A small flower: five round petals about a middle. */
  private flower(x: number, y: number, petal: string, k: number): void {
    const { ctx } = this;
    ctx.fillStyle = petal;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU - Math.PI / 2;
      const px = x + Math.cos(a) * 5.2 * k;
      const py = y + Math.sin(a) * 5.2 * k;
      ctx.moveTo(px + 3.9 * k, py);
      ctx.arc(px, py, 3.9 * k, 0, TAU);
    }
    ctx.fill();
    ctx.fillStyle = this.pal.heart;
    ctx.beginPath(); ctx.arc(x, y, 2.9 * k, 0, TAU); ctx.fill();
  }
}
