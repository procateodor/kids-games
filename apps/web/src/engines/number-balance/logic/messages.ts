import type { Locale } from '@/engine-kit/types';

type Side = 'left' | 'right';
type Tag = 'violet' | 'green';

/** The sentences of `describe`, one table per language (doc 19 §5.4), and the engine's own labels (D-120). */
export const messages: Record<Locale, {
  pan(side: Side, list: string, total: number | null): string;
  empty(side: Side): string;
  apple(n: number): string; block(v: number): string; sack: string;
  level: string; heavier(side: Side): string; waiting: string; and: string;
  /** A coloured sack, when two share a scale. */
  sackTag(tag: Tag): string;
  /** The colour word alone, for the ribbon's „?” of that sack. */
  tagWord(tag: Tag): string;
  pumpkin(v: number): string;
  /** A heavier / lighter goal, said after the state. */
  goal(type: 'heavier' | 'lighter', side: Side): string;
}> = {
  ro: {
    pan: (s, l, t) => `Pe talerul din ${s === 'left' ? 'stânga' : 'dreapta'}: ${l}${t === null ? '' : `, în total ${t}`}.`,
    empty: (s) => `Talerul din ${s === 'left' ? 'stânga' : 'dreapta'} este gol.`,
    apple: (n) => (n === 1 ? '1 măr' : `mere: ${n}`), block: (v) => `cub ${v}`, sack: 'un sac cu număr necunoscut',
    level: 'Balanța stă dreaptă.', heavier: (s) => `Talerul din ${s === 'left' ? 'stânga' : 'dreapta'} e mai greu.`,
    waiting: 'Balanța așteaptă. Apasă pe Cântărește.', and: ' și ',
    sackTag: (t) => `un sac ${t === 'violet' ? 'mov' : 'verde'} cu număr necunoscut`,
    tagWord: (t) => (t === 'violet' ? 'mov' : 'verde'),
    pumpkin: (v) => `un dovleac uriaș de ${v}`,
    goal: (type, s) => `Scopul: talerul din ${s === 'left' ? 'stânga' : 'dreapta'} să fie mai ${type === 'heavier' ? 'greu' : 'ușor'}.`,
  },
  en: {
    pan: (s, l, t) => `On the ${s} pan: ${l}${t === null ? '' : `, ${t} in total`}.`,
    empty: (s) => `The ${s} pan is empty.`,
    apple: (n) => (n === 1 ? '1 apple' : `apples: ${n}`), block: (v) => `block ${v}`, sack: 'a sack with an unknown number',
    level: 'The scale is level.', heavier: (s) => `The ${s} pan is heavier.`,
    waiting: 'The scale is waiting. Press Weigh.', and: ' and ',
    sackTag: (t) => `a ${t === 'violet' ? 'purple' : 'green'} sack with an unknown number`,
    tagWord: (t) => (t === 'violet' ? 'purple' : 'green'),
    pumpkin: (v) => `a giant pumpkin of ${v}`,
    goal: (type, s) => `Goal: make the ${s} pan ${type === 'heavier' ? 'heavier' : 'lighter'}.`,
  },
};
