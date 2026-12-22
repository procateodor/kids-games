import type { Look } from '../kit/panels';

/**
 * The baskets a child can catch with (D-185): the wicker one is everyone's, the others open with the stars won in the
 * adventure and stay open. Nothing here is bought.
 */
export type LookId = 'wicker' | 'bucket' | 'flowers' | 'gold';

export const LOOKS: ReadonlyArray<Look & { id: LookId }> = [
  { id: 'wicker', name: { ro: 'Coșul de nuiele', en: 'The Wicker Basket' }, stars: 0 },
  { id: 'bucket', name: { ro: 'Găleata albastră', en: 'The Blue Bucket' }, stars: 12 },
  { id: 'flowers', name: { ro: 'Coșul cu flori', en: 'The Flowered Basket' }, stars: 30 },
  { id: 'gold', name: { ro: 'Coșul de aur', en: 'The Golden Basket' }, stars: 54 },
];
