import { BLACK, WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';
import { contrastLift, contrastSink } from '@/platform/settings/theme';

/** A flat thing's three tones: its face, the darker lip under it and a light for its sheen. */
export interface Tone { face: string; edge: string; light: string }
/** A coat: the fur, the lighter belly and muzzle, the darker marks. */
export interface Coat { fur: string; belly: string; mark: string; dark: string }
/** A league's place: its sky, the far and the near bank, the water and what stands out in it. */
export interface Scene { sky: string; glow: string; far: string; mid: string; bank: string; bankEdge: string; water: string; deep: string; line: string; accent: string; accent2: string }

/** The Tournament's colours (D-199): the theme's own (kit) and what the game mixes from them. */
export interface Palette extends ThemePalette {
  white: string;
  soft: string;
  shade: string;
  log: Tone;
  bark: string;
  ring: string;
  pad: Tone;
  padEnd: Tone;
  padMine: string;
  padTheirs: string;
  post: Tone;
  /** Each animal's own coat, then the five coats anyone can wear (palette 1 to 5). */
  natural: readonly Coat[];
  coats: readonly Coat[];
  /** The gear's colour by tier, and the plain noodle of one who has none. */
  tier: readonly Tone[];
  plain: Tone;
  beak: string;
  pink: string;
  eye: string;
  lily: Tone;
  flower: string;
  petal: string;
  petalLight: string;
  flag: string;
  pole: string;
  splash: string;
  confetti: readonly string[];
  gold: Tone;
  bar: { back: string; firm: string; mid: string; low: string; breath: string; tick: string; frame: string };
  good: string;
  bad: string;
  star: string;
  puff: string;
  scenes: readonly Scene[];
}

const tone = (c: RGB, dark: boolean): Tone => ({ face: rgb(c), edge: rgb(mixRGB(c, BLACK, dark ? 0.36 : 0.24)), light: rgb(mixRGB(c, WHITE, 0.45)) });

/** The twelve animals' own fur, in the order of the engine's list: rabbit, bear, frog, fox, hedgehog, otter, squirrel, owl, beaver, duck, mouse, deer. */
const FUR: readonly RGB[] = [
  [232, 222, 208], [158, 108, 66], [118, 190, 78], [236, 132, 56], [196, 160, 122], [140, 102, 76],
  [214, 116, 62], [164, 132, 104], [128, 88, 60], [252, 212, 84], [172, 174, 186], [200, 150, 98],
];
/** The five coats of the maker: sunny, berry, sky, mint, plum. */
const DYE: readonly RGB[] = [[255, 196, 60], [240, 110, 150], [96, 176, 240], [108, 206, 160], [160, 124, 220]];
/** The gear's eight tiers: reed, leaf, sky, plum, ember, berry, gold, moon. */
const TIER: readonly RGB[] = [[170, 190, 120], [88, 196, 80], [60, 170, 236], [170, 120, 236], [255, 150, 40], [240, 84, 110], [255, 200, 30], [150, 226, 232]];

/** The twelve leagues' places as sky, far bank, near bank, water and two accents. */
const SCENES: readonly (readonly RGB[])[] = [
  // meadow pond, mill stream, reed lake, forest creek
  [[188, 230, 255], [150, 214, 120], [112, 190, 84], [108, 196, 232], [255, 214, 90], [255, 255, 255]],
  [[204, 234, 250], [176, 208, 130], [146, 180, 92], [120, 190, 214], [176, 120, 76], [236, 96, 84]],
  [[198, 236, 236], [150, 200, 150], [120, 172, 110], [96, 184, 190], [206, 176, 96], [124, 92, 60]],
  [[170, 222, 214], [72, 150, 96], [52, 124, 80], [84, 170, 180], [44, 104, 72], [140, 96, 60]],
  // beaver dam, hill tarn, orchard ditch, river ford
  [[206, 228, 240], [140, 176, 120], [128, 150, 96], [110, 170, 200], [150, 106, 70], [196, 156, 108]],
  [[190, 222, 250], [150, 190, 150], [130, 168, 130], [90, 160, 214], [150, 150, 160], [206, 206, 214]],
  [[255, 232, 200], [170, 206, 110], [140, 180, 84], [130, 196, 206], [240, 90, 80], [255, 190, 60]],
  [[200, 236, 250], [160, 200, 140], [190, 180, 140], [100, 180, 226], [170, 170, 176], [130, 130, 140]],
  // mountain lake, cloud pool, moonlit pond, grand final
  [[176, 214, 250], [130, 150, 190], [110, 160, 130], [70, 150, 220], [250, 250, 255], [100, 120, 170]],
  [[150, 200, 255], [236, 244, 255], [214, 230, 250], [120, 186, 250], [255, 255, 255], [255, 220, 120]],
  [[44, 54, 110], [50, 84, 110], [40, 96, 90], [40, 80, 140], [255, 240, 180], [200, 220, 255]],
  [[255, 224, 160], [140, 200, 110], [110, 180, 84], [96, 190, 236], [240, 84, 110], [255, 200, 30]],
];

/** Reads the palette from `el`'s computed custom properties, so the picture follows the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { card, hue, dark, ink } = t;
  const night = hue.night[900];
  // at night everything is the same picture, a step dimmer and cooler
  const dim = (c: RGB, by = 0.3): RGB => (dark ? mixRGB(c, night, by) : c);
  // the palest bank any of them stands before: the cloud pool's
  const pale = mixRGB(contrastSink(SCENES[9]![1]!), night, 0.5);
  const coat = (c: RGB): Coat => ({ fur: rgb(contrastLift(dim(c, 0.14), pale, 3.28)), belly: rgb(dim(mixRGB(c, WHITE, 0.6), 0.14)), mark: rgb(dim(mixRGB(c, BLACK, 0.22), 0.14)), dark: rgb(dim(mixRGB(c, BLACK, 0.5), 0.14)) });
  const wood: RGB = [176, 122, 76];
  const scenes = SCENES.map((s): Scene => {
    const [sky, far, mid, water, a, b] = s.map((c, i) => (i === 1 || i === 2 ? contrastSink(c) : c)) as [RGB, RGB, RGB, RGB, RGB, RGB];
    const k = dark ? 0.5 : 0;
    const d = (c: RGB, extra = 0): RGB => mixRGB(c, night, Math.min(0.9, k + extra));
    return {
      sky: rgb(d(sky, dark ? 0.2 : 0)), glow: rgb(d(mixRGB(sky, WHITE, 0.5), dark ? 0.2 : 0)), far: rgb(d(mixRGB(far, sky, 0.35))), mid: rgb(d(far)), bank: rgb(d(mid)), bankEdge: rgb(d(mixRGB(mid, BLACK, 0.2))),
      water: rgb(d(water)), deep: rgb(d(mixRGB(water, BLACK, 0.14))), line: rgb(d(mixRGB(water, WHITE, 0.45))), accent: rgb(d(a, -0.15)), accent2: rgb(d(b, -0.15)),
    };
  });
  return {
    ...t,
    white: rgb(dark ? mixRGB(card, WHITE, 0.94) : WHITE),
    soft: rgb(dark ? mixRGB(card, WHITE, 0.16) : mixRGB(ink, WHITE, 0.86)),
    shade: rgb(night, dark ? 0.34 : 0.16),
    log: tone(dim(wood, 0.2), dark),
    bark: rgb(dim(mixRGB(wood, BLACK, 0.34), 0.2)),
    ring: rgb(dim(mixRGB(wood, WHITE, 0.5), 0.2)),
    pad: tone(dim(mixRGB(hue.blue[300], WHITE, 0.55), 0.3), dark),
    padEnd: tone(dim(mixRGB(hue.orange[500], WHITE, 0.25), 0.2), dark),
    padMine: rgb(dim(hue.green[500], 0.15)),
    padTheirs: rgb(dim(hue.purple[500], 0.15)),
    post: tone(dim([226, 96, 96], 0.2), dark),
    natural: FUR.map(coat),
    coats: DYE.map(coat),
    tier: TIER.map((c) => tone(dim(c, 0.12), dark)),
    plain: tone(dim([236, 226, 206], 0.2), dark),
    beak: rgb(dim([255, 150, 40], 0.1)),
    pink: rgb(dim([255, 150, 170], 0.1)),
    eye: '#1d1a22',
    lily: tone(dim([96, 190, 96], 0.2), dark),
    flower: rgb(dim([255, 170, 200], 0.1)), petal: rgb(dim([240, 128, 172], 0.1)), petalLight: rgb(dim([255, 214, 228], 0.1)),
    flag: rgb(dark ? mixRGB(card, WHITE, 0.92) : WHITE),
    pole: rgb(dim([150, 110, 70], 0.2)),
    splash: rgb(dark ? mixRGB(hue.blue[300], WHITE, 0.4) : WHITE),
    confetti: [rgb(hue.red[500]), rgb(hue.gold[500]), rgb(hue.green[500]), rgb(hue.blue[500]), rgb(hue.purple[500]), rgb(hue.pink[500])],
    gold: tone(hue.gold[500], dark),
    bar: {
      back: rgb(dark ? mixRGB(card, WHITE, 0.1) : mixRGB(ink, WHITE, 0.2), 0.9), frame: rgb(dark ? mixRGB(card, BLACK, 0.2) : WHITE, 0.92),
      firm: rgb(hue.green[500]), mid: rgb(hue.gold[500]), low: rgb(hue.red[500]), breath: rgb(hue.blue[500]), tick: rgb(dark ? night : WHITE, 0.9),
    },
    good: rgb(hue.green[dark ? 500 : 700]),
    bad: rgb(hue.red[dark ? 500 : 700]),
    star: rgb(hue.gold[500]),
    puff: rgb(dark ? mixRGB(card, WHITE, 0.8) : WHITE, 0.9),
    scenes,
  };
}
