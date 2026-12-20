import { BLACK, WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';
import type { PowerKind } from '../engine/types';

/** The land's colours: the theme's own (kit) and what the Hills mix from them. */
export interface Palette extends ThemePalette {
  sky: string;
  cloud: string;
  /** The sun by day, the moon by night. */
  sun: string;
  /** The hills far away, and the nearer ones. */
  far: string;
  near: string;
  /** The land: its grass on top, the earth under it, and the pebbles in the earth. */
  grass: string;
  soil: string;
  pebble: string;
  tuft: string;
  flowers: readonly string[];
  /** A tree behind the road: its trunk, a round crown, a fir. */
  trunk: string;
  crown: string;
  fir: string;
  mud: string;
  mudSpot: string;
  /** The strip of arrows. */
  boost: string;
  log: string;
  logEnd: string;
  car: RGB;
  carShade: string;
  wheel: string;
  hub: string;
  glass: string;
  ear: string;
  earInner: string;
  lamp: string;
  tail: string;
  dust: string;
  acorn: string;
  acornCap: string;
  /** The darker gold of a number that rises after a catch in a combo. */
  goldShade: string;
  white: string;
  danger: RGB;
  power: Record<PowerKind, string>;
  /** The finish: its two squares, its pole and its flag. */
  check: readonly [string, string];
  pole: string;
  flag: string;
}

/** Reads the palette from `el`'s computed custom properties, so the land follows the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { card, hue, brand, dark, ink } = t;
  const soil = dark ? mixRGB(card, hue.orange[700], 0.2) : mixRGB(WHITE, hue.orange[700], 0.26);
  const log = dark ? mixRGB(hue.orange[700], BLACK, 0.35) : mixRGB(hue.orange[700], BLACK, 0.12);
  return {
    ...t,
    sky: rgb(dark ? mixRGB(card, hue.blue[700], 0.14) : mixRGB(WHITE, hue.blue[300], 0.2)),
    cloud: rgb(dark ? mixRGB(card, WHITE, 0.1) : WHITE),
    sun: rgb(dark ? mixRGB(card, WHITE, 0.72) : mixRGB(hue.gold[500], WHITE, 0.25)),
    far: rgb(dark ? mixRGB(card, brand[700], 0.16) : mixRGB(brand[100], WHITE, 0.5)),
    near: rgb(dark ? mixRGB(card, brand[700], 0.3) : mixRGB(brand[100], brand[300], 0.12)),
    // the grass is a step darker than the car, so the car's lime stands on it and not in it
    grass: rgb(dark ? mixRGB(brand[700], card, 0.2) : mixRGB(brand[500], brand[700], 0.2)),
    soil: rgb(soil),
    pebble: rgb(mixRGB(soil, dark ? WHITE : hue.orange[700], dark ? 0.1 : 0.16)),
    tuft: rgb(dark ? mixRGB(brand[700], brand[500], 0.4) : brand[300]),
    flowers: [rgb(hue.pink[500]), rgb(hue.gold[500]), rgb(dark ? mixRGB(card, WHITE, 0.8) : WHITE)],
    // pale, like the hills behind: a tree stands behind the road and must not read as something in the way
    trunk: rgb(mixRGB(dark ? mixRGB(card, brand[700], 0.3) : mixRGB(brand[100], brand[300], 0.12), log, dark ? 0.45 : 0.4)),
    crown: rgb(dark ? mixRGB(card, brand[700], 0.5) : mixRGB(brand[100], brand[500], 0.45)),
    fir: rgb(dark ? mixRGB(card, hue.green[700], 0.55) : mixRGB(brand[100], hue.green[700], 0.5)),
    mud: rgb(dark ? mixRGB(hue.orange[700], BLACK, 0.55) : mixRGB(hue.orange[700], BLACK, 0.4)),
    mudSpot: rgb(dark ? mixRGB(hue.orange[700], BLACK, 0.4) : mixRGB(hue.orange[700], BLACK, 0.25)),
    boost: rgb(hue.gold[500]),
    log: rgb(log),
    logEnd: rgb(mixRGB(log, WHITE, dark ? 0.3 : 0.45)),
    // the car wears the snake's and the rocket's lime: the lighter step of the brand's ramp (D-137), so "you" are the same green in every game
    car: brand[300],
    carShade: rgb(dark ? brand[500] : brand[700]),
    wheel: rgb(hue.night[900]),
    hub: rgb(dark ? mixRGB(card, WHITE, 0.7) : mixRGB(WHITE, ink, 0.12)),
    glass: rgb(mixRGB(hue.night[900], hue.blue[700], 0.18)),
    ear: '#f0d9b8',
    earInner: rgb(mixRGB(hue.pink[500], WHITE, 0.35)),
    lamp: rgb(mixRGB(hue.gold[500], WHITE, 0.45)),
    tail: rgb(hue.red[500]),
    dust: rgb(dark ? mixRGB(card, WHITE, 0.3) : mixRGB(WHITE, hue.orange[700], 0.12)),
    acorn: rgb(mixRGB(hue.orange[500], hue.gold[500], 0.35)),
    acornCap: rgb(dark ? mixRGB(hue.orange[700], BLACK, 0.15) : mixRGB(hue.orange[700], BLACK, 0.2)),
    goldShade: rgb(dark ? hue.gold[500] : hue.gold[600]),
    white: '#ffffff',
    danger: hue.red[500],
    power: { shield: rgb(hue.blue[500]), magnet: rgb(hue.red[500]), double: rgb(hue.gold[600]) },
    check: [rgb(dark ? mixRGB(card, WHITE, 0.85) : WHITE), rgb(hue.night[900])],
    pole: rgb(mixRGB(card, ink, dark ? 0.45 : 0.4)),
    flag: rgb(hue.red[500]),
  };
}
