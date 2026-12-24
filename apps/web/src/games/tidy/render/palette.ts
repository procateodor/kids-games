import { collectiblePalette, type CollectiblePalette } from '../../kit/collectibles';
import { readSceneryPalette, type SceneryPalette } from '../../kit/scenery';
import { BLACK, WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';

/** A flat thing's three tones: its face, the darker lip under it and a light for its pattern and sheen. */
export interface Tone { face: string; edge: string; light: string }

/** The Pantry's colours: the theme's own (kit) and what the game mixes from them. */
export interface Palette extends ThemePalette {
  /** Out of the window, and the chapter's paper on the wall (kit/scenery.ts). */
  scenery: SceneryPalette;
  wall: string;
  /** The wall's lower band and the faint line over it. */
  wallLow: string;
  window: Tone;
  sky: string;
  hill: string;
  sun: string;
  /** The wall's shelf and the little pots on it. */
  plank: Tone;
  decor: readonly string[];
  decorLeaf: string;
  decorPale: string;
  table: string;
  tableEdge: string;
  tableLine: string;
  /** The cloth under the things, its lip and its stitches. */
  cloth: string;
  clothEdge: string;
  clothHem: string;
  /** The moving shelf, the marks that ride on it and the two boxes things come out of and go into. */
  belt: Tone;
  beltMark: string;
  tunnel: Tone;
  tunnelDark: string;
  /** The toys' four colours: red, blue, yellow, green. */
  hues: readonly Tone[];
  /** A sign's shape with no colour of its own. */
  grey: Tone;
  label: string;
  labelEdge: string;
  dotOff: string;
  dotOn: string;
  glass: string;
  /** The jar's far side, behind what is in it. */
  glassBack: string;
  glassEdge: string;
  glassShine: string;
  lid: Tone;
  wicker: Tone;
  crates: readonly Tone[];
  pot: Tone;
  /** The "not ours" basket, whatever the look. */
  odd: Tone;
  inside: string;
  ring: string;
  glow: string;
  shadow: string;
  gold: Tone;
  white: string;
  inkText: string;
  fruit: CollectiblePalette;
}

const tone = (c: RGB, dark: boolean): Tone => ({ face: rgb(c), edge: rgb(mixRGB(c, BLACK, dark ? 0.38 : 0.26)), light: rgb(mixRGB(c, WHITE, 0.5)) });

/** Reads the palette from `el`'s computed custom properties, so the pantry follows the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { card, hue, dark, ink } = t;
  const yellow: RGB = mixRGB(hue.gold[500], WHITE, 0.12);
  const wood: RGB = mixRGB(hue.orange[700], hue.gold[500], 0.4);
  const cream: RGB = mixRGB(mixRGB(hue.gold[500], hue.orange[500], 0.3), WHITE, 0.8);
  const night = (c: RGB, k: number): RGB => (dark ? mixRGB(card, c, k) : c);
  const wall = night(cream, 0.1);
  const table = night(mixRGB(wood, WHITE, 0.42), 0.34);
  return {
    ...t,
    scenery: readSceneryPalette(el),
    wall: rgb(wall),
    wallLow: rgb(mixRGB(wall, dark ? WHITE : wood, dark ? 0.04 : 0.1)),
    window: tone(night(mixRGB(wood, WHITE, 0.15), 0.62), dark),
    sky: rgb(dark ? mixRGB(hue.night[900], hue.blue[700], 0.35) : mixRGB(hue.blue[300], WHITE, 0.55)),
    hill: rgb(dark ? mixRGB(hue.night[900], hue.green[700], 0.5) : mixRGB(hue.green[500], WHITE, 0.25)),
    sun: rgb(dark ? mixRGB(hue.gold[500], WHITE, 0.7) : hue.gold[500]),
    plank: tone(night(mixRGB(wood, WHITE, 0.2), 0.55), dark),
    decor: [rgb(night(mixRGB(hue.orange[500], wall, 0.5), 0.5)), rgb(night(mixRGB(hue.blue[500], wall, 0.55), 0.5)), rgb(night(mixRGB(hue.green[500], wall, 0.55), 0.5)), rgb(night(mixRGB(hue.pink[500], wall, 0.55), 0.5))],
    decorLeaf: rgb(night(mixRGB(hue.green[500], wall, 0.25), 0.5)),
    decorPale: rgb(dark ? mixRGB(card, WHITE, 0.4) : mixRGB(wall, WHITE, 0.7)),
    table: rgb(table),
    cloth: rgb(mixRGB(table, dark ? BLACK : WHITE, dark ? 0.28 : 0.72)),
    clothEdge: rgb(mixRGB(table, dark ? BLACK : WHITE, dark ? 0.55 : 0.3)),
    clothHem: rgb(dark ? mixRGB(table, WHITE, 0.18) : mixRGB(hue.orange[500], WHITE, 0.45)),
    tableEdge: rgb(mixRGB(table, WHITE, dark ? 0.1 : 0.3)),
    tableLine: rgb(mixRGB(table, BLACK, dark ? 0.16 : 0.07)),
    belt: tone(night(mixRGB(ink, WHITE, 0.62), 0.5), dark),
    beltMark: rgb(night(mixRGB(ink, WHITE, 0.8), 0.62)),
    tunnel: tone(night(mixRGB(wood, BLACK, 0.08), 0.6), dark),
    tunnelDark: rgb(mixRGB(hue.night[900], wood, 0.25)),
    hues: [tone(hue.red[500], dark), tone(hue.blue[500], dark), tone(yellow, dark), tone(hue.green[500], dark)],
    grey: tone(dark ? mixRGB(ink, card, 0.45) : mixRGB(ink, WHITE, 0.45), dark),
    label: rgb(dark ? mixRGB(card, WHITE, 0.9) : WHITE),
    labelEdge: rgb(dark ? mixRGB(card, WHITE, 0.5) : mixRGB(ink, WHITE, 0.72)),
    dotOff: rgb(mixRGB(ink, WHITE, 0.72)),
    dotOn: rgb(hue.green[500]),
    glass: rgb(dark ? mixRGB(hue.blue[300], card, 0.35) : mixRGB(hue.blue[300], WHITE, 0.45), 0.14),
    glassBack: rgb(dark ? mixRGB(hue.blue[300], card, 0.72) : mixRGB(hue.blue[300], WHITE, 0.78)),
    glassEdge: rgb(dark ? mixRGB(hue.blue[700], card, 0.3) : mixRGB(hue.blue[500], WHITE, 0.3)),
    glassShine: rgb(WHITE, dark ? 0.35 : 0.7),
    lid: tone(night(mixRGB(hue.red[500], WHITE, 0.15), 0.8), dark),
    wicker: tone(night(mixRGB(wood, WHITE, 0.25), 0.8), dark),
    crates: [tone(night(mixRGB(hue.blue[500], WHITE, 0.25), 0.85), dark), tone(night(mixRGB(hue.pink[500], WHITE, 0.2), 0.85), dark), tone(night(mixRGB(hue.green[500], WHITE, 0.2), 0.85), dark), tone(night(mixRGB(hue.orange[500], WHITE, 0.2), 0.85), dark)],
    pot: tone(night(mixRGB(hue.gold[500], hue.orange[500], 0.25), 0.9), dark),
    odd: tone(night(mixRGB(ink, WHITE, 0.55), 0.6), dark),
    inside: rgb(mixRGB(hue.night[900], wood, 0.3), 0.55),
    ring: rgb(dark ? WHITE : mixRGB(hue.night[900], ink, 0.3)),
    glow: rgb(hue.gold[500]),
    shadow: dark ? 'rgba(0, 0, 0, 0.34)' : 'rgba(60, 36, 10, 0.16)',
    gold: tone(mixRGB(hue.gold[500], hue.orange[500], 0.3), dark),
    white: rgb(dark ? mixRGB(card, WHITE, 0.94) : WHITE),
    inkText: rgb(dark ? mixRGB(card, WHITE, 0.92) : mixRGB(hue.night[900], ink, 0.4)),
    fruit: collectiblePalette(t),
  };
}
