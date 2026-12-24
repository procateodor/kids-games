/**
 * A board's colours, read from the design system's custom properties on the board's container, so a game follows the
 * five brand themes and dark mode (D-143: the part every game shares; each game builds its own colours on top). Reward
 * hues (gold, red, purple) are the same in every theme, like the rest of the library's reward tones.
 */
import { contrastColours, contrastMix } from '@/platform/settings/theme';

export type RGB = readonly [number, number, number];

/** The colours any board needs: its own surface and walls as CSS colours, and the ramps to mix from as numbers. */
export interface ThemePalette {
  dark: boolean;
  board: string;
  boardAlt: string;
  frame: string;
  wallTop: string;
  wallEdge: string;
  wallLight: string;
  text: string;
  textOnDark: string;
  eyeWhite: string;
  pupil: string;
  /** The card's face and the text's ink, to mix further tones from. */
  card: RGB;
  ink: RGB;
  /** The brand's ramp, by step (it changes with the brand theme). */
  brand: Record<100 | 300 | 500 | 700, RGB>;
  /** The named hues, by step (the same in every brand theme). */
  hue: {
    red: Record<500 | 700, RGB>;
    green: Record<500 | 700, RGB>;
    gold: Record<500 | 600, RGB>;
    purple: Record<500 | 700, RGB>;
    blue: Record<300 | 500 | 700, RGB>;
    orange: Record<500 | 700, RGB>;
    pink: Record<500, RGB>;
    night: Record<900, RGB>;
  };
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
export const mixRGB = (a: RGB, b: RGB, t: number): RGB => contrastMix(a, b, t) ?? [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const WHITE: RGB = [255, 255, 255];
export const BLACK: RGB = [0, 0, 0];
export const luminance = (c: RGB) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;

/** Reads the theme's colours from `el`'s computed custom properties (a colour the browser cannot give falls back to Poiana's). */
export function readThemePalette(el: Element): ThemePalette {
  const cs = getComputedStyle(el);
  const own = contrastColours();
  const get = (name: string): RGB => own?.[name] ?? parseColor(cs.getPropertyValue(name)) ?? parseColor(FALLBACK[name] ?? '#888888')!;
  const card = get('--card');
  const fg = get('--foreground');
  const dark = luminance(card) < 0.4;
  const wallTop = mixRGB(card, fg, dark ? 0.3 : 0.3);
  return {
    dark,
    board: rgb(card),
    boardAlt: rgb(mixRGB(card, fg, dark ? 0.045 : 0.035)),
    frame: rgb(get('--card-edge')),
    wallTop: rgb(wallTop),
    wallEdge: rgb(mixRGB(wallTop, BLACK, dark ? 0.5 : 0.32)),
    wallLight: rgb(mixRGB(wallTop, WHITE, dark ? 0.15 : 0.4)),
    text: rgb(fg),
    textOnDark: '#ffffff',
    eyeWhite: '#ffffff',
    pupil: '#1b1b1f',
    card,
    ink: fg,
    brand: { 100: get('--color-brand-100'), 300: get('--color-brand-300'), 500: get('--color-brand-500'), 700: get('--color-brand-700') },
    hue: {
      red: { 500: get('--color-red-500'), 700: get('--color-red-700') },
      green: { 500: get('--color-green-500'), 700: get('--color-green-700') },
      gold: { 500: get('--color-gold-500'), 600: get('--color-gold-600') },
      purple: { 500: get('--color-purple-500'), 700: get('--color-purple-700') },
      blue: { 300: get('--color-blue-300'), 500: get('--color-blue-500'), 700: get('--color-blue-700') },
      orange: { 500: get('--color-orange-500'), 700: get('--color-orange-700') },
      pink: { 500: get('--color-pink-500') },
      night: { 900: get('--color-night-900') },
    },
  };
}

/** The theme's display font, for text a board draws on its canvas. */
export const headingFont = (el: Element): string => getComputedStyle(el).getPropertyValue('--font-heading').trim() || 'system-ui, sans-serif';
