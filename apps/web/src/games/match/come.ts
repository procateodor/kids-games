import type * as Later from './later';

/**
 * What the helpers are drawn with, asked for as the game's own file comes: it is there long before the first helper is
 * (a start card stands in between), and the game's file stays small. Until then a helper is its fruit on a golden star
 * (renderer.ts); should it not come, it is asked for again in a while.
 */
export let later: typeof Later | null = null;
export const laterComes = new Promise<typeof Later>((ok) => {
  const ask = (): void => { void import('./later').then((m) => { later = m; ok(m); }, () => { setTimeout(ask, 10_000); }); };
  ask();
});
