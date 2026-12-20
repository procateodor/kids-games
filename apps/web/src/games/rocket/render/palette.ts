import { BLACK, WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';
import type { PowerKind } from '../engine/types';

/** The sky's colours: the theme's own (kit) and what the Rocket mixes from them. */
export interface Palette extends ThemePalette {
  sky: string;
  cloud: string;
  /** The sun by day, the moon by night. */
  sun: string;
  hill: string;
  grass: string;
  /** Tufts on the grass, and its flowers. */
  tuft: string;
  flowers: readonly string[];
  rock: string;
  /** The lighter marks on a rock's face. */
  rockSpot: string;
  moss: string;
  /** The currents of air: their chevrons. */
  wind: string;
  rocket: RGB;
  pod: string;
  nozzle: string;
  glass: string;
  ear: string;
  earInner: string;
  flame: string;
  flameCore: string;
  puff: string;
  firefly: string;
  /** The darker gold of a number that rises after a catch in a combo. */
  goldShade: string;
  glow: RGB;
  wing: string;
  ring: string;
  ringDone: string;
  ringMissed: string;
  burr: string;
  burrSpike: string;
  white: string;
  danger: RGB;
  power: Record<PowerKind, string>;
  /** The pad's deck: its two squares, and its flag. */
  check: readonly [string, string];
  flag: string;
}

/** Reads the palette from `el`'s computed custom properties, so the sky follows the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { card, hue, brand, dark, ink } = t;
  const rock = mixRGB(card, ink, dark ? 0.34 : 0.3);
  return {
    ...t,
    sky: rgb(dark ? mixRGB(card, hue.blue[700], 0.14) : mixRGB(WHITE, hue.blue[300], 0.2)),
    cloud: rgb(dark ? mixRGB(card, WHITE, 0.1) : WHITE),
    sun: rgb(dark ? mixRGB(card, WHITE, 0.72) : mixRGB(hue.gold[500], WHITE, 0.25)),
    hill: rgb(dark ? mixRGB(card, brand[700], 0.2) : mixRGB(brand[100], WHITE, 0.45)),
    grass: rgb(dark ? mixRGB(card, brand[700], 0.42) : mixRGB(brand[100], brand[300], 0.3)),
    tuft: rgb(dark ? mixRGB(brand[700], brand[500], 0.3) : brand[300]),
    flowers: [rgb(hue.pink[500]), rgb(hue.gold[500]), rgb(dark ? mixRGB(card, WHITE, 0.8) : WHITE)],
    rock: rgb(rock),
    rockSpot: rgb(mixRGB(rock, dark ? WHITE : card, dark ? 0.12 : 0.4)),
    moss: rgb(dark ? mixRGB(brand[700], brand[500], 0.35) : brand[500]),
    wind: rgb(dark ? mixRGB(card, WHITE, 0.5) : WHITE),
    // the rocket wears the snake's and the car's lime: the lighter step of the brand's ramp (D-137), so "you" are the same green in every game
    rocket: brand[300],
    pod: rgb(dark ? brand[500] : brand[700]),
    nozzle: rgb(hue.night[900]),
    glass: rgb(mixRGB(hue.night[900], hue.blue[700], 0.18)),
    ear: '#f0d9b8',
    earInner: rgb(mixRGB(hue.pink[500], WHITE, 0.35)),
    flame: rgb(hue.orange[500]),
    flameCore: rgb(mixRGB(hue.gold[500], WHITE, 0.3)),
    puff: rgb(dark ? mixRGB(card, WHITE, 0.35) : WHITE),
    firefly: rgb(hue.gold[500]),
    goldShade: rgb(dark ? hue.gold[500] : hue.gold[600]),
    glow: hue.gold[500],
    wing: rgb(dark ? mixRGB(card, WHITE, 0.85) : WHITE),
    ring: rgb(hue.orange[500]),
    ringDone: rgb(hue.green[500]),
    ringMissed: rgb(mixRGB(rock, card, 0.35)),
    burr: rgb(hue.purple[500]),
    burrSpike: rgb(dark ? mixRGB(hue.purple[700], BLACK, 0.1) : hue.purple[700]),
    white: '#ffffff',
    danger: hue.red[500],
    power: { shield: rgb(hue.blue[500]), magnet: rgb(hue.red[500]), double: rgb(hue.gold[600]) },
    check: [rgb(dark ? mixRGB(card, WHITE, 0.85) : WHITE), rgb(hue.night[900])],
    flag: rgb(hue.red[500]),
  };
}
