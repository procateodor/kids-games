import { WHITE, BLACK, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';
import type { PlacedPalette } from '../../kit/place';
import type { PowerKind } from '../engine/types';

/** The sky's colours: the theme's own (kit) and what the Little Cloud mixes from them. */
export interface Palette extends ThemePalette, PlacedPalette<Palette> {
  sky: string;
  /** The sky's bands from its top to the horizon, where it changes on the way down (none: `sky` all over). */
  dusk: readonly string[];
  /** The far clouds, and the sun by day or the moon by night. */
  far: string;
  sun: string;
  hill: string;
  grass: string;
  grassEdge: string;
  /** A gate: the trunk, and the leaves of the tree's crown and of the bough, dark to light. */
  trunk: string;
  leaf: string;
  leafLight: string;
  /** A storm cloud and its bolt. */
  storm: string;
  stormLight: string;
  bolt: string;
  /** Nori: his body (a red tint when hurt is mixed from it), his beanie, its band and pompom, his face. */
  nori: RGB;
  noriLight: string;
  hat: string;
  hatBand: string;
  pompom: string;
  eye: string;
  cheek: string;
  drop: string;
  dropLight: string;
  gold: string;
  goldShade: string;
  mark: string;
  danger: RGB;
  flowers: readonly string[];
  power: Record<PowerKind, string>;
  /** The swallows that come by: the back, the wing nearer us, the pale front. */
  swallow: string;
  swallowWing: string;
  swallowFront: string;
  /** The finish line's two squares. */
  check: readonly [string, string];
  /** The storm's bank of cloud along the top, and its rain. */
  bank: string;
  rain: string;
  /** The wind's strokes, the leaves it carries far away and the tall grass it bends. */
  gust: string;
  blown: string;
  reed: string;
  /** The leaves' shaded underside, their blossom and fruit, the light side of a trunk. */
  leafShade: string;
  blossom: string;
  berry: string;
  trunkLight: string;
  /** A storm cloud's underside and its eyes; Nori's shaded foot. */
  stormDeep: string;
  stormEye: string;
  noriShade: string;
  white: string;
  /** How white another child's Nori is, where two play at once: the sky of the high-contrast theme is as dark as the night's. */
  other: number;
  /** Every other fold of the ground, the light on a bush. */
  fold: string;
  bushLight: string;
  /** Far off: the further hills, the clouds' undersides, the trees, the cottages. */
  farHill: string;
  farShade: string;
  tree: string;
  treeLight: string;
  farTrunk: string;
  wall: string;
  roof: string;
  window: string;
}

type Stops = readonly [RGB, RGB, RGB];
/** Even steps from the first colour through the second to the third, too small to be seen one by one. */
const bands = ([a, b, c]: Stops) => Array.from({ length: 49 }, (_, i) => rgb(i < 24 ? mixRGB(a, b, i / 24) : mixRGB(b, c, i / 24 - 1)));

/** Reads the palette from `el`'s computed custom properties, so the sky follows the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { card, hue, brand, dark } = t;
  // the storm's slate (far from the dark grey of the clouds to keep clear of), and the evening's amber
  const slate = mixRGB(hue.blue[700], hue.night[900], dark ? 0.6 : 0.4);
  const amber = mixRGB(hue.orange[500], hue.gold[500], 0.35);
  const wet = (c: RGB, t: number) => rgb(dark ? mixRGB(card, mixRGB(c, slate, 0.45), t) : mixRGB(c, slate, 0.3));
  const evening: Stops = dark
    ? [mixRGB(card, hue.blue[700], 0.16), mixRGB(card, hue.purple[700], 0.24), mixRGB(card, hue.orange[700], 0.34)]
    : [mixRGB(hue.blue[300], WHITE, 0.7), mixRGB(hue.orange[500], WHITE, 0.85), mixRGB(mixRGB(hue.orange[500], hue.pink[500], 0.35), WHITE, 0.6)];
  return {
    ...t,
    dusk: [],
    bank: '',
    rain: '',
    other: dark ? 0.22 : 0.6,
    gust: '',
    blown: '',
    reed: '',
    sky: rgb(dark ? mixRGB(card, hue.blue[700], 0.14) : mixRGB(WHITE, hue.blue[300], 0.16)),
    far: rgb(dark ? mixRGB(card, WHITE, 0.08) : WHITE),
    sun: rgb(dark ? mixRGB(card, WHITE, 0.72) : mixRGB(hue.gold[500], WHITE, 0.25)),
    hill: rgb(dark ? mixRGB(card, brand[700], 0.2) : mixRGB(brand[100], WHITE, 0.4)),
    grass: rgb(dark ? mixRGB(card, brand[700], 0.5) : brand[300]),
    grassEdge: rgb(dark ? mixRGB(card, brand[700], 0.75) : brand[500]),
    trunk: rgb(dark ? mixRGB(hue.orange[700], card, 0.45) : mixRGB(hue.orange[700], BLACK, 0.12)),
    leaf: rgb(dark ? mixRGB(brand[700], BLACK, 0.05) : brand[500]),
    leafLight: rgb(dark ? mixRGB(brand[700], brand[500], 0.5) : brand[300]),
    storm: rgb(dark ? mixRGB(card, WHITE, 0.42) : mixRGB(hue.night[900], WHITE, 0.3)),
    stormLight: rgb(dark ? mixRGB(card, WHITE, 0.55) : mixRGB(hue.night[900], WHITE, 0.45)),
    bolt: rgb(hue.gold[500]),
    // Nori wears the cast's own colours (blue 300, the orange beanie), the same in every theme, as he is
    nori: hue.blue[300],
    noriLight: rgb(mixRGB(hue.blue[300], WHITE, 0.45)),
    hat: rgb(hue.orange[500]),
    hatBand: rgb(hue.orange[700]),
    pompom: rgb(mixRGB(hue.orange[500], WHITE, 0.4)),
    eye: rgb(hue.night[900]),
    cheek: rgb(mixRGB(hue.pink[500], WHITE, 0.2)),
    drop: rgb(hue.blue[500]),
    dropLight: rgb(mixRGB(hue.blue[500], WHITE, 0.6)),
    gold: rgb(hue.gold[500]),
    goldShade: rgb(hue.gold[600]),
    mark: rgb(dark ? mixRGB(card, WHITE, 0.3) : WHITE),
    danger: hue.red[500],
    flowers: [rgb(hue.pink[500]), rgb(hue.gold[500]), rgb(dark ? mixRGB(card, WHITE, 0.8) : WHITE)],
    power: { shield: rgb(hue.blue[500]), magnet: rgb(hue.red[500]), slow: rgb(hue.purple[500]), double: rgb(hue.gold[600]), rain: rgb(mixRGB(hue.pink[500], BLACK, 0.12)) },
    swallow: rgb(dark ? mixRGB(hue.blue[700], WHITE, 0.3) : mixRGB(hue.night[900], hue.blue[700], 0.4)),
    swallowWing: rgb(dark ? mixRGB(hue.blue[700], WHITE, 0.14) : mixRGB(hue.night[900], hue.blue[700], 0.7)),
    swallowFront: rgb(mixRGB(WHITE, hue.gold[500], 0.12)),
    check: [rgb(dark ? mixRGB(card, WHITE, 0.85) : WHITE), rgb(hue.night[900])],
    leafShade: rgb(dark ? mixRGB(brand[700], BLACK, 0.3) : brand[700]),
    blossom: rgb(dark ? mixRGB(card, WHITE, 0.82) : WHITE),
    berry: rgb(dark ? mixRGB(hue.red[500], card, 0.2) : hue.red[500]),
    trunkLight: rgb(dark ? mixRGB(hue.orange[700], card, 0.25) : mixRGB(hue.orange[700], WHITE, 0.16)),
    stormDeep: rgb(dark ? mixRGB(card, WHITE, 0.24) : mixRGB(hue.night[900], WHITE, 0.14)),
    stormEye: rgb(dark ? mixRGB(card, WHITE, 0.92) : WHITE),
    noriShade: rgb(mixRGB(hue.blue[300], hue.blue[500], 0.5)),
    white: '#ffffff',
    fold: rgb(dark ? mixRGB(card, brand[700], 0.42) : mixRGB(brand[300], WHITE, 0.16)),
    bushLight: rgb(dark ? mixRGB(card, brand[700], 0.95) : mixRGB(brand[300], WHITE, 0.25)),
    farHill: rgb(dark ? mixRGB(card, mixRGB(brand[700], hue.blue[700], 0.5), 0.24) : mixRGB(mixRGB(brand[100], hue.blue[300], 0.3), WHITE, 0.35)),
    farShade: rgb(dark ? mixRGB(card, WHITE, 0.04) : mixRGB(WHITE, hue.blue[300], 0.13)),
    tree: rgb(dark ? mixRGB(card, brand[700], 0.36) : mixRGB(mixRGB(hue.green[500], WHITE, 0.52), brand[300], 0.2)),
    treeLight: rgb(dark ? mixRGB(card, brand[700], 0.48) : mixRGB(hue.green[500], WHITE, 0.72)),
    farTrunk: rgb(dark ? mixRGB(card, hue.orange[700], 0.34) : mixRGB(hue.orange[700], WHITE, 0.5)),
    wall: rgb(dark ? mixRGB(card, WHITE, 0.16) : WHITE),
    roof: rgb(dark ? mixRGB(card, hue.red[500], 0.4) : mixRGB(hue.red[500], WHITE, 0.5)),
    window: rgb(dark ? mixRGB(card, hue.gold[500], 0.65) : mixRGB(hue.gold[500], WHITE, 0.35)),
    places: [
      {},
      {
        sky: rgb(dark ? mixRGB(card, slate, 0.3) : mixRGB(slate, WHITE, 0.68)),
        far: rgb(dark ? mixRGB(card, slate, 0.52) : mixRGB(slate, WHITE, 0.8)),
        bank: rgb(dark ? mixRGB(card, slate, 0.7) : mixRGB(slate, WHITE, 0.55)),
        rain: rgb(dark ? mixRGB(card, WHITE, 0.45) : WHITE),
        hill: rgb(dark ? mixRGB(card, mixRGB(brand[700], slate, 0.6), 0.45) : mixRGB(mixRGB(brand[500], slate, 0.55), WHITE, 0.5)),
        farHill: rgb(dark ? mixRGB(card, mixRGB(brand[700], slate, 0.8), 0.4) : mixRGB(mixRGB(brand[500], slate, 0.75), WHITE, 0.6)),
        farShade: rgb(dark ? mixRGB(card, slate, 0.4) : mixRGB(slate, WHITE, 0.74)),
        tree: wet(brand[dark ? 700 : 300], 0.34), treeLight: wet(brand[dark ? 700 : 100], 0.44), farTrunk: wet(hue.orange[700], 0.34), bushLight: wet(brand[dark ? 700 : 300], 0.95),
        fold: dark ? wet(brand[700], 0.4) : rgb(mixRGB(mixRGB(brand[300], slate, 0.3), WHITE, 0.12)),
        grass: wet(brand[dark ? 700 : 300], 0.5), grassEdge: wet(brand[dark ? 700 : 500], 0.8),
      },
      {
        sky: rgb(evening[0]), dusk: bands(evening),
        far: rgb(dark ? mixRGB(card, WHITE, 0.14) : WHITE),
        sun: rgb(dark ? mixRGB(card, WHITE, 0.72) : mixRGB(amber, WHITE, 0.35)),
        hill: rgb(dark ? mixRGB(card, hue.orange[700], 0.24) : mixRGB(mixRGB(amber, brand[500], 0.2), WHITE, 0.5)),
        farHill: rgb(dark ? mixRGB(card, mixRGB(hue.orange[700], hue.purple[700], 0.5), 0.26) : mixRGB(mixRGB(amber, hue.pink[500], 0.3), WHITE, 0.55)),
        tree: rgb(dark ? mixRGB(card, mixRGB(brand[700], hue.orange[700], 0.6), 0.44) : mixRGB(mixRGB(hue.orange[500], brand[500], 0.3), WHITE, 0.32)),
        treeLight: rgb(dark ? mixRGB(card, mixRGB(brand[700], hue.orange[700], 0.6), 0.58) : mixRGB(mixRGB(hue.orange[500], hue.gold[500], 0.5), WHITE, 0.5)),
        bushLight: rgb(dark ? mixRGB(card, mixRGB(brand[700], hue.gold[600], 0.5), 0.95) : mixRGB(mixRGB(brand[300], hue.gold[500], 0.5), WHITE, 0.3)),
        fold: rgb(dark ? mixRGB(card, mixRGB(brand[700], hue.gold[600], 0.5), 0.41) : mixRGB(mixRGB(brand[300], hue.gold[500], 0.5), WHITE, 0.2)),
        grass: rgb(dark ? mixRGB(card, mixRGB(brand[700], hue.gold[600], 0.5), 0.5) : mixRGB(brand[300], hue.gold[500], 0.5)),
        grassEdge: rgb(dark ? mixRGB(card, mixRGB(brand[700], hue.gold[600], 0.5), 0.75) : mixRGB(brand[500], hue.gold[600], 0.5)),
        reed: rgb(dark ? mixRGB(card, mixRGB(brand[700], hue.gold[600], 0.6), 0.4) : mixRGB(mixRGB(brand[300], hue.gold[600], 0.45), WHITE, 0.2)),
        gust: rgb(dark ? mixRGB(card, WHITE, 0.4) : WHITE),
        blown: rgb(dark ? mixRGB(card, hue.orange[700], 0.6) : mixRGB(hue.orange[700], WHITE, 0.4)),
      },
    ],
  };
}
