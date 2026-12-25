import { readSceneryPalette, type SceneryPalette } from '../../kit/scenery';
import { BLACK, WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';

/** A flat thing's tones, from its light to its deep. */
export interface Tone { light: string; face: string; shade: string; deep: string }

/** What a place's letters are written on: each in tones of its own, and with a mark that is told without colour. */
export type Material = 'stone' | 'shell' | 'apple' | 'cookie' | 'wood' | 'button' | 'snow' | 'jewel' | 'moon';
interface Set { vowel: readonly Tone[]; other: readonly Tone[] }
const SETS: Record<Material, readonly [vowel: readonly RGB[], other: readonly RGB[]]> = {
  stone: [[[255, 214, 170], [255, 204, 178], [255, 222, 160]], [[238, 232, 218], [222, 230, 232], [232, 224, 236], [224, 234, 214], [240, 226, 210]]],
  shell: [[[255, 212, 200], [255, 222, 188]], [[222, 236, 246], [232, 230, 248], [214, 240, 238]]],
  apple: [[[255, 196, 180], [255, 208, 170]], [[232, 240, 178], [250, 234, 162], [240, 226, 190]]],
  cookie: [[[255, 220, 158], [250, 212, 150]], [[240, 206, 160], [234, 198, 150], [244, 214, 176]]],
  wood: [[[246, 206, 160], [250, 214, 168]], [[232, 210, 178], [224, 202, 172], [238, 218, 188]]],
  button: [[[255, 206, 196], [255, 218, 160]], [[204, 230, 252], [216, 240, 206], [234, 218, 250]]],
  snow: [[[255, 222, 228], [255, 230, 210]], [[228, 242, 254], [238, 246, 255], [220, 236, 250]]],
  jewel: [[[255, 204, 222], [255, 218, 170]], [[206, 224, 255], [206, 244, 230], [230, 214, 255]]],
  moon: [[[255, 224, 170], [255, 214, 184]], [[250, 240, 200], [240, 236, 214], [252, 232, 186]]],
};

export interface Palette extends ThemePalette {
  scenery: SceneryPalette;
  /** The river stones: a letter's ink is as dark on each of them (over 9 to 1); vowels lie on the warm ones, which nothing depends on. */
  stones: Record<Material, Set>;
  letter: string;
  /** The stone a line runs through. */
  lit: Tone;
  gold: Tone;
  line: string;
  lineLight: string;
  lineInk: string;
  yes: string;
  no: string;
  sand: Tone;
  tray: Tone;
  hole: string;
  holeShade: string;
  told: string;
  card: RGB;
  paper: Tone;
  tick: string;
  wood: Tone;
  glass: string;
  glassEdge: string;
  shadow: string;
  shine: string;
  leaf: Tone;
  paw: Tone;
  party: readonly string[];
}

/** What wood, sand and stone sink into by night: a warm dark, so that they stay wood and sand. */
const DUSK: RGB = [44, 32, 38];

export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { hue, dark, brand } = t;
  // by night the table is in the evening's shade: its colours sink a little into the dark; the stones hardly do
  const lit = (c: RGB, sink: number): RGB => (dark ? mixRGB(c, DUSK, sink) : c);
  const tone = (c: RGB, sink = 0.4): Tone => ({ light: rgb(lit(mixRGB(c, WHITE, 0.45), sink)), face: rgb(lit(c, sink)), shade: rgb(lit(mixRGB(c, BLACK, 0.12), sink)), deep: rgb(lit(mixRGB(c, BLACK, 0.34), sink)) });
  const stone = (c: RGB): Tone => tone(c, 0.1);
  return {
    ...t,
    scenery: readSceneryPalette(el),
    stones: Object.fromEntries(Object.entries(SETS).map(([id, [vowel, other]]) => [id, { vowel: vowel.map(stone), other: other.map(stone) }])) as unknown as Record<Material, Set>,
    letter: '#3a2614',
    lit: { light: '#ffffff', face: '#eaf8ff', shade: '#c4e8fb', deep: rgb(hue.blue[700]) },
    gold: { light: rgb(mixRGB(hue.gold[500], WHITE, 0.6)), face: rgb(hue.gold[500]), shade: rgb(mixRGB(hue.gold[500], hue.gold[600], 0.5)), deep: rgb(hue.gold[600]) },
    line: rgb(hue.blue[500]),
    lineLight: rgb(mixRGB(hue.blue[300], WHITE, 0.45)),
    lineInk: rgb(mixRGB(hue.blue[700], BLACK, 0.3)),
    yes: rgb(mixRGB(hue.green[700], BLACK, 0.12)),
    no: rgb(mixRGB(hue.purple[700], BLACK, 0.18)),
    sand: tone([238, 206, 150], 0.62),
    tray: { light: rgb(lit([255, 252, 242], 0.62)), face: rgb(lit([255, 244, 220], 0.7)), shade: rgb(lit([240, 220, 180], 0.7)), deep: rgb(lit([203, 160, 100], 0.6)) },
    hole: rgb(lit([233, 209, 164], 0.78)),
    holeShade: dark ? 'rgb(0 0 0 / 0.34)' : 'rgb(150 100 40 / 0.32)',
    told: dark ? 'rgb(255 244 220 / 0.62)' : 'rgb(96 58 20 / 0.58)',
    paper: { light: '#ffffff', face: rgb(lit([255, 255, 255], 0.08)), shade: rgb(lit([236, 226, 206], 0.2)), deep: rgb(lit([206, 178, 132], 0.3)) },
    tick: rgb(hue.green[500]),
    wood: tone([206, 142, 80], 0.42),
    glass: dark ? 'rgb(170 214 236 / 0.24)' : 'rgb(214 240 252 / 0.62)',
    glassEdge: rgb(lit([112, 172, 204], 0.2)),
    shadow: dark ? 'rgb(0 0 0 / 0.36)' : 'rgb(70 42 12 / 0.24)',
    shine: rgb(WHITE, 0.75),
    leaf: tone(brand[500], 0.2),
    paw: { light: '#ffffff', face: '#fff6e6', shade: '#f2dcc0', deep: '#7a4a28' },
    party: [hue.red[500], hue.gold[500], hue.blue[500], hue.purple[500], hue.orange[500], hue.green[500]].map((c) => rgb(c)),
  };
}
