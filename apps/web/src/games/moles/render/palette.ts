import { BLACK, WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';
import type { GiftKind } from '../engine/types';

/** A flat thing's three tones: its face, the darker lip under it and a light for its sheen. */
export interface Tone { face: string; edge: string; light: string }

/** The garden's colours: the theme's own (kit) and what the game mixes from them. */
export interface Palette extends ThemePalette {
  soil: string;
  /** The lighter rows the burrows and the carrots stand in. */
  soilRow: string;
  pebble: string;
  grass: string;
  grassDark: string;
  fence: Tone;
  /** A burrow: the mound round it, the dark of the hole, the crumbs that wiggle before something rises. */
  mound: Tone;
  hole: string;
  crumb: string;
  /** The moles: plain, quick (lighter) and golden; their belly and muzzle, nose, paws, teeth and eyes. */
  mole: Tone;
  quick: Tone;
  gold: Tone;
  belly: string;
  nose: string;
  paw: string;
  tooth: string;
  eye: string;
  /** What they wear: the pot, the quick one's scarf, the sleepy one's nightcap, and the looks. */
  pot: Tone;
  scarf: string;
  cap: Tone;
  straw: Tone;
  petals: readonly string[];
  shades: string;
  carrot: Tone;
  leaf: Tone;
  /** The gifts: the colour of each, and the scarecrow's sack and stick. */
  power: Record<GiftKind, string>;
  sunCore: string;
  sack: Tone;
  stick: string;
  key: Tone;
  keyText: string;
  cursor: string;
  cursorEdge: string;
  white: string;
  inkText: string;
}

const tone = (c: RGB, dark: boolean): Tone => ({ face: rgb(c), edge: rgb(mixRGB(c, BLACK, dark ? 0.36 : 0.26)), light: rgb(mixRGB(c, WHITE, 0.45)) });

/** Reads the palette from `el`'s computed custom properties, so the garden follows the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { card, hue, brand, dark, ink } = t;
  const earth: RGB = mixRGB(hue.orange[700], hue.night[900], 0.34);
  const soil: RGB = dark ? mixRGB(card, earth, 0.4) : mixRGB(earth, WHITE, 0.5);
  const mole: RGB = dark ? mixRGB(earth, WHITE, 0.14) : mixRGB(earth, hue.night[900], 0.12);
  return {
    ...t,
    soil: rgb(soil),
    soilRow: rgb(mixRGB(soil, WHITE, dark ? 0.06 : 0.16)),
    pebble: rgb(mixRGB(soil, BLACK, dark ? 0.2 : 0.1)),
    grass: rgb(dark ? mixRGB(card, brand[700], 0.5) : brand[300]),
    grassDark: rgb(dark ? mixRGB(card, brand[700], 0.72) : brand[500]),
    fence: { face: rgb(dark ? mixRGB(card, WHITE, 0.7) : mixRGB(hue.gold[500], WHITE, 0.84)), edge: rgb(dark ? mixRGB(card, WHITE, 0.42) : mixRGB(mixRGB(hue.gold[500], WHITE, 0.84), earth, 0.3)), light: rgb(WHITE) },
    mound: { face: rgb(mixRGB(soil, WHITE, dark ? 0.14 : 0.3)), edge: rgb(mixRGB(soil, BLACK, dark ? 0.3 : 0.2)), light: rgb(mixRGB(soil, WHITE, 0.5)) },
    hole: rgb(dark ? mixRGB(hue.night[900], BLACK, 0.45) : mixRGB(earth, hue.night[900], 0.62)),
    crumb: rgb(dark ? mixRGB(soil, WHITE, 0.3) : mixRGB(earth, WHITE, 0.12)),
    mole: tone(mole, dark),
    quick: tone(mixRGB(hue.orange[500], earth, 0.42), dark),
    gold: tone(mixRGB(hue.gold[500], hue.orange[500], 0.22), dark),
    belly: rgb(mixRGB(mole, WHITE, 0.52)),
    nose: rgb(hue.pink[500]),
    paw: rgb(mixRGB(hue.pink[500], WHITE, 0.38)),
    tooth: rgb(WHITE),
    eye: rgb(mixRGB(hue.night[900], BLACK, 0.2)),
    pot: tone(hue.blue[500], dark),
    scarf: rgb(hue.red[500]),
    cap: tone(hue.purple[500], dark),
    straw: tone(mixRGB(hue.gold[500], WHITE, 0.3), dark),
    petals: [rgb(hue.pink[500]), rgb(WHITE), rgb(hue.purple[500]), rgb(hue.gold[500]), rgb(hue.blue[300])],
    shades: rgb(hue.night[900]),
    carrot: { face: rgb(hue.orange[500]), edge: rgb(hue.orange[700]), light: rgb(mixRGB(hue.orange[500], WHITE, 0.4)) },
    leaf: { face: rgb(hue.green[500]), edge: rgb(hue.green[700]), light: rgb(mixRGB(hue.green[500], WHITE, 0.4)) },
    power: { slow: rgb(hue.purple[500]), sun: rgb(hue.gold[500]), scare: rgb(hue.orange[500]) },
    sunCore: rgb(mixRGB(earth, hue.night[900], 0.2)),
    sack: tone(mixRGB(hue.gold[500], WHITE, 0.55), dark),
    stick: rgb(mixRGB(earth, WHITE, 0.2)),
    key: { face: rgb(card), edge: rgb(mixRGB(card, dark ? BLACK : ink, dark ? 0.45 : 0.3)), light: rgb(WHITE) },
    keyText: rgb(ink),
    cursor: rgb(dark ? mixRGB(card, WHITE, 0.94) : WHITE),
    cursorEdge: rgb(mixRGB(earth, BLACK, 0.35)),
    white: rgb(dark ? mixRGB(card, WHITE, 0.94) : WHITE),
    inkText: rgb(dark ? mixRGB(card, WHITE, 0.92) : mixRGB(hue.night[900], ink, 0.35)),
  };
}
