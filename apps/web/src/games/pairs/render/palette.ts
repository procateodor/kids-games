import { WHITE, mixRGB, readThemePalette, rgb, type ThemePalette } from '../../kit/palette';

/** The meadow's colours: the theme's own (kit) and what Pairs mixes from them. The cards themselves are DOM and take the theme's variables directly. */
export interface Palette extends ThemePalette {
  /** The meadow under the cards, the darker patches on it and the tufts of grass. */
  ground: string;
  patch: string;
  tuft: string;
  /** The small flowers: their petals, by kind, and their middle. */
  flowers: readonly string[];
  heart: string;
}

/** Reads the palette from `el`'s computed custom properties, so the meadow follows the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { card, hue, brand, dark } = t;
  return {
    ...t,
    ground: rgb(dark ? mixRGB(card, brand[700], 0.16) : mixRGB(brand[100], WHITE, 0.45)),
    patch: rgb(dark ? mixRGB(card, brand[700], 0.28) : mixRGB(brand[100], brand[300], 0.12)),
    tuft: rgb(dark ? mixRGB(card, brand[700], 0.55) : mixRGB(brand[100], brand[300], 0.6)),
    flowers: dark
      ? [rgb(mixRGB(hue.pink[500], card, 0.45)), rgb(mixRGB(hue.gold[500], card, 0.5)), rgb(mixRGB(WHITE, card, 0.45))]
      : [rgb(mixRGB(hue.pink[500], WHITE, 0.25)), rgb(hue.gold[500]), rgb(WHITE)],
    heart: rgb(dark ? mixRGB(hue.orange[500], card, 0.4) : hue.orange[500]),
  };
}
