import type { Locale } from '@/engine-kit/types';

/** The sentences of `describe`, one table per language (doc 19 §5.4). */
export const messages: Record<Locale, {
  row(list: string): string; empty: string; mark(stone: number): string; crossed(list: string): string;
  start(from: number, target: number): string; landed(size: number, list: string): string; overshoot: string;
  exact: string; again(size: number): string; found(n: number, of: number): string; won(size: number): string;
}> = {
  ro: {
    row: (l) => `Pietrele de la mal până la morcov: ${l}.`,
    empty: 'gol',
    mark: (s) => `Piatra ${s} nu se potrivește.`,
    crossed: (l) => `Țup a trecut pârâul pe pietrele ${l}.`,
    start: (f, t) => `Țup este la ${f}, morcovul este la ${t}. Alege o săritură.`,
    landed: (s, l) => `Din ${s} în ${s}, Țup a sărit pe ${l}.`,
    overshoot: 'Următoarea săritură trece de morcov.',
    exact: 'A ajuns exact la morcov.',
    again: (s) => `Săritura din ${s} în ${s} a fost găsită deja.`,
    found: (n, of) => `Sărituri găsite: ${n} din ${of}.`,
    won: (s) => `Țup a ajuns la morcov sărind din ${s} în ${s}.`,
  },
  en: {
    row: (l) => `The stones from the bank to the carrot: ${l}.`,
    empty: 'empty',
    mark: (s) => `Stone ${s} does not fit.`,
    crossed: (l) => `Țup crossed the brook on the stones ${l}.`,
    start: (f, t) => `Țup is at ${f}, the carrot is at ${t}. Choose a jump.`,
    landed: (s, l) => `Jumping by ${s}, Țup landed on ${l}.`,
    overshoot: 'The next jump goes past the carrot.',
    exact: 'He landed exactly on the carrot.',
    again: (s) => `The jump by ${s} was already found.`,
    found: (n, of) => `Jumps found: ${n} of ${of}.`,
    won: (s) => `Țup reached the carrot jumping by ${s}.`,
  },
};
