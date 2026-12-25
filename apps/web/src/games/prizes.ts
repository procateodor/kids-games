import { createElement, type ComponentType, type ReactNode } from 'react';
import type { Look } from './kit/looks';

/*
 * The looks of each game that has them (D-183), as things to win: their names, the stars that open them and their small
 * pictures, for the pages that show them outside the game (a game's page, the child's collection). Each game's are
 * fetched on their own, never the game with them. The Sky Guardians' paints are drawn on the rocket in use, in its hangar.
 */
export interface Prizes { looks: readonly Look[]; swatch(id: string): ReactNode }

const of = <Id extends string>(looks: ReadonlyArray<Look & { id: Id }>, Swatch: ComponentType<{ id: Id }>): Prizes =>
  ({ looks, swatch: (id) => createElement(Swatch, { id: id as Id }) });
const inBox = (art: ReactNode) => createElement('svg', { viewBox: '0 0 36 36', 'aria-hidden': true }, art);

const PRIZES: Readonly<Record<string, () => Promise<Prizes>>> = {
  istetii: () => Promise.all([import('./quiz/looks'), import('./quiz/ui/Swatch')]).then(([l, s]) => of(l.LOOKS, s.Swatch)),
  zidul: () => Promise.all([import('./bricks/looks'), import('./bricks/Swatch')]).then(([l, s]) => of(l.LOOKS, s.Swatch)),
  cartitele: () => Promise.all([import('./moles/looks'), import('./moles/Swatch')]).then(([l, s]) => of(l.LOOKS, s.Swatch)),
  culesul: () => Promise.all([import('./catch/looks'), import('./catch/Swatch')]).then(([l, s]) => of(l.LOOKS, s.Swatch)),
  livada: () => Promise.all([import('./match/looks'), import('./match/Swatch')]).then(([l, s]) => of(l.LOOKS, s.Swatch)),
  turnul: () => Promise.all([import('./stack/looks'), import('./stack/Swatch')]).then(([l, s]) => of(l.LOOKS, s.Swatch)),
  bulele: () => Promise.all([import('./bubbles/looks'), import('./bubbles/Swatch')]).then(([l, s]) => of(l.LOOKS, s.Swatch)),
  baia: () => Promise.all([import('./care/looks'), import('./care/Swatch')]).then(([l, s]) => of(l.LOOKS, s.Swatch)),
  camara: () => Promise.all([import('./tidy/looks'), import('./tidy/Swatch')]).then(([l, s]) => of(l.LOOKS, ({ id }) => inBox(s.SWATCH[id]))),
  catesunt: () => Promise.all([import('./howmany/looks'), import('./howmany/Swatch')]).then(([l, s]) => of(l.LOOKS, ({ id }) => inBox(s.SWATCH[id]))),
  bucatele: () => Promise.all([import('./pieces/looks'), import('./pieces/Swatch')]).then(([l, s]) => of(l.LOOKS, ({ id }) => inBox(s.SWATCH[id]))),
  trosc: () => Promise.all([import('./snap/looks'), import('./snap/Swatch')]).then(([l, s]) => of(l.LOOKS, ({ id }) => inBox(s.SWATCH[id]))),
  cuvintel: () => Promise.all([import('./words/looks'), import('./words/Swatch')]).then(([l, s]) => of(l.LOOKS, ({ id }) => inBox(s.SWATCH[id]))),
};

/** The games that have looks, by id. */
export const PRIZE_GAMES: readonly string[] = Object.keys(PRIZES);

/** A game's looks and their pictures, or nothing for a game without them (or with no connection: the page is whole without). */
export const loadPrizes = async (gameId: string): Promise<Prizes | undefined> => {
  try { return await PRIZES[gameId]?.(); } catch { return undefined; }
};
