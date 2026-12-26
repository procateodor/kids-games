/**
 * The board's colours, read from the design system's custom properties on the board's container, so the game follows
 * the five brand themes and dark mode. Reward colours (gold, red apples, purple poison) are the same in every theme,
 * like the rest of the library's reward tones. The theme's own part (the board, the walls, the ramps) is the kit's
 * (D-143); Snake's colours are built on it here.
 */
import { WHITE, BLACK, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';
import { contrastLift } from '@/platform/settings/theme';
import type { PlacedPalette } from '../../kit/place';

export { mixRGB, parseColor, rgb, type RGB } from '../../kit/palette';

export interface Palette extends ThemePalette, PlacedPalette<Palette> {
  snakeHead: RGB;
  snakeTail: RGB;
  snakeEdge: string;
  snakeBelly: string;
  /** The darker spots along the snake's back. */
  snakeSpot: string;
  apple: string;
  appleDark: string;
  leaf: string;
  stem: string;
  gold: string;
  goldDark: string;
  poison: string;
  poisonDark: string;
  gem: string;
  gemLight: string;
  gemDark: string;
  hazard: string;
  hazardDark: string;
  danger: string;
  shield: string;
  portals: readonly string[];
  power: Record<'slow' | 'ghost' | 'magnet' | 'shield' | 'shrink' | 'double' | 'ring', string>;
  /** The meadow round the board when it is drawn full screen (D-177): its ground, darker patches, tufts and small flowers. */
  meadow: string;
  meadowPatch: string;
  tuft: string;
  flowers: readonly string[];
  flowerHeart: string;
  /**
   * The field itself (D-178): a mown lawn of two greens in a chequer, set straight in the meadow (no card, frame or
   * shadow); the low hedge round it where its edge is a wall, with a darker foot; and the stepping marks along an edge
   * the snake goes through and comes back on the far side.
   */
  lawn: string;
  lawnAlt: string;
  hedge: string;
  hedgeLight: string;
  hedgeFoot: string;
  wrapMark: string;
  /** The few quiet marks on the lawn (blades, glints or pebbles, by the place), the shade a wall throws on it. */
  speck: string;
  /** What the place has on its floor, between the two tones of the chequer and the marks (render/field.ts); what stirs beside the snake. */
  floor: string;
  rustle: string;
  /** Who sits on the hedge: its wings or its coat, the light part, its dark part. */
  guest: readonly [string, string, string];
  shade: string;
  /** What the hedge carries: blossoms, lights or berries, by the place. */
  bloom: readonly string[];
  /** The stones a wall is laid of: two further tones of its top and the joints between them; what grows on it. */
  wallTones: readonly [string, string];
  wallJoint: string;
  growth: string;
  growthLight: string;
  /** Inside a portal's rim. */
  portalDeep: string;
  /** The guard's cross face and the light on its shell. */
  hazardLight: string;
}

/** Reads the palette from `el`'s computed custom properties (a colour the browser cannot give falls back to Poiana's). */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { red, green, gold, purple, blue, orange, pink } = t.hue;
  const brand3 = t.brand[300];
  const { card, dark, brand } = t;
  // a wall is laid stones (they were plain grey slabs): each place has its own rock, on its own lawn
  const rock = (stone: RGB, lawn: RGB, c = contrastLift(stone, lawn, 3.4)) => ({
    wallTop: rgb(c),
    wallEdge: rgb(mixRGB(c, BLACK, dark ? 0.45 : 0.36)),
    wallLight: rgb(mixRGB(c, WHITE, dark ? 0.18 : 0.42)),
    wallTones: [rgb(mixRGB(c, WHITE, dark ? 0.07 : 0.16)), rgb(mixRGB(c, BLACK, 0.07))] as const,
    wallJoint: rgb(mixRGB(c, BLACK, dark ? 0.3 : 0.2)),
  });
  const slate: RGB = [146, 158, 168];
  const mauve = mixRGB(slate, purple[700], 0.42);
  const flint = mixRGB(slate, t.hue.night[900], 0.34);
  // day and night in one line: `day` mixed with white, or `night` sunk into the card
  const soft = (c: RGB, light: number, deep: number) => rgb(dark ? mixRGB(card, c, deep) : mixRGB(c, WHITE, light));
  const teal = mixRGB(blue[700], green[700], 0.42);
  return {
    ...t,
    // a soft lime with darker spots (D-137): the lighter step of the brand's ramp, so the snake is not the colour of the
    // keys and bars round the board; it still follows the brand theme
    snakeHead: brand3,
    snakeTail: mixRGB(brand3, WHITE, 0.15),
    snakeEdge: rgb(t.brand[700]),
    snakeBelly: rgb(mixRGB(brand3, WHITE, 0.45)),
    snakeSpot: rgb(t.brand[500]),
    apple: rgb(red[500]),
    appleDark: rgb(red[700]),
    leaf: rgb(green[500]),
    stem: rgb(mixRGB(gold[600], BLACK, 0.35)),
    gold: rgb(gold[500]),
    goldDark: rgb(gold[600]),
    poison: rgb(purple[500]),
    poisonDark: rgb(purple[700]),
    gem: rgb(blue[500]),
    gemLight: rgb(blue[300]),
    gemDark: rgb(blue[700]),
    hazard: rgb(orange[500]),
    hazardDark: rgb(orange[700]),
    danger: rgb(red[500]),
    shield: rgb(blue[300]),
    portals: [rgb(blue[500]), rgb(purple[500]), rgb(orange[500]), rgb(pink[500])],
    power: {
      // (slow and shield as in every game, D-269: the ghost has the deep blue)
      slow: rgb(purple[500]),
      ghost: rgb(blue[700]),
      magnet: rgb(red[500]),
      shield: rgb(blue[500]),
      shrink: rgb(orange[500]),
      double: rgb(gold[600]),
      ring: rgb(mixRGB(pink[500], [0, 0, 0], 0.12)),
    },
    // the meadow is quieter than the board: pale in the day, a dark green at night, its flowers muted so none of them
    // reads as something to eat
    meadow: rgb(dark ? mixRGB(card, brand[700], 0.16) : mixRGB(brand[100], WHITE, 0.45)),
    meadowPatch: rgb(dark ? mixRGB(card, brand[700], 0.26) : mixRGB(brand[100], brand3, 0.1)),
    tuft: rgb(dark ? mixRGB(card, brand[700], 0.5) : mixRGB(brand[100], brand3, 0.55)),
    flowers: dark
      ? [rgb(mixRGB(pink[500], card, 0.5)), rgb(mixRGB(WHITE, card, 0.5))]
      : [rgb(mixRGB(pink[500], WHITE, 0.45)), rgb(WHITE)],
    flowerHeart: rgb(dark ? mixRGB(gold[500], card, 0.45) : mixRGB(gold[500], WHITE, 0.2)),
    // the mown lawn: by day one square paler than the meadow and one a little greener, both well clear of the snake's
    // lime (which is drawn flat, without an outline: D-137); at night two dark greens a step above the meadow's
    lawn: rgb(dark ? mixRGB(card, brand[700], 0.27) : mixRGB(brand[100], WHITE, 0.78)),
    lawnAlt: rgb(dark ? mixRGB(card, brand[700], 0.34) : mixRGB(brand[100], WHITE, 0.3)),
    // the hedge is the brand's green, as the bushes by the other games' roads are, a step deeper than the snake
    hedge: rgb(dark ? mixRGB(card, brand[700], 0.7) : brand[500]),
    hedgeLight: rgb(dark ? mixRGB(card, brand[500], 0.62) : mixRGB(brand[500], WHITE, 0.3)),
    hedgeFoot: rgb(dark ? mixRGB(mixRGB(card, brand[700], 0.7), BLACK, 0.45) : brand[700]),
    wrapMark: rgb(dark ? mixRGB(card, brand3, 0.6) : mixRGB(brand3, WHITE, 0.15)),
    speck: rgb(dark ? mixRGB(card, brand[700], 0.48) : mixRGB(brand[100], brand3, 0.3)),
    floor: rgb(dark ? mixRGB(card, brand[700], 0.4) : mixRGB(brand[100], brand3, 0.05)),
    rustle: rgb(dark ? mixRGB(card, brand3, 0.5) : mixRGB(brand3, brand[500], 0.35)),
    guest: [rgb(mixRGB(purple[500], WHITE, 0.35)), rgb(mixRGB(purple[500], WHITE, 0.8)), rgb(t.hue.night[900])],
    shade: dark ? 'rgb(0 0 0 / 0.26)' : 'rgb(20 60 20 / 0.11)',
    bloom: dark ? [rgb(mixRGB(pink[500], card, 0.35)), rgb(mixRGB(WHITE, card, 0.35))] : [rgb(mixRGB(pink[500], WHITE, 0.3)), rgb(WHITE)],
    ...rock(dark ? mixRGB(card, slate, 0.62) : mixRGB(slate, WHITE, 0.22), mixRGB(card, brand[700], 0.34)),
    growth: rgb(dark ? mixRGB(card, brand[500], 0.55) : mixRGB(brand[500], brand[700], 0.25)),
    growthLight: rgb(dark ? mixRGB(card, brand3, 0.62) : brand3),
    portalDeep: rgb(mixRGB(t.hue.night[900], purple[700], 0.3)),
    hazardLight: rgb(mixRGB(orange[500], WHITE, 0.35)),
    // a place of its own for each chapter (as the other games have, D-205): the garden; a violet glade of crystals for the
    // portals and the powers; a rocky pass for the dangers. Only the ground, the hedge and the stones change.
    places: [
      {},
      {
        meadow: soft(purple[500], 0.78, 0.17), meadowPatch: soft(purple[500], 0.66, 0.26), tuft: soft(purple[700], 0.45, 0.5),
        flowers: [soft(blue[300], 0.2, 0.5), soft(WHITE, 0, 0.5)], flowerHeart: soft(gold[500], 0.2, 0.55),
        lawn: soft(purple[500], 0.93, 0.24), lawnAlt: soft(purple[500], 0.85, 0.31), speck: soft(purple[500], 0.66, 0.48), floor: soft(purple[500], 0.77, 0.39), rustle: soft(purple[500], 0.35, 0.8),
        guest: [soft(gold[500], 0.15, 0.95), soft(WHITE, 0, 0.8), rgb(mixRGB(purple[700], BLACK, 0.45))],
        shade: dark ? 'rgb(0 0 0 / 0.28)' : 'rgb(60 20 90 / 0.12)',
        hedge: soft(mixRGB(purple[700], blue[700], 0.35), 0.18, 0.72), hedgeLight: soft(mixRGB(purple[500], blue[300], 0.35), 0.12, 0.72),
        hedgeFoot: rgb(mixRGB(mixRGB(purple[700], blue[700], 0.35), BLACK, dark ? 0.62 : 0.3)),
        bloom: [soft(gold[500], 0.35, 0.8), soft(WHITE, 0, 0.75)], wrapMark: soft(purple[500], 0.3, 0.6),
        ...rock(dark ? mixRGB(card, mauve, 0.7) : mixRGB(mauve, WHITE, 0.3), mixRGB(card, purple[500], 0.31)),
        growth: soft(blue[500], 0.12, 0.8), growthLight: soft(blue[300], 0.45, 0.9),
      },
      {
        meadow: soft(teal, 0.74, 0.22), meadowPatch: soft(teal, 0.63, 0.32), tuft: soft(teal, 0.35, 0.55),
        flowers: [soft(gold[500], 0.35, 0.45), soft(WHITE, 0, 0.45)], flowerHeart: soft(orange[700], 0.3, 0.5),
        lawn: soft(teal, 0.91, 0.28), lawnAlt: soft(teal, 0.82, 0.36), speck: soft(teal, 0.64, 0.52), floor: soft(teal, 0.73, 0.44), rustle: soft(teal, 0.5, 0.66),
        guest: [rgb(mixRGB(orange[700], slate, 0.45)), rgb(mixRGB(orange[500], WHITE, 0.7)), rgb(mixRGB(orange[700], t.hue.night[900], 0.62))],
        shade: dark ? 'rgb(0 0 0 / 0.3)' : 'rgb(10 40 60 / 0.13)',
        hedge: soft(mixRGB(teal, BLACK, 0.22), 0.02, 0.8), hedgeLight: soft(teal, 0.28, 0.82), hedgeFoot: rgb(mixRGB(teal, BLACK, dark ? 0.7 : 0.52)),
        bloom: [soft(red[500], 0.1, 0.7), soft(red[500], 0.1, 0.7)], wrapMark: soft(teal, 0.35, 0.6),
        ...rock(dark ? mixRGB(card, flint, 0.62) : mixRGB(flint, WHITE, 0.12), mixRGB(card, teal, 0.36)),
        growth: soft(green[700], 0.05, 0.75), growthLight: soft(green[500], 0.2, 0.7),
      },
    ],
  };
}
