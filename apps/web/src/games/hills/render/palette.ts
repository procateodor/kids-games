import { BLACK, WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';
import { contrastLift } from '@/platform/settings/theme';
import type { PlacedPalette } from '../../kit/place';
import type { PowerKind } from '../engine/types';

/** The land's colours: the theme's own (kit) and what the Hills mix from them. */
export interface Palette extends ThemePalette, PlacedPalette<Palette> {
  sky: string;
  cloud: string;
  /** The sun by day, the moon by night. */
  sun: string;
  /** The hills far away, and the nearer ones. */
  far: string;
  near: string;
  /** The land: its grass on top, the earth under it, and the pebbles in the earth. */
  grass: string;
  soil: string;
  pebble: string;
  tuft: string;
  flowers: readonly string[];
  /** A tree behind the road: its trunk, a round crown, a fir. */
  trunk: string;
  crown: string;
  fir: string;
  mud: string;
  mudSpot: string;
  /** The strip of arrows. */
  boost: string;
  log: string;
  logEnd: string;
  car: RGB;
  carShade: string;
  wheel: string;
  hub: string;
  glass: string;
  ear: string;
  earInner: string;
  lamp: string;
  tail: string;
  dust: string;
  acorn: string;
  acornCap: string;
  /** The darker gold of a number that rises after a catch in a combo. */
  goldShade: string;
  white: string;
  danger: RGB;
  power: Record<PowerKind, string>;
  /** The rainbow hill's bands, from the top. */
  rainbow: readonly string[];
  /** The finish: its two squares, its pole and its flag. */
  check: readonly [string, string];
  pole: string;
  flag: string;
  /** The sky just over the hills (`sky` is its top), and the middle of the clouds' undersides. */
  haze: string;
  cloudShade: string;
  /** The cloud that holds acorns, light in the night too, and its face. */
  perch: string;
  perchFace: string;
  /** What stands behind the road, each with its light and its dark side: crowns, firs, rocks; a trunk's light side; snow or blossom. */
  crownTones: readonly [string, string];
  firTones: readonly [string, string];
  rock: readonly [string, string, string];
  trunkLight: string;
  frost: string;
  /** The turf's sunlit rim, and the deeper earth. */
  rim: string;
  deep: string;
  stone: string;
  /** The board the arrows run on, and the light on a log or a mud pool. */
  boostPad: string;
  mudLight: string;
  /** The car's light side, and Țup's nose and cheek. */
  carLight: string;
  cheek: string;
  /** Far off: the windmill, the balloon, the birds. */
  farThing: string;
  farThingLight: string;
}

/** Reads the palette from `el`'s computed custom properties, so the land follows the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { card, hue, brand, dark, ink } = t;
  // day and night in one line: `day` mixed with white, or `night` sunk into the card
  const soft = (c: RGB, light: number, deep: number) => rgb(dark ? mixRGB(card, c, deep) : mixRGB(c, WHITE, light));
  // what stands behind the road is pale: it must not read as something in the way
  const leaf = (c: RGB) => {
    const face = dark ? mixRGB(card, c, 0.5) : mixRGB(c, WHITE, 0.5);
    return { crown: rgb(face), crownTones: [rgb(mixRGB(face, WHITE, dark ? 0.1 : 0.34)), rgb(mixRGB(face, dark ? card : c, dark ? 0.3 : 0.32))] as const };
  };
  const needle = (c: RGB) => {
    const face = dark ? mixRGB(card, c, 0.55) : mixRGB(c, WHITE, 0.46);
    return { fir: rgb(face), firTones: [rgb(mixRGB(face, WHITE, dark ? 0.09 : 0.26)), rgb(mixRGB(face, dark ? card : c, dark ? 0.32 : 0.34))] as const };
  };
  const earth = (c: RGB, light: number, deep: number) => {
    const face = dark ? mixRGB(card, c, deep) : mixRGB(c, WHITE, light);
    return { soil: rgb(face), pebble: rgb(mixRGB(face, dark ? WHITE : c, dark ? 0.1 : 0.2)), deep: rgb(mixRGB(face, dark ? BLACK : c, dark ? 0.16 : 0.13)), stone: rgb(mixRGB(face, WHITE, dark ? 0.12 : 0.4)) };
  };
  const slate: RGB = [146, 158, 168];
  const boulder = (c: RGB) => [soft(c, 0.42, 0.45), soft(c, 0.62, 0.56), soft(c, 0.24, 0.34)] as const;
  const pine = mixRGB(hue.green[700], hue.blue[700], 0.28);
  const log = dark ? mixRGB(hue.orange[700], BLACK, 0.35) : mixRGB(hue.orange[700], BLACK, 0.12);
  // the grass is a step darker than the car, so the car's lime stands on it and not in it
  const grass = dark ? mixRGB(brand[700], card, 0.2) : mixRGB(brand[500], brand[700], 0.2);
  const bark = contrastLift(log, grass, 5);
  return {
    ...t,
    sky: rgb(dark ? mixRGB(card, hue.blue[700], 0.14) : mixRGB(WHITE, hue.blue[300], 0.2)),
    perch: rgb(dark ? mixRGB(card, WHITE, 0.72) : WHITE),
    perchFace: rgb(dark ? mixRGB(card, [0, 0, 0], 0.2) : ink),
    cloud: rgb(dark ? mixRGB(card, WHITE, 0.1) : WHITE),
    sun: rgb(dark ? mixRGB(card, WHITE, 0.72) : mixRGB(hue.gold[500], WHITE, 0.25)),
    far: rgb(dark ? mixRGB(card, brand[700], 0.16) : mixRGB(brand[100], WHITE, 0.5)),
    near: rgb(dark ? mixRGB(card, brand[700], 0.3) : mixRGB(brand[100], brand[300], 0.12)),
    grass: rgb(grass),
    tuft: rgb(dark ? mixRGB(brand[700], brand[500], 0.4) : brand[300]),
    flowers: [rgb(hue.pink[500]), rgb(hue.gold[500]), rgb(dark ? mixRGB(card, WHITE, 0.8) : WHITE)],
    // pale, like the hills behind: a tree stands behind the road and must not read as something in the way
    trunk: rgb(mixRGB(dark ? mixRGB(card, brand[700], 0.3) : mixRGB(brand[100], brand[300], 0.12), log, dark ? 0.45 : 0.4)),
    mud: rgb(contrastLift(dark ? mixRGB(hue.orange[700], BLACK, 0.55) : mixRGB(hue.orange[700], BLACK, 0.4), grass)),
    mudSpot: rgb(dark ? mixRGB(hue.orange[700], BLACK, 0.4) : mixRGB(hue.orange[700], BLACK, 0.25)),
    boost: rgb(hue.gold[500]),
    log: rgb(bark),
    logEnd: rgb(mixRGB(bark, WHITE, dark ? 0.3 : 0.45)),
    // the car wears the snake's and the rocket's lime: the lighter step of the brand's ramp (D-137), so "you" are the same green in every game
    car: brand[300],
    carShade: rgb(dark ? brand[500] : brand[700]),
    wheel: rgb(hue.night[900]),
    hub: rgb(dark ? mixRGB(card, WHITE, 0.7) : mixRGB(WHITE, ink, 0.12)),
    glass: rgb(mixRGB(hue.night[900], hue.blue[700], 0.18)),
    ear: '#f0d9b8',
    earInner: rgb(mixRGB(hue.pink[500], WHITE, 0.35)),
    lamp: rgb(mixRGB(hue.gold[500], WHITE, 0.45)),
    tail: rgb(hue.red[500]),
    dust: rgb(dark ? mixRGB(card, WHITE, 0.3) : mixRGB(WHITE, hue.orange[700], 0.12)),
    acorn: rgb(mixRGB(hue.orange[500], hue.gold[500], 0.35)),
    acornCap: rgb(dark ? mixRGB(hue.orange[700], BLACK, 0.15) : mixRGB(hue.orange[700], BLACK, 0.2)),
    goldShade: rgb(dark ? hue.gold[500] : hue.gold[600]),
    white: '#ffffff',
    danger: hue.red[500],
    power: { shield: rgb(hue.blue[500]), magnet: rgb(hue.red[500]), double: rgb(hue.gold[600]), balloon: rgb(mixRGB(hue.pink[500], BLACK, 0.12)) },
    rainbow: [hue.red[500], hue.orange[500], hue.gold[500], hue.green[500], hue.blue[500], hue.purple[500]].map((c) => rgb(mixRGB(c, dark ? card : WHITE, 0.16))),
    check: [rgb(dark ? mixRGB(card, WHITE, 0.85) : WHITE), rgb(hue.night[900])],
    pole: rgb(mixRGB(card, ink, dark ? 0.45 : 0.4)),
    flag: rgb(hue.red[500]),
    haze: rgb(dark ? mixRGB(card, hue.blue[700], 0.3) : mixRGB(WHITE, hue.gold[500], 0.1)),
    cloudShade: rgb(dark ? mixRGB(card, WHITE, 0.06) : mixRGB(WHITE, hue.blue[300], 0.14)),
    ...leaf(brand[500]),
    ...needle(hue.green[700]),
    ...earth(hue.orange[700], 0.74, 0.2),
    rock: boulder(slate),
    trunkLight: soft(hue.orange[700], 0.62, 0.42),
    frost: soft(WHITE, 0, 0.62),
    rim: rgb(dark ? mixRGB(brand[700], brand[500], 0.45) : brand[300]),
    boostPad: rgb(mixRGB(hue.orange[500], hue.gold[600], 0.5)),
    mudLight: rgb(dark ? mixRGB(hue.orange[700], BLACK, 0.25) : mixRGB(hue.orange[700], WHITE, 0.12)),
    carLight: rgb(mixRGB(brand[300], WHITE, 0.4)),
    cheek: '#ff9fc4',
    farThing: soft(hue.red[500], 0.55, 0.45),
    farThingLight: soft(hue.gold[500], 0.55, 0.5),
    // each unit is the place its name says (D-205 gave the other games theirs): the rolling hills, the forest, the mountain
    places: [
      {},
      {
        sky: soft(mixRGB(hue.blue[300], hue.green[500], 0.42), 0.74, 0.16), haze: soft(hue.gold[500], 0.8, 0.14),
        cloudShade: soft(hue.green[500], 0.86, 0.1),
        far: soft(mixRGB(hue.green[700], hue.blue[700], 0.25), 0.74, 0.18), near: soft(mixRGB(hue.green[700], hue.blue[700], 0.12), 0.62, 0.28),
        ...leaf(mixRGB(hue.green[500], hue.green[700], 0.45)), ...needle(mixRGB(hue.green[700], BLACK, 0.06)),
        ...earth(mixRGB(hue.orange[700], BLACK, 0.16), 0.66, 0.24),
        tuft: rgb(dark ? mixRGB(brand[700], brand[500], 0.25) : mixRGB(brand[300], hue.green[700], 0.2)),
        flowers: [rgb(dark ? mixRGB(card, WHITE, 0.75) : WHITE), rgb(mixRGB(hue.purple[500], WHITE, dark ? 0 : 0.15)), rgb(hue.gold[500])],
      },
      {
        sky: soft(mixRGB(hue.blue[500], hue.purple[500], 0.22), 0.66, 0.16), haze: soft(mixRGB(hue.orange[500], hue.pink[500], 0.45), 0.78, 0.2),
        cloudShade: soft(hue.purple[500], 0.84, 0.12),
        far: soft(mixRGB(hue.blue[700], hue.purple[700], 0.42), 0.6, 0.26), near: soft(mixRGB(hue.blue[700], hue.green[700], 0.4), 0.62, 0.3),
        ...leaf(mixRGB(hue.green[700], hue.gold[500], 0.25)), ...needle(pine),
        ...earth(mixRGB(slate, hue.orange[700], 0.22), 0.5, 0.36), rock: boulder(mixRGB(slate, hue.purple[700], 0.12)),
        flowers: [rgb(mixRGB(hue.blue[500], WHITE, dark ? 0 : 0.15)), rgb(dark ? mixRGB(card, WHITE, 0.75) : WHITE), rgb(hue.gold[500])],
      },
    ],
  };
}
