/**
 * The board's colours, read from the design system's custom properties on the board's container, so the game follows
 * the five brand themes and dark mode. Reward colours (gold, red apples, purple poison) are the same in every theme,
 * like the rest of the library's reward tones. The theme's own part (the board, the walls, the ramps) is the kit's
 * (D-143); Snake's colours are built on it here.
 */
import { WHITE, BLACK, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from '../../kit/palette';

export { mixRGB, parseColor, rgb, type RGB } from '../../kit/palette';

export interface Palette extends ThemePalette {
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
  power: Record<'slow' | 'ghost' | 'magnet' | 'shield' | 'shrink' | 'double', string>;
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
}

/** Reads the palette from `el`'s computed custom properties (a colour the browser cannot give falls back to Poiana's). */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { red, green, gold, purple, blue, orange, pink } = t.hue;
  const brand3 = t.brand[300];
  const { card, dark, brand } = t;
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
      slow: rgb(blue[500]),
      ghost: rgb(purple[500]),
      magnet: rgb(red[500]),
      shield: rgb(blue[700]),
      shrink: rgb(orange[500]),
      double: rgb(gold[600]),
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
  };
}
