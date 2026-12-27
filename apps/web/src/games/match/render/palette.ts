import { collectiblePalette, tone as fruitTone, type CollectiblePalette } from '../../kit/collectibles';
import { BLACK, WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';
import type { PlacedPalette } from '../../kit/place';
import type { LookId } from '../looks';

/** A flat thing's three tones: its face, the darker lip under it and a light for its sheen. */
export interface Tone { face: string; edge: string; light: string }

/** What the harvest lies in: the frame and its lip, the two tones of its wells (a cloth's squares), and the rim's detail. */
export interface CrateLook { face: string; edge: string; well: string; wellAlt: string; detail: string }

/** The Orchard's colours: the theme's own (kit) and what the game mixes from them. */
export interface Palette extends ThemePalette, PlacedPalette<Palette> {
  sky: string;
  cloud: string;
  hill: string;
  grass: string;
  grassDark: string;
  trunk: string;
  crown: string;
  crownDark: string;
  blossom: string;
  /** What lies in the grass: tufts, small flowers, and in autumn the leaves that came down. */
  tuft: string;
  daisy: string;
  looks: Record<LookId, CrateLook>;
  /** The six kinds' colours, in the engine's order (apple, drop, acorn, berry, gem, carrot): sparks and the rainbow's ring. */
  kinds: readonly Tone[];
  /** The kit's collectibles in this game's colours: no two kinds share a hue. */
  fruit: CollectiblePalette;
  /** The helpers (helpers.ts): spines and skin, a squirrel's fur, glass, lids and a cloth cap, straw and honey, a bee's coat and wings. */
  help: {
    spine: Tone; skin: Tone; fur: Tone; lid: Tone; cloth: Tone; honey: Tone; wing: Tone;
    glass: string; glassEdge: string; string: string; bee: string; blush: string; ink: string;
  };
  /** A leaf under a cell: its tile, and the leaf drawn on it. */
  leafTile: string;
  leaf: Tone;
  /** A little crate that does not move. */
  box: Tone;
  boxBand: string;
  /** A special's mark (white on any fruit, over a dark lip), the burst's star, the rings of the cursor and the hint. */
  mark: string;
  markEdge: string;
  burst: Tone;
  ring: string;
  ringEdge: string;
  hint: string;
  /** The goals' tokens. */
  token: string;
  tokenEdge: string;
  tokenText: string;
  done: string;
  gold: string;
  white: string;
}

const tone = (c: RGB, dark: boolean): Tone => ({ face: rgb(c), edge: rgb(mixRGB(c, BLACK, dark ? 0.38 : 0.26)), light: rgb(mixRGB(c, WHITE, 0.45)) });

/** Reads the palette from `el`'s computed custom properties, so the orchard follows the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { card, hue, dark, ink } = t;
  const wood = mixRGB(hue.orange[700], hue.gold[500], 0.42);
  const lime = mixRGB(hue.green[500], hue.gold[500], 0.3);
  const nut = mixRGB(hue.gold[500], WHITE, 0.12);
  const leafGreen = mixRGB(hue.green[700], BLACK, 0.08);
  const night = (c: RGB, k: number): RGB => (dark ? mixRGB(c, hue.night[900], k) : c);
  const look = (frame: RGB, well: RGB, alt: RGB, detail: RGB): CrateLook => ({
    face: rgb(night(frame, 0.25)), edge: rgb(mixRGB(night(frame, 0.25), BLACK, dark ? 0.4 : 0.28)),
    well: rgb(night(well, 0.5)), wellAlt: rgb(night(alt, 0.5)), detail: rgb(night(detail, 0.25)),
  });
  const base = collectiblePalette(t);
  // the orchard by chapter: spring green, late summer, then autumn, when the leaves come down
  const season = (sky: RGB, leaf: RGB, deep: RGB, grass: RGB, fruit: RGB): Partial<Palette> => ({
    sky: rgb(dark ? mixRGB(mixRGB(card, hue.night[900], 0.5), sky, 0.1) : mixRGB(sky, WHITE, 0.7)),
    hill: rgb(dark ? mixRGB(card, grass, 0.24) : mixRGB(grass, WHITE, 0.5)),
    grass: rgb(dark ? mixRGB(card, grass, 0.36) : mixRGB(grass, WHITE, 0.24)),
    grassDark: rgb(dark ? mixRGB(card, grass, 0.5) : mixRGB(grass, hue.green[700], 0.25)),
    crown: rgb(night(leaf, 0.4)), crownDark: rgb(night(deep, 0.4)), blossom: rgb(night(fruit, 0.2)),
    tuft: rgb(dark ? mixRGB(card, grass, 0.66) : mixRGB(grass, hue.green[700], 0.42)),
  });
  return {
    ...t,
    places: [
      {},
      season(mixRGB(hue.gold[500], hue.orange[500], 0.2), mixRGB(hue.green[500], hue.gold[600], 0.3), mixRGB(hue.green[700], hue.gold[600], 0.25), mixRGB(hue.green[500], hue.gold[500], 0.35), hue.gold[500]),
      season(mixRGB(hue.blue[300], hue.purple[500], 0.3), mixRGB(hue.orange[500], hue.gold[600], 0.35), mixRGB(hue.orange[700], hue.orange[500], 0.45), mixRGB(hue.green[500], hue.orange[500], 0.42), hue.red[500]),
    ],
    sky: rgb(dark ? mixRGB(card, hue.night[900], 0.5) : mixRGB(hue.blue[300], WHITE, 0.7)),
    cloud: rgb(dark ? mixRGB(card, WHITE, 0.06) : mixRGB(hue.blue[300], WHITE, 0.9)),
    hill: rgb(dark ? mixRGB(card, hue.green[700], 0.3) : mixRGB(hue.green[500], WHITE, 0.45)),
    grass: rgb(dark ? mixRGB(card, hue.green[700], 0.45) : mixRGB(hue.green[500], WHITE, 0.22)),
    grassDark: rgb(dark ? mixRGB(card, hue.green[700], 0.62) : mixRGB(hue.green[500], hue.green[700], 0.25)),
    trunk: rgb(night(mixRGB(hue.orange[700], BLACK, 0.3), 0.3)),
    crown: rgb(night(mixRGB(hue.green[500], hue.green[700], 0.5), 0.35)),
    crownDark: rgb(night(hue.green[700], 0.35)),
    blossom: rgb(night(hue.red[500], 0.2)),
    tuft: rgb(dark ? mixRGB(card, hue.green[700], 0.8) : mixRGB(hue.green[500], hue.green[700], 0.5)),
    daisy: rgb(night(WHITE, 0.3)),
    looks: {
      crate: look(wood, mixRGB(wood, WHITE, 0.72), mixRGB(wood, WHITE, 0.72), mixRGB(wood, BLACK, 0.18)),
      cloth: look(mixRGB(hue.red[500], WHITE, 0.08), mixRGB(hue.red[500], WHITE, 0.82), mixRGB(WHITE, hue.red[500], 0.02), WHITE),
      tray: look(hue.blue[500], mixRGB(hue.blue[300], WHITE, 0.7), mixRGB(hue.blue[300], WHITE, 0.7), mixRGB(hue.blue[300], WHITE, 0.35)),
      gold: look(hue.gold[500], mixRGB(hue.gold[500], WHITE, 0.72), mixRGB(hue.gold[500], WHITE, 0.72), mixRGB(hue.gold[500], WHITE, 0.55)),
    },
    kinds: [tone(lime, dark), tone(hue.blue[500], dark), tone(nut, dark), tone(hue.red[500], dark), tone(hue.purple[500], dark), tone(hue.orange[500], dark)],
    fruit: {
      ...base,
      // the kit's apple is the strawberry's red and its gem the raindrop's blue: here each kind has a hue of its own
      // (a green apple, a golden acorn, a purple gem), and the leaves are darker so they show on the apple
      apple: fruitTone(lime, mixRGB(hue.green[700], BLACK, 0.1), mixRGB(lime, WHITE, 0.55)),
      leaf: fruitTone(leafGreen, mixRGB(leafGreen, BLACK, 0.35), hue.green[500]),
      acorn: fruitTone(nut, hue.gold[600], mixRGB(nut, WHITE, 0.6)),
      gem: fruitTone(hue.purple[500], hue.purple[700], mixRGB(hue.purple[500], WHITE, 0.45)),
      gemDeep: rgb(mixRGB(hue.purple[500], hue.purple[700], 0.5)),
      gemGloss: rgb(mixRGB(hue.purple[500], WHITE, 0.75)),
    },
    // (things, not surfaces: the same by day and at night, as the fruit are)
    help: {
      spine: fruitTone(mixRGB(mixRGB(hue.orange[700], hue.red[700], 0.35), BLACK, 0.42), mixRGB(hue.orange[700], BLACK, 0.68), mixRGB(mixRGB(hue.orange[700], hue.red[700], 0.35), BLACK, 0.18)),
      skin: fruitTone(mixRGB(hue.orange[500], WHITE, 0.72), mixRGB(hue.orange[700], WHITE, 0.25), WHITE),
      fur: fruitTone(mixRGB(hue.orange[700], hue.red[500], 0.36), mixRGB(mixRGB(hue.orange[700], hue.red[700], 0.4), BLACK, 0.3), mixRGB(hue.orange[500], WHITE, 0.35)),
      lid: fruitTone(mixRGB(hue.orange[700], WHITE, 0.12), mixRGB(hue.orange[700], BLACK, 0.4), mixRGB(hue.orange[500], WHITE, 0.4)),
      cloth: fruitTone(mixRGB(hue.red[500], hue.pink[500], 0.15), hue.red[700], WHITE),
      honey: fruitTone(mixRGB(hue.gold[500], hue.orange[500], 0.4), mixRGB(hue.orange[700], BLACK, 0.12), mixRGB(hue.gold[500], WHITE, 0.55)),
      wing: fruitTone(mixRGB(hue.blue[300], WHITE, 0.72), hue.blue[500], WHITE),
      glass: rgb(mixRGB(hue.blue[300], WHITE, 0.68)), glassEdge: rgb(mixRGB(hue.blue[700], WHITE, 0.15)),
      string: rgb(mixRGB(hue.gold[500], WHITE, 0.45)), bee: rgb(hue.gold[500]), blush: '#ff9f9f', ink: rgb(mixRGB(hue.orange[700], BLACK, 0.8)),
    },
    leafTile: rgb(dark ? mixRGB(card, hue.green[500], 0.4) : mixRGB(hue.green[500], WHITE, 0.5)),
    leaf: tone(night(mixRGB(hue.green[500], hue.green[700], 0.35), 0.15), dark),
    box: tone(night(mixRGB(hue.orange[700], BLACK, 0.22), 0.2), dark),
    boxBand: rgb(night(mixRGB(hue.gold[500], hue.orange[500], 0.4), 0.25)),
    mark: rgb(WHITE),
    markEdge: rgb(mixRGB(hue.night[900], ink, 0.3)),
    burst: tone(hue.gold[500], dark),
    ring: rgb(WHITE),
    ringEdge: rgb(mixRGB(hue.night[900], ink, 0.3)),
    hint: rgb(hue.gold[500]),
    token: rgb(dark ? mixRGB(card, WHITE, 0.08) : card),
    tokenEdge: rgb(dark ? mixRGB(card, BLACK, 0.4) : mixRGB(card, ink, 0.22)),
    tokenText: rgb(dark ? mixRGB(card, WHITE, 0.9) : mixRGB(hue.night[900], ink, 0.4)),
    done: rgb(hue.green[500]),
    gold: rgb(hue.gold[500]),
    white: rgb(dark ? mixRGB(card, WHITE, 0.94) : WHITE),
  };
}
