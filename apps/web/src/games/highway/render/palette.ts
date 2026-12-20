import { WHITE, BLACK, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';
import type { PowerKind } from '../engine/types';

/** The road's colours: the theme's own (kit) and what the Highway mixes from them. */
export interface Palette extends ThemePalette {
  grass: string;
  /** Tufts, bushes and trees on the verge, dark to light. */
  bush: string;
  bushLight: string;
  flowers: readonly string[];
  road: string;
  /** The lane marks and the road's edge lines. */
  mark: string;
  player: RGB;
  playerLight: string;
  ear: string;
  earInner: string;
  glass: string;
  wheel: string;
  lamp: string;
  tail: string;
  /** The traffic's paints: the body and the lighter roof. */
  paints: ReadonlyArray<{ body: string; roof: string; pale: string }>;
  carrot: string;
  carrotShade: string;
  leaf: string;
  gold: string;
  goldShade: string;
  blink: string;
  danger: RGB;
  power: Record<PowerKind, string>;
  /** The finish line's two squares. */
  check: readonly [string, string];
}

/** Reads the palette from `el`'s computed custom properties, so the road follows the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { card, hue, brand, dark } = t;
  const paint = (c: RGB) => ({ body: rgb(c), roof: rgb(mixRGB(c, WHITE, 0.32)), pale: rgb(mixRGB(c, dark ? card : WHITE, dark ? 0.45 : 0.62)) });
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
    ear: '#f0d9b8',
    earInner: rgb(mixRGB(hue.pink[500], WHITE, 0.35)),
    glass: rgb(mixRGB(hue.night[900], hue.blue[700], 0.18)),
    wheel: rgb(hue.night[900]),
    lamp: rgb(mixRGB(hue.gold[500], WHITE, 0.55)),
    tail: rgb(hue.red[500]),
    paints: [paint(hue.blue[500]), paint(hue.purple[500]), paint(hue.orange[500]), paint(hue.red[500]), paint(hue.pink[500])],
    carrot: rgb(hue.orange[500]),
    carrotShade: rgb(hue.orange[700]),
    leaf: rgb(hue.green[500]),
    gold: rgb(hue.gold[500]),
    goldShade: rgb(hue.gold[600]),
    blink: rgb(hue.orange[500]),
    danger: hue.red[500],
    power: { shield: rgb(hue.blue[500]), magnet: rgb(hue.red[500]), slow: rgb(hue.purple[500]), double: rgb(hue.gold[600]) },
    check: [rgb(dark ? mixRGB(card, WHITE, 0.85) : WHITE), rgb(hue.night[900])],
  };
}
