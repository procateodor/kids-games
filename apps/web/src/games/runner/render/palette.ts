import { BLACK, WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';
import { contrastLift } from '@/platform/settings/theme';
import type { Place } from '../../kit/place';
import type { PowerKind } from '../engine/types';

/**
 * The Dash's colours (D-167; D-165 had the same glade in 3D): the theme's own (kit) and what the glade mixes from them,
 * as CSS colours for the board's 2D canvas, the way the Highway and the Jet Car read theirs. The path is sand between
 * grass; what stands on it is wood, leaf, stone and water. The cast wears its own colours in every theme, by day and
 * by night, as it does everywhere in Poiana (packages/ui/src/characters/cast.tsx).
 */
export interface Palette extends ThemePalette {
  /** The grass beside the path and the plants on it, dark to light, and the flowers among them. */
  grass: string;
  bush: string;
  bushLight: string;
  flowers: readonly string[];
  /** The ground by place (kit/place.ts): the glade, the grove, the forest; and what grows in the last two. */
  ground: Record<Place, string>;
  grove: Grove;
  forest: Forest;
  /** The path: its sand, the darker lip along each side, the marks between the lanes. */
  path: string;
  pathEdge: string;
  dash: string;
  /** The flat shadow things cast on the ground (a dark see-through tone, never a blur). */
  shadow: string;
  /** Pebbles and needles on the path, a tone off it. */
  pebble: string;
  /** Wood: a log's bark, the lip under it, its cut ends and their rings; a bough's posts. */
  log: string;
  logLip: string;
  logLight: string;
  logEnd: string;
  logRing: string;
  post: string;
  leaf: string;
  leafLight: string;
  /** A bush that fills a lane, and its lip. */
  shrub: string;
  shrubLight: string;
  shrubLip: string;
  rock: string;
  rockLight: string;
  rockLip: string;
  water: string;
  waterLight: string;
  waterLip: string;
  /** The path where a puddle has wetted it. */
  wet: string;
  hog: string;
  hogSpike: string;
  hogFace: string;
  dust: string;
  /** What is gathered. */
  carrot: string;
  carrotShade: string;
  carrotTop: string;
  berry: string;
  berrySeed: string;
  berryTop: string;
  acorn: string;
  acornShade: string;
  acornCap: string;
  gold: string;
  goldShade: string;
  /** The white of a power-up's sign and of a golden one's glint. */
  mark: string;
  power: Record<PowerKind, string>;
  /** The ring under the runner while nothing can hit it, and the shield's bubble. */
  ring: string;
  danger: RGB;
  check: readonly [string, string];
  /** The cast (the same in every theme). */
  cast: typeof CAST;
}

/** The grove's colours: sun on the ground and on the path, the shade of the crowns on it, a tree's crown and its light. */
export interface Grove { sun: string; pathSun: string; pathShade: string; trees: ReadonlyArray<readonly [string, string]>; cap: readonly [string, string]; stem: string }
/** The forest's: moss, a fir's branches and their light, bark and a stump's cut, ferns. */
export interface Forest { moss: string; firs: readonly [readonly [string, string], readonly [string, string]]; bark: string; cut: string; fern: readonly [string, string]; cap: readonly [string, string] }

/** The cast's colours (packages/ui/src/characters/cast.tsx and the library's ramps): the same in every theme. */
const CAST = {
  fur: '#f0d9b8', furShade: '#d9b88e', furLight: '#fff6e8', earPink: '#ffb2b2', nose: '#ff6fb5',
  bear: '#c07f41', bearShade: '#aa572a', bearLight: '#e5ae7c',
  frog: '#79d634', frogShade: '#58a700', frogLight: '#d7ffb8',
  cat: '#58cc02', catLight: '#79d634', catShade: '#478700', yellow: '#ffd900', pink: '#ff6fb5',
  nori: '#63c9f9', noriShade: '#1cb0f6', hat: '#ff9600', hatBand: '#e07800', pom: '#ffb84d',
  beads: ['#1cb0f6', '#ffc800', '#ff4b4b', '#ce82ff', '#58cc02'],
  white: '#ffffff', ink: '#1d1a22',
} as const;

/** Reads the palette from `el`'s computed custom properties, so the glade follows the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { card, hue, brand, dark } = t;
  const grass = dark ? mixRGB(card, brand[700], 0.38) : mixRGB(brand[100], WHITE, 0.15);
  const sand = mixRGB(hue.orange[500], WHITE, 0.72);
  // (by day a pale sand: Țup's fur is the darker of the two, so he stands out on it)
  const path = dark ? mixRGB(mixRGB(sand, BLACK, 0.55), card, 0.25) : mixRGB(sand, WHITE, 0.42);
  const pathSun = mixRGB(path, WHITE, dark ? 0.07 : 0.5);
  const wood = contrastLift(dark ? mixRGB(hue.orange[700], card, 0.3) : mixRGB(hue.orange[700], BLACK, 0.08), pathSun);
  const stone = dark ? mixRGB(card, WHITE, 0.32) : mixRGB(t.ink, WHITE, 0.6);
  const shrub = contrastLift(dark ? mixRGB(brand[700], card, 0.1) : brand[500], pathSun);
  const water = contrastLift(dark ? mixRGB(hue.blue[700], card, 0.15) : hue.blue[300], pathSun);
  // under the trees the ground is deeper, and deeper again in the forest; the crowns stand out from it by day and by night
  const shade = dark ? mixRGB(brand[700], hue.night[900], 0.72) : mixRGB(mixRGB(brand[100], brand[500], 0.3), hue.green[700], 0.06);
  const deep = dark ? mixRGB(mixRGB(brand[700], hue.blue[700], 0.25), hue.night[900], 0.74) : mixRGB(mixRGB(brand[100], brand[700], 0.42), hue.blue[700], 0.08);
  const fir = mixRGB(brand[700], hue.blue[700], 0.28);
  const crown = (c: RGB, l: RGB, k = 0) => [rgb(dark ? mixRGB(c, BLACK, 0.3) : mixRGB(c, shade, k)), rgb(dark ? mixRGB(c, l, 0.4) : mixRGB(l, shade, k))] as const;
  return {
    ...t,
    ground: { 1: rgb(grass), 2: rgb(shade), 3: rgb(deep) },
    grove: {
      sun: rgb(dark ? mixRGB(shade, brand[500], 0.1) : mixRGB(shade, mixRGB(hue.gold[500], WHITE, 0.6), 0.45)),
      pathSun: rgb(pathSun),
      pathShade: rgb(dark ? mixRGB(path, BLACK, 0.12) : mixRGB(path, brand[700], 0.1)),
      trees: [crown(mixRGB(brand[500], brand[700], 0.2), brand[300], 0.34), crown(mixRGB(brand[500], brand[700], 0.7), brand[500], 0.3), crown(mixRGB(brand[300], hue.gold[500], 0.22), mixRGB(brand[300], WHITE, 0.45), 0.25)],
      cap: [rgb(dark ? mixRGB(hue.orange[700], card, 0.35) : mixRGB(hue.orange[700], BLACK, 0.12)), rgb(mixRGB(hue.orange[700], WHITE, dark ? 0.12 : 0.35))],
      stem: rgb(mixRGB(mixRGB(hue.gold[500], WHITE, 0.86), card, dark ? 0.45 : 0)),
    },
    forest: {
      moss: rgb(dark ? mixRGB(deep, brand[700], 0.14) : mixRGB(deep, brand[500], 0.16)),
      firs: [crown(fir, mixRGB(fir, brand[500], 0.45)), crown(mixRGB(fir, BLACK, 0.16), mixRGB(fir, brand[500], 0.22))],
      bark: rgb(dark ? mixRGB(hue.orange[700], BLACK, 0.55) : mixRGB(hue.orange[700], BLACK, 0.38)),
      cut: rgb(dark ? mixRGB(hue.orange[700], card, 0.15) : mixRGB(hue.orange[500], WHITE, 0.6)),
      fern: [rgb(dark ? mixRGB(brand[700], brand[500], 0.2) : mixRGB(brand[500], brand[300], 0.3)), rgb(dark ? mixRGB(brand[700], BLACK, 0.05) : mixRGB(brand[500], brand[700], 0.4))],
      cap: [rgb(mixRGB(mixRGB(hue.gold[500], WHITE, 0.62), card, dark ? 0.4 : 0)), rgb(dark ? mixRGB(card, WHITE, 0.72) : WHITE)],
    },
    grass: rgb(grass),
    bush: rgb(dark ? mixRGB(brand[700], BLACK, 0.1) : brand[300]),
    bushLight: rgb(dark ? mixRGB(brand[700], brand[500], 0.45) : mixRGB(brand[300], WHITE, 0.4)),
    flowers: [rgb(hue.pink[500]), rgb(hue.gold[500]), rgb(dark ? mixRGB(card, WHITE, 0.8) : WHITE), rgb(hue.purple[500])],
    path: rgb(path),
    pathEdge: rgb(dark ? mixRGB(path, BLACK, 0.3) : mixRGB(path, hue.orange[700], 0.32)),
    dash: rgb(dark ? mixRGB(path, WHITE, 0.12) : mixRGB(path, hue.orange[700], 0.16)),
    shadow: dark ? 'rgb(0 0 0 / 0.32)' : 'rgb(60 40 10 / 0.16)',
    log: rgb(wood),
    pebble: rgb(dark ? mixRGB(path, WHITE, 0.14) : mixRGB(path, hue.orange[700], 0.17)),
    logLight: rgb(mixRGB(wood, WHITE, dark ? 0.14 : 0.2)),
    logLip: rgb(mixRGB(wood, BLACK, dark ? 0.35 : 0.28)),
    logEnd: rgb(dark ? mixRGB(wood, WHITE, 0.3) : mixRGB(hue.orange[500], WHITE, 0.55)),
    logRing: rgb(dark ? mixRGB(wood, WHITE, 0.1) : mixRGB(hue.orange[500], wood, 0.35)),
    post: rgb(mixRGB(wood, BLACK, dark ? 0.15 : 0.1)),
    leaf: rgb(dark ? mixRGB(brand[700], brand[500], 0.2) : brand[500]),
    leafLight: rgb(dark ? mixRGB(brand[700], brand[500], 0.6) : mixRGB(brand[300], WHITE, 0.15)),
    shrub: rgb(shrub),
    shrubLight: rgb(contrastLift(dark ? mixRGB(brand[700], brand[500], 0.5) : brand[300], shrub, 1.4)),
    shrubLip: rgb(mixRGB(shrub, BLACK, dark ? 0.35 : 0.25)),
    rock: rgb(stone),
    rockLight: rgb(mixRGB(stone, WHITE, dark ? 0.14 : 0.38)),
    rockLip: rgb(mixRGB(stone, BLACK, dark ? 0.35 : 0.25)),
    water: rgb(water),
    waterLight: rgb(contrastLift(dark ? mixRGB(hue.blue[500], card, 0.2) : mixRGB(hue.blue[300], WHITE, 0.55), water, 1.4)),
    waterLip: rgb(dark ? mixRGB(hue.blue[700], BLACK, 0.3) : mixRGB(hue.blue[300], hue.blue[700], 0.5)),
    wet: rgb(dark ? mixRGB(path, BLACK, 0.22) : mixRGB(path, hue.orange[700], 0.2)),
    hog: rgb(mixRGB(hue.orange[700], BLACK, dark ? 0.3 : 0.2)),
    hogSpike: rgb(mixRGB(hue.orange[700], BLACK, dark ? 0.55 : 0.48)),
    hogFace: rgb(mixRGB(hue.orange[500], WHITE, 0.6)),
    dust: rgb(dark ? mixRGB(path, WHITE, 0.25) : mixRGB(path, hue.orange[700], 0.2)),
    carrot: rgb(hue.orange[500]),
    carrotShade: rgb(hue.orange[700]),
    carrotTop: rgb(hue.green[500]),
    berry: rgb(hue.red[500]),
    berrySeed: rgb(mixRGB(hue.red[500], WHITE, 0.55)),
    berryTop: rgb(hue.green[500]),
    acorn: CAST.bearLight,
    acornShade: CAST.bear,
    acornCap: CAST.bearShade,
    gold: rgb(hue.gold[500]),
    goldShade: rgb(hue.gold[600]),
    mark: rgb(dark ? mixRGB(card, WHITE, 0.9) : WHITE),
    power: { shield: rgb(hue.blue[500]), magnet: rgb(hue.red[500]), slow: rgb(hue.purple[500]), double: rgb(hue.gold[600]), kite: rgb(hue.orange[500]) },
    ring: rgb(hue.gold[500]),
    danger: hue.red[500],
    check: [rgb(dark ? mixRGB(card, WHITE, 0.85) : WHITE), rgb(hue.night[900])],
    cast: CAST,
  };
}
