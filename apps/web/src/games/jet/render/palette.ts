import { WHITE, BLACK, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';
import type { Place } from '../../kit/place';
import type { PowerKind } from '../engine/types';

/** The road's colours: the theme's own (kit) and what the Jet Car mixes from them. */
export interface Palette extends ThemePalette {
  grass: string;
  /** The ground beside the road and the road itself, by place (kit/place.ts): the test track, the stony road, the big race. */
  ground: Record<Place, string>;
  roads: Record<Place, string>;
  track: Track;
  stones: Stones;
  race: Race;
  /** The flat shadow under what stands beside the road. */
  shade: string;
  /** How white another child's car is, where two play at once (kit/duel.ts, `pale`): an orange one this faint is brown on a road. */
  other: number;
  /** The bands painted along the road's sides, and what is painted large on it; a gate's lamp once passed; the drop of a near miss. */
  lane: Record<Place, readonly [string, string]>;
  lampGo: string;
  drop: string;
  /** Tufts, bushes and trees on the verge, dark to light. */
  bush: string;
  bushLight: string;
  flowers: readonly string[];
  road: string;
  /** The road's edge lines and the line down its middle. */
  mark: string;
  /** What is on the road's surface: mended patches and worn lines, cracks, and the flat shadow of what stands on it. */
  roadWorn: string;
  roadCrack: string;
  roadShade: string;
  player: RGB;
  playerShade: string;
  puff: string;
  podLight: string;
  glassLight: string;
  goggle: string;
  goggleGlass: string;
  /** A barrier's near side and lit edge, and the lamp in its middle; a cone's foot. */
  barShade: string;
  barLight: string;
  lampWarn: string;
  coneFoot: string;
  rockDark: string;
  playerLight: string;
  /** Martinel at the wheel: his fur, his ears and his muzzle. */
  fur: string;
  furShade: string;
  muzzle: string;
  glass: string;
  wheel: string;
  lamp: string;
  tail: string;
  /** The thrusters' pods, and their flames. */
  pod: string;
  flame: string;
  flameCore: string;
  /** A gate's barrier, its stripes and the cones at its opening. */
  barrier: string;
  barrierLight: string;
  cone: string;
  rock: string;
  rockLight: string;
  berry: string;
  berryShade: string;
  leaf: string;
  gold: string;
  goldShade: string;
  danger: RGB;
  power: Record<PowerKind, string>;
  /** What is jelly for a while, and its gloss. */
  jelly: string;
  jellyLight: string;
  /** The stars painted on the star road, and its glow. */
  roadStar: string;
  /** The finish line's two squares. */
  check: readonly [string, string];
}

/** The test track's colours: its paving and what is painted on it, its tyres, its workshops' roofs. */
export interface Track { apron: string; paint: string; kerb: readonly [string, string]; tyre: string; skid: string; roof: readonly [string, string]; rib: string; sky: string }
/** The stony road's: sand in two steps, a boulder's sides and its top, gravel, dry grass. */
export interface Stones { ledge: readonly [string, string]; boulder: readonly [string, string]; gravel: string; straw: string; sage: string }
/** The big race's: the mown band, the kerb, the strings' flags, a stand's steps, its people and its roof. */
export interface Race { band: string; kerb: readonly [string, string]; flags: readonly string[]; pole: string; step: readonly [string, string]; crowd: readonly string[]; heads: readonly [string, string]; roof: readonly [string, string] }

/** Reads the palette from `el`'s computed custom properties, so the road follows the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { card, hue, brand, dark } = t;
  const grass = dark ? mixRGB(card, brand[700], 0.38) : mixRGB(brand[100], WHITE, 0.15);
  const road = dark ? mixRGB(card, WHITE, 0.09) : mixRGB(card, t.ink, 0.2);
  // what stands beside the road is softer than what is on it: paler by day, nearer the night's own ground in the dark
  const soft = (c: RGB, day = 0.35, night = 0.5) => (dark ? mixRGB(c, card, night) : mixRGB(c, WHITE, day));
  const sand = dark ? mixRGB(card, mixRGB(hue.orange[700], hue.gold[600], 0.4), 0.3) : mixRGB(mixRGB(hue.orange[500], hue.gold[500], 0.35), WHITE, 0.72);
  const stone = mixRGB(mixRGB(hue.orange[700], hue.red[700], 0.12), WHITE, dark ? 0.22 : 0);
  const pale = rgb(dark ? mixRGB(card, WHITE, 0.72) : WHITE);
  return {
    ...t,
    grass: rgb(grass),
    ground: { 1: rgb(grass), 2: rgb(sand), 3: rgb(dark ? grass : mixRGB(brand[100], brand[300], 0.14)) },
    roads: { 1: rgb(road), 2: rgb(mixRGB(road, hue.orange[700], dark ? 0.05 : 0.09)), 3: rgb(road) },
    lane: {
      1: [rgb(mixRGB(road, hue.blue[500], dark ? 0.2 : 0.17)), rgb(mixRGB(road, hue.gold[500], dark ? 0.2 : 0.34))],
      2: [rgb(mixRGB(road, hue.orange[700], dark ? 0.1 : 0.16)), rgb(mixRGB(road, hue.orange[700], dark ? 0.1 : 0.16))],
      3: [rgb(mixRGB(road, hue.red[500], dark ? 0.2 : 0.16)), rgb(mixRGB(road, hue.blue[500], dark ? 0.2 : 0.17))],
    },
    lampGo: rgb(hue.green[500]),
    drop: rgb(hue.blue[500]),
    other: dark ? 0.22 : 0.6,
    shade: dark ? 'rgb(0 0 0 / 0.22)' : 'rgb(50 50 20 / 0.13)',
    track: {
      apron: rgb(dark ? mixRGB(card, WHITE, 0.15) : mixRGB(card, t.ink, 0.1)),
      paint: rgb(dark ? mixRGB(card, WHITE, 0.4) : WHITE),
      kerb: [pale, rgb(soft(hue.blue[500], 0.1, 0.3))],
      tyre: rgb(dark ? mixRGB(card, WHITE, 0.36) : mixRGB(card, t.ink, 0.78)),
      skid: rgb(dark ? mixRGB(card, WHITE, 0.07) : mixRGB(card, t.ink, 0.28)),
      roof: [rgb(soft(hue.blue[500], 0.45, 0.55)), rgb(soft(hue.gold[500], 0.35, 0.6))],
      rib: dark ? 'rgb(0 0 0 / 0.16)' : 'rgb(255 255 255 / 0.5)',
      sky: rgb(dark ? mixRGB(card, WHITE, 0.4) : mixRGB(hue.blue[300], WHITE, 0.72)),
    },
    stones: {
      ledge: [rgb(mixRGB(sand, stone, dark ? 0.12 : 0.1)), rgb(mixRGB(sand, stone, dark ? 0.2 : 0.18))],
      boulder: [rgb(soft(stone, 0.36, 0.55)), rgb(soft(stone, 0.58, 0.38))],
      gravel: rgb(dark ? mixRGB(sand, WHITE, 0.24) : mixRGB(sand, stone, 0.34)),
      straw: rgb(dark ? mixRGB(hue.gold[600], card, 0.25) : mixRGB(hue.gold[600], WHITE, 0.15)),
      sage: rgb(dark ? mixRGB(brand[700], card, 0.1) : mixRGB(mixRGB(brand[700], hue.gold[600], 0.25), WHITE, 0.2)),
    },
    race: {
      band: rgb(dark ? mixRGB(grass, brand[700], 0.14) : mixRGB(brand[100], brand[300], 0.3)),
      kerb: [pale, rgb(soft(hue.red[500], 0.22, 0.3))],
      flags: [hue.blue[500], hue.gold[500], hue.pink[500], hue.purple[500]].map((c) => rgb(soft(c, 0.15, 0.25))),
      pole: rgb(dark ? mixRGB(card, WHITE, 0.45) : mixRGB(card, t.ink, 0.5)),
      step: [rgb(dark ? mixRGB(card, WHITE, 0.16) : mixRGB(card, t.ink, 0.2)), rgb(dark ? mixRGB(card, WHITE, 0.25) : mixRGB(card, t.ink, 0.08))],
      crowd: [hue.blue[500], hue.gold[500], hue.pink[500], hue.purple[500], hue.orange[500]].map((c) => rgb(soft(c, 0.3, 0.35))),
      heads: [rgb(soft([240, 217, 184], 0.1, 0.3)), rgb(soft([192, 127, 65], 0.2, 0.35))],
      roof: [rgb(soft(hue.blue[500], 0.2, 0.45)), rgb(dark ? mixRGB(card, WHITE, 0.55) : WHITE)],
    },
    bush: rgb(dark ? mixRGB(brand[700], BLACK, 0.1) : brand[300]),
    bushLight: rgb(dark ? mixRGB(brand[700], brand[500], 0.45) : mixRGB(brand[300], WHITE, 0.4)),
    flowers: [rgb(hue.pink[500]), rgb(hue.gold[500]), rgb(dark ? mixRGB(card, WHITE, 0.8) : WHITE)],
    road: rgb(road),
    mark: rgb(dark ? mixRGB(card, WHITE, 0.3) : WHITE),
    // the player's car wears the snake's lime: the lighter step of the brand's ramp (D-137), so "you" are the same green in every game
    roadWorn: dark ? 'rgb(0 0 0 / 0.13)' : 'rgb(60 50 40 / 0.055)',
    roadCrack: dark ? 'rgb(0 0 0 / 0.3)' : 'rgb(70 50 30 / 0.2)',
    roadShade: dark ? 'rgb(0 0 0 / 0.3)' : 'rgb(40 40 50 / 0.16)',
    playerShade: rgb(brand[500]),
    puff: rgb(dark ? mixRGB(card, WHITE, 0.4) : WHITE),
    podLight: rgb(brand[500]),
    glassLight: rgb(mixRGB(mixRGB(hue.night[900], hue.blue[700], 0.18), hue.blue[300], 0.45)),
    goggle: rgb(hue.gold[500]),
    goggleGlass: rgb(mixRGB(hue.blue[700], hue.night[900], 0.35)),
    barShade: 'rgb(0 0 0 / 0.16)',
    barLight: 'rgb(255 255 255 / 0.4)',
    lampWarn: rgb(hue.gold[500]),
    coneFoot: rgb(dark ? hue.orange[700] : mixRGB(hue.orange[700], hue.orange[500], 0.25)),
    rockDark: rgb(dark ? mixRGB(card, WHITE, 0.22) : mixRGB(card, t.ink, 0.66)),
    player: brand[300],
    playerLight: rgb(mixRGB(brand[300], WHITE, 0.4)),
    // the bear's own colours (the cast's: bronze 600, gold 700, bronze 500), the same in every theme, as he is
    fur: '#c07f41',
    furShade: '#aa572a',
    muzzle: '#e5ae7c',
    glass: rgb(mixRGB(hue.night[900], hue.blue[700], 0.18)),
    wheel: rgb(hue.night[900]),
    lamp: rgb(mixRGB(hue.gold[500], WHITE, 0.55)),
    tail: rgb(hue.red[500]),
    pod: rgb(brand[700]),
    flame: rgb(hue.orange[500]),
    flameCore: rgb(mixRGB(hue.gold[500], WHITE, 0.45)),
    barrier: rgb(hue.red[500]),
    barrierLight: rgb(dark ? mixRGB(card, WHITE, 0.88) : WHITE),
    cone: rgb(hue.orange[500]),
    rock: rgb(dark ? mixRGB(card, WHITE, 0.34) : mixRGB(card, t.ink, 0.5)),
    rockLight: rgb(dark ? mixRGB(card, WHITE, 0.5) : mixRGB(card, t.ink, 0.36)),
    // a strawberry: red, with pale seeds
    berry: rgb(hue.red[500]),
    berryShade: rgb(mixRGB(hue.gold[500], WHITE, 0.5)),
    leaf: rgb(hue.green[500]),
    gold: rgb(hue.gold[500]),
    goldShade: rgb(hue.gold[600]),
    danger: hue.red[500],
    power: { shield: rgb(hue.blue[500]), magnet: rgb(hue.red[500]), slow: rgb(hue.purple[500]), double: rgb(hue.gold[600]), jelly: rgb(mixRGB(hue.pink[500], BLACK, 0.12)) },
    roadStar: rgb(hue.gold[500]),
    jelly: rgb(hue.pink[500]), jellyLight: rgb(mixRGB(hue.pink[500], WHITE, 0.6)),
    check: [rgb(dark ? mixRGB(card, WHITE, 0.85) : WHITE), rgb(hue.night[900])],
  };
}
