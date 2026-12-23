import { WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from './palette';
import { NO_BLEED, type Bleed } from './run';

/** The four grounds a table of page elements can stand on: flowers, a lily pond, autumn leaves, a night with fireflies. */
export type GroundId = 'meadow' | 'pond' | 'autumn' | 'night';

/** One backdrop's colours: the ground, the darker patches on it, and the three small things strewn over it. */
export interface Ground { ground: string; patch: string; tuft: string; bits: readonly [string, string, string]; heart: string }

/**
 * The backdrop's colours: the theme's own (kit) and what the game mixes from them for each of the four grounds.
 * The board itself is DOM and takes the theme's variables directly; this is only what lies behind it.
 */
export interface GroundPalette extends ThemePalette { looks: Record<GroundId, Ground> }

/** Reads the palette from `el`'s computed custom properties, so the backdrop follows the brand theme and the night theme. */
export function readGroundPalette(el: Element): GroundPalette {
  const t = readThemePalette(el);
  const { card, hue, brand, dark } = t;
  // by night everything sinks into the card's own dark; by day it is light and soft, so the white cards stand clear of it
  const soft = (c: RGB, light: number, deep: number): string => rgb(dark ? mixRGB(card, c, deep) : mixRGB(c, WHITE, light));
  const sky: RGB = hue.blue[300];
  const dusk: RGB = mixRGB(hue.night[900], hue.purple[700], 0.35);
  return {
    ...t,
    looks: {
      meadow: {
        ground: soft(brand[100], 0.45, 0.16), patch: soft(mixRGB(brand[100], brand[300], 0.3), 0.3, 0.26), tuft: soft(brand[300], 0.25, 0.5),
        bits: [soft(hue.pink[500], 0.25, 0.55), soft(hue.gold[500], 0, 0.5), soft(WHITE, 0, 0.55)], heart: soft(hue.orange[500], 0, 0.6),
      },
      pond: {
        ground: soft(sky, 0.62, 0.2), patch: soft(sky, 0.42, 0.32), tuft: soft(hue.green[500], 0.35, 0.5),
        bits: [soft(hue.green[500], 0.2, 0.55), soft(hue.green[700], 0.3, 0.5), soft(WHITE, 0, 0.5)], heart: soft(hue.pink[500], 0.1, 0.6),
      },
      autumn: {
        ground: soft(dark ? hue.orange[700] : hue.gold[500], 0.72, 0.2), patch: soft(hue.orange[500], 0.68, 0.24), tuft: soft(hue.orange[700], 0.5, 0.42),
        bits: [soft(hue.orange[500], 0.2, 0.55), soft(hue.red[500], 0.3, 0.5), soft(hue.gold[500], 0.1, 0.55)], heart: soft(hue.orange[700], 0.2, 0.6),
      },
      night: {
        ground: rgb(dark ? mixRGB(card, dusk, 0.55) : mixRGB(dusk, hue.blue[700], 0.3)), patch: rgb(dark ? mixRGB(card, dusk, 0.8) : mixRGB(dusk, hue.blue[700], 0.12)),
        tuft: rgb(mixRGB(dusk, hue.green[700], dark ? 0.35 : 0.5)),
        bits: [rgb(mixRGB(hue.gold[500], WHITE, 0.2)), rgb(mixRGB(WHITE, sky, 0.3)), rgb(mixRGB(hue.gold[500], WHITE, 0.55))], heart: rgb(hue.gold[500]),
      },
    },
  };
}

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
 * What lies behind the board (Canvas 2D; D-202), flat as the cast and the icons are. Câte sunt? opens its four with
 * stars; Isteții has one for each chapter (D-206). The board itself is DOM, with real keys; nothing here moves, so the picture is painted once for a size, a theme and a look,
 * not once a frame, and nothing is left running behind a panel. Full screen (D-177) it runs on past the board's box
 * to the screen's edges; its lattice starts at the screen's corner, so a box that changes size uncovers more of the
 * same meadow and never rearranges it.
 */
export class GroundRenderer {
  /** Under reduced motion nothing changes: the backdrop never moves anyway. */
  reducedMotion = false;
  /** How many times the backdrop was painted (the tests hold it to once per change). */
  paints = 0;
  private readonly ctx: CanvasRenderingContext2D;
  private pal: GroundPalette;
  private look: GroundId = 'meadow';
  private cssW = 0;
  private cssH = 0;
  private dpr = 1;
  private dirty = true;

  constructor(private readonly canvas: HTMLCanvasElement, palette: GroundPalette) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('the ground: no 2D canvas');
    this.ctx = ctx;
    this.pal = palette;
  }

  setPalette(palette: GroundPalette): void {
    this.pal = palette;
    this.dirty = true;
  }

  setLook(look: GroundId): void {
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
