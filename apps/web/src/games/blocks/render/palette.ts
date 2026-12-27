import { BLACK, WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';
import { contrastLift } from '@/platform/settings/theme';
import type { PlacedPalette } from '../../kit/place';

/** The garden's colours: the theme's own (kit) and what Patches mixes from them. */
export interface Palette extends ThemePalette, PlacedPalette<Palette> {
  /** The plot: the dug soil of a free cell, set straight in the lawn (D-178). */
  soil: string;
  /** The shaded edge of the earth at the back of a cell, and its crumbs. */
  soilDeep: string;
  /** The earth that flies as a patch is planted. */
  crumb: string;
  /** A cell's slab by what it holds (index 1 to 7 the seedlings, 8 the weed): its face, its lip, and the sprout drawn on it. */
  face: readonly string[];
  lip: readonly string[];
  sprout: readonly string[];
  /** The light along a slab's top. */
  gloss: readonly string[];
  /** A bed in bloom: the petals and the flower's heart. */
  petal: string;
  heart: string;
  /** A place of the tray (a worn round of the lawn, D-178), the ring round the patch that is held, and the key's number by it. */
  worn: string;
  ring: string;
  hint: string;
  /** The beds a patch would complete, lit before it is planted; and the outline of a place it does not fit. */
  lit: string;
  blocked: string;
  /** The sunflower: its petals (light, their lip, the inner ring), its face (and its lip), the whites of its eyes, its blush, its leaves (and their lip). */
  sunPetal: readonly [string, string, string];
  sunDisc: readonly [string, string];
  eye: string;
  blush: string;
  sunLeaf: readonly [string, string];
  /** The beds it would sow, lit before the patch is planted, and the rim round everything that would bloom. */
  sown: string;
  rim: string;
  /** What the patch in hand casts on the garden under it. */
  shadow: string;
  /** The points that rise from a pick. */
  points: string;
  pointsEdge: string;
  /** The lawn round the garden when it is drawn full screen (D-177): its ground, darker patches, tufts and small flowers. */
  lawn: string;
  lawnPatch: string;
  tuft: string;
  flowers: readonly string[];
  flowerHeart: string;
  /** What stands on the lawn round the garden: leaves (their dark and their light side), a stone (the same), the down of a dandelion. */
  leaf: readonly [string, string];
  rock: readonly [string, string];
  /** The fence's rails: their light and their dark. */
  rail: readonly [string, string];
  down: string;
  /** Ilinca's visitor: a butterfly's wings. */
  wing: string;
  /** The basket on the grass: its rim and weave, and its side. */
  wicker: readonly [string, string];
}

const shade = ([r, g, b]: RGB, k: number): RGB => [r * k, g * k, b * k];

/** Reads the palette from `el`'s computed custom properties, so the garden follows the brand theme and the night theme. */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { card, ink, hue, brand, dark } = t;
  // a free cell is dug earth in the lawn: by day the tan the plot's hollows had, at night a brown a little stronger than
  // the slab's was, so the plot still reads on the dark lawn without its slab (D-178)
  const soil = dark ? mixRGB(card, hue.orange[700], 0.3) : mixRGB(mixRGB(hue.orange[700], WHITE, 0.7), hue.orange[700], 0.16);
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
  const weed = dark ? mixRGB(mixRGB(card, ink, 0.26), hue.green[700], 0.22) : mixRGB(hue.night[900], hue.green[700], 0.35);
  // each chapter's lawn: a spring one, a wilder one full of dandelions, a summer one with poppies
  // (the first is the brand's, the other two are green under every brand: gold over a pink one would be the soil's colour)
  const green = { 100: mixRGB(hue.green[500], WHITE, 0.78), 300: mixRGB(hue.green[500], WHITE, 0.2), 700: hue.green[700] };
  const lawnOf = (tint: RGB, by: number, flowers: readonly RGB[], base: Record<100 | 300 | 700, RGB> = green) => {
    // (at night a warm lawn would be as brown as the earth in it)
    const share = dark ? by * 0.35 : by;
    const deep = mixRGB(base[300], tint, share);
    const lawn = dark ? mixRGB(card, mixRGB(base[700], tint, share), 0.18) : mixRGB(mixRGB(base[100], tint, share * 0.4), deep, 0.13);
    return {
      lawn: rgb(lawn),
      lawnPatch: rgb(dark ? mixRGB(card, mixRGB(base[700], tint, share), 0.28) : mixRGB(lawn, deep, 0.2)),
      tuft: rgb(dark ? mixRGB(card, mixRGB(base[700], tint, share), 0.55) : mixRGB(lawn, deep, 0.62)),
      leaf: (dark ? [rgb(mixRGB(card, mixRGB(base[700], tint, share * 0.5), 0.46)), rgb(mixRGB(card, mixRGB(base[700], tint, share * 0.5), 0.66))]
        : [rgb(mixRGB(mixRGB(base[300], base[700], 0.45), tint, share * 0.4)), rgb(mixRGB(base[300], tint, share * 0.4))]) as [string, string],
      rail: [rgb(mixRGB(lawn, hue.orange[700], dark ? 0.34 : 0.42)), rgb(mixRGB(lawn, hue.orange[700], dark ? 0.22 : 0.62))] as [string, string],
      // the tray's places are worn rounds of the lawn, a little towards the soil: where a patch waits, not a card on the grass
      worn: rgb(mixRGB(lawn, soil, dark ? 0.62 : 0.36)),
      flowers: flowers.map((f) => rgb(dark ? mixRGB(f, card, 0.45) : f)),
    };
  };
  return {
    ...t,
    ...lawnOf(brand[300], 0, [mixRGB(hue.pink[500], WHITE, 0.4), WHITE], brand),
    places: [
      {},
      lawnOf(hue.green[700], 0.42, [hue.gold[500], mixRGB(hue.gold[500], WHITE, 0.25), WHITE]),
      lawnOf(hue.gold[500], 0.5, [hue.red[500], hue.orange[500], mixRGB(hue.purple[500], WHITE, 0.2)]),
    ],
    soil: rgb(soil),
    crumb: rgb(mixRGB(soil, dark ? WHITE : BLACK, dark ? 0.2 : 0.18)),
    soilDeep: rgb(mixRGB(soil, BLACK, dark ? 0.24 : 0.13)),
    face: ['', ...hues.map(([f]) => rgb(contrastLift(dim(f), soil))), rgb(contrastLift(weed, soil))],
    lip: ['', ...hues.map(([, l]) => rgb(dim(l))), rgb(mixRGB(weed, BLACK, 0.35))],
    sprout: ['', ...hues.map(([f]) => rgb(mixRGB(f, WHITE, 0.62))), rgb(mixRGB(weed, hue.green[500], dark ? 0.62 : 0.45))],
    gloss: ['', ...hues.map(([f]) => rgb(mixRGB(f, WHITE, dark ? 0.26 : 0.36))), rgb(mixRGB(weed, WHITE, 0.14))],
    petal: rgb(WHITE),
    heart: rgb(hue.gold[500]),
    sunPetal: [rgb(hue.gold[500]), rgb(mixRGB(hue.gold[600], hue.orange[700], 0.35)), rgb(mixRGB(hue.gold[500], WHITE, 0.42))],
    // (the same dark brown in every theme: its eyes are white)
    sunDisc: [rgb(shade(hue.orange[700], 0.58)), rgb(shade(hue.orange[700], 0.38))],
    eye: rgb(WHITE),
    blush: rgb(mixRGB(hue.pink[500], hue.orange[500], 0.35)),
    sunLeaf: [rgb(dim(mixRGB(hue.green[500], hue.green[700], 0.75))), rgb(dim(mixRGB(hue.green[700], BLACK, 0.22)))],
    sown: rgb(hue.gold[500], dark ? 0.42 : 0.5),
    rim: rgb(dark ? hue.gold[500] : mixRGB(hue.gold[600], hue.orange[700], 0.3)),
    ring: rgb(brand[500]),
    hint: rgb(mixRGB(card, ink, 0.5)),
    lit: rgb(dark ? WHITE : WHITE, dark ? 0.32 : 0.5),
    blocked: rgb(hue.red[500]),
    shadow: rgb(BLACK, dark ? 0.3 : 0.15),
    points: rgb(dark ? hue.gold[500] : hue.gold[600]),
    pointsEdge: rgb(card),
    wicker: [rgb(dim(mixRGB(hue.orange[700], hue.gold[500], 0.55))), rgb(dim(mixRGB(hue.orange[700], hue.gold[500], 0.22)))],
    rock: dark ? [rgb(mixRGB(card, ink, 0.26)), rgb(mixRGB(card, ink, 0.38))] : [rgb(mixRGB(hue.night[900], WHITE, 0.6)), rgb(mixRGB(hue.night[900], WHITE, 0.74))],
    down: rgb(dark ? mixRGB(card, ink, 0.6) : WHITE),
    wing: rgb(dark ? mixRGB(hue.pink[500], card, 0.2) : hue.pink[500]),
    flowerHeart: rgb(dark ? mixRGB(hue.gold[500], card, 0.45) : mixRGB(hue.gold[500], WHITE, 0.2)),
  };
}
