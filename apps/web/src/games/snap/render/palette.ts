import { readSceneryPalette, type SceneryPalette } from '../../kit/scenery';
import { BLACK, WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';

/** A flat thing's tones, from its light to its deep. */
export interface Tone { light: string; face: string; shade: string; deep: string }

/** A table's cloth: its ground, its pattern and where that crosses, its hem, and the shade where it falls. */
export type ClothHue = 'red' | 'green' | 'blue' | 'gold';
export interface Cloth { cloth: string; check: string; deep: string; hem: string; shade: string }

/**
 * Snap!'s colours. The place follows the theme; what is snapped, the friends and the food keep their own colours by day
 * and by night, as the cast does: bread is bread.
 */
export interface Palette extends ThemePalette {
  scenery: SceneryPalette;
  wood: Tone;
  cloths: Record<ClothHue, Cloth>;
  /** The dots on the plate's rim. */
  rim: string;
  plate: Tone;
  glass: string;
  glassEdge: string;
  shine: string;
  stone: Tone;
  earth: Tone;
  snow: Tone;
  /** A mug's red and a bowl's blue. */
  berry: Tone;
  sky: Tone;
  aurora: readonly [string, string, string];
  flame: readonly [string, string, string];
  shadow: string;
  /** A place that waits for its piece. */
  slot: string;
  slotEdge: string;
  /** The word that pops and the burst behind it. */
  word: string;
  burst: string;
  burstHot: string;
  /** The small sign over the crease: its face, its lip, its ink, its ring. */
  chip: string;
  chipLip: string;
  chipInk: string;
  ring: string;
  ringTrack: string;
  ok: string;
  danger: string;
  hint: string;
  /** The paper that flies when the picnic is ready. */
  party: readonly string[];
}

export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { hue, card, dark, ink } = t;
  // by night the table is in the evening's shade: its colours sink a little into the card's dark
  const lit = (c: RGB, sink = 0.36): RGB => (dark ? mixRGB(c, card, sink) : c);
  const tone = (c: RGB): Tone => ({ light: rgb(lit(mixRGB(c, WHITE, 0.4))), face: rgb(lit(c)), shade: rgb(lit(mixRGB(c, BLACK, 0.16))), deep: rgb(lit(mixRGB(c, BLACK, 0.34))) });
  // (the cloth's shade is a warm one: red and white mixed into the card's blue turned grey)
  const dusk = (c: RGB, sink: number): RGB => (dark ? mixRGB(c, [74, 34, 66], sink) : c);
  const wood: RGB = [214, 146, 78];
  const red: RGB = mixRGB(hue.red[500], WHITE, 0.12);
  const cloth = (c: RGB): Cloth => ({
    cloth: rgb(dusk([255, 250, 240], 0.3)), check: rgb(dusk(mixRGB(c, WHITE, 0.52), 0.34)), deep: rgb(dusk(mixRGB(c, WHITE, 0.16), 0.32)), hem: rgb(dusk(mixRGB(c, BLACK, 0.22), 0.3)),
    shade: dark ? 'rgb(20 8 24 / 0.3)' : rgb(mixRGB(c, BLACK, 0.3), 0.17),
  });
  return {
    ...t,
    scenery: readSceneryPalette(el),
    wood: tone(wood),
    cloths: { red: cloth(red), green: cloth(hue.green[500]), blue: cloth(hue.blue[500]), gold: cloth(hue.orange[500]) },
    rim: rgb(dusk(mixRGB(red, WHITE, 0.16), 0.32)),
    plate: { light: rgb(lit([255, 255, 255], 0.16)), face: rgb(lit([235, 244, 250], 0.2)), shade: rgb(lit([198, 217, 230], 0.26)), deep: rgb(lit([150, 178, 198], 0.3)) },
    glass: rgb(lit([208, 236, 250], 0.2), 0.5),
    glassEdge: rgb(lit([120, 178, 208], 0.2)),
    shine: rgb(WHITE, 0.75),
    stone: tone([150, 158, 172]),
    earth: tone([222, 176, 122]),
    snow: { light: rgb(lit([255, 255, 255], 0.12)), face: rgb(lit([232, 244, 252], 0.16)), shade: rgb(lit([190, 214, 234], 0.2)), deep: rgb(lit([140, 172, 200], 0.24)) },
    berry: tone(red),
    sky: tone(mixRGB(hue.blue[500], WHITE, 0.1)),
    aurora: [rgb(hue.green[500]), rgb(mixRGB(hue.blue[300], hue.green[500], 0.3)), rgb(hue.purple[500])],
    flame: [rgb(hue.orange[500]), rgb(hue.gold[500]), rgb(mixRGB(hue.gold[500], WHITE, 0.65))],
    shadow: dark ? 'rgb(0 0 0 / 0.34)' : 'rgb(64 38 14 / 0.2)',
    slot: dark ? 'rgb(255 255 255 / 0.14)' : 'rgb(255 255 255 / 0.42)',
    slotEdge: dark ? 'rgb(255 255 255 / 0.5)' : 'rgb(96 58 24 / 0.5)',
    word: '#ffffff',
    burst: rgb(hue.gold[500]),
    burstHot: rgb(mixRGB(hue.gold[500], WHITE, 0.72)),
    chip: '#fffdf6',
    chipLip: rgb(mixRGB(hue.orange[700], hue.gold[500], 0.35)),
    chipInk: '#5b3a1c',
    ring: rgb(hue.green[500]),
    ringTrack: '#eadfc8',
    ok: rgb(hue.green[500]),
    danger: rgb(hue.red[500]),
    hint: rgb(dark ? mixRGB(ink, WHITE, 0.4) : WHITE, 0.9),
    party: [hue.red[500], hue.gold[500], hue.blue[500], hue.purple[500], hue.orange[500], hue.green[500]].map((c) => rgb(c)),
  };
}
