import { WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';
import { readSceneryPalette, type SceneryPalette } from '../../kit/scenery';
import type { LookId } from '../looks';

/** One backdrop's colours: the ground and the two kinds of small marks strewn over it. */
export interface Ground { ground: string; mark: string; more: string }

/**
 * The backdrop's colours: the theme's own (kit) and what the game mixes from them for each of its four tables. The
 * board itself is DOM (ui/Board.tsx) and takes the theme's variables directly; this is only what lies behind it.
 */
export interface Palette extends ThemePalette { looks: Record<LookId, Ground>; scenery: SceneryPalette }

/** Reads the palette from `el`'s computed custom properties, so the backdrop follows the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { card, hue, brand, dark } = t;
  // by night everything sinks into the card's own dark; by day it is light and soft, so the cards stand clear of it
  const soft = (c: RGB, light: number, deep: number): string => rgb(dark ? mixRGB(card, c, deep) : mixRGB(c, WHITE, light));
  const dusk: RGB = mixRGB(hue.night[900], hue.purple[700], 0.35);
  return {
    ...t,
    scenery: readSceneryPalette(el),
    looks: {
      paper: { ground: soft(hue.gold[500], 0.86, 0.08), mark: soft(hue.orange[500], 0.66, 0.2), more: soft(hue.pink[500], 0.66, 0.2) },
      meadow: { ground: soft(brand[100], 0.4, 0.16), mark: soft(brand[300], 0.3, 0.42), more: soft(hue.gold[500], 0.2, 0.45) },
      sea: { ground: soft(hue.blue[300], 0.6, 0.2), mark: soft(hue.blue[300], 0.3, 0.38), more: soft(WHITE, 0, 0.4) },
      night: {
        ground: rgb(dark ? mixRGB(card, dusk, 0.55) : mixRGB(dusk, hue.blue[700], 0.3)),
        mark: rgb(mixRGB(hue.gold[500], WHITE, 0.3)), more: rgb(mixRGB(WHITE, hue.blue[300], 0.4)),
      },
    },
  };
}
