import { NO_BLEED, type Bleed } from '../../kit/run';
import type { Palette } from './palette';

const TAU = Math.PI * 2;
/** The meadow is laid out on a lattice of this many CSS pixels: each cell of it holds a tuft, a flower, a patch or nothing. */
const CELL = 88;

/** A whole number scrambled into [0, 1): what grows in a cell of the meadow comes from the cell's own place. */
function noise(n: number): number {
  let h = Math.imul(n | 0, 0x9e3779b1);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/**
 * The meadow under the cards (Canvas 2D; D-163), flat as the cast and the icons are: a ground, darker patches, tufts
 * of grass and a few small flowers, each at a fixed place of its own, so a board that changes size uncovers more
 * meadow and never rearranges it. The cards lie over it as DOM (ui/Board.tsx), and nothing here moves: the picture is
 * drawn once for a size and a theme, not once a frame. Full screen (D-177) the meadow runs on past the table's box to
 * the screen's edges, under the bar and the keys; its lattice then starts at the screen's corner, not the box's.
 */
export class MeadowRenderer {
  private readonly ctx: CanvasRenderingContext2D;
  private pal: Palette;
  private cssW = 0;
  private cssH = 0;
  private dpr = 1;
  private dirty = true;

  constructor(private readonly canvas: HTMLCanvasElement, palette: Palette) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Pairs: no 2D canvas');
    this.ctx = ctx;
    this.pal = palette;
  }

  setPalette(palette: Palette): void {
    this.pal = palette;
    this.dirty = true;
  }

  resize(width: number, height: number, dpr: number, bleed: Bleed = NO_BLEED): void {
    // the canvas is the whole screen when it bleeds: its store covers it all
    const fullW = Math.max(1, width + bleed.left + bleed.right);
    const fullH = Math.max(1, height + bleed.top + bleed.bottom);
    // flat shapes gain nothing past two device pixels per CSS pixel, and a large screen is capped at about four million
    // pixels (as the other boards, D-133): the full screen's store is larger than the box's was
    this.dpr = Math.max(0.5, Math.min(2, dpr, Math.sqrt(4_200_000 / (fullW * fullH))));
    const w = Math.max(1, Math.round(fullW * this.dpr));
    const h = Math.max(1, Math.round(fullH * this.dpr));
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    this.cssW = fullW;
    this.cssH = fullH;
    this.dirty = true;
  }

  /** Called every frame by the loop; paints only when the size or the theme has changed since the last time. */
  draw(): void {
    if (!this.dirty) return;
    this.dirty = false;
    const { ctx, pal } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = pal.ground;
    ctx.fillRect(0, 0, this.cssW, this.cssH);
    const cols = Math.ceil(this.cssW / CELL) + 1;
    const rows = Math.ceil(this.cssH / CELL) + 1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const id = r * 7919 + c * 104729;
        const what = noise(id);
        const x = (c + 0.2 + noise(id + 1) * 0.6) * CELL;
        const y = (r + 0.2 + noise(id + 2) * 0.6) * CELL;
        if (what < 0.3) this.patch(x, y, 22 + noise(id + 3) * 20);
        else if (what < 0.62) this.tuft(x, y, 0.8 + noise(id + 3) * 0.5);
        else if (what < 0.8) this.flower(x, y, pal.flowers[Math.floor(noise(id + 3) * pal.flowers.length)]!, 0.8 + noise(id + 4) * 0.4);
      }
    }
  }

  /** A darker round of grass: two discs joined, drawn as one shape. */
  private patch(x: number, y: number, r: number): void {
    const { ctx } = this;
    ctx.fillStyle = this.pal.patch;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.5, r * 0.62, 0, 0, TAU);
    ctx.fill();
  }

  /** A tuft: three blades from one foot, one shape. */
  private tuft(x: number, y: number, k: number): void {
    const { ctx } = this;
    ctx.fillStyle = this.pal.tuft;
    ctx.beginPath();
    for (const [lean, tall] of [[-7, 11], [0, 16], [7, 12]] as const) {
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
    ctx.beginPath();
    ctx.arc(x, y, 2.9 * k, 0, TAU);
    ctx.fill();
  }
}
