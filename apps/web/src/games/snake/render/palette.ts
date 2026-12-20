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
}

/** Reads the palette from `el`'s computed custom properties (a colour the browser cannot give falls back to Poiana's). */
export function readPalette(el: Element): Palette {
  const t = readThemePalette(el);
  const { red, green, gold, purple, blue, orange, pink } = t.hue;
  const brand3 = t.brand[300];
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
  };
}
