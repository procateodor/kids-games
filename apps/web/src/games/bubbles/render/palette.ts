import { BLACK, WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';
import type { PlacedPalette } from '../../kit/place';
import type { LookId } from '../looks';

/** A flat thing's three tones: its face, the darker lip under it and a light for its sheen. */
export interface Tone { face: string; edge: string; light: string }

/** Bubbles' colours: the theme's own (kit) and what the game mixes from them. */
export interface Palette extends ThemePalette, PlacedPalette<Palette> {
  /** The pond to the screen's edges, the lighter water of the field and the small waves on both. */
  water: string;
  field: string;
  ripple: string;
  /** In the field, just off its colour: the light that falls into it and the plants on its bed. */
  shaft: string;
  weeds: readonly [string, string];
  /** The lily pads that float about, their flowers, and the reeds at the field's sides. */
  leaf: Tone;
  petal: string;
  petalHeart: string;
  reed: string;
  reedHead: string;
  /** The guests on the open water: the duck and her ducklings, the dragonflies, the turtle's shell, their beaks and eyes. */
  guest: { duck: Tone; chick: Tone; fly: Tone; shell: Tone; beak: string; ink: string };
  /** The log the cluster hangs from and its ropes. */
  log: Tone;
  rope: string;
  /** The six bubble colours by their number (1 red, 2 blue, 3 yellow, 4 green, 5 purple, 6 orange; 0 is unused). */
  hues: readonly Tone[];
  /** The sign inside a bubble. */
  mark: string;
  stone: Tone;
  stoneSpeck: string;
  splash: Tone;
  paint: Tone;
  /** A firefly's clear bubble. */
  clear: Tone;
  /** The long breath: air in a bubble. */
  air: Tone & { /** Where it waits on the leaf: a deeper blue, to be seen on the water by day. */ kept: string };
  rainbowEdge: string;
  looks: Record<LookId, Tone>;
  danger: string;
  aim: string;
  white: string;
  inkText: string;
  gold: string;
  /** Round golden points: dark by day and by night. */
  goldRim: string;
}

const tone = (c: RGB, dark: boolean): Tone => ({ face: rgb(c), edge: rgb(mixRGB(c, BLACK, dark ? 0.4 : 0.28)), light: rgb(mixRGB(c, WHITE, 0.5)) });

/** Reads the palette from `el`'s computed custom properties, so the pond follows the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { card, hue, dark, ink } = t;
  const yellow: RGB = mixRGB(hue.gold[500], WHITE, 0.12);
  const pond: RGB = mixRGB(hue.blue[500], hue.green[500], 0.22);
  const water = dark ? mixRGB(card, pond, 0.2) : mixRGB(pond, WHITE, 0.5);
  const field = dark ? mixRGB(card, pond, 0.08) : mixRGB(pond, WHITE, 0.84);
  const leaf = dark ? mixRGB(hue.green[700], card, 0.25) : mixRGB(hue.green[500], hue.green[700], 0.25);
  const wood = mixRGB(hue.orange[700], hue.gold[500], 0.3);
  const bed = (f: RGB): Pick<Palette, 'shaft' | 'weeds'> => ({
    shaft: rgb(mixRGB(f, dark ? pond : WHITE, dark ? 0.05 : 0.32)),
    weeds: [rgb(mixRGB(f, leaf, dark ? 0.2 : 0.17)), rgb(mixRGB(f, leaf, dark ? 0.34 : 0.3))],
  });
  // the pond by chapter: clear blue, a turquoise bay, then the deep water in the middle
  const waters = (c: RGB, white: number, k: number) => {
    const w = dark ? mixRGB(card, c, k) : mixRGB(c, WHITE, white);
    return { water: rgb(w), field: rgb(dark ? mixRGB(card, c, 0.08) : mixRGB(c, WHITE, 0.84)), ripple: rgb(mixRGB(w, WHITE, dark ? 0.1 : 0.4)), ...bed(dark ? mixRGB(card, c, 0.08) : mixRGB(c, WHITE, 0.84)) };
  };
  return {
    ...t,
    places: [
      {},
      { ...waters(mixRGB(hue.green[500], hue.blue[500], 0.62), 0.4, 0.22), petal: rgb(mixRGB(WHITE, hue.pink[500], dark ? 0.22 : 0.06)) },
      { ...waters(mixRGB(hue.blue[700], hue.purple[700], 0.12), 0.34, 0.34), petal: rgb(mixRGB(hue.purple[500], WHITE, 0.35)) },
    ],
    water: rgb(water),
    field: rgb(field),
    ripple: rgb(mixRGB(water, WHITE, dark ? 0.1 : 0.4)),
    ...bed(field),
    leaf: tone(leaf, dark),
    petal: rgb(mixRGB(hue.pink[500], WHITE, 0.25)),
    petalHeart: rgb(hue.gold[500]),
    reed: rgb(dark ? mixRGB(hue.green[700], card, 0.35) : hue.green[700]),
    reedHead: rgb(mixRGB(hue.orange[700], BLACK, 0.3)),
    guest: {
      duck: tone(dark ? mixRGB(card, WHITE, 0.62) : mixRGB(wood, WHITE, 0.88), dark),
      chick: tone(mixRGB(yellow, dark ? card : WHITE, dark ? 0.35 : 0.42), dark),
      fly: tone(mixRGB(hue.blue[700], hue.purple[500], 0.35), dark),
      shell: tone(mixRGB(wood, hue.green[700], 0.4), dark),
      beak: rgb(mixRGB(hue.orange[500], dark ? card : WHITE, 0.15)),
      ink: rgb(mixRGB(hue.night[900], ink, dark ? 0 : 0.4)),
    },
    log: tone(dark ? mixRGB(wood, card, 0.2) : wood, dark),
    rope: rgb(mixRGB(wood, BLACK, 0.35)),
    hues: [tone(card, dark), tone(hue.red[500], dark), tone(hue.blue[500], dark), tone(yellow, dark), tone(hue.green[500], dark), tone(hue.purple[500], dark), tone(hue.orange[500], dark)],
    mark: rgb(WHITE),
    stone: tone(dark ? mixRGB(card, WHITE, 0.32) : mixRGB(ink, WHITE, 0.5), dark),
    stoneSpeck: rgb(dark ? mixRGB(card, WHITE, 0.2) : mixRGB(ink, WHITE, 0.34)),
    splash: tone(mixRGB(mixRGB(hue.blue[300], hue.green[500], 0.3), WHITE, 0.25), dark),
    paint: tone(mixRGB(WHITE, card, dark ? 0.22 : 0.04), dark),
    clear: { face: rgb(dark ? mixRGB(card, WHITE, 0.3) : WHITE), edge: rgb(dark ? mixRGB(card, WHITE, 0.16) : mixRGB(pond, WHITE, 0.45)), light: rgb(WHITE) },
    air: {
      face: rgb(dark ? mixRGB(card, pond, 0.42) : mixRGB(pond, WHITE, 0.72)),
      edge: rgb(dark ? mixRGB(pond, WHITE, 0.45) : mixRGB(hue.blue[700], hue.green[700], 0.1)),
      light: rgb(WHITE),
      kept: rgb(dark ? mixRGB(card, pond, 0.55) : mixRGB(hue.blue[500], WHITE, 0.42)),
    },
    rainbowEdge: rgb(mixRGB(hue.purple[700], BLACK, 0.25)),
    looks: {
      // (deeper than Oac's own green, so that he stands out on his leaf)
      pad: tone(mixRGB(hue.green[700], hue.blue[700], 0.28), dark),
      flower: tone(mixRGB(hue.green[500], hue.blue[500], 0.25), dark),
      shell: tone(mixRGB(hue.pink[500], WHITE, 0.3), dark),
      gold: tone(hue.gold[500], dark),
    },
    danger: rgb(hue.red[500]),
    aim: rgb(dark ? mixRGB(card, WHITE, 0.85) : mixRGB(hue.night[900], pond, 0.25)),
    white: rgb(dark ? mixRGB(card, WHITE, 0.94) : WHITE),
    inkText: rgb(dark ? mixRGB(card, WHITE, 0.9) : mixRGB(hue.night[900], ink, 0.4)),
    gold: rgb(hue.gold[500]),
    goldRim: rgb(dark ? mixRGB(card, BLACK, 0.4) : mixRGB(hue.night[900], ink, 0.4)),
  };
}
