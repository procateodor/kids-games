import { BLACK, WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';
import type { BeamKind, GiftKind, HazardKind } from '../engine/types';
import type { PaintId } from '../looks';

/** A flat thing's three tones: its face, the darker lip under it and a light. */
export interface Tone { face: string; edge: string; light: string }

/** A sky's colours: two flat bands of air, what stands at the horizon, what drifts by and its light. */
export interface SkyTones { top: string; low: string; far: string; near: string; drift: string; glow: string; night: boolean }

/** How a sulky cloud is tinted (a happy one is always white). */
export const TINTS = ['grey', 'slate', 'storm', 'plum', 'teal', 'sand', 'ice', 'dusk'] as const;
export type Tint = (typeof TINTS)[number];

export interface Palette extends ThemePalette {
  skies: readonly SkyTones[];
  sulk: Record<Tint, Tone>;
  happy: Tone;
  cheek: string;
  eye: string;
  beam: Record<BeamKind, Tone>;
  hazard: Record<HazardKind, Tone>;
  rim: string;
  drop: Tone;
  gift: Record<Exclude<GiftKind, BeamKind>, string>;
  paint: Record<PaintId, { body: Tone; trim: Tone; stripes?: readonly string[] }>;
  glass: string;
  flame: string;
  flameHot: string;
  warn: string;
  path: string;
  wall: Tone;
  gold: Tone;
  white: string;
  inkText: string;
  shade: string;
  rainbow: readonly string[];
}

const tone = (c: RGB, dark: boolean, lip = 0.24): Tone => ({ face: rgb(c), edge: rgb(mixRGB(c, BLACK, dark ? lip + 0.1 : lip)), light: rgb(mixRGB(c, WHITE, 0.5)) });

/** Reads the palette from `el`'s computed custom properties, so the sky follows the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { card, hue, brand, dark, ink } = t;
  const night = hue.night[900];
  // a sky's own colour, a shade deeper in the night theme
  const air = (c: RGB): string => rgb(dark ? mixRGB(c, mixRGB(card, night, 0.5), 0.52) : c);
  const sky = (top: RGB, low: RGB, far: RGB, near: RGB, drift: RGB, glow: RGB, isNight = false): SkyTones =>
    ({ top: air(top), low: air(low), far: air(far), near: air(near), drift: rgb(dark ? mixRGB(drift, card, 0.25) : drift), glow: air(glow), night: isNight || dark });
  const paleBlue = mixRGB(hue.blue[300], WHITE, 0.5);
  const deep = mixRGB(night, hue.blue[700], 0.42);
  // (what darkens a tint: the text's colour is light in the night theme, so there it is a slate of its own)
  const slate = dark ? mixRGB(night, WHITE, 0.14) : ink;
  const grey = mixRGB(mixRGB(hue.blue[700], slate, 0.55), WHITE, dark ? 0.36 : 0.42);
  const yellow = mixRGB(hue.gold[500], WHITE, 0.25);
  const snow = dark ? mixRGB(card, WHITE, 0.92) : WHITE;
  return {
    ...t,
    skies: [
      // the meadow in the morning
      sky(mixRGB(hue.blue[300], WHITE, 0.45), mixRGB(hue.gold[500], WHITE, 0.72), mixRGB(brand[300], WHITE, 0.35), brand[500], WHITE, yellow),
      // over the lake
      sky(mixRGB(hue.blue[300], WHITE, 0.3), paleBlue, mixRGB(hue.green[500], hue.blue[300], 0.45), hue.blue[500], WHITE, WHITE),
      // the orchard at noon
      sky(mixRGB(hue.blue[500], WHITE, 0.5), mixRGB(hue.blue[300], WHITE, 0.55), hue.green[500], hue.green[700], WHITE, hue.red[500]),
      // the hills at sunset
      sky(mixRGB(mixRGB(hue.orange[500], hue.pink[500], 0.45), WHITE, 0.3), mixRGB(hue.gold[500], WHITE, 0.3), mixRGB(hue.purple[500], hue.pink[500], 0.3), hue.purple[700], mixRGB(hue.pink[500], WHITE, 0.6), hue.orange[500]),
      // the first night
      sky(mixRGB(deep, hue.blue[700], 0.3), mixRGB(hue.purple[700], hue.blue[700], 0.5), mixRGB(deep, hue.blue[700], 0.1), mixRGB(deep, night, 0.5), yellow, yellow, true),
      // the rainbow
      sky(mixRGB(hue.blue[300], WHITE, 0.38), mixRGB(hue.pink[500], WHITE, 0.72), mixRGB(hue.green[500], WHITE, 0.35), hue.green[500], WHITE, yellow),
      // above the mountains
      sky(mixRGB(hue.blue[500], WHITE, 0.25), mixRGB(hue.blue[300], WHITE, 0.7), mixRGB(hue.blue[700], WHITE, 0.45), mixRGB(hue.blue[700], slate, 0.3), WHITE, WHITE),
      // the northern lights
      sky(mixRGB(night, hue.blue[700], 0.3), mixRGB(deep, hue.green[700], 0.3), hue.green[500], mixRGB(deep, night, 0.4), yellow, hue.purple[500], true),
      // the moon
      sky(mixRGB(night, hue.purple[700], 0.22), mixRGB(night, hue.purple[700], 0.4), mixRGB(grey, WHITE, 0.3), grey, WHITE, yellow, true),
      // the comet's tail
      sky(mixRGB(night, hue.blue[700], 0.16), mixRGB(night, hue.blue[700], 0.36), hue.blue[300], paleBlue, WHITE, hue.blue[300], true),
      // the ring planet
      sky(mixRGB(night, hue.purple[700], 0.4), mixRGB(night, hue.purple[700], 0.6), mixRGB(mixRGB(hue.orange[500], WHITE, 0.2), night, 0.24), mixRGB(hue.gold[500], night, 0.2), WHITE, hue.pink[500], true),
      // the sun's palace
      sky(mixRGB(hue.gold[500], WHITE, 0.5), mixRGB(hue.orange[500], WHITE, 0.52), mixRGB(hue.gold[500], WHITE, 0.42), mixRGB(hue.gold[600], WHITE, 0.3), WHITE, WHITE),
    ],
    sulk: {
      grey: tone(grey, dark),
      slate: tone(mixRGB(hue.blue[700], grey, 0.55), dark),
      storm: tone(mixRGB(grey, slate, dark ? 0.24 : 0.42), dark),
      plum: tone(mixRGB(hue.purple[700], grey, 0.55), dark),
      teal: tone(mixRGB(mixRGB(hue.green[700], hue.blue[700], 0.5), grey, 0.55), dark),
      sand: tone(mixRGB(hue.orange[700], grey, 0.6), dark),
      ice: tone(mixRGB(hue.blue[300], grey, 0.45), dark),
      dusk: tone(mixRGB(hue.pink[500], grey, 0.62), dark),
    },
    happy: { face: rgb(snow), edge: rgb(mixRGB(snow, hue.blue[500], 0.22)), light: rgb(WHITE) },
    cheek: rgb(mixRGB(hue.pink[500], WHITE, 0.25)),
    eye: rgb(mixRGB(night, slate, 0.2)),
    beam: {
      sun: tone(yellow, dark, 0.2),
      spark: tone(hue.orange[500], dark),
      bubble: tone(mixRGB(hue.blue[300], WHITE, 0.2), dark),
      firefly: tone(mixRGB(hue.green[500], hue.gold[500], 0.45), dark),
      ribbon: tone(hue.purple[500], dark),
    },
    hazard: {
      hail: tone(mixRGB(hue.blue[300], WHITE, 0.35), dark, 0.34),
      snow: tone(snow, dark, 0.3),
      bolt: tone(hue.gold[500], dark, 0.34),
      meteor: tone(hue.orange[500], dark, 0.3),
      flake: tone(mixRGB(hue.blue[300], WHITE, 0.6), dark, 0.34),
      pebble: tone(mixRGB(hue.orange[700], grey, 0.5), dark, 0.3),
      puff: tone(mixRGB(hue.pink[500], WHITE, 0.55), dark, 0.3),
      icicle: tone(mixRGB(hue.blue[300], WHITE, 0.45), dark, 0.34),
      star: tone(yellow, dark, 0.34),
    },
    rim: rgb(mixRGB(night, slate, 0.25)),
    drop: tone(hue.blue[500], dark),
    gift: { shield: rgb(hue.blue[500]), magnet: rgb(hue.red[500]), slow: rgb(hue.purple[500]), double: rgb(hue.gold[500]) },
    paint: {
      sun: { body: tone(yellow, dark), trim: tone(hue.orange[500], dark) },
      meadow: { body: tone(hue.green[500], dark), trim: tone(yellow, dark) },
      sea: { body: tone(hue.blue[500], dark), trim: tone(snow, dark) },
      berry: { body: tone(hue.pink[500], dark), trim: tone(hue.purple[500], dark) },
      night: { body: tone(mixRGB(hue.blue[700], night, 0.45), dark), trim: tone(yellow, dark) },
      rainbow: { body: tone(snow, dark), trim: tone(hue.purple[500], dark), stripes: [rgb(hue.red[500]), rgb(hue.orange[500]), rgb(yellow), rgb(hue.green[500]), rgb(hue.blue[500]), rgb(hue.purple[500])] },
    },
    glass: rgb(mixRGB(hue.blue[300], WHITE, 0.55)),
    flame: rgb(hue.orange[500]),
    flameHot: rgb(yellow),
    warn: rgb(hue.red[500]),
    path: rgb(dark ? mixRGB(card, WHITE, 0.8) : WHITE),
    wall: tone(mixRGB(grey, WHITE, 0.25), dark),
    gold: tone(hue.gold[500], dark),
    white: rgb(snow),
    inkText: rgb(dark ? mixRGB(card, WHITE, 0.9) : mixRGB(night, ink, 0.4)),
    shade: rgb(night),
    rainbow: [rgb(hue.red[500]), rgb(hue.orange[500]), rgb(yellow), rgb(hue.green[500]), rgb(hue.blue[500]), rgb(hue.purple[500])],
  };
}
