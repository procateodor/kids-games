import { BLACK, WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';
import type { FruitKind, PowerKind } from '../engine/types';
import type { LookId } from '../looks';

/** A flat thing's three tones: its face, the darker lip under it and a light for its sheen. */
export interface Tone { face: string; edge: string; light: string }

/** A basket: its body, its rim and what is drawn on it (the weave, a band, the flowers, a star). */
export interface BasketTone extends Tone { rim: Tone; mark: string }

/** The Harvest's colours: the theme's own (kit) and what the game mixes from them. */
export interface Palette extends ThemePalette {
  sky: string;
  cloud: string;
  hill: string;
  grass: string;
  grassLight: string;
  grassDark: string;
  flowers: readonly string[];
  trunk: Tone;
  /** The trees' crowns. */
  leaf: Tone;
  /** The shadow on the grass where a fruit will land, and a rotten fruit's. */
  shade: string;
  rottenShade: string;
  looks: Record<LookId, BasketTone>;
  power: Record<PowerKind, Tone>;
  /** The sparks of each fruit as it is caught or lands. */
  fruit: Record<FruitKind, string>;
  golden: string;
  rotten: string;
  /** The leaf umbrella and its stick. */
  umbrella: Tone;
  stick: string;
  wind: string;
  white: string;
  inkText: string;
  /** The ground round a rising number. */
  popEdge: string;
}

const tone = (c: RGB, dark: boolean): Tone => ({ face: rgb(c), edge: rgb(mixRGB(c, BLACK, dark ? 0.38 : 0.26)), light: rgb(mixRGB(c, WHITE, 0.45)) });

/** Reads the palette from `el`'s computed custom properties, so the orchard follows the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { card, hue, dark, ink } = t;
  const night = hue.night[900];
  // an orchard is green under every brand: the leaves and the grass come from the green ramp, not the brand's
  const grass = dark ? mixRGB(card, hue.green[700], 0.5) : mixRGB(hue.green[500], WHITE, 0.3);
  const crown = dark ? mixRGB(card, hue.green[700], 0.74) : mixRGB(hue.green[500], hue.green[700], 0.55);
  const wood = mixRGB(hue.orange[700], hue.gold[500], 0.35);
  const bark = dark ? mixRGB(wood, card, 0.66) : mixRGB(mixRGB(wood, WHITE, 0.5), hue.blue[300], 0.14);
  const wicker = mixRGB(wood, WHITE, 0.12);
  const amber = mixRGB(hue.gold[500], hue.orange[500], 0.3);
  const cream = mixRGB(hue.gold[500], WHITE, 0.72);
  const steel = dark ? mixRGB(card, WHITE, 0.55) : mixRGB(ink, WHITE, 0.62);
  return {
    ...t,
    sky: rgb(dark ? mixRGB(card, night, 0.55) : mixRGB(hue.blue[300], WHITE, 0.7)),
    cloud: rgb(dark ? mixRGB(card, WHITE, 0.08) : WHITE),
    hill: rgb(dark ? mixRGB(card, hue.green[700], 0.28) : mixRGB(hue.green[500], WHITE, 0.62)),
    grass: rgb(grass),
    grassLight: rgb(mixRGB(grass, WHITE, dark ? 0.1 : 0.28)),
    grassDark: rgb(mixRGB(grass, dark ? night : hue.green[700], dark ? 0.3 : 0.32)),
    flowers: [rgb(WHITE), rgb(mixRGB(hue.gold[500], WHITE, 0.3)), rgb(mixRGB(hue.pink[500], WHITE, 0.25))],
    trunk: { face: rgb(bark), edge: rgb(mixRGB(bark, BLACK, 0.2)), light: rgb(mixRGB(bark, WHITE, dark ? 0.1 : 0.3)) },
    leaf: { face: rgb(crown), edge: rgb(mixRGB(crown, dark ? night : BLACK, dark ? 0.45 : 0.22)), light: rgb(mixRGB(crown, dark ? hue.green[500] : WHITE, dark ? 0.25 : 0.22)) },
    shade: rgb(dark ? night : mixRGB(hue.green[700], BLACK, 0.45)),
    rottenShade: rgb(mixRGB(hue.purple[700], BLACK, 0.35)),
    looks: {
      wicker: { ...tone(wicker, dark), rim: tone(mixRGB(wicker, WHITE, 0.25), dark), mark: rgb(mixRGB(wicker, BLACK, 0.2)) },
      bucket: { ...tone(hue.blue[500], dark), rim: tone(steel, dark), mark: rgb(hue.blue[300]) },
      flowers: { ...tone(cream, dark), rim: tone(hue.pink[500], dark), mark: rgb(hue.pink[500]) },
      gold: { ...tone(amber, dark), rim: tone(mixRGB(hue.gold[500], WHITE, 0.35), dark), mark: rgb(WHITE) },
    },
    power: { wide: tone(hue.green[500], dark), magnet: tone(hue.red[500], dark), slow: tone(hue.purple[500], dark), shield: tone(hue.blue[500], dark) },
    fruit: { apple: rgb(hue.red[500]), berry: rgb(hue.red[500]), carrot: rgb(hue.orange[500]), acorn: rgb(mixRGB(hue.orange[500], hue.gold[500], 0.35)) },
    golden: rgb(hue.gold[500]),
    rotten: rgb(mixRGB(hue.purple[500], hue.purple[700], 0.55)),
    umbrella: tone(dark ? mixRGB(hue.green[500], card, 0.2) : hue.green[500], dark),
    stick: rgb(mixRGB(wood, BLACK, 0.2)),
    wind: rgb(dark ? mixRGB(card, WHITE, 0.6) : WHITE),
    white: rgb(dark ? mixRGB(card, WHITE, 0.94) : WHITE),
    inkText: rgb(dark ? mixRGB(card, WHITE, 0.9) : mixRGB(night, ink, 0.4)),
    popEdge: rgb(dark ? mixRGB(card, night, 0.55) : WHITE),
  };
}
