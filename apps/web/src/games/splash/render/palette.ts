import { BLACK, WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';

/** A flat thing's three tones: its face, the darker lip under it and a light. */
export interface Tone { face: string; edge: string; light: string }

/** A place's ground: what is round the room, its floor in two tones, its walls, its bushes and a small thing strewn on the floor. */
export interface Ground { out: string; floor: string; alt: string; speck: string; wall: Tone; bush: Tone; fence: Tone }

export interface Palette extends ThemePalette {
  grounds: readonly Ground[];
  mud: Tone;
  mudDeep: string;
  mudBall: Tone;
  /** A big one's own shade of mud, by its place. */
  bigMud: readonly Tone[];
  water: Tone;
  pond: Tone;
  sprite: Tone;
  leaf: Tone;
  wood: Tone;
  stone: Tone;
  gold: Tone;
  heart: Tone;
  tank: Tone;
  warn: string;
  warnSoft: string;
  white: string;
  inkText: string;
  shade: string;
  cheek: string;
  rainbow: readonly string[];
  hat: { straw: Tone; rain: Tone; cap: Tone; crown: Tone };
}

const tone = (c: RGB, dark: boolean, lip = 0.24): Tone => ({ face: rgb(c), edge: rgb(mixRGB(c, BLACK, dark ? lip + 0.1 : lip)), light: rgb(mixRGB(c, WHITE, 0.5)) });

/** Reads the palette from `el`'s computed custom properties, so the rooms follow the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { card, hue, brand, dark, ink } = t;
  const night = hue.night[900];
  // a ground's own colour, a shade deeper in the night theme
  const air = (c: RGB): RGB => (dark ? mixRGB(c, mixRGB(card, night, 0.5), 0.5) : c);
  const brown: RGB = mixRGB(hue.orange[700], ink, 0.42);
  const mud: RGB = mixRGB(brown, hue.gold[600], 0.22);
  const sand: RGB = mixRGB(hue.gold[500], WHITE, 0.62);
  const grass: RGB = mixRGB(brand[300], WHITE, 0.28);
  const stone: RGB = mixRGB(mixRGB(hue.blue[700], ink, 0.5), WHITE, 0.5);
  const wood: RGB = mixRGB(hue.orange[700], hue.gold[600], 0.5);
  const leaf: RGB = mixRGB(hue.green[700], brand[500], 0.45);
  const ground = (out: RGB, floor: RGB, wall: RGB, bush: RGB, speck: RGB, fence: RGB = wood): Ground => {
    const f = air(floor);
    return { out: rgb(air(out)), floor: rgb(f), alt: rgb(mixRGB(f, dark ? WHITE : BLACK, 0.045)), speck: rgb(air(speck)), wall: tone(air(wall), dark), bush: tone(air(bush), dark, 0.2), fence: tone(air(fence), dark) };
  };
  return {
    ...t,
    grounds: [
      // the garden path: pale gravel between lawns
      ground(grass, sand, stone, leaf, mixRGB(sand, brown, 0.25)),
      // the vegetable beds: dark tilled earth
      ground(mixRGB(grass, hue.green[700], 0.25), mixRGB(sand, brown, 0.3), wood, mixRGB(leaf, hue.gold[500], 0.2), mixRGB(hue.orange[500], WHITE, 0.2)),
      // the orchard: grass under trees
      ground(mixRGB(hue.green[700], brand[500], 0.5), mixRGB(grass, hue.gold[500], 0.12), mixRGB(wood, ink, 0.2), mixRGB(leaf, hue.red[500], 0.12), mixRGB(hue.red[500], WHITE, 0.25)),
      // the pond's shore: wet sand
      ground(mixRGB(hue.blue[300], WHITE, 0.2), mixRGB(sand, hue.blue[300], 0.18), stone, mixRGB(leaf, hue.blue[500], 0.2), mixRGB(WHITE, hue.blue[300], 0.3)),
      // the reed maze: boards over marsh
      ground(mixRGB(leaf, hue.blue[700], 0.35), mixRGB(mixRGB(wood, WHITE, 0.55), grass, 0.2), mixRGB(leaf, hue.gold[600], 0.4), mixRGB(leaf, hue.gold[500], 0.35), mixRGB(hue.gold[600], WHITE, 0.3)),
      // the barnyard: straw on packed earth
      ground(mixRGB(wood, WHITE, 0.25), mixRGB(hue.gold[500], WHITE, 0.5), mixRGB(hue.red[700], wood, 0.45), leaf, hue.gold[600]),
      // the forest trail: needles and moss
      ground(mixRGB(hue.green[700], ink, 0.3), mixRGB(mixRGB(brown, WHITE, 0.55), leaf, 0.25), mixRGB(brown, ink, 0.15), mixRGB(hue.green[700], ink, 0.12), mixRGB(hue.red[500], WHITE, 0.1)),
      // the stony brook: pebbles
      ground(mixRGB(hue.blue[500], WHITE, 0.3), mixRGB(stone, WHITE, 0.45), mixRGB(stone, ink, 0.25), mixRGB(leaf, hue.blue[700], 0.25), mixRGB(stone, WHITE, 0.75)),
      // the hill road: warm dust at sunset
      ground(mixRGB(hue.orange[500], hue.pink[500], 0.4), mixRGB(sand, hue.orange[500], 0.22), mixRGB(hue.orange[700], stone, 0.45), mixRGB(leaf, hue.gold[600], 0.3), mixRGB(hue.orange[500], WHITE, 0.4)),
      // the great mud pit
      ground(mixRGB(brown, ink, 0.25), mixRGB(mixRGB(brown, WHITE, 0.42), hue.purple[700], 0.1), mixRGB(brown, ink, 0.4), mixRGB(leaf, brown, 0.4), mixRGB(brown, WHITE, 0.2)),
    ],
    mud: tone(mud, dark, 0.3),
    mudDeep: rgb(mixRGB(mud, BLACK, 0.45)),
    mudBall: tone(mixRGB(mud, BLACK, 0.12), dark, 0.3),
    bigMud: [
      mud, mixRGB(hue.orange[500], mud, 0.45), mixRGB(mud, ink, 0.25), mixRGB(leaf, mud, 0.55), mixRGB(hue.gold[600], mud, 0.5),
      mixRGB(hue.pink[500], mud, 0.6), mixRGB(wood, mud, 0.4), mixRGB(stone, mud, 0.45), mixRGB(hue.purple[700], mud, 0.6), mixRGB(mud, BLACK, 0.3),
    ].map((c) => tone(c, dark, 0.3)),
    water: tone(mixRGB(hue.blue[500], WHITE, 0.12), dark),
    pond: tone(air(mixRGB(hue.blue[300], hue.blue[500], 0.35)), dark, 0.2),
    sprite: tone(mixRGB(hue.blue[300], WHITE, 0.3), dark, 0.18),
    leaf: tone(leaf, dark),
    wood: tone(wood, dark),
    stone: tone(stone, dark),
    gold: tone(hue.gold[500], dark, 0.28),
    heart: tone(hue.red[500], dark),
    tank: tone(hue.blue[500], dark),
    warn: rgb(hue.red[500]),
    warnSoft: rgb(hue.red[500], 0.18),
    white: rgb(WHITE),
    inkText: rgb(mixRGB(ink, BLACK, 0.2)),
    shade: rgb(BLACK, dark ? 0.34 : 0.16),
    cheek: rgb(hue.pink[500], 0.55),
    rainbow: [hue.red[500], hue.orange[500], hue.gold[500], hue.green[500], hue.blue[500], hue.purple[500]].map((c) => rgb(c)),
    hat: { straw: tone(mixRGB(hue.gold[500], WHITE, 0.3), dark), rain: tone(hue.gold[500], dark), cap: tone(hue.red[500], dark), crown: tone(hue.pink[500], dark) },
  };
}
