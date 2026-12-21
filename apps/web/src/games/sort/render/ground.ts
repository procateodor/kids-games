import { NO_BLEED, type Bleed } from '../../kit/run';
import { WHITE, mixRGB, readThemePalette, rgb } from '../../kit/palette';
import type { Layout } from './layout';

/*
 * The ground the baskets stand on (D-177), drawn on the stage's canvas, which lies under the baskets (they are DOM,
 * Board.tsx) and, full screen, under the bar and the keys too: a meadow to the screen's edges, flat as the cast is. The
 * baskets stand on the meadow itself, each on a darker round of grass at its foot (D-178: the picnic cloth under them
 * read as a card on the world, and the owner wants no card round where the game is played). Nothing here moves and
 * nothing takes a touch: the picture is painted when the screen's size, the baskets' places or the theme change, never
 * once a frame.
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
}

/** Reads the ground's colours from `el`'s computed custom properties, so it follows the brand theme and the night theme. */
export function readGroundPalette(el: Element): GroundPalette {
  const { card, hue, brand, dark } = readThemePalette(el);
  return {
    meadow: rgb(dark ? mixRGB(card, brand[700], 0.16) : mixRGB(brand[100], WHITE, 0.45)),
    patch: rgb(dark ? mixRGB(card, brand[700], 0.26) : mixRGB(brand[100], brand[300], 0.1)),
    tuft: rgb(dark ? mixRGB(card, brand[700], 0.5) : mixRGB(brand[100], brand[300], 0.55)),
    flowers: dark
      ? [rgb(mixRGB(hue.pink[500], card, 0.5)), rgb(mixRGB(WHITE, card, 0.5))]
      : [rgb(mixRGB(hue.pink[500], WHITE, 0.45)), rgb(WHITE)],
    heart: rgb(dark ? mixRGB(hue.gold[500], card, 0.45) : mixRGB(hue.gold[500], WHITE, 0.2)),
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
  /** The meadow's clearings, four numbers a basket (`clearings`). */
  private keep = new Float64Array(0);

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

  /**
   * What the meadow keeps clear, in the screen's coordinates: each basket with the room over it and a little air round
   * both, so no flower or tuft grows in among the baskets and the things (nothing there may look like something to
   * play), while the meadow still runs on between them. Written into `keep` (four numbers a basket); returns how many.
   */
  private clearings(): number {
    const l = this.layout;
    if (!l) return 0;
    const n = l.baskets.length;
    if (this.keep.length < n * 4) this.keep = new Float64Array(n * 4);
    const air = 14;
    const pad = l.cell * 0.2;
    for (let i = 0; i < n; i++) {
      const b = l.baskets[i]!;
      this.keep[i * 4] = this.bleed.left + b.x - pad - air;
      this.keep[i * 4 + 1] = this.bleed.top + b.y - l.headroom - air;
      this.keep[i * 4 + 2] = this.bleed.left + b.x + l.basketW + pad + air;
      this.keep[i * 4 + 3] = this.bleed.top + b.y + l.basketH + l.cell * 0.3 + air;
    }
    return n;
  }
  private paint(): void {
    if (!this.cssW) return;
    const { ctx, pal } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = pal.meadow;
    ctx.fillRect(0, 0, this.cssW, this.cssH);
    const n = this.clearings();
    const keep = this.keep;
    const cols = Math.ceil(this.cssW / CELL) + 1;
    const rows = Math.ceil(this.cssH / CELL) + 1;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const id = r * 7919 + c * 104729;
      const what = noise(id);
      if (what >= 0.7) continue;
      const x = (c + 0.2 + noise(id + 1) * 0.6) * CELL;
      const y = (r + 0.2 + noise(id + 2) * 0.6) * CELL;
      const big = what < 0.24 ? 1.5 * (22 + noise(id + 3) * 18) : 14;
      // nothing grows on a basket's place or close to it
      let near = false;
      for (let i = 0; i < n && !near; i++) near = x + big > keep[i * 4]! && x - big < keep[i * 4 + 2]! && y + big > keep[i * 4 + 1]! && y - big < keep[i * 4 + 3]!;
      if (near) continue;
      if (what < 0.24) this.patch(x, y, 22 + noise(id + 3) * 18);
      else if (what < 0.58) this.tuft(x, y, 0.8 + noise(id + 3) * 0.5);
      else this.flower(x, y, pal.flowers[Math.floor(noise(id + 3) * pal.flowers.length)]!, 0.7 + noise(id + 4) * 0.3);
    }
    // each basket stands on a darker round of grass at its foot: flat, no lip and no shadow, so the baskets are set in
    // the meadow rather than floating over it
    const l = this.layout;
    if (l) {
      ctx.fillStyle = pal.patch;
      ctx.beginPath();
      for (const b of l.baskets) {
        const x = this.bleed.left + b.x + l.basketW / 2;
        const y = this.bleed.top + b.y + l.basketH - l.cell * 0.04;
        const rx = l.basketW * 0.58;
        const ry = Math.max(4, l.cell * 0.2);
        ctx.moveTo(x + rx, y);
        ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
      }
      ctx.fill();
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
