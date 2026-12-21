import { BLACK, WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';

/** The garden's colours: the theme's own (kit) and what Patches mixes from them. */
export interface Palette extends ThemePalette {
  /** The plot: its soil, the hollow of a free cell, the slab's lip and rim. */
  soil: string;
  hollow: string;
  soilLip: string;
  /** A cell's slab by what it holds (index 1 to 7 the seedlings, 8 the weed): its face, its lip, and the sprout drawn on it. */
  face: readonly string[];
  lip: readonly string[];
  sprout: readonly string[];
  /** A bed in bloom: the petals and the flower's heart. */
  petal: string;
  heart: string;
  /** A place of the tray, the ring round the patch that is held, and the key's number in its corner. */
  slot: string;
  ring: string;
  hint: string;
  /** The beds a patch would complete, lit before it is planted; and the outline of a place it does not fit. */
  lit: string;
  blocked: string;
  /** The points that rise from a pick. */
  points: string;
  pointsEdge: string;
  /** The lawn round the garden when it is drawn full screen (D-177): its ground, darker patches, tufts and small flowers. */
  lawn: string;
  lawnPatch: string;
  tuft: string;
  flowers: readonly string[];
  flowerHeart: string;
}

/** Reads the palette from `el`'s computed custom properties, so the garden follows the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { card, ink, hue, brand, dark } = t;
  const soil = dark ? mixRGB(card, hue.orange[700], 0.2) : mixRGB(hue.orange[700], WHITE, 0.7);
  // the seedlings wear the named hues, the same in every brand theme (a little dimmed at night, as the cast is not)
  const hues: ReadonlyArray<readonly [RGB, RGB]> = [
    [hue.green[500], hue.green[700]],
    [hue.blue[500], hue.blue[700]],
    [hue.orange[500], hue.orange[700]],
    [hue.pink[500], mixRGB(hue.pink[500], BLACK, 0.28)],
    [hue.purple[500], hue.purple[700]],
    [hue.gold[500], hue.gold[600]],
    [hue.red[500], hue.red[700]],
  ];
  const dim = (c: RGB): RGB => (dark ? mixRGB(c, card, 0.08) : c);
  const weed = dark ? mixRGB(card, ink, 0.34) : mixRGB(hue.night[900], hue.green[700], 0.35);
  return {
    ...t,
    soil: rgb(soil),
    hollow: rgb(mixRGB(soil, dark ? BLACK : hue.orange[700], dark ? 0.28 : 0.16)),
    soilLip: rgb(mixRGB(soil, dark ? BLACK : hue.orange[700], dark ? 0.5 : 0.55)),
    face: ['', ...hues.map(([f]) => rgb(dim(f))), rgb(weed)],
    lip: ['', ...hues.map(([, l]) => rgb(dim(l))), rgb(mixRGB(weed, BLACK, 0.35))],
    sprout: ['', ...hues.map(([f]) => rgb(mixRGB(f, WHITE, 0.62))), rgb(mixRGB(weed, dark ? WHITE : hue.green[500], dark ? 0.3 : 0.45))],
    petal: rgb(WHITE),
    heart: rgb(hue.gold[500]),
    slot: rgb(mixRGB(card, ink, dark ? 0.1 : 0.06)),
    ring: rgb(brand[500]),
    hint: rgb(mixRGB(card, ink, 0.5)),
    lit: rgb(dark ? WHITE : WHITE, dark ? 0.32 : 0.5),
    blocked: rgb(hue.red[500]),
    points: rgb(dark ? hue.gold[500] : hue.gold[600]),
    pointsEdge: rgb(card),
    // the lawn is quieter than the plot and the patches: pale in the day, a dark green at night, its flowers muted
    lawn: rgb(dark ? mixRGB(card, brand[700], 0.16) : mixRGB(brand[100], WHITE, 0.45)),
    lawnPatch: rgb(dark ? mixRGB(card, brand[700], 0.26) : mixRGB(brand[100], brand[300], 0.1)),
    tuft: rgb(dark ? mixRGB(card, brand[700], 0.5) : mixRGB(brand[100], brand[300], 0.55)),
    flowers: dark
      ? [rgb(mixRGB(hue.pink[500], card, 0.5)), rgb(mixRGB(WHITE, card, 0.5))]
      : [rgb(mixRGB(hue.pink[500], WHITE, 0.45)), rgb(WHITE)],
    flowerHeart: rgb(dark ? mixRGB(hue.gold[500], card, 0.45) : mixRGB(hue.gold[500], WHITE, 0.2)),
  };
}
