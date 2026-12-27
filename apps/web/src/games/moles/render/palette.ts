import { BLACK, WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';
import type { PlacedPalette } from '../../kit/place';
import type { GiftKind } from '../engine/types';
import type { BirdColours } from './birds';

/** A flat thing's three tones: its face, the darker lip under it and a light for its sheen. */
export interface Tone { face: string; edge: string; light: string }

/** The garden's colours: the theme's own (kit) and what the game mixes from them. */
export interface Palette extends ThemePalette, PlacedPalette<Palette> {
  soil: string;
  /** The lighter rows the burrows and the carrots stand in. */
  soilRow: string;
  pebble: string;
  /** The grass of the paths between the beds: its ground, its darker rounds, its tufts. */
  lane: readonly [string, string, string];
  /** The sparrows on the fence. */
  bird: BirdColours;
  /** The furrow between two rows of burrows, and what grows in it: its leaves and what it bears. */
  furrow: string;
  crop: Tone;
  bloom: Tone;
  grass: string;
  grassDark: string;
  /** The bushes behind the fence. */
  bush: Tone;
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
  feather: Tone;
  sunCore: string;
  sack: Tone;
  stick: string;
  /** Laughter that catches: a laughing mouth, the empty place of a smile, the barrow's tray and its wood. */
  laugh: { mouth: string; hollow: string; tray: Tone; wood: Tone };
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
  const soil: RGB = dark ? mixRGB(card, earth, 0.4) : mixRGB(mixRGB(hue.orange[700], hue.night[900], 0.2), WHITE, 0.46);
  const mole: RGB = dark ? mixRGB(earth, WHITE, 0.14) : mixRGB(earth, hue.night[900], 0.12);
  // each unit's garden has its own soil, hedge and crop: lettuces in spring, tulips in summer, pumpkins in autumn
  const garden = (tint: RGB, share: number, leaf: RGB, bears: RGB, plank: RGB, meadow: RGB) => {
    const bed = mixRGB(soil, tint, share);
    const g = (c: RGB, deep: number) => rgb(dark ? mixRGB(card, c, deep) : c);
    const lane = dark ? mixRGB(card, meadow, 0.26) : mixRGB(meadow, WHITE, 0.4);
    return {
      lane: [rgb(lane), rgb(mixRGB(lane, meadow, dark ? 0.12 : 0.4)), rgb(mixRGB(lane, dark ? meadow : leaf, dark ? 0.4 : 0.5))] as [string, string, string],
      soil: rgb(bed),
      soilRow: rgb(mixRGB(bed, WHITE, dark ? 0.06 : 0.16)),
      pebble: rgb(mixRGB(bed, BLACK, dark ? 0.2 : 0.1)),
      furrow: rgb(mixRGB(bed, BLACK, dark ? 0.22 : 0.13)),
      crop: { face: g(mixRGB(leaf, WHITE, 0.08), 0.62), edge: g(mixRGB(leaf, BLACK, 0.24), 0.5), light: g(mixRGB(leaf, WHITE, 0.42), 0.6) },
      bloom: { face: g(bears, 0.72), edge: g(mixRGB(bears, BLACK, 0.2), 0.62), light: g(mixRGB(bears, WHITE, 0.4), 0.76) },
      grass: g(mixRGB(brand[300], tint, share * 2.4), dark ? 0.42 : 1),
      grassDark: g(mixRGB(brand[500], tint, share * 2.4), dark ? 0.5 : 1),
      bush: { face: g(mixRGB(leaf, brand[500], 0.35), 0.5), edge: g(mixRGB(leaf, BLACK, 0.2), 0.4), light: g(mixRGB(leaf, WHITE, 0.3), 0.55) },
      fence: { face: rgb(dark ? mixRGB(mixRGB(card, WHITE, 0.62), plank, 0.2) : plank), edge: rgb(dark ? mixRGB(card, WHITE, 0.4) : mixRGB(plank, earth, 0.32)), light: rgb(WHITE) },
      mound: { face: rgb(mixRGB(bed, WHITE, dark ? 0.14 : 0.3)), edge: rgb(mixRGB(bed, BLACK, dark ? 0.3 : 0.2)), light: rgb(mixRGB(bed, WHITE, 0.5)) },
    };
  };
  return {
    ...t,
    ...garden(hue.green[500], 0, mixRGB(hue.green[500], hue.green[700], 0.3), mixRGB(hue.green[500], WHITE, 0.45), mixRGB(hue.gold[500], WHITE, 0.84), brand[300]),
    places: [
      {},
      garden(hue.orange[500], 0.12, mixRGB(hue.green[700], hue.green[500], 0.35), hue.pink[500], mixRGB(hue.blue[300], WHITE, 0.72), mixRGB(hue.green[500], hue.green[700], 0.3)),
      garden(hue.gold[600], 0.16, mixRGB(hue.green[700], hue.gold[600], 0.3), hue.orange[500], mixRGB(hue.orange[700], WHITE, 0.52), mixRGB(hue.gold[500], hue.green[700], 0.52)),
    ],
    bird: { body: rgb(dark ? mixRGB(card, hue.orange[700], 0.6) : mixRGB(hue.orange[700], WHITE, 0.14)), wing: rgb(mixRGB(earth, dark ? WHITE : BLACK, 0.12)), belly: rgb(mixRGB(hue.gold[500], WHITE, 0.72)), beak: rgb(hue.gold[500]), eye: rgb(hue.night[900]) },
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
    power: { slow: rgb(hue.purple[500]), sun: rgb(hue.gold[500]), scare: rgb(hue.orange[500]), feather: rgb(hue.pink[500]) },
    feather: tone(hue.pink[500], dark),
    sunCore: rgb(mixRGB(earth, hue.night[900], 0.2)),
    sack: tone(mixRGB(hue.gold[500], WHITE, 0.55), dark),
    stick: rgb(mixRGB(earth, WHITE, 0.2)),
    laugh: { mouth: rgb(mixRGB(mixRGB(hue.red[700], hue.night[900], 0.55), BLACK, 0.2)), hollow: rgb(mixRGB(hue.blue[500], BLACK, dark ? 0.52 : 0.42)), tray: tone(hue.blue[500], dark), wood: tone(mixRGB(earth, WHITE, dark ? 0.24 : 0.2), dark) },
    key: { face: rgb(card), edge: rgb(mixRGB(card, dark ? BLACK : ink, dark ? 0.45 : 0.3)), light: rgb(WHITE) },
    keyText: rgb(ink),
    cursor: rgb(dark ? mixRGB(card, WHITE, 0.94) : WHITE),
    cursorEdge: rgb(mixRGB(earth, BLACK, 0.35)),
    white: rgb(dark ? mixRGB(card, WHITE, 0.94) : WHITE),
    inkText: rgb(dark ? mixRGB(card, WHITE, 0.92) : mixRGB(hue.night[900], ink, 0.35)),
  };
}
