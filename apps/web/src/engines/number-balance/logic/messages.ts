import type { Locale } from '@/engine-kit/types';

/** The sentences of `describe`, one table per language (doc 19 §5.4). */
export const messages: Record<Locale, {
  pan(side: 'left' | 'right', list: string, total: number | null): string;
  empty(side: 'left' | 'right'): string;
  apple(n: number): string; block(v: number): string; sack: string;
  level: string; heavier(side: 'left' | 'right'): string; waiting: string; and: string;
}> = {
  ro: {
    pan: (s, l, t) => `Pe talerul din ${s === 'left' ? 'stânga' : 'dreapta'}: ${l}${t === null ? '' : `, în total ${t}`}.`,
    empty: (s) => `Talerul din ${s === 'left' ? 'stânga' : 'dreapta'} este gol.`,
    apple: (n) => (n === 1 ? '1 măr' : `mere: ${n}`), block: (v) => `cub ${v}`, sack: 'un sac cu număr necunoscut',
    level: 'Balanța stă dreaptă.', heavier: (s) => `Talerul din ${s === 'left' ? 'stânga' : 'dreapta'} e mai greu.`,
    waiting: 'Balanța așteaptă. Apasă pe Cântărește.', and: ' și ',
  },
  en: {
    pan: (s, l, t) => `On the ${s} pan: ${l}${t === null ? '' : `, ${t} in total`}.`,
    empty: (s) => `The ${s} pan is empty.`,
    apple: (n) => (n === 1 ? '1 apple' : `apples: ${n}`), block: (v) => `block ${v}`, sack: 'a sack with an unknown number',
    level: 'The scale is level.', heavier: (s) => `The ${s} pan is heavier.`,
    waiting: 'The scale is waiting. Press Weigh.', and: ' and ',
  },
};
