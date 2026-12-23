import { NO_BLEED, type Bleed } from '../../kit/run';
import type { LookId } from '../looks';
import type { Ground, Palette } from './palette';

const TAU = Math.PI * 2;
/** The backdrop is laid out on a lattice of this many CSS pixels: each cell holds a patch, a tuft, a small thing or nothing. */
const CELL = 92;

/** A whole number scrambled into [0, 1): what lies in a cell comes from the cell's own place. */
function noise(n: number): number {
  let h = Math.imul(n | 0, 0x9e3779b1);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/**
 * What lies behind the board (Canvas 2D; D-202), flat as the cast and the icons are: one of four meadows a child
 * opens with stars (flowers, a lily pond, autumn leaves, a night with fireflies). The board itself is DOM
 * (ui/Board.tsx), with real keys; nothing here moves, so the picture is painted once for a size, a theme and a look,
 * not once a frame, and nothing is left running behind a panel. Full screen (D-177) it runs on past the board's box
 * to the screen's edges; its lattice starts at the screen's corner, so a box that changes size uncovers more of the
 * same meadow and never rearranges it.
 */
export class HowManyRenderer {
  /** Under reduced motion nothing changes: the backdrop never moves anyway. */
  reducedMotion = false;
  /** How many times the backdrop was painted (the tests hold it to once per change). */
  paints = 0;
  private readonly ctx: CanvasRenderingContext2D;
  private pal: Palette;
  private look: LookId = 'meadow';
  private cssW = 0;
  private cssH = 0;
  private dpr = 1;
  private dirty = true;

  constructor(private readonly canvas: HTMLCanvasElement, palette: Palette) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('How Many: no 2D canvas');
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
    this.dirty = true;
  }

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
        const x = (c + 0.2 + noise(id + 1) * 0.6) * CELL;
        const y = (r + 0.2 + noise(id + 2) * 0.6) * CELL;
        const k = 0.8 + noise(id + 3) * 0.5;
        if (what < 0.3) this.patch(g, x, y, 22 + noise(id + 3) * 20);
        else if (what < 0.58) this.tuft(g, x, y, k);
        else if (what < 0.82) this.bit(g, x, y, k, Math.floor(noise(id + 4) * 3));
      }
    }
  }

  /** A darker round of ground (of water, in the pond): one flat oval. */
  private patch(g: Ground, x: number, y: number, r: number): void {
    const { ctx } = this;
    ctx.fillStyle = g.patch;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.5, r * 0.62, 0, 0, TAU);
    ctx.fill();
  }

  /** A tuft: three blades from one foot, one shape (reeds in the pond, dry grass in autumn, dark grass at night). */
  private tuft(g: Ground, x: number, y: number, k: number): void {
    const { ctx } = this;
    ctx.fillStyle = g.tuft;
    ctx.beginPath();
    for (const [lean, tall] of [[-7, 11], [0, 16], [7, 12]] as const) {
      ctx.moveTo(x + (lean * 0.5 - 3) * k, y);
      ctx.quadraticCurveTo(x + (lean * 0.7 - 2) * k, y - tall * 0.6 * k, x + lean * k, y - tall * k);
      ctx.quadraticCurveTo(x + (lean * 0.7 + 2.4) * k, y - tall * 0.5 * k, x + (lean * 0.5 + 3) * k, y);
      ctx.closePath();
    }
    ctx.fill();
  }

  /** The look's own small thing: a flower, a lily pad, a fallen leaf, a firefly or a star. */
  private bit(g: Ground, x: number, y: number, k: number, which: number): void {
    const { ctx } = this;
    const colour = g.bits[which % 3]!;
    ctx.fillStyle = colour;
    ctx.beginPath();
    if (this.look === 'meadow') {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU - Math.PI / 2;
        const px = x + Math.cos(a) * 5.2 * k;
        const py = y + Math.sin(a) * 5.2 * k;
        ctx.moveTo(px + 3.9 * k, py);
        ctx.arc(px, py, 3.9 * k, 0, TAU);
      }
      ctx.fill();
      ctx.fillStyle = g.heart;
      ctx.beginPath();
      ctx.arc(x, y, 2.9 * k, 0, TAU);
    } else if (this.look === 'pond') {
      // a lily pad: a disc with a notch; every third one carries a small flower
      ctx.moveTo(x, y);
      ctx.arc(x, y, 11 * k, 0.5, TAU - 0.25);
      ctx.closePath();
      if (which === 2) {
        ctx.fill();
        ctx.fillStyle = g.heart;
        ctx.beginPath();
        ctx.arc(x - 2 * k, y - 1 * k, 4.2 * k, 0, TAU);
      }
    } else if (this.look === 'autumn') {
      // a fallen leaf: two arcs meeting at two points, turned by its place
      const a = which * 1.1 + k;
      const dx = Math.cos(a) * 11 * k;
      const dy = Math.sin(a) * 11 * k;
      ctx.moveTo(x - dx, y - dy);
      ctx.quadraticCurveTo(x - dy * 0.9, y + dx * 0.9, x + dx, y + dy);
      ctx.quadraticCurveTo(x + dy * 0.9, y - dx * 0.9, x - dx, y - dy);
    } else if (which === 1) {
      // a star: four points
      const r = 5.5 * k;
      ctx.moveTo(x, y - r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.quadraticCurveTo(x, y, x, y + r);
      ctx.quadraticCurveTo(x, y, x - r, y);
      ctx.quadraticCurveTo(x, y, x, y - r);
    } else {
      // a firefly: a soft ring of its own light round a bright dot
      ctx.globalAlpha = 0.28;
      ctx.arc(x, y, 7.5 * k, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(x, y, 2.8 * k, 0, TAU);
    }
    ctx.fill();
  }
}
