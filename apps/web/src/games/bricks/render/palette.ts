import { BLACK, WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';
import type { PlacedPalette } from '../../kit/place';
import type { PowerKind } from '../engine/types';
import type { LookId } from '../looks';

/** A flat thing's three tones: its face, the darker lip under it and a light for its sheen. */
export interface Tone { face: string; edge: string; light: string }

/** The Wall's colours: the theme's own (kit) and what the game mixes from them. */
export interface Palette extends ThemePalette, PlacedPalette<Palette> {
  sky: string;
  field: string;
  /** The faint lines of the field's floor. */
  fieldLine: string;
  /** The field's edge: the sides the ball bounces off. */
  fieldEdge: string;
  grass: string;
  grassDark: string;
  /** What stands behind the field: the far hills, the trees on them, the clouds, the sun (the moon in the evening). */
  hill: string;
  hillNear: string;
  tree: Tone;
  trunk: string;
  cloud: string;
  sun: string;
  sunRim: string;
  /** On the grass: its tufts, the flowers and their hearts, the frog's pond. */
  tuft: string;
  flowers: readonly [string, string, string];
  heart: string;
  water: string;
  waterRim: string;
  /** The six block colours: red, orange, yellow, green, blue, purple. */
  hues: readonly Tone[];
  stone: Tone;
  stoneSpeck: string;
  gift: Tone;
  gold: Tone;
  band: string;
  crack: string;
  ball: Tone & { ring: string; stripe: string };
  looks: Record<LookId, Tone & { stripes?: readonly string[] }>;
  power: Record<PowerKind | 'coin', Tone>;
  net: string;
  /** A dandelion's puff: near white, with a darker rim that shows it on the pale field. */
  puff: Tone;
  danger: string;
  /** The arch round the field: its wood, the vine on it; and the far hills seen through it. */
  post: Tone;
  vine: Tone;
  fieldFar: string;
  fieldNear: string;
  white: string;
  /** How much of its light a thing that only floats by keeps: at night the ball is the brightest there is. */
  air: number;
  inkText: string;
  flash: RGB;
}

const tone = (c: RGB, dark: boolean): Tone => ({ face: rgb(c), edge: rgb(mixRGB(c, BLACK, dark ? 0.38 : 0.26)), light: rgb(mixRGB(c, WHITE, 0.45)) });

/** Reads the palette from `el`'s computed custom properties, so the field follows the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { card, hue, brand, dark, ink } = t;
  const yellow: RGB = mixRGB(hue.gold[500], WHITE, 0.3);
  const amber: RGB = mixRGB(hue.gold[500], hue.orange[500], 0.5);
  const wood = mixRGB(hue.orange[700], hue.gold[500], 0.35);
  // the day goes by with the chapters: the morning, a golden afternoon, the evening
  // (gold over a blue or purple brand would be grey: the golden chapter's meadow is green under every brand)
  const green = { 300: mixRGB(hue.green[500], WHITE, 0.2), 500: hue.green[500], 700: hue.green[700] };
  const land = (lit: RGB, share: number, base: Record<300 | 500 | 700, RGB> = brand) => {
    const near = mixRGB(base[300], lit, share);
    const far = mixRGB(base[500], lit, share);
    const leaf = mixRGB(hue.green[700], lit, share * 0.9);
    const by = (c: RGB, light: number, deep: number) => rgb(dark ? mixRGB(card, c, deep) : mixRGB(c, WHITE, light));
    return {
      grass: rgb(dark ? mixRGB(card, mixRGB(base[700], lit, share * 0.6), 0.5) : near), grassDark: rgb(dark ? mixRGB(card, mixRGB(base[700], lit, share * 0.6), 0.72) : far),
      hill: by(far, 0.62, 0.24), hillNear: by(far, 0.42, 0.34), tuft: rgb(dark ? mixRGB(card, base[500], 0.62) : mixRGB(far, hue.green[700], 0.25)),
      tree: { face: by(leaf, 0.3, 0.42), edge: by(leaf, 0.14, 0.3), light: by(leaf, 0.44, 0.52) }, trunk: by(hue.orange[700], 0.35, 0.4),
    };
  };
  const light = (c: RGB, sky: number, meadow: RGB) => ({
    fieldFar: rgb(dark ? mixRGB(card, mixRGB(c, meadow, 0.5), 0.14) : mixRGB(mixRGB(c, WHITE, 0.85), meadow, 0.1)), fieldNear: rgb(dark ? mixRGB(card, meadow, 0.17) : mixRGB(mixRGB(c, WHITE, 0.85), meadow, 0.24)),
    sky: rgb(dark ? mixRGB(mixRGB(card, hue.night[900], 0.55), c, 0.14) : mixRGB(c, WHITE, sky)),
    field: rgb(dark ? mixRGB(card, c, 0.09) : mixRGB(c, WHITE, 0.89)), fieldLine: rgb(dark ? mixRGB(card, mixRGB(c, WHITE, 0.5), 0.09) : mixRGB(c, WHITE, 0.76)),
    fieldEdge: rgb(dark ? mixRGB(card, mixRGB(c, WHITE, 0.4), 0.3) : mixRGB(c, WHITE, 0.34)),
  });
  const moon: RGB = mixRGB(hue.gold[500], WHITE, 0.72);
  return {
    ...t,
    ...land(hue.green[500], 0),
    places: [
      {},
      { ...light(mixRGB(hue.gold[500], hue.orange[500], 0.35), 0.66, hue.green[500]), ...land(hue.gold[500], 0.34, green), sun: rgb(dark ? mixRGB(card, moon, 0.8) : mixRGB(hue.orange[500], hue.gold[500], 0.5)), sunRim: rgb(hue.orange[500], dark ? 0.12 : 0.3) },
      { ...light(mixRGB(hue.purple[500], hue.blue[500], 0.3), 0.6, mixRGB(hue.blue[700], hue.purple[500], 0.3)), ...land(mixRGB(hue.blue[700], hue.purple[700], 0.35), 0.3), sun: rgb(dark ? mixRGB(card, moon, 0.8) : moon), sunRim: rgb(WHITE, dark ? 0.1 : 0.5) },
    ],
    ...light(hue.blue[300], 0.72, brand[500]),
    sky: rgb(dark ? mixRGB(card, hue.night[900], 0.55) : mixRGB(hue.blue[300], WHITE, 0.72)),
    field: rgb(dark ? mixRGB(card, hue.blue[700], 0.12) : mixRGB(hue.blue[300], WHITE, 0.88)),
    fieldLine: rgb(dark ? mixRGB(card, mixRGB(hue.blue[300], WHITE, 0.4), 0.09) : mixRGB(hue.blue[300], WHITE, 0.74)),
    fieldEdge: rgb(dark ? mixRGB(card, mixRGB(hue.blue[300], WHITE, 0.4), 0.3) : mixRGB(hue.blue[300], WHITE, 0.3)),
    cloud: rgb(dark ? mixRGB(card, WHITE, 0.13) : WHITE, dark ? 1 : 0.85),
    sun: rgb(dark ? mixRGB(card, moon, 0.8) : mixRGB(hue.gold[500], WHITE, 0.2)),
    sunRim: rgb(hue.gold[500], dark ? 0.12 : 0.34),
    flowers: dark ? [rgb(mixRGB(card, WHITE, 0.7)), rgb(mixRGB(card, hue.pink[500], 0.7)), rgb(mixRGB(card, hue.gold[500], 0.7))] : [rgb(WHITE), rgb(mixRGB(hue.pink[500], WHITE, 0.25)), rgb(yellow)],
    heart: rgb(dark ? mixRGB(card, hue.orange[500], 0.7) : hue.orange[500]),
    water: rgb(dark ? mixRGB(card, hue.blue[500], 0.42) : mixRGB(hue.blue[300], WHITE, 0.3)),
    waterRim: rgb(dark ? mixRGB(card, hue.blue[700], 0.5) : mixRGB(hue.blue[500], WHITE, 0.1)),
    hues: [tone(hue.red[500], dark), tone(hue.orange[500], dark), tone(yellow, dark), tone(hue.green[500], dark), tone(hue.blue[500], dark), tone(hue.purple[500], dark)],
    stone: tone(dark ? mixRGB(card, WHITE, 0.3) : mixRGB(ink, WHITE, 0.52), dark),
    stoneSpeck: rgb(dark ? mixRGB(card, WHITE, 0.18) : mixRGB(ink, WHITE, 0.38)),
    gift: tone(dark ? mixRGB(hue.pink[500], card, 0.15) : mixRGB(hue.pink[500], WHITE, 0.12), dark),
    gold: tone(amber, dark),
    band: rgb(dark ? mixRGB(card, WHITE, 0.85) : WHITE),
    crack: rgb(mixRGB(hue.night[900], ink, 0.3)),
    // white with a red stripe and a dark rim: a white ball on the pale field was hard to follow
    ball: { face: rgb(dark ? mixRGB(card, WHITE, 0.94) : WHITE), edge: rgb(dark ? mixRGB(card, WHITE, 0.5) : mixRGB(ink, WHITE, 0.55)), light: rgb(WHITE), ring: rgb(dark ? mixRGB(hue.night[900], card, 0.3) : mixRGB(hue.night[900], ink, 0.5)), stripe: rgb(hue.red[500]) },
    looks: {
      plank: tone(wood, dark),
      leaf: tone(hue.green[500], dark),
      cloud: tone(mixRGB(hue.blue[300], WHITE, 0.25), dark),
      rainbow: { ...tone(hue.purple[500], dark), stripes: [rgb(hue.red[500]), rgb(hue.orange[500]), rgb(yellow), rgb(hue.green[500]), rgb(hue.blue[500]), rgb(hue.purple[500])] },
    },
    power: { wide: tone(hue.green[500], dark), multi: tone(hue.orange[500], dark), slow: tone(hue.purple[500], dark), net: tone(hue.blue[500], dark), comet: tone(mixRGB(hue.red[500], hue.orange[500], 0.25), dark), kite: tone(mixRGB(hue.blue[500], hue.green[500], 0.4), dark), coin: tone(hue.gold[500], dark) },
    net: rgb(hue.blue[500]),
    puff: { face: rgb(dark ? mixRGB(card, WHITE, 0.88) : WHITE), edge: rgb(dark ? mixRGB(card, WHITE, 0.42) : mixRGB(ink, WHITE, 0.42)), light: rgb(WHITE) },
    post: tone(dark ? mixRGB(card, wood, 0.55) : mixRGB(wood, WHITE, 0.28), dark),
    vine: tone(dark ? mixRGB(card, hue.green[500], 0.62) : mixRGB(hue.green[500], hue.green[700], 0.35), dark),
    danger: rgb(hue.red[500]),
    white: rgb(dark ? mixRGB(card, WHITE, 0.94) : WHITE), air: dark ? 0.5 : 1,
    inkText: rgb(dark ? mixRGB(card, WHITE, 0.9) : mixRGB(hue.night[900], ink, 0.4)),
    flash: WHITE,
  };
}
