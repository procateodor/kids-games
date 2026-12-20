import { WHITE, BLACK, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';
import type { PowerKind } from '../engine/types';

/** The road's colours: the theme's own (kit) and what the Jet Car mixes from them. */
export interface Palette extends ThemePalette {
  grass: string;
  /** Tufts, bushes and trees on the verge, dark to light. */
  bush: string;
  bushLight: string;
  flowers: readonly string[];
  road: string;
  /** The road's edge lines and the line down its middle. */
  mark: string;
  player: RGB;
  playerLight: string;
  /** Martinel at the wheel: his fur, his ears and his muzzle. */
  fur: string;
  furShade: string;
  muzzle: string;
  glass: string;
  wheel: string;
  lamp: string;
  tail: string;
  /** The thrusters' pods, and their flames. */
  pod: string;
  flame: string;
  flameCore: string;
  /** A gate's barrier, its stripes and the cones at its opening. */
  barrier: string;
  barrierLight: string;
  cone: string;
  rock: string;
  rockLight: string;
  berry: string;
  berryShade: string;
  leaf: string;
  gold: string;
  goldShade: string;
  danger: RGB;
  power: Record<PowerKind, string>;
  /** The finish line's two squares. */
  check: readonly [string, string];
}

/** Reads the palette from `el`'s computed custom properties, so the road follows the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { card, hue, brand, dark } = t;
  return {
    ...t,
    grass: rgb(dark ? mixRGB(card, brand[700], 0.38) : mixRGB(brand[100], WHITE, 0.15)),
    bush: rgb(dark ? mixRGB(brand[700], BLACK, 0.1) : brand[300]),
    bushLight: rgb(dark ? mixRGB(brand[700], brand[500], 0.45) : mixRGB(brand[300], WHITE, 0.4)),
    flowers: [rgb(hue.pink[500]), rgb(hue.gold[500]), rgb(dark ? mixRGB(card, WHITE, 0.8) : WHITE)],
    road: rgb(dark ? mixRGB(card, WHITE, 0.09) : mixRGB(card, t.ink, 0.2)),
    mark: rgb(dark ? mixRGB(card, WHITE, 0.3) : WHITE),
    // the player's car wears the snake's lime: the lighter step of the brand's ramp (D-137), so "you" are the same green in every game
    player: brand[300],
    playerLight: rgb(mixRGB(brand[300], WHITE, 0.4)),
    // the bear's own colours (the cast's: bronze 600, gold 700, bronze 500), the same in every theme, as he is
    fur: '#c07f41',
    furShade: '#aa572a',
    muzzle: '#e5ae7c',
    glass: rgb(mixRGB(hue.night[900], hue.blue[700], 0.18)),
    wheel: rgb(hue.night[900]),
    lamp: rgb(mixRGB(hue.gold[500], WHITE, 0.55)),
    tail: rgb(hue.red[500]),
    pod: rgb(brand[700]),
    flame: rgb(hue.orange[500]),
    flameCore: rgb(mixRGB(hue.gold[500], WHITE, 0.45)),
    barrier: rgb(hue.red[500]),
    barrierLight: rgb(dark ? mixRGB(card, WHITE, 0.88) : WHITE),
    cone: rgb(hue.orange[500]),
    rock: rgb(dark ? mixRGB(card, WHITE, 0.34) : mixRGB(card, t.ink, 0.5)),
    rockLight: rgb(dark ? mixRGB(card, WHITE, 0.5) : mixRGB(card, t.ink, 0.32)),
    // a strawberry: red, with pale seeds
    berry: rgb(hue.red[500]),
    berryShade: rgb(mixRGB(hue.gold[500], WHITE, 0.5)),
    leaf: rgb(hue.green[500]),
    gold: rgb(hue.gold[500]),
    goldShade: rgb(hue.gold[600]),
    danger: hue.red[500],
    power: { shield: rgb(hue.blue[500]), magnet: rgb(hue.red[500]), slow: rgb(hue.purple[500]), double: rgb(hue.gold[600]) },
    check: [rgb(dark ? mixRGB(card, WHITE, 0.85) : WHITE), rgb(hue.night[900])],
  };
}
