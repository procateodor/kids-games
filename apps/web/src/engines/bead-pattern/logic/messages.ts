import type { Locale } from '@/engine-kit/types';
import { parseToken, type Color, type Shape } from './tokens';

interface Table {
  shape: Record<Shape, string>;
  /** Romanian adjectives agree with the noun: `f` for the feminine shapes. */
  color: Record<Color, { m: string; f: string }>;
  feminine: ReadonlySet<Shape>;
  pic: Record<string, string>;
  act: Record<'clap' | 'stomp', string>;
  empty: string;
  cord(list: string): string;
  story(list: string): string;
  tied: string;
  story_done: string;
  mark(at: number): string;
  left(n: number): string;
  /** Wrong beads still on a decoy cord (D-120). */
  wrongLeft(n: number): string;
  /** The help's tabs (D-120): the mirror line; the shape frame and the colour frame of `layers`. */
  mirror: string;
  shapes: string;
  colors: string;
}

/** The words of `describe` and of the scene's labels, one table per language (doc 19 §5.4). */
export const messages: Record<Locale, Table> = {
  ro: {
    shape: { circle: 'cerc', square: 'pătrat', triangle: 'triunghi', star: 'stea', heart: 'inimă', drop: 'picătură' },
    color: {
      red: { m: 'roșu', f: 'roșie' }, white: { m: 'alb', f: 'albă' }, yellow: { m: 'galben', f: 'galbenă' },
      blue: { m: 'albastru', f: 'albastră' }, green: { m: 'verde', f: 'verde' }, violet: { m: 'mov', f: 'mov' },
    },
    feminine: new Set<Shape>(['star', 'heart', 'drop']),
    pic: { egg: 'oul', chick: 'puiul', hen: 'găina', seed: 'sămânța', sprout: 'răsadul', tree: 'pomul', apples: 'merele' },
    act: { clap: 'bate din palme', stomp: 'tropăie' },
    empty: 'loc gol',
    cord: (l) => `Pe șirag: ${l}.`,
    story: (l) => `Pozele, în ordine: ${l}.`,
    tied: 'Șiragul e legat.',
    story_done: 'Povestea e în ordine.',
    mark: (at) => `Locul ${at + 1} nu se potrivește.`,
    left: (n) => (n === 1 ? 'Mai e un loc gol.' : `Mai sunt ${n} locuri goale.`),
    wrongLeft: (n) => (n === 1 ? 'O mărgea e greșită.' : `${n} mărgele sunt greșite.`),
    mirror: 'Oglinda',
    shapes: 'Formele',
    colors: 'Culorile',
  },
  en: {
    shape: { circle: 'circle', square: 'square', triangle: 'triangle', star: 'star', heart: 'heart', drop: 'drop' },
    color: {
      red: { m: 'red', f: 'red' }, white: { m: 'white', f: 'white' }, yellow: { m: 'yellow', f: 'yellow' },
      blue: { m: 'blue', f: 'blue' }, green: { m: 'green', f: 'green' }, violet: { m: 'purple', f: 'purple' },
    },
    feminine: new Set<Shape>(),
    pic: { egg: 'the egg', chick: 'the chick', hen: 'the hen', seed: 'the seed', sprout: 'the sprout', tree: 'the tree', apples: 'the apples' },
    act: { clap: 'clap', stomp: 'stomp' },
    empty: 'empty place',
    cord: (l) => `On the string: ${l}.`,
    story: (l) => `The pictures, in order: ${l}.`,
    tied: 'The string is tied.',
    story_done: 'The story is in order.',
    mark: (at) => `Place ${at + 1} does not fit.`,
    left: (n) => (n === 1 ? 'One place is still empty.' : `${n} places are still empty.`),
    wrongLeft: (n) => (n === 1 ? 'One bead is wrong.' : `${n} beads are wrong.`),
    mirror: 'Mirror',
    shapes: 'Shapes',
    colors: 'Colours',
  },
};

/** A token's name: „cerc roșu”, „stea galbenă”, „puiul”, „bate din palme” / “red circle”, “the chick”, “clap”. */
export function tokenName(token: string, locale: Locale): string {
  const m = messages[locale];
  const k = parseToken(token);
  if (k.kind === 'pic') return m.pic[k.name] ?? k.name;
  if (k.kind === 'act') return m.act[k.act];
  const c = m.color[k.color][m.feminine.has(k.shape) ? 'f' : 'm'];
  return locale === 'ro' ? `${m.shape[k.shape]} ${c}` : `${c} ${m.shape[k.shape]}`;
}
