import { BLACK, WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';
import { readSceneryPalette, type SceneryPalette } from '../../kit/scenery';
import type { Tool } from '../engine/types';
import type { LookId } from '../looks';

/** A flat thing's three tones: its face, the darker lip under it and a light for its sheen. */
export interface Tone { face: string; edge: string; light: string }

/** A wash place: its wall and floor (each with the faint lines of its boards or tiles) and its tub. */
export interface Place { wall: string; wallLine: string; floor: string; floorLine: string; tub: Tone; band: string }

/** Bath Time's colours: the theme's own (kit) and what the game mixes from them. */
export interface Palette extends ThemePalette {
  places: Record<LookId, Place>;
  /** Out of the window and round the pond, and the chapter's paper on the wall (kit/scenery.ts). */
  scenery: SceneryPalette;
  /** Out of the window, and all round the pond. */
  sky: string;
  hill: string;
  hillFar: string;
  nightSky: string;
  moon: string;
  wood: Tone;
  water: string;
  waterLight: string;
  lily: Tone;
  mud: Tone;
  mudDry: Tone;
  crack: string;
  foam: string;
  foamShade: string;
  sudsEdge: string;
  drop: Tone;
  leaf: Tone;
  leafDry: Tone;
  /** What else friends get dirty with, and what else the brush takes out. */
  paint: readonly Tone[];
  jam: Tone;
  seed: string;
  feather: Tone;
  straw: Tone;
  petals: readonly Tone[];
  twig: string;
  tools: Record<Tool, Tone>;
  /** The sponge's holes, the towel's stripes, the brush's bristles, the can's rose. */
  hole: string;
  stripe: string;
  bristle: string;
  bristleEdge: string;
  rose: string;
  /** The tray's plank, a key on it, the key of the tool in hand, a plate. */
  tray: Tone;
  key: Tone;
  keyOn: Tone;
  select: string;
  plate: Tone;
  /** The thought bubble. */
  cloud: Tone;
  bubble: string;
  bubbleLight: string;
  ring: string;
  hint: string;
  sun: Tone;
  track: string;
  heart: string;
  spark: string;
  soap: Tone;
  duck: Tone;
  beak: string;
  white: string;
  inkText: string;
  /** Round the points that rise: the other end of the scale from their own colour (white round white in the dark told nobody anything). */
  popEdge: string;
}

const tone = (c: RGB, dark: boolean): Tone => ({ face: rgb(c), edge: rgb(mixRGB(c, BLACK, dark ? 0.38 : 0.24)), light: rgb(mixRGB(c, WHITE, 0.45)) });

/** Reads the palette from `el`'s computed custom properties, so the wash place follows the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { card, hue, brand, dark, ink } = t;
  const wood = mixRGB(hue.orange[700], hue.gold[500], 0.4);
  const cream = mixRGB(hue.gold[500], WHITE, 0.82);
  const mud: RGB = mixRGB(hue.orange[700], BLACK, 0.42);
  const sponge = mixRGB(hue.gold[500], WHITE, 0.15);
  const night = mixRGB(hue.purple[700], hue.night[900], 0.55);
  // a wall by day is a pale wash of its colour; at night the card's own dark, tinted
  const wall = (c: RGB, k: number): RGB => (dark ? mixRGB(card, c, 0.16) : mixRGB(c, WHITE, k));
  const line = (c: RGB): string => rgb(dark ? mixRGB(c, WHITE, 0.06) : mixRGB(c, BLACK, 0.055));
  const place = (w: RGB, f: RGB, tub: RGB, band: RGB): Place => ({ wall: rgb(w), wallLine: line(w), floor: rgb(f), floorLine: line(f), tub: tone(tub, dark), band: rgb(band) });
  const woodWall = dark ? mixRGB(card, hue.orange[700], 0.14) : cream;
  const tileWall = wall(hue.blue[300], 0.62);
  const sky = dark ? mixRGB(card, hue.blue[700], 0.3) : mixRGB(hue.blue[300], WHITE, 0.5);
  const water = dark ? mixRGB(card, hue.blue[500], 0.45) : mixRGB(hue.blue[300], WHITE, 0.15);
  const goldWall = dark ? mixRGB(night, card, 0.35) : mixRGB(hue.purple[700], hue.night[900], 0.35);
  return {
    ...t,
    scenery: readSceneryPalette(el),
    places: {
      wood: place(woodWall, dark ? mixRGB(card, wood, 0.3) : mixRGB(wood, WHITE, 0.45), wood, mixRGB(wood, BLACK, 0.4)),
      tiles: place(tileWall, dark ? mixRGB(card, hue.blue[700], 0.3) : mixRGB(hue.blue[500], WHITE, 0.55), dark ? mixRGB(card, WHITE, 0.82) : WHITE, hue.blue[500]),
      pond: place(sky, water, hue.green[500], hue.green[700]),
      gold: place(goldWall, mixRGB(goldWall, BLACK, 0.3), hue.gold[500], mixRGB(hue.gold[600], hue.orange[700], 0.4)),
    },
    sky: rgb(sky),
    hill: rgb(dark ? mixRGB(card, brand[700], 0.6) : brand[300]),
    hillFar: rgb(dark ? mixRGB(card, brand[700], 0.4) : mixRGB(brand[300], WHITE, 0.4)),
    nightSky: rgb(mixRGB(night, BLACK, 0.25)),
    moon: rgb(mixRGB(hue.gold[500], WHITE, 0.6)),
    wood: tone(wood, dark),
    water: rgb(water),
    waterLight: rgb(mixRGB(water, WHITE, 0.4)),
    lily: tone(dark ? mixRGB(hue.green[500], card, 0.25) : hue.green[500], dark),
    mud: tone(mud, false),
    mudDry: tone(mixRGB(mud, hue.gold[600], 0.45), false),
    crack: rgb(mixRGB(mud, BLACK, 0.45)),
    foam: rgb(dark ? mixRGB(card, WHITE, 0.96) : WHITE),
    foamShade: rgb(mixRGB(hue.blue[300], WHITE, 0.45)),
    sudsEdge: rgb(mixRGB(hue.blue[500], WHITE, 0.4)),
    drop: tone(hue.blue[500], dark),
    leaf: tone(hue.green[500], false),
    leafDry: tone(hue.orange[500], false),
    // (no pink: one of the friends is)
    paint: [tone(hue.blue[500], false), tone(hue.purple[700], false), tone(hue.gold[500], false)],
    jam: tone(mixRGB(hue.red[500], hue.red[700], 0.35), false),
    seed: rgb(mixRGB(hue.gold[500], WHITE, 0.4)),
    feather: { face: rgb(WHITE), edge: rgb(mixRGB(hue.blue[700], WHITE, 0.25)), light: rgb(WHITE) },
    straw: { face: rgb(hue.gold[500]), edge: rgb(mixRGB(hue.orange[700], BLACK, 0.3)), light: rgb(WHITE) },
    petals: [{ face: rgb(WHITE), edge: rgb(mixRGB(hue.purple[700], WHITE, 0.2)), light: rgb(WHITE) }, tone(hue.purple[700], false), tone(hue.gold[500], false)],
    twig: rgb(mixRGB(hue.orange[700], BLACK, 0.3)),
    tools: { sponge: tone(sponge, dark), shower: tone(hue.blue[500], dark), towel: tone(hue.pink[500], dark), brush: tone(wood, dark) },
    hole: rgb(mixRGB(sponge, hue.orange[700], 0.5)),
    stripe: rgb(dark ? mixRGB(card, WHITE, 0.92) : WHITE),
    bristle: rgb(mixRGB(hue.gold[500], WHITE, 0.35)),
    bristleEdge: rgb(mixRGB(hue.gold[600], hue.orange[700], 0.35)),
    rose: rgb(mixRGB(hue.blue[300], WHITE, 0.35)),
    tray: tone(dark ? mixRGB(card, wood, 0.45) : mixRGB(wood, WHITE, 0.2), dark),
    key: { face: rgb(dark ? mixRGB(card, WHITE, 0.12) : WHITE), edge: rgb(dark ? mixRGB(card, BLACK, 0.35) : mixRGB(wood, BLACK, 0.3)), light: rgb(WHITE) },
    keyOn: { face: rgb(dark ? mixRGB(card, brand[500], 0.35) : mixRGB(brand[100], WHITE, 0.2)), edge: rgb(brand[700]), light: rgb(WHITE) },
    select: rgb(brand[500]),
    plate: { face: rgb(dark ? mixRGB(card, WHITE, 0.85) : WHITE), edge: rgb(dark ? mixRGB(card, WHITE, 0.4) : mixRGB(ink, WHITE, 0.62)), light: rgb(mixRGB(hue.blue[300], WHITE, 0.6)) },
    cloud: { face: rgb(dark ? mixRGB(card, WHITE, 0.92) : WHITE), edge: rgb(dark ? mixRGB(card, WHITE, 0.45) : mixRGB(ink, WHITE, 0.7)), light: rgb(WHITE) },
    bubble: rgb(mixRGB(hue.blue[300], WHITE, 0.55)),
    bubbleLight: rgb(WHITE),
    ring: rgb(dark ? WHITE : mixRGB(hue.night[900], ink, 0.3)),
    hint: rgb(hue.gold[500]),
    sun: tone(hue.gold[500], dark),
    track: rgb(dark ? mixRGB(card, WHITE, 0.2) : mixRGB(ink, WHITE, 0.8)),
    heart: rgb(hue.pink[500]),
    spark: rgb(mixRGB(hue.gold[500], WHITE, 0.35)),
    soap: tone(mixRGB(hue.pink[500], WHITE, 0.35), dark),
    duck: tone(hue.gold[500], dark),
    beak: rgb(hue.orange[500]),
    white: rgb(dark ? mixRGB(card, WHITE, 0.94) : WHITE),
    inkText: rgb(dark ? mixRGB(card, WHITE, 0.9) : mixRGB(hue.night[900], ink, 0.4)),
    popEdge: rgb(dark ? mixRGB(card, BLACK, 0.3) : WHITE),
  };
}
