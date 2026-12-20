import { WHITE, BLACK, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';
import type { PowerKind } from '../engine/types';

/** The sky's colours: the theme's own (kit) and what the Little Cloud mixes from them. */
export interface Palette extends ThemePalette {
  sky: string;
  /** The far clouds, and the sun by day or the moon by night. */
  far: string;
  sun: string;
  hill: string;
  grass: string;
  grassEdge: string;
  /** A gate: the trunk, and the leaves of the tree's crown and of the bough, dark to light. */
  trunk: string;
  leaf: string;
  leafLight: string;
  /** A storm cloud and its bolt. */
  storm: string;
  stormLight: string;
  bolt: string;
  /** Nori: his body (a red tint when hurt is mixed from it), his beanie, its band and pompom, his face. */
  nori: RGB;
  noriLight: string;
  hat: string;
  hatBand: string;
  pompom: string;
  eye: string;
  cheek: string;
  drop: string;
  dropLight: string;
  gold: string;
  goldShade: string;
  mark: string;
  danger: RGB;
  flowers: readonly string[];
  power: Record<PowerKind, string>;
  /** The finish line's two squares. */
  check: readonly [string, string];
}

/** Reads the palette from `el`'s computed custom properties, so the sky follows the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { card, hue, brand, dark } = t;
  return {
    ...t,
    sky: rgb(dark ? mixRGB(card, hue.blue[700], 0.14) : mixRGB(WHITE, hue.blue[300], 0.16)),
    far: rgb(dark ? mixRGB(card, WHITE, 0.08) : WHITE),
    sun: rgb(dark ? mixRGB(card, WHITE, 0.72) : mixRGB(hue.gold[500], WHITE, 0.25)),
    hill: rgb(dark ? mixRGB(card, brand[700], 0.2) : mixRGB(brand[100], WHITE, 0.4)),
    grass: rgb(dark ? mixRGB(card, brand[700], 0.5) : brand[300]),
    grassEdge: rgb(dark ? mixRGB(card, brand[700], 0.75) : brand[500]),
    trunk: rgb(dark ? mixRGB(hue.orange[700], card, 0.45) : mixRGB(hue.orange[700], BLACK, 0.12)),
    leaf: rgb(dark ? mixRGB(brand[700], BLACK, 0.05) : brand[500]),
    leafLight: rgb(dark ? mixRGB(brand[700], brand[500], 0.5) : brand[300]),
    storm: rgb(dark ? mixRGB(card, WHITE, 0.42) : mixRGB(hue.night[900], WHITE, 0.3)),
    stormLight: rgb(dark ? mixRGB(card, WHITE, 0.55) : mixRGB(hue.night[900], WHITE, 0.45)),
    bolt: rgb(hue.gold[500]),
    // Nori wears the cast's own colours (blue 300, the orange beanie), the same in every theme, as he is
    nori: hue.blue[300],
    noriLight: rgb(mixRGB(hue.blue[300], WHITE, 0.45)),
    hat: rgb(hue.orange[500]),
    hatBand: rgb(hue.orange[700]),
    pompom: rgb(mixRGB(hue.orange[500], WHITE, 0.4)),
    eye: rgb(hue.night[900]),
    cheek: rgb(mixRGB(hue.pink[500], WHITE, 0.2)),
    drop: rgb(hue.blue[500]),
    dropLight: rgb(mixRGB(hue.blue[500], WHITE, 0.6)),
    gold: rgb(hue.gold[500]),
    goldShade: rgb(hue.gold[600]),
    mark: rgb(dark ? mixRGB(card, WHITE, 0.3) : WHITE),
    danger: hue.red[500],
    flowers: [rgb(hue.pink[500]), rgb(hue.gold[500]), rgb(dark ? mixRGB(card, WHITE, 0.8) : WHITE)],
    power: { shield: rgb(hue.blue[500]), magnet: rgb(hue.red[500]), slow: rgb(hue.purple[500]), double: rgb(hue.gold[600]) },
    check: [rgb(dark ? mixRGB(card, WHITE, 0.85) : WHITE), rgb(hue.night[900])],
  };
}
