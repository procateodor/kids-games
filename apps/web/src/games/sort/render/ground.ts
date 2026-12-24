import { NO_BLEED, type Bleed } from '../../kit/run';
import type { Place } from '../../kit/place';
import { paintScenery, readSceneryPalette, type SceneSpec, type SceneryPalette } from '../../kit/scenery';
import type { Layout } from './layout';

/*
 * The ground the baskets stand on (D-177), drawn on the stage's canvas, which lies under the baskets (they are DOM,
 * Board.tsx) and, full screen, under the bar and the keys too: the chapter's place to the screen's edges, flat as the
 * cast is. The baskets stand on the grass itself, each on a darker round of it at its foot (D-178: the picnic cloth
 * under them read as a card on the world, and the owner wants no card round where the game is played). Nothing here
 * moves and nothing takes a touch: the place is painted off the screen when its size, the baskets' places, the theme or
 * the chapter change, and copied from there; never once a frame.
 */

const TAU = Math.PI * 2;

/** A chapter's place: the orchard's edge, the farm yard, the evening fair. Nothing in them is one of the treats. */
const PLACES: Readonly<Record<Place, SceneSpec>> = {
  1: { seed: 31, season: 'spring', hour: 'day', props: [{ what: 'house', side: 1, at: 0.7, tall: 0.75, back: true }, { what: 'tree', side: -1, at: 0.55, tall: 0.95, back: true }, { what: 'birch', side: -1, at: 1.5, tall: 0.7, back: true }, { what: 'fence', side: 1, at: 1.8, tall: 0.4, back: true, wide: true }, { what: 'bush', side: -1, at: 0.7, tall: 0.55, wide: true }, { what: 'mushroom', side: 1, at: 0.65, tall: 0.7, wide: true }] },
  2: { seed: 36, season: 'autumn', hour: 'warm', props: [{ what: 'barn', side: -1, at: 0.65, tall: 0.95, back: true }, { what: 'windmill', side: 1, at: 0.6, tall: 1, back: true }, { what: 'fence', side: 1, at: 1.7, tall: 0.4, back: true }, { what: 'hay', side: -1, at: 0.7, tall: 0.6, wide: true }, { what: 'well', side: 1, at: 0.7, tall: 0.9, wide: true }] },
  3: { seed: 33, season: 'summer', hour: 'dusk', props: [{ what: 'bigtop', side: 1, at: 0.75, tall: 1, back: true }, { what: 'balloon', side: -1, at: 1.55, tall: 0.65, up: 0.75, back: true }, { what: 'stall', side: -1, at: 0.6, tall: 0.75, back: true }, { what: 'lantern', side: -1, at: 0.4, tall: 1, wide: true }] },
};

export type GroundPalette = SceneryPalette;
/** Reads the ground's colours from `el`'s computed custom properties, so it follows the brand theme and the night theme. */
export const readGroundPalette = readSceneryPalette;

/**
 * The fair's strings of small flags, across the sky over the things' way up: on a phone the baskets leave no room for
 * its tent and its stall, and this is what says where they stand. Pale, small and clear of the things, which rise
 * no higher than `under`; painted with the place, once.
 */
export function fairFlags(ctx: CanvasRenderingContext2D, W: number, under: number, pal: Readonly<SceneryPalette>): void {
  const inks = pal.inks.summer;
  const colors = [inks.pink, inks.gold, inks.blue, inks.white, inks.purple];
  const strings = Math.max(1, Math.round(W / 420));
  const span = W / strings;
  const long = Math.min(17, span * 0.045);
  const n = Math.round(span / (long * 1.75));
  const sag = Math.min(26, span * 0.07);
  const top = under - sag - long;
  const at = (t: number) => top + sag * 4 * t * (1 - t);
  ctx.globalAlpha = 0.8;
  for (let s = 0; s < strings; s++) {
    ctx.fillStyle = inks.woodDeep;
    ctx.beginPath();
    for (let i = 0; i <= n; i++) ctx.lineTo((s + i / n) * span, at(i / n));
    for (let i = n; i >= 0; i--) ctx.lineTo((s + i / n) * span, at(i / n) + 1.4);
    ctx.fill();
    for (let c = 0; c < colors.length; c++) {
      ctx.fillStyle = colors[c]!;
      ctx.beginPath();
      for (let i = c; i < n; i += colors.length) {
        const a = (i + 0.16) / n;
        const b = (i + 0.84) / n;
        ctx.moveTo((s + a) * span, at(a) + 1); ctx.lineTo((s + b) * span, at(b) + 1); ctx.lineTo((s + (a + b) / 2) * span, at((a + b) / 2) + long);
      }
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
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
  /** The place as painted, off the screen. */
  private readonly picture = document.createElement('canvas');

  constructor(private readonly canvas: HTMLCanvasElement, palette: GroundPalette, private place: Place = 1) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Baskets: no 2D canvas');
    this.ctx = ctx;
    this.pal = palette;
  }

  setPalette(palette: GroundPalette): void {
    this.pal = palette;
    this.paint();
  }

  setPlace(place: Place): void {
    if (place === this.place) return;
    this.place = place;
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
    const { ctx, pal, picture, cssW: W, cssH: H } = this;
    const scene = PLACES[this.place];
    const l = this.layout;
    const n = this.clearings();
    const keep = this.keep;
    picture.width = this.canvas.width;
    picture.height = this.canvas.height;
    const off = picture.getContext('2d');
    if (off) {
      off.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      // the land begins behind the first row of baskets, a little under their rims: every basket has grass under its foot
      const first = l?.baskets[0];
      const horizon = first && l ? Math.min(H * 0.62, this.bleed.top + first.y + l.basketH * (l.rows > 1 ? 0.12 : 0.34)) : H * 0.4;
      paintScenery(off, W, H, scene, pal, {
        horizon,
        // nothing grows on a basket's place or close to it: nothing there may look like something to play
        taken: (left, top, right, bottom) => {
          // (nor among the keys: under the baskets, or beside them on a screen held sideways; nor behind the bar)
          if ((this.bleed.right > 40 && right > W - this.bleed.right) || (this.bleed.bottom > 40 && bottom > H - this.bleed.bottom) || bottom < this.bleed.top + 20) return true;
          for (let i = 0; i < n; i++) if (right > keep[i * 4]! && left < keep[i * 4 + 2]! && bottom > keep[i * 4 + 1]! && top < keep[i * 4 + 3]!) return true;
          return false;
        },
      });
      if (this.place === 3 && first && l) fairFlags(off, W, this.bleed.top + first.y - l.headroom * 0.86, pal);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(picture, 0, 0);
    // each basket stands on a darker round of grass at its foot: flat, no lip and no shadow, so the baskets are set in
    // the meadow rather than floating over it
    if (!l) return;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = pal.land[scene.season][3];
    ctx.globalAlpha = 0.4;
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
    ctx.globalAlpha = 1;
  }
}
