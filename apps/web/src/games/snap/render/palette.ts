import { readSceneryPalette, type SceneryPalette } from '../../kit/scenery';
import { BLACK, WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';

/** A flat thing's tones, from its light to its deep. */
export interface Tone { light: string; face: string; shade: string; deep: string }

/**
 * Snap!'s colours. The place follows the theme; what is snapped, the friends and the food keep their own colours by day
 * and by night, as the cast does: bread is bread.
 */
export interface Palette extends ThemePalette {
  scenery: SceneryPalette;
  wood: Tone;
  cloth: string;
  check: string;
  checkDeep: string;
  hem: string;
  /** The shade on the cloth where it falls. */
  clothShade: string;
  plate: Tone;
  glass: string;
  glassEdge: string;
  shine: string;
  lemonade: Tone;
  stone: Tone;
  flame: readonly [string, string, string];
  shadow: string;
  /** The word that pops, its rim and the burst behind it. */
  word: string;
  wordRim: string;
  burst: string;
  burstHot: string;
  /** The small sign over the crease: its face, its lip, its ink, its ring. */
  chip: string;
  chipLip: string;
  chipInk: string;
  ring: string;
  ringTrack: string;
  ok: string;
  danger: string;
  hint: string;
  /** The paper that flies when the picnic is ready. */
  party: readonly string[];
}

export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { hue, card, dark, ink } = t;
  // by night the table is in the evening's shade: its colours sink a little into the card's dark
  const lit = (c: RGB, sink = 0.36): RGB => (dark ? mixRGB(c, card, sink) : c);
  const tone = (c: RGB): Tone => ({ light: rgb(lit(mixRGB(c, WHITE, 0.4))), face: rgb(lit(c)), shade: rgb(lit(mixRGB(c, BLACK, 0.16))), deep: rgb(lit(mixRGB(c, BLACK, 0.34))) });
  // (the cloth's shade is a warm one: red and white mixed into the card's blue turned grey)
  const dusk = (c: RGB, sink: number): RGB => (dark ? mixRGB(c, [74, 34, 66], sink) : c);
  const wood: RGB = [214, 146, 78];
  const red: RGB = mixRGB(hue.red[500], WHITE, 0.12);
  return {
    ...t,
    scenery: readSceneryPalette(el),
    wood: tone(wood),
    cloth: rgb(dusk([255, 250, 240], 0.3)),
    check: rgb(dusk(mixRGB(red, WHITE, 0.52), 0.34)),
    checkDeep: rgb(dusk(mixRGB(red, WHITE, 0.16), 0.32)),
    clothShade: dark ? 'rgb(20 8 24 / 0.3)' : 'rgb(196 62 40 / 0.17)',
    hem: rgb(dusk(mixRGB(red, BLACK, 0.22), 0.3)),
    plate: { light: rgb(lit([255, 255, 255], 0.16)), face: rgb(lit([235, 244, 250], 0.2)), shade: rgb(lit([198, 217, 230], 0.26)), deep: rgb(lit([150, 178, 198], 0.3)) },
    glass: rgb(lit([208, 236, 250], 0.2), 0.5),
    glassEdge: rgb(lit([120, 178, 208], 0.2)),
    shine: rgb(WHITE, 0.75),
    lemonade: ((c: RGB): Tone => ({ light: rgb(lit(mixRGB(c, WHITE, 0.4), 0.14)), face: rgb(lit(c, 0.16)), shade: rgb(lit(mixRGB(c, BLACK, 0.16), 0.16)), deep: rgb(lit(mixRGB(c, BLACK, 0.34), 0.16)) }))(mixRGB(hue.gold[500], WHITE, 0.3)),
    stone: tone([150, 158, 172]),
    flame: [rgb(hue.orange[500]), rgb(hue.gold[500]), rgb(mixRGB(hue.gold[500], WHITE, 0.65))],
    shadow: dark ? 'rgb(0 0 0 / 0.34)' : 'rgb(64 38 14 / 0.2)',
    word: '#ffffff',
    wordRim: rgb(mixRGB(hue.red[700], hue.orange[700], 0.35)),
    burst: rgb(hue.gold[500]),
    burstHot: rgb(mixRGB(hue.gold[500], WHITE, 0.72)),
    chip: '#fffdf6',
    chipLip: rgb(mixRGB(hue.orange[700], hue.gold[500], 0.35)),
    chipInk: '#5b3a1c',
    ring: rgb(hue.green[500]),
    ringTrack: '#eadfc8',
    ok: rgb(hue.green[500]),
    danger: rgb(hue.red[500]),
    hint: rgb(dark ? mixRGB(ink, WHITE, 0.4) : WHITE, 0.9),
    party: [hue.red[500], hue.gold[500], hue.blue[500], hue.purple[500], hue.orange[500], hue.green[500]].map((c) => rgb(c)),
  };
}

/** What each thing is made of: its skin, its inside, and the colours of its crumbs. */
export interface Stuff extends Tone { inside: string; insideShade: string; insideLight: string; mark: string; crumbs: readonly string[] }
export const STUFF = {
  grisina: { light: '#ffdf9a', face: '#f0b355', shade: '#d98f35', deep: '#b36a20', inside: '#fff2cf', insideShade: '#f0d49a', insideLight: '#fffbee', mark: '#8f4f17', crumbs: ['#f0b355', '#fff2cf', '#d98f35', '#ffdf9a'] },
  ciocolata: { light: '#c07a45', face: '#8a4a26', shade: '#6b3519', deep: '#48210e', inside: '#a8683a', insideShade: '#7c4422', insideLight: '#c98d5c', mark: '#e0a872', crumbs: ['#8a4a26', '#6b3519', '#a8683a', '#c07a45'] },
  turture: { light: '#e9f9ff', face: '#a5def8', shade: '#6dbfe8', deep: '#3a93c8', inside: '#f4fcff', insideShade: '#c2e8fa', insideLight: '#ffffff', mark: '#ffffff', crumbs: ['#e9f9ff', '#a5def8', '#ffffff', '#6dbfe8'] },
  creanga: { light: '#c08c5c', face: '#94623a', shade: '#744826', deep: '#523018', inside: '#f6d9a4', insideShade: '#dcb273', insideLight: '#fff0cf', mark: '#523018', crumbs: ['#94623a', '#f6d9a4', '#744826', '#dcb273'] },
  verde: { light: '#c3dc6c', face: '#8fb13c', shade: '#6d8f28', deep: '#4c6a18', inside: '#f3f7cc', insideShade: '#d3e08f', insideLight: '#fdffec', mark: '#4c6a18', crumbs: ['#8fb13c', '#f3f7cc', '#6d8f28', '#d3e08f'] },
  nuia: { light: '#f0a878', face: '#cf7444', shade: '#aa552b', deep: '#7c3819', inside: '#ffe6c2', insideShade: '#eec18c', insideLight: '#fff5e2', mark: '#7c3819', crumbs: ['#cf7444', '#ffe6c2', '#aa552b', '#f0a878'] },
} as const satisfies Record<string, Stuff>;
