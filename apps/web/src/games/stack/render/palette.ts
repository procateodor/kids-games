import { BLACK, WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';
import { contrastLift } from '@/platform/settings/theme';
import type { PlacedPalette } from '../../kit/place';
import type { LookId } from '../looks';

/** A flat thing's three tones: its face, the darker lip under it and a light for its sheen. */
export interface Tone { face: string; edge: string; light: string }

/** How many steps the sky takes from the meadow's morning to the night among the stars. */
export const SKY_STEPS = 48;

/** The Tower's colours: the theme's own (kit) and what the game mixes from them. */
export interface Palette extends ThemePalette, PlacedPalette<Palette> {
  /** The sky by height: `SKY_STEPS + 1` colours from the ground up. */
  sky: readonly string[];
  hillFar: string;
  hill: string;
  grass: string;
  grassDark: string;
  tree: Tone;
  /** A crown's lit side; tufts of grass and the three colours of the flowers in it. */
  treeLit: string;
  tuft: string;
  petals: readonly string[];
  trunk: string;
  cloud: string;
  sun: Tone;
  star: string;
  /** The plain woods, by look (the painted look takes `hues`). */
  wood: Record<Exclude<LookId, 'paint'>, Tone>;
  /** Red, orange, yellow, green, blue, purple. */
  hues: readonly Tone[];
  grain: string;
  log: Tone;
  logEnd: string;
  gift: Tone;
  /** The horseshoe, and the lane it draws from. */
  magnet: Tone;
  ribbon: string;
  base: Tone;
  fresh: Tone;
  gold: Tone;
  leaf: string;
  /** The plank's shadow on the tower, and the rope from the shop. */
  shade: string;
  rope: string;
  level: Tone;
  glass: string;
  ok: string;
  danger: string;
  tag: string;
  white: string;
  inkText: string;
  /** The points that rise: the gold of a perfect drop, and the rim round every number. */
  popGold: string;
  popRim: string;
  /** The dark rim under the wind's white arrows. */
  arrowRim: string;
}

const tone = (c: RGB, dark: boolean): Tone => ({ face: rgb(c), edge: rgb(mixRGB(c, BLACK, dark ? 0.38 : 0.26)), light: rgb(mixRGB(c, WHITE, 0.45)) });

/** Reads the palette from `el`'s computed custom properties, so the meadow follows the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { card, hue, brand, dark, ink } = t;
  const yellow: RGB = mixRGB(hue.gold[500], WHITE, 0.3);
  const amber: RGB = mixRGB(hue.gold[500], hue.orange[500], 0.4);
  const pine: RGB = mixRGB(mixRGB(hue.orange[700], hue.gold[500], 0.5), WHITE, dark ? 0.08 : 0.22);
  const bark: RGB = mixRGB(hue.orange[700], hue.night[900], 0.38);
  // the sky: the morning over the meadow, a deeper blue higher up, dusk, then night
  const day: RGB = dark ? mixRGB(card, hue.night[900], 0.5) : mixRGB(hue.blue[300], WHITE, 0.7);
  const high: RGB = dark ? mixRGB(card, hue.blue[700], 0.22) : mixRGB(hue.blue[300], WHITE, 0.3);
  const dusk: RGB = dark ? mixRGB(hue.night[900], hue.purple[700], 0.3) : mixRGB(hue.purple[700], hue.blue[700], 0.45);
  const night: RGB = mixRGB(hue.night[900], hue.purple[700], 0.12);
  const climb = (day: RGB, high: RGB): string[] => Array.from({ length: SKY_STEPS + 1 }, (_, i) => {
    const k = i / SKY_STEPS;
    return rgb(k < 0.4 ? mixRGB(day, high, k / 0.4) : k < 0.75 ? mixRGB(high, dusk, (k - 0.4) / 0.35) : mixRGB(dusk, night, (k - 0.75) / 0.25));
  });
  const lit = (leaf: RGB, sun: RGB = mixRGB(hue.gold[500], WHITE, 0.3)): RGB => (dark ? mixRGB(mixRGB(card, leaf, 0.6), WHITE, 0.08) : mixRGB(leaf, sun, 0.24));
  const leaf: RGB = mixRGB(hue.green[500], hue.green[700], 0.35);
  // the meadow by chapter: the morning, a golden afternoon, then the windy uplands under an evening sky
  const land = (c: RGB, leaf: RGB, sun?: RGB): Partial<Palette> => ({
    hillFar: rgb(dark ? mixRGB(card, c, 0.24) : mixRGB(c, WHITE, 0.5)), hill: rgb(dark ? mixRGB(card, c, 0.36) : mixRGB(c, WHITE, 0.26)),
    grass: rgb(dark ? mixRGB(card, c, 0.52) : mixRGB(c, WHITE, 0.08)), grassDark: rgb(dark ? mixRGB(card, c, 0.68) : mixRGB(c, hue.green[700], 0.4)),
    tree: tone(dark ? mixRGB(card, leaf, 0.6) : leaf, dark), treeLit: rgb(lit(leaf, sun)), tuft: rgb(dark ? mixRGB(card, c, 0.86) : mixRGB(c, hue.green[700], 0.55)),
  });
  // the golden afternoon's hill is the palest a plank is seen against
  const gilt = mixRGB(mixRGB(hue.green[500], WHITE, 0.2), hue.gold[500], 0.35);
  const golden = mixRGB(card, gilt, 0.36);
  const petal = (c: RGB): string => rgb(dark ? mixRGB(c, card, 0.35) : c);
  return {
    ...t,
    places: [
      {},
      // (green under every brand: gold over a blue one would be grey)
      { sky: climb(dark ? mixRGB(day, hue.orange[500], 0.08) : mixRGB(hue.gold[500], WHITE, 0.68), dark ? high : mixRGB(mixRGB(hue.blue[300], hue.orange[500], 0.18), WHITE, 0.4)), ...land(gilt, mixRGB(hue.green[500], hue.gold[600], 0.4)) },
      { sky: climb(dark ? mixRGB(day, hue.purple[700], 0.14) : mixRGB(mixRGB(hue.pink[500], hue.orange[500], 0.55), WHITE, 0.68), dark ? high : mixRGB(mixRGB(hue.purple[500], hue.blue[300], 0.45), WHITE, 0.36)), ...land(mixRGB(hue.green[500], hue.blue[700], 0.34), mixRGB(hue.green[700], hue.blue[700], 0.4), mixRGB(hue.green[500], WHITE, 0.45)) },
    ],
    sky: climb(day, high),
    hillFar: rgb(dark ? mixRGB(card, brand[700], 0.28) : mixRGB(brand[300], WHITE, 0.45)),
    hill: rgb(dark ? mixRGB(card, brand[700], 0.42) : mixRGB(brand[300], WHITE, 0.15)),
    grass: rgb(dark ? mixRGB(card, brand[700], 0.6) : brand[300]),
    grassDark: rgb(dark ? mixRGB(card, brand[700], 0.8) : brand[500]),
    tree: tone(dark ? mixRGB(card, hue.green[700], 0.6) : leaf, dark),
    treeLit: rgb(lit(dark ? hue.green[700] : leaf)),
    tuft: rgb(dark ? mixRGB(card, brand[700], 0.95) : mixRGB(brand[500], brand[700], 0.3)),
    petals: [petal(WHITE), petal(mixRGB(hue.pink[500], WHITE, 0.2)), petal(mixRGB(hue.gold[500], WHITE, 0.15))],
    trunk: rgb(dark ? mixRGB(card, bark, 0.7) : bark),
    cloud: rgb(dark ? mixRGB(card, WHITE, 0.16) : WHITE),
    sun: tone(dark ? mixRGB(card, WHITE, 0.8) : yellow, dark),
    star: rgb(mixRGB(yellow, WHITE, 0.5)),
    wood: {
      pine: tone(pine, dark),
      birch: tone(dark ? mixRGB(card, WHITE, 0.72) : mixRGB(WHITE, hue.gold[500], 0.1), dark),
      gold: tone(amber, dark),
    },
    hues: [tone(hue.red[500], dark), tone(hue.orange[500], dark), tone(yellow, dark), tone(hue.green[500], dark), tone(contrastLift(hue.blue[500], golden), dark), tone(hue.purple[500], dark)],
    grain: rgb(mixRGB(hue.night[900], bark, 0.5)),
    log: tone(contrastLift(mixRGB(bark, hue.orange[700], 0.25), golden), dark),
    logEnd: rgb(mixRGB(pine, WHITE, 0.35)),
    gift: tone(contrastLift(dark ? mixRGB(hue.pink[500], card, 0.15) : mixRGB(hue.pink[500], WHITE, 0.1), golden), dark),
    ribbon: rgb(dark ? mixRGB(card, WHITE, 0.9) : WHITE),
    base: tone(dark ? mixRGB(card, WHITE, 0.32) : mixRGB(ink, WHITE, 0.5), dark),
    fresh: tone(mixRGB(pine, WHITE, 0.4), dark),
    gold: tone(mixRGB(hue.gold[500], WHITE, 0.08), dark),
    leaf: rgb(hue.green[500]),
    shade: rgb(hue.night[900], dark ? 0.36 : 0.17),
    rope: rgb(mixRGB(hue.gold[600], WHITE, 0.2)),
    level: tone(mixRGB(hue.gold[500], hue.orange[700], 0.3), dark),
    glass: rgb(dark ? mixRGB(card, WHITE, 0.85) : WHITE),
    magnet: tone(hue.red[500], dark),
    ok: rgb(hue.green[500]),
    danger: rgb(hue.red[500]),
    tag: rgb(dark ? mixRGB(card, WHITE, 0.12) : WHITE),
    white: rgb(dark ? mixRGB(card, WHITE, 0.94) : WHITE),
    inkText: rgb(dark ? mixRGB(card, WHITE, 0.9) : mixRGB(hue.night[900], ink, 0.4)),
    popGold: rgb(dark ? hue.gold[500] : mixRGB(hue.gold[600], hue.orange[700], 0.35)),
    popRim: rgb(dark ? hue.night[900] : WHITE),
    arrowRim: rgb(mixRGB(hue.night[900], hue.blue[700], 0.5)),
  };
}
