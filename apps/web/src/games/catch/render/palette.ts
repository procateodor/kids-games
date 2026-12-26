import { BLACK, WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';
import type { PlacedPalette } from '../../kit/place';
import type { FruitKind, PowerKind } from '../engine/types';
import type { LookId } from '../looks';

/** A flat thing's three tones: its face, the darker lip under it and a light for its sheen. */
export interface Tone { face: string; edge: string; light: string }

/** A basket: its body, its rim and what is drawn on it (the weave, a band, the flowers, a star). */
export interface BasketTone extends Tone { rim: Tone; mark: string }

/** The Harvest's colours: the theme's own (kit) and what the game mixes from them. */
export interface Palette extends ThemePalette, PlacedPalette<Palette> {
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
  /** What stands far among the trees: the late summer's hay, hives and ladder; and the autumn's leaves, blown and in heaps. */
  hay: Tone;
  /** The spring's bushes, pale among the trees. */
  bush: string;
  blown: string;
  /** Who lives there, pale behind the fruit: the spring's bird, the bees' wings, the autumn's hedgehog, and their eyes. */
  guest: { bird: Tone; hog: Tone; wing: string; ink: string };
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
  const crownTone = (c: RGB): Tone => ({ face: rgb(c), edge: rgb(mixRGB(c, dark ? night : BLACK, dark ? 0.45 : 0.22)), light: rgb(mixRGB(c, dark ? hue.green[500] : WHITE, dark ? 0.25 : 0.22)) });
  const meadow = (c: RGB) => ({ grass: rgb(c), grassLight: rgb(mixRGB(c, WHITE, dark ? 0.1 : 0.28)), grassDark: rgb(mixRGB(c, dark ? night : hue.green[700], dark ? 0.3 : 0.32)) });
  // late summer: gold in the green; the autumn storm: slate over russet
  const straw = mixRGB(hue.gold[500], hue.gold[600], 0.3);
  const gilt = dark ? mixRGB(card, mixRGB(hue.green[700], straw, 0.3), 0.7) : mixRGB(mixRGB(hue.green[500], hue.green[700], 0.6), straw, 0.4);
  const slate = mixRGB(hue.blue[700], night, dark ? 0.62 : 0.45);
  const russet = mixRGB(mixRGB(hue.orange[700], hue.red[700], 0.5), night, 0.45);
  return {
    ...t,
    sky: rgb(dark ? mixRGB(card, night, 0.55) : mixRGB(hue.blue[300], WHITE, 0.7)),
    cloud: rgb(dark ? mixRGB(card, WHITE, 0.08) : WHITE),
    hill: rgb(dark ? mixRGB(card, hue.green[700], 0.28) : mixRGB(hue.green[500], WHITE, 0.62)),
    ...meadow(grass),
    flowers: [rgb(WHITE), rgb(mixRGB(hue.gold[500], WHITE, 0.3)), rgb(mixRGB(hue.pink[500], WHITE, 0.25))],
    trunk: { face: rgb(bark), edge: rgb(mixRGB(bark, BLACK, 0.2)), light: rgb(mixRGB(bark, WHITE, dark ? 0.1 : 0.3)) },
    leaf: crownTone(crown),
    shade: rgb(dark ? night : mixRGB(hue.green[700], BLACK, 0.45)),
    rottenShade: rgb(mixRGB(hue.purple[700], BLACK, 0.35)),
    looks: {
      wicker: { ...tone(wicker, dark), rim: tone(mixRGB(wicker, WHITE, 0.25), dark), mark: rgb(mixRGB(wicker, BLACK, 0.2)) },
      bucket: { ...tone(hue.blue[500], dark), rim: tone(steel, dark), mark: rgb(hue.blue[300]) },
      flowers: { ...tone(cream, dark), rim: tone(hue.pink[500], dark), mark: rgb(hue.pink[500]) },
      gold: { ...tone(amber, dark), rim: tone(mixRGB(hue.gold[500], WHITE, 0.35), dark), mark: rgb(WHITE) },
    },
    power: { wide: tone(hue.green[500], dark), magnet: tone(hue.red[500], dark), slow: tone(hue.purple[500], dark), shield: tone(hue.blue[500], dark), bounce: tone(hue.orange[500], dark) },
    fruit: { apple: rgb(hue.red[500]), berry: rgb(hue.red[500]), carrot: rgb(hue.orange[500]), acorn: rgb(mixRGB(hue.orange[500], hue.gold[500], 0.35)) },
    golden: rgb(hue.gold[500]),
    rotten: rgb(mixRGB(hue.purple[500], hue.purple[700], 0.55)),
    umbrella: tone(dark ? mixRGB(hue.green[500], card, 0.2) : hue.green[500], dark),
    stick: rgb(mixRGB(wood, BLACK, 0.2)),
    wind: rgb(dark ? mixRGB(card, WHITE, 0.6) : WHITE),
    white: rgb(dark ? mixRGB(card, WHITE, 0.94) : WHITE),
    inkText: rgb(dark ? mixRGB(card, WHITE, 0.9) : mixRGB(night, ink, 0.4)),
    popEdge: rgb(dark ? mixRGB(card, night, 0.55) : WHITE),
    bush: rgb(dark ? mixRGB(card, hue.green[700], 0.42) : mixRGB(hue.green[500], WHITE, 0.42)),
    hay: { face: rgb(dark ? mixRGB(card, straw, 0.4) : mixRGB(straw, WHITE, 0.45)), edge: rgb(dark ? mixRGB(card, straw, 0.26) : mixRGB(straw, WHITE, 0.2)), light: rgb(dark ? mixRGB(card, straw, 0.52) : mixRGB(straw, WHITE, 0.68)) },
    blown: rgb(dark ? mixRGB(card, russet, 0.75) : mixRGB(mixRGB(russet, hue.orange[500], 0.55), WHITE, 0.25)),
    guest: {
      bird: tone(mixRGB(hue.blue[500], dark ? card : WHITE, dark ? 0.45 : 0.4), dark),
      hog: tone(mixRGB(wood, dark ? card : WHITE, dark ? 0.4 : 0.45), dark),
      wing: rgb(dark ? mixRGB(card, WHITE, 0.5) : WHITE),
      ink: rgb(mixRGB(night, ink, dark ? 0 : 0.5)),
    },
    places: [
      {},
      {
        sky: rgb(dark ? mixRGB(mixRGB(card, night, 0.45), hue.orange[700], 0.12) : mixRGB(mixRGB(hue.gold[500], hue.orange[500], 0.4), WHITE, 0.82)),
        hill: rgb(dark ? mixRGB(card, mixRGB(hue.green[700], straw, 0.6), 0.28) : mixRGB(mixRGB(straw, hue.green[500], 0.25), WHITE, 0.5)),
        ...meadow(dark ? mixRGB(card, mixRGB(hue.green[700], straw, 0.3), 0.5) : mixRGB(mixRGB(hue.green[500], straw, 0.45), WHITE, 0.25)),
        leaf: { ...crownTone(gilt), light: rgb(mixRGB(gilt, straw, dark ? 0.35 : 0.7)) },
        // (white strokes of wind would be lost on this sky)
        ...(!dark && { wind: rgb(mixRGB(wood, WHITE, 0.3)) }),
      },
      {
        sky: rgb(dark ? mixRGB(card, slate, 0.3) : mixRGB(slate, WHITE, 0.7)),
        cloud: rgb(dark ? mixRGB(card, slate, 0.62) : mixRGB(slate, WHITE, 0.83)),
        hill: rgb(dark ? mixRGB(card, russet, 0.22) : mixRGB(mixRGB(russet, slate, 0.4), WHITE, 0.58)),
        ...meadow(dark ? mixRGB(card, mixRGB(hue.green[700], russet, 0.45), 0.5) : mixRGB(mixRGB(hue.green[500], hue.gold[600], 0.5), WHITE, 0.25)),
        leaf: { ...crownTone(dark ? mixRGB(card, russet, 0.7) : mixRGB(mixRGB(hue.orange[700], hue.red[700], 0.35), WHITE, 0.22)), light: rgb(dark ? mixRGB(russet, mixRGB(hue.orange[500], hue.red[700], 0.45), 0.4) : mixRGB(hue.orange[700], mixRGB(hue.orange[500], WHITE, 0.4), 0.6)) },
        flowers: [hue.orange[500], hue.gold[600], hue.orange[700]].map((c) => rgb(mixRGB(c, dark ? card : WHITE, 0.3))),
      },
    ],
  };
}
