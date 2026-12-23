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
  grass: string;
  grassDark: string;
  /** The six block colours: red, orange, yellow, green, blue, purple. */
  hues: readonly Tone[];
  stone: Tone;
  stoneSpeck: string;
  gift: Tone;
  gold: Tone;
  band: string;
  crack: string;
  ball: Tone;
  looks: Record<LookId, Tone & { stripes?: readonly string[] }>;
  power: Record<PowerKind | 'coin', Tone>;
  net: string;
  danger: string;
  white: string;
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
  const light = (c: RGB, sky: number) => ({
    sky: rgb(dark ? mixRGB(mixRGB(card, hue.night[900], 0.55), c, 0.14) : mixRGB(c, WHITE, sky)),
    field: rgb(dark ? mixRGB(card, c, 0.09) : mixRGB(c, WHITE, 0.89)), fieldLine: rgb(dark ? mixRGB(card, WHITE, 0.05) : mixRGB(c, WHITE, 0.78)),
  });
  return {
    ...t,
    places: [{}, light(mixRGB(hue.gold[500], hue.orange[500], 0.35), 0.66), light(mixRGB(hue.purple[500], hue.blue[500], 0.3), 0.6)],
    sky: rgb(dark ? mixRGB(card, hue.night[900], 0.55) : mixRGB(hue.blue[300], WHITE, 0.72)),
    field: rgb(dark ? mixRGB(card, hue.blue[700], 0.12) : mixRGB(hue.blue[300], WHITE, 0.88)),
    fieldLine: rgb(dark ? mixRGB(card, WHITE, 0.05) : mixRGB(hue.blue[300], WHITE, 0.76)),
    grass: rgb(dark ? mixRGB(card, brand[700], 0.5) : brand[300]),
    grassDark: rgb(dark ? mixRGB(card, brand[700], 0.72) : brand[500]),
    hues: [tone(hue.red[500], dark), tone(hue.orange[500], dark), tone(yellow, dark), tone(hue.green[500], dark), tone(hue.blue[500], dark), tone(hue.purple[500], dark)],
    stone: tone(dark ? mixRGB(card, WHITE, 0.3) : mixRGB(ink, WHITE, 0.52), dark),
    stoneSpeck: rgb(dark ? mixRGB(card, WHITE, 0.18) : mixRGB(ink, WHITE, 0.38)),
    gift: tone(dark ? mixRGB(hue.pink[500], card, 0.15) : mixRGB(hue.pink[500], WHITE, 0.12), dark),
    gold: tone(amber, dark),
    band: rgb(dark ? mixRGB(card, WHITE, 0.85) : WHITE),
    crack: rgb(mixRGB(hue.night[900], ink, 0.3)),
    ball: { face: rgb(dark ? mixRGB(card, WHITE, 0.94) : WHITE), edge: rgb(dark ? mixRGB(card, WHITE, 0.5) : mixRGB(ink, WHITE, 0.55)), light: rgb(WHITE) },
    looks: {
      plank: tone(wood, dark),
      leaf: tone(hue.green[500], dark),
      cloud: tone(mixRGB(hue.blue[300], WHITE, 0.25), dark),
      rainbow: { ...tone(hue.purple[500], dark), stripes: [rgb(hue.red[500]), rgb(hue.orange[500]), rgb(yellow), rgb(hue.green[500]), rgb(hue.blue[500]), rgb(hue.purple[500])] },
    },
    power: { wide: tone(hue.green[500], dark), multi: tone(hue.orange[500], dark), slow: tone(hue.purple[500], dark), net: tone(hue.blue[500], dark), coin: tone(hue.gold[500], dark) },
    net: rgb(hue.blue[500]),
    danger: rgb(hue.red[500]),
    white: rgb(dark ? mixRGB(card, WHITE, 0.94) : WHITE),
    inkText: rgb(dark ? mixRGB(card, WHITE, 0.9) : mixRGB(hue.night[900], ink, 0.4)),
    flash: WHITE,
  };
}
