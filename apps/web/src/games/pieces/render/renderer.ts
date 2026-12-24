import { NO_BLEED, type Bleed } from '../../kit/run';
import { overTheCards, paintScenery } from '../../kit/scenery';
import type { LookId } from '../looks';
import { placeOf } from '../places';
import type { Palette } from './palette';

const TAU = Math.PI * 2;
/** The backdrop is laid out on a lattice of this many CSS pixels: each cell holds one small mark or nothing. */
const CELL = 84;

/** A whole number scrambled into [0, 1): what lies in a cell comes from the cell's own place. */
function noise(n: number): number {
  let h = Math.imul(n | 0, 0x9e3779b1);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/**
 * What lies behind the board (Canvas 2D; D-203), flat as the cast and the icons are: one of four tables a child
 * opens with stars (dotted paper, the meadow's grass, the sea's waves, a starry sky). The board itself is DOM
 * (ui/Board.tsx), with real keys; nothing here moves, so the picture is painted once for a size, a theme and a look,
 * not once a frame, and nothing is left running behind a panel. Full screen (D-177) it runs on past the board's box
 * to the screen's edges; its lattice starts at the screen's corner, so a box that changes size uncovers more of the
 * same table and never rearranges it. Under the look's marks lies the land of the chapter (places.ts), with what stands
 * there at the two sides.
 */
export class PiecesRenderer {
  /** Under reduced motion nothing changes: the backdrop never moves anyway. */
  reducedMotion = false;
  /** How many times the backdrop was painted (the tests hold it to once per change). */
  paints = 0;
  private readonly ctx: CanvasRenderingContext2D;
  private pal: Palette;
  private look: LookId = 'paper';
  private unit = 1;
  private horizon: number | undefined;
  /** Where the board begins, from the screen's top. */
  private top = 0;
  private cssW = 0;
  private cssH = 0;
  private dpr = 1;
  private dirty = true;

  constructor(private readonly canvas: HTMLCanvasElement, palette: Palette) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Bits and Pieces: no 2D canvas');
    this.ctx = ctx;
    this.pal = palette;
  }

  setPalette(palette: Palette): void {
    this.pal = palette;
    this.dirty = true;
  }

  setLook(look: LookId): void {
    if (look === this.look) return;
    this.look = look;
    this.dirty = true;
  }

  /** The chapter being played: whose land lies round the table. */
  setUnit(unit: number): void {
    if (unit === this.unit) return;
    this.unit = unit;
    this.dirty = true;
  }

  resize(width: number, height: number, dpr: number, bleed: Bleed = NO_BLEED): void {
    // the canvas is the whole screen when it bleeds: its store covers it all
    const fullW = Math.max(1, width + bleed.left + bleed.right);
    const fullH = Math.max(1, height + bleed.top + bleed.bottom);
    // flat shapes gain nothing past two device pixels per CSS pixel, and a large screen is capped at about four million pixels (D-133)
    this.dpr = Math.max(0.5, Math.min(2, dpr, Math.sqrt(4_200_000 / (fullW * fullH))));
    const w = Math.max(1, Math.round(fullW * this.dpr));
    const h = Math.max(1, Math.round(fullH * this.dpr));
    // the same box again (the loop asks on every layout): nothing to paint
    if (this.canvas.width === w && this.canvas.height === h && this.cssW === fullW && this.cssH === fullH) return;
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    this.cssW = fullW;
    this.cssH = fullH;
    this.horizon = overTheCards(fullW, fullH, bleed, fullH > 700 ? 60 : 36);
    this.top = bleed.top;
    this.dirty = true;
  }

  /**
   * Whether the board lies over a place of the land (it is as wide as ui/Board.tsx makes it: 64rem at most). On a
   * tablet or a laptop a house or a mill behind the card and the half-clear tray showed as a slice of itself; it
   * stands beside the board, whole, or not at all. On a phone held upright the land looks out over the cards instead.
   */
  private readonly covered = (left: number, top: number, right: number, bottom: number): boolean => {
    const side = (this.cssW - Math.min(1024, this.cssW - 16)) / 2;
    return this.cssW >= 600 && right > side - 6 && left < this.cssW - side + 6 && bottom > this.top && top < this.cssH - 8;
  };

  /** Called every frame by the loop; paints only when the size, the theme or the look has changed since the last time. */
  draw(): void {
    if (!this.dirty) return;
    this.dirty = false;
    this.paints++;
    const { ctx } = this;
    const g = this.pal.looks[this.look];
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = g.ground;
    ctx.fillRect(0, 0, this.cssW, this.cssH);
    const cols = Math.ceil(this.cssW / CELL) + 1;
    const rows = Math.ceil(this.cssH / CELL) + 1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const id = r * 7919 + c * 104729;
        const what = noise(id);
        if (what > 0.72) continue;
        const x = (c + 0.2 + noise(id + 1) * 0.6) * CELL;
        const y = (r + 0.2 + noise(id + 2) * 0.6) * CELL;
        const k = 0.8 + noise(id + 3) * 0.5;
        ctx.fillStyle = what < 0.4 ? g.mark : g.more;
        this.mark(x, y, k, what < 0.4);
      }
    }
    paintScenery(ctx, this.cssW, this.cssH, placeOf(this.look, this.unit), this.pal.scenery, { landOnly: true, horizon: this.horizon, taken: this.covered });
  }

  /** The look's own small mark: a dot or a small square on the paper, a tuft, a wave, a star. */
  private mark(x: number, y: number, k: number, first: boolean): void {
    const { ctx } = this;
    ctx.beginPath();
    if (this.look === 'paper') {
      if (first) ctx.arc(x, y, 6 * k, 0, TAU);
      else { ctx.moveTo(x, y - 8 * k); ctx.lineTo(x + 7.5 * k, y + 5 * k); ctx.lineTo(x - 7.5 * k, y + 5 * k); ctx.closePath(); }
    } else if (this.look === 'meadow') {
      if (first) {
        // a tuft: three blades from one foot
        for (const [lean, tall] of [[-7, 11], [0, 16], [7, 12]] as const) {
          ctx.moveTo(x + (lean * 0.5 - 3) * k, y);
          ctx.quadraticCurveTo(x + (lean * 0.7 - 2) * k, y - tall * 0.6 * k, x + lean * k, y - tall * k);
          ctx.quadraticCurveTo(x + (lean * 0.7 + 2.4) * k, y - tall * 0.5 * k, x + (lean * 0.5 + 3) * k, y);
          ctx.closePath();
        }
      } else ctx.arc(x, y, 4.5 * k, 0, TAU);
    } else if (this.look === 'sea') {
      // a wave: a flat crescent
      ctx.moveTo(x - 16 * k, y);
      ctx.quadraticCurveTo(x, y - 12 * k, x + 16 * k, y);
      ctx.quadraticCurveTo(x, y - 5 * k, x - 16 * k, y);
    } else if (first) {
      // a star: four points
      const r = 6 * k;
      ctx.moveTo(x, y - r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.quadraticCurveTo(x, y, x, y + r);
      ctx.quadraticCurveTo(x, y, x - r, y);
      ctx.quadraticCurveTo(x, y, x, y - r);
    } else ctx.arc(x, y, 2.2 * k, 0, TAU);
    ctx.fill();
  }
}
