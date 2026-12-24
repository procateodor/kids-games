import { BLACK, WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';
import { contrastLift, contrastSink } from '@/platform/settings/theme';

/** A flat thing's three tones: its face, the darker lip under it and a light. */
export interface Tone { face: string; edge: string; light: string }

/** A land's colours: two bands of sky, what stands far off, the ground the teams stand on and its second tone, and a spot colour. */
export interface LandTones { top: string; low: string; far: string; mid: string; ground: string; ground2: string; accent: string; night: boolean }

/** How a sulky Grump is tinted (a happy one is always bright). */
export const TINTS = ['grey', 'rain', 'warm', 'moss', 'storm', 'ice', 'plum', 'sand'] as const;
export type Tint = (typeof TINTS)[number];

export interface Palette extends ThemePalette {
  /** The four families: meadow, pond, forest, sky. */
  fam: readonly Tone[];
  lands: readonly LandTones[];
  sulk: Record<Tint, Tone>;
  happy: Tone;
  gold: Tone;
  wood: Tone;
  white: string;
  inkText: string;
  cheek: string;
  shade: string;
  pep: string;
  pepLow: string;
  sulkBar: string;
  barBack: string;
  shield: string;
  spark: string;
  cloud: { slow: string; daze: string; gloom: string; mark: string; boost: string; haste: string };
  rainbow: readonly string[];
}

const tone = (c: RGB, dark: boolean, lip = 0.24): Tone => ({ face: rgb(c), edge: rgb(mixRGB(c, BLACK, dark ? lip + 0.1 : lip)), light: rgb(mixRGB(c, WHITE, 0.5)) });

/** Reads the palette from `el`'s computed custom properties, so the lands follow the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { card, hue, brand, dark, ink } = t;
  const night = hue.night[900];
  // a land's own colour, a shade deeper in the night theme
  const air = (c: RGB): string => rgb(dark ? mixRGB(c, mixRGB(card, night, 0.5), 0.5) : c);
  const land = (top: RGB, low: RGB, far: RGB, mid: RGB, ground: RGB, accent: RGB, isNight = false): LandTones => ({
    top: air(top), low: air(low), far: air(far), mid: air(mid), ground: air(ground), ground2: air(mixRGB(ground, BLACK, 0.1)), accent: rgb(accent), night: isNight || dark,
  });
  const w = (c: RGB, k: number): RGB => mixRGB(c, WHITE, k);
  // (the palest thing a Grump stands before, at night, is the wheat)
  const lift = (c: RGB, least: number) => contrastLift(c, mixRGB(w(hue.gold[500], 0.25), night, 0.5), least);
  const grass = w(hue.green[500], 0.3);
  const deep = mixRGB(night, hue.blue[700], 0.42);
  // (the ink is light in the night theme: what is mixed dark keeps a dark of its own there)
  const soot = dark ? mixRGB(night, WHITE, 0.16) : ink;
  const grey = w(mixRGB(hue.blue[700], soot, 0.55), 0.45);
  const yellow = w(hue.gold[500], 0.25);
  const brown = mixRGB(hue.orange[700], soot, 0.35);
  const sky = w(hue.blue[300], 0.45);
  return {
    ...t,
    fam: [tone(hue.green[500], dark), tone(hue.blue[500], dark), tone(mixRGB(hue.orange[500], hue.orange[700], 0.5), dark), tone(hue.purple[500], dark)],
    lands: [
      // the meadow
      land(sky, w(hue.gold[500], 0.75), w(brand[300], 0.35), brand[500], grass, hue.pink[500]),
      // the pond
      land(w(hue.blue[300], 0.3), w(hue.blue[300], 0.65), w(hue.green[500], 0.3), hue.blue[500], w(mixRGB(hue.green[500], hue.blue[300], 0.35), 0.3), WHITE),
      // the birch forest
      land(w(hue.blue[300], 0.5), w(hue.green[500], 0.7), w(hue.green[500], 0.35), hue.green[700], w(hue.green[500], 0.4), WHITE),
      // the wheat field
      land(w(hue.blue[500], 0.45), w(hue.gold[500], 0.6), w(hue.gold[500], 0.25), hue.gold[600], w(hue.gold[500], 0.3), hue.red[500]),
      // the hills
      land(w(hue.blue[300], 0.35), w(hue.pink[500], 0.75), w(hue.green[500], 0.45), hue.green[500], w(hue.green[500], 0.2), hue.gold[500]),
      // the orchard
      land(w(hue.blue[500], 0.5), w(hue.blue[300], 0.65), hue.green[500], hue.green[700], w(hue.green[500], 0.35), hue.red[500]),
      // the river
      land(w(hue.blue[300], 0.4), w(hue.blue[300], 0.75), w(hue.green[700], 0.4), hue.blue[500], w(mixRGB(hue.gold[500], hue.green[500], 0.5), 0.45), hue.blue[300]),
      // the pine forest
      land(w(hue.blue[500], 0.45), w(hue.blue[300], 0.65), w(mixRGB(hue.green[700], hue.blue[700], 0.4), 0.3), mixRGB(hue.green[700], hue.blue[700], 0.2), w(mixRGB(hue.green[700], brown, 0.3), 0.35), hue.orange[500]),
      // the mountain meadow
      land(w(hue.blue[500], 0.3), w(hue.blue[300], 0.7), w(hue.blue[700], 0.5), w(mixRGB(hue.blue[700], soot, 0.3), 0.3), w(hue.green[500], 0.45), WHITE),
      // the cloud tops
      land(w(hue.blue[500], 0.2), w(hue.pink[500], 0.7), contrastSink(WHITE), w(hue.blue[300], 0.6), w(hue.blue[300], 0.8), yellow),
      // the night sky
      land(mixRGB(deep, hue.blue[700], 0.2), mixRGB(hue.purple[700], hue.blue[700], 0.5), mixRGB(deep, hue.blue[700], 0.1), mixRGB(deep, night, 0.4), mixRGB(deep, hue.purple[700], 0.45), yellow, true),
      // the wind's castle
      land(mixRGB(hue.purple[700], hue.blue[700], 0.4), w(hue.purple[500], 0.45), w(hue.purple[700], 0.3), hue.purple[700], w(mixRGB(hue.purple[500], grey, 0.5), 0.35), yellow, true),
    ],
    sulk: {
      grey: tone(grey, dark, 0.2),
      rain: tone(w(mixRGB(hue.blue[700], grey, 0.45), 0.2), dark, 0.2),
      warm: tone(w(mixRGB(brown, grey, 0.55), 0.3), dark, 0.2),
      moss: tone(w(mixRGB(hue.green[700], grey, 0.6), 0.25), dark, 0.2),
      storm: tone(lift(mixRGB(mixRGB(hue.blue[700], soot, 0.6), WHITE, 0.14), 3.4), dark, 0.2),
      ice: tone(w(hue.blue[300], 0.5), dark, 0.2),
      plum: tone(lift(mixRGB(mixRGB(hue.purple[700], soot, 0.35), WHITE, 0.2), 6.4), dark, 0.2),
      sand: tone(w(mixRGB(hue.gold[600], grey, 0.6), 0.35), dark, 0.2),
    },
    happy: { face: rgb(dark ? mixRGB(card, WHITE, 0.92) : WHITE), edge: rgb(w(hue.gold[500], 0.35)), light: '#ffffff' },
    gold: tone(hue.gold[500], dark, 0.26),
    wood: tone(brown, dark, 0.3),
    white: '#ffffff',
    inkText: rgb(dark ? mixRGB(ink, WHITE, 0.5) : ink),
    cheek: rgb(hue.pink[500], 0.55),
    shade: rgb(BLACK, dark ? 0.32 : 0.14),
    pep: rgb(hue.green[500]),
    pepLow: rgb(hue.orange[500]),
    sulkBar: rgb(mixRGB(hue.blue[700], soot, 0.5)),
    barBack: rgb(dark ? mixRGB(card, BLACK, 0.4) : mixRGB(ink, WHITE, 0.15), 0.75),
    shield: rgb(hue.blue[300]),
    spark: rgb(hue.gold[500]),
    cloud: { slow: rgb(hue.blue[500]), daze: rgb(hue.gold[500]), gloom: rgb(mixRGB(hue.purple[700], ink, 0.4)), mark: rgb(hue.red[500]), boost: rgb(hue.orange[500]), haste: rgb(hue.green[500]) },
    rainbow: [rgb(hue.red[500]), rgb(hue.orange[500]), rgb(hue.gold[500]), rgb(hue.green[500]), rgb(hue.blue[500]), rgb(hue.purple[500])],
  };
}
