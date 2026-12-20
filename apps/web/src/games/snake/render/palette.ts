/**
 * The board's colours, read from the design system's custom properties on the board's container, so the game follows
 * the five brand themes and dark mode. Reward colours (gold, red apples, purple poison) are the same in every theme,
 * like the rest of the library's reward tones.
 */

export type RGB = readonly [number, number, number];

export interface Palette {
  dark: boolean;
  board: string;
  boardAlt: string;
  frame: string;
  wallTop: string;
  wallEdge: string;
  wallLight: string;
  snakeHead: RGB;
  snakeTail: RGB;
  snakeEdge: string;
  snakeBelly: string;
  /** The darker spots along the snake's back. */
  snakeSpot: string;
  eyeWhite: string;
  pupil: string;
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
  text: string;
  textOnDark: string;
  portals: readonly string[];
  power: Record<'slow' | 'ghost' | 'magnet' | 'shield' | 'shrink' | 'double', string>;
}

const FALLBACK: Record<string, string> = {
  '--card': '#ffffff',
  '--foreground': '#4b4b4b',
  '--card-edge': '#e5e5e5',
  '--color-brand-300': '#79d634',
  '--color-brand-500': '#58cc02',
  '--color-brand-700': '#478700',
  '--color-brand-100': '#d7ffb8',
  '--color-red-500': '#ff4b4b',
  '--color-red-700': '#c11f1f',
  '--color-green-500': '#58cc02',
  '--color-green-700': '#478700',
  '--color-gold-500': '#ffc800',
  '--color-gold-600': '#cd7900',
  '--color-purple-500': '#ce82ff',
  '--color-purple-700': '#8a4fb3',
  '--color-blue-300': '#63c9f9',
  '--color-blue-500': '#1cb0f6',
  '--color-blue-700': '#1482b8',
  '--color-orange-500': '#ff9600',
  '--color-orange-700': '#c26400',
  '--color-pink-500': '#ff6fb5',
  '--color-night-900': '#131f24',
};

export function parseColor(text: string): RGB | null {
  const t = text.trim();
  let m = /^#([0-9a-f]{3})$/i.exec(t);
  if (m) return [0, 1, 2].map((i) => parseInt(m![1]![i]! + m![1]![i]!, 16)) as unknown as RGB;
  m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(t);
  if (m) return [0, 2, 4].map((i) => parseInt(m![1]!.slice(i, i + 2), 16)) as unknown as RGB;
  m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(t);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  return null;
}

export const rgb = (c: RGB, a = 1) => (a >= 1 ? `rgb(${c[0] | 0} ${c[1] | 0} ${c[2] | 0})` : `rgb(${c[0] | 0} ${c[1] | 0} ${c[2] | 0} / ${a})`);
export const mixRGB = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const WHITE: RGB = [255, 255, 255];
const BLACK: RGB = [0, 0, 0];
const luminance = (c: RGB) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;

/** Reads the palette from `el`'s computed custom properties (a colour the browser cannot give falls back to Poiana's). */
export function readPalette(el: Element): Palette {
  const cs = getComputedStyle(el);
  const get = (name: string): RGB => parseColor(cs.getPropertyValue(name)) ?? parseColor(FALLBACK[name] ?? '#888888')!;
  const card = get('--card');
  const fg = get('--foreground');
  const dark = luminance(card) < 0.4;
  const brand3 = get('--color-brand-300');
  const brand5 = get('--color-brand-500');
  const brand7 = get('--color-brand-700');
  const wallTop = mixRGB(card, fg, dark ? 0.3 : 0.3);
  return {
    dark,
    board: rgb(card),
    boardAlt: rgb(mixRGB(card, fg, dark ? 0.045 : 0.035)),
    frame: rgb(get('--card-edge')),
    wallTop: rgb(wallTop),
    wallEdge: rgb(mixRGB(wallTop, BLACK, dark ? 0.5 : 0.32)),
    wallLight: rgb(mixRGB(wallTop, WHITE, dark ? 0.15 : 0.4)),
    // a soft lime with darker spots (D-137): the lighter step of the brand's ramp, so the snake is not the colour of the
    // keys and bars round the board; it still follows the brand theme
    snakeHead: brand3,
    snakeTail: mixRGB(brand3, WHITE, 0.15),
    snakeEdge: rgb(brand7),
    snakeBelly: rgb(mixRGB(brand3, WHITE, 0.45)),
    snakeSpot: rgb(brand5),
    eyeWhite: '#ffffff',
    pupil: '#1b1b1f',
    apple: rgb(get('--color-red-500')),
    appleDark: rgb(get('--color-red-700')),
    leaf: rgb(get('--color-green-500')),
    stem: rgb(mixRGB(get('--color-gold-600'), BLACK, 0.35)),
    gold: rgb(get('--color-gold-500')),
    goldDark: rgb(get('--color-gold-600')),
    poison: rgb(get('--color-purple-500')),
    poisonDark: rgb(get('--color-purple-700')),
    gem: rgb(get('--color-blue-500')),
    gemLight: rgb(get('--color-blue-300')),
    gemDark: rgb(get('--color-blue-700')),
    hazard: rgb(get('--color-orange-500')),
    hazardDark: rgb(get('--color-orange-700')),
    danger: rgb(get('--color-red-500')),
    shield: rgb(get('--color-blue-300')),
    text: rgb(fg),
    textOnDark: '#ffffff',
    portals: [rgb(get('--color-blue-500')), rgb(get('--color-purple-500')), rgb(get('--color-orange-500')), rgb(get('--color-pink-500'))],
    power: {
      slow: rgb(get('--color-blue-500')),
      ghost: rgb(get('--color-purple-500')),
      magnet: rgb(get('--color-red-500')),
      shield: rgb(get('--color-blue-700')),
      shrink: rgb(get('--color-orange-500')),
      double: rgb(get('--color-gold-600')),
    },
  };
}
