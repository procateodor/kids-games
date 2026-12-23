import { WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';
import type { LookId } from '../looks';

/** One backdrop's colours: the ground, the darker patches on it, and the three small things strewn over it. */
export interface Ground { ground: string; patch: string; tuft: string; bits: readonly [string, string, string]; heart: string }

/**
 * The backdrop's colours: the theme's own (kit) and what the game mixes from them for each of its four meadows.
 * The board itself is DOM (ui/Board.tsx) and takes the theme's variables directly; this is only what lies behind it.
 */
export interface Palette extends ThemePalette { looks: Record<LookId, Ground> }

/** Reads the palette from `el`'s computed custom properties, so the backdrop follows the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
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
        ground: soft(hue.gold[500], 0.72, 0.14), patch: soft(hue.orange[500], 0.68, 0.22), tuft: soft(hue.orange[700], 0.5, 0.42),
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
