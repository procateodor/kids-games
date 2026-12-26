import { WHITE, BLACK, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';
import { contrastLift } from '@/platform/settings/theme';
import type { Place } from '../../kit/place';
import type { PowerKind } from '../engine/types';

/** One of the traffic's paints: the body, the step in its shade, the lighter roof and the palest. */
export interface Paint { body: string; shade: string; roof: string; pale: string }

/** The road's colours: the theme's own (kit) and what the Highway mixes from them. */
export interface Palette extends ThemePalette {
  grass: string;
  road: string;
  /** The ground beside the road and the road itself, by place (kit/place.ts): the meadow, the town, the motorway. */
  ground: Record<Place, string>;
  roads: Record<Place, string>;
  town: Town;
  motorway: Motorway;
  /** Tufts, bushes and trees on the verge, dark to light. */
  bush: string;
  bushLight: string;
  flowers: readonly string[];
  /** The lane marks and the road's edge lines. */
  mark: string;
  player: RGB;
  playerLight: string;
  playerShade: string;
  ear: string;
  earInner: string;
  earShade: string;
  nose: string;
  glass: string;
  glassLight: string;
  wheel: string;
  lamp: string;
  tail: string;
  paints: readonly Paint[];
  /** What the traffic carries: cases and crates, fruit, logs, a tank's steel. */
  wood: string;
  caseTwo: string;
  fruit: string;
  bark: string;
  barkLight: string;
  steel: string;
  steelLight: string;
  steelDark: string;
  /** What is on the road's surface: mended patches and wheel tracks, a drain's cover, and the flat shadow of what drives on it. */
  roadWorn: string;
  cover: string;
  roadShade: string;
  stone: string;
  stoneLight: string;
  apple: string;
  white: string;
  puff: string;
  carrot: string;
  carrotShade: string;
  leaf: string;
  gold: string;
  goldShade: string;
  blink: string;
  danger: RGB;
  power: Record<PowerKind, string>;
  /** The finish line's two squares. */
  check: readonly [string, string];
}

/** The town's colours: a roof has its darker slope, the one the light falls on and its ridge; `glow` is a lamp's round of light, by night only. */
export interface Town {
  pave: string; joint: string; kerb: string; path: string; pit: string; hedge: string; tree: string; treeLight: string;
  roofs: ReadonlyArray<readonly [string, string, string]>; rim: string; flat: string; pond: string; wood: string; post: string; bulb: string;
  glow: string | null; shade: string;
}
/** The motorway's, late in the afternoon: a field has its colour and its furrows'; the first is cut and has bales on it. */
export interface Motorway {
  fields: ReadonlyArray<readonly [string, string]>; bale: readonly [string, string, string]; hedge: string; tree: string; treeLight: string;
  rail: readonly [string, string]; post: string; sign: string; signLine: string; shade: string;
}

/** Reads the palette from `el`'s computed custom properties, so the road follows the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { card, hue, brand, dark } = t;
  const paint = (c: RGB) => ({ body: rgb(c), shade: rgb(mixRGB(c, hue.night[900], 0.24)), roof: rgb(mixRGB(c, WHITE, 0.32)), pale: rgb(mixRGB(c, dark ? card : WHITE, dark ? 0.45 : 0.62)) });
  const grass = dark ? mixRGB(card, brand[700], 0.38) : mixRGB(brand[100], WHITE, 0.15);
  const glass = mixRGB(hue.night[900], hue.blue[700], 0.18);
  const road = dark ? mixRGB(card, WHITE, 0.09) : mixRGB(card, t.ink, 0.2);
  const lateRoad = mixRGB(road, hue.orange[500], dark ? 0.03 : 0.035);
  // what stands beside the road is softer than what is on it: paler by day, nearer the night's own ground in the dark
  const soft = (c: RGB, day = 0.35, night = 0.5) => (dark ? mixRGB(c, card, night) : mixRGB(c, WHITE, day));
  const roof = (c: RGB) => [rgb(soft(c)), rgb(mixRGB(soft(c), WHITE, dark ? 0.1 : 0.28)), rgb(mixRGB(soft(c), WHITE, dark ? 0.24 : 0.6))] as const;
  // the low sun on the motorway's fields: gold over everything (a dusk of plum in the dark)
  const sun = (c: RGB, k = 0.3) => (dark ? mixRGB(mixRGB(c, card, 0.68), hue.purple[700], 0.1) : mixRGB(c, mixRGB(hue.gold[500], WHITE, 0.45), k));
  const field = (c: RGB) => [rgb(sun(c)), rgb(mixRGB(sun(c), dark ? WHITE : hue.orange[700], dark ? 0.05 : 0.1))] as const;
  return {
    ...t,
    grass: rgb(grass),
    road: rgb(road),
    ground: { 1: rgb(grass), 2: rgb(dark ? mixRGB(grass, card, 0.25) : mixRGB(grass, card, 0.1)), 3: rgb(sun(dark ? brand[700] : grass)) },
    roads: { 1: rgb(road), 2: rgb(road), 3: rgb(lateRoad) },
    town: {
      pave: rgb(dark ? mixRGB(card, WHITE, 0.17) : mixRGB(mixRGB(card, t.ink, 0.07), hue.orange[500], 0.05)),
      joint: rgb(dark ? mixRGB(card, WHITE, 0.12) : mixRGB(mixRGB(card, t.ink, 0.15), hue.orange[500], 0.05)),
      kerb: rgb(dark ? mixRGB(card, WHITE, 0.36) : mixRGB(card, t.ink, 0.42)),
      path: rgb(dark ? mixRGB(card, WHITE, 0.17) : mixRGB(mixRGB(card, t.ink, 0.05), hue.gold[500], 0.14)),
      pit: rgb(soft(hue.orange[700], 0.5)),
      hedge: rgb(dark ? mixRGB(brand[700], card, 0.35) : mixRGB(brand[300], WHITE, 0.25)),
      tree: rgb(dark ? mixRGB(brand[700], BLACK, 0.1) : brand[300]),
      treeLight: rgb(dark ? mixRGB(brand[700], brand[500], 0.45) : mixRGB(brand[300], WHITE, 0.4)),
      roofs: [roof(mixRGB(hue.orange[700], hue.red[500], 0.5)), roof(mixRGB(hue.blue[700], t.ink, dark ? 0 : 0.35)), roof(hue.orange[700]), roof(mixRGB(hue.red[700], hue.orange[700], 0.35))],
      rim: rgb(dark ? mixRGB(card, WHITE, 0.4) : WHITE),
      flat: rgb(dark ? mixRGB(card, WHITE, 0.24) : mixRGB(card, t.ink, 0.14)),
      pond: rgb(dark ? mixRGB(hue.blue[700], card, 0.35) : mixRGB(hue.blue[300], WHITE, 0.35)),
      wood: rgb(soft(hue.orange[700], 0.15, 0.3)),
      post: rgb(dark ? mixRGB(card, WHITE, 0.45) : mixRGB(card, t.ink, 0.8)),
      bulb: rgb(mixRGB(hue.gold[500], WHITE, 0.5)),
      glow: dark ? rgb(hue.gold[500], 0.12) : null,
      shade: dark ? 'rgb(0 0 0 / 0.22)' : 'rgb(40 60 20 / 0.13)',
    },
    motorway: {
      fields: [field(dark ? hue.gold[600] : mixRGB(hue.gold[500], WHITE, 0.62)), field(dark ? brand[700] : mixRGB(brand[300], WHITE, 0.42)), field(dark ? hue.orange[700] : mixRGB(hue.orange[500], WHITE, 0.6)), field(dark ? brand[500] : mixRGB(brand[100], brand[300], 0.25))],
      bale: [rgb(soft(mixRGB(hue.gold[500], hue.gold[600], 0.65), 0.25, 0.5)), rgb(soft(mixRGB(hue.gold[500], hue.gold[600], 0.35), 0.3, 0.4)), rgb(soft(hue.gold[600], 0.1, 0.65))],
      hedge: rgb(dark ? mixRGB(brand[700], card, 0.45) : mixRGB(mixRGB(brand[500], hue.gold[600], 0.2), WHITE, 0.3)),
      tree: rgb(dark ? mixRGB(brand[700], BLACK, 0.15) : mixRGB(mixRGB(brand[500], hue.gold[600], 0.2), WHITE, 0.15)),
      treeLight: rgb(dark ? mixRGB(brand[700], hue.gold[500], 0.22) : mixRGB(brand[300], hue.gold[500], 0.4)),
      rail: [rgb(dark ? mixRGB(card, WHITE, 0.45) : mixRGB(card, t.ink, 0.42)), rgb(dark ? mixRGB(card, WHITE, 0.62) : mixRGB(card, t.ink, 0.12))],
      post: rgb(dark ? mixRGB(card, WHITE, 0.3) : mixRGB(card, t.ink, 0.6)),
      sign: rgb(dark ? mixRGB(hue.blue[700], card, 0.15) : hue.blue[700]),
      signLine: rgb(dark ? mixRGB(card, WHITE, 0.8) : WHITE),
      shade: dark ? 'rgb(0 0 0 / 0.24)' : 'rgb(110 60 0 / 0.16)',
    },
    bush: rgb(dark ? mixRGB(brand[700], BLACK, 0.1) : brand[300]),
    bushLight: rgb(dark ? mixRGB(brand[700], brand[500], 0.45) : mixRGB(brand[300], WHITE, 0.4)),
    flowers: [rgb(hue.pink[500]), rgb(hue.gold[500]), rgb(dark ? mixRGB(card, WHITE, 0.8) : WHITE)],
    mark: rgb(dark ? mixRGB(card, WHITE, 0.3) : WHITE),
    // the player's car wears the snake's lime: the lighter step of the brand's ramp (D-137), so "you" are the same green in every game
    player: brand[300],
    playerLight: rgb(mixRGB(brand[300], WHITE, 0.4)),
    ear: '#f0d9b8',
    earInner: rgb(mixRGB(hue.pink[500], WHITE, 0.35)),
    earShade: rgb(mixRGB([240, 217, 184], hue.orange[700], 0.32)),
    nose: rgb(hue.pink[500]),
    glass: rgb(glass),
    glassLight: rgb(mixRGB(glass, hue.blue[300], 0.45)),
    playerShade: rgb(brand[500]),
    wood: rgb(mixRGB(hue.orange[700], hue.night[900], 0.12)),
    caseTwo: rgb(hue.blue[700]),
    fruit: rgb(hue.red[500]),
    bark: rgb(contrastLift(mixRGB(hue.orange[700], hue.night[900], 0.42), lateRoad)),
    barkLight: rgb(mixRGB(hue.orange[700], [240, 217, 184], 0.42)),
    steel: rgb(dark ? mixRGB(card, WHITE, 0.62) : mixRGB(card, t.ink, 0.13)),
    steelLight: rgb(dark ? mixRGB(card, WHITE, 0.82) : WHITE),
    steelDark: rgb(dark ? mixRGB(card, WHITE, 0.4) : mixRGB(card, t.ink, 0.45)),
    roadWorn: dark ? 'rgb(0 0 0 / 0.12)' : 'rgb(60 50 40 / 0.05)',
    cover: rgb(dark ? mixRGB(card, WHITE, 0.18) : mixRGB(card, t.ink, 0.36)),
    roadShade: dark ? 'rgb(0 0 0 / 0.3)' : 'rgb(40 40 50 / 0.17)',
    stone: rgb(dark ? mixRGB(card, WHITE, 0.3) : mixRGB(card, t.ink, 0.3)),
    stoneLight: rgb(dark ? mixRGB(card, WHITE, 0.42) : mixRGB(card, t.ink, 0.14)),
    apple: rgb(soft(hue.red[500], 0.15, 0.3)),
    white: rgb(dark ? mixRGB(card, WHITE, 0.93) : WHITE),
    puff: rgb(dark ? mixRGB(card, WHITE, 0.4) : WHITE),
    wheel: rgb(hue.night[900]),
    lamp: rgb(mixRGB(hue.gold[500], WHITE, 0.55)),
    tail: rgb(hue.red[500]),
    paints: [paint(hue.blue[500]), paint(hue.purple[500]), paint(hue.orange[500]), paint(hue.red[500]), paint(hue.pink[500])],
    carrot: rgb(hue.orange[500]),
    carrotShade: rgb(hue.orange[700]),
    leaf: rgb(hue.green[500]),
    gold: rgb(hue.gold[500]),
    goldShade: rgb(hue.gold[600]),
    blink: rgb(hue.orange[500]),
    danger: hue.red[500],
    power: { shield: rgb(hue.blue[500]), magnet: rgb(hue.red[500]), slow: rgb(hue.purple[500]), double: rgb(hue.gold[600]), siren: rgb(mixRGB(hue.pink[500], BLACK, 0.12)) },
    check: [rgb(dark ? mixRGB(card, WHITE, 0.85) : WHITE), rgb(hue.night[900])],
  };
}
