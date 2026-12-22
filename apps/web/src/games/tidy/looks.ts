import type { Look } from '../kit/panels';

/**
 * The containers a child can tidy into (D-192): the glass jars are everyone's, the others open with the stars won on
 * the path and stay open. Nothing here is bought.
 */
export type LookId = 'jars' | 'baskets' | 'crates' | 'pots';

export const LOOKS: ReadonlyArray<Look & { id: LookId }> = [
  { id: 'jars', name: { ro: 'Borcane de sticlă', en: 'Glass Jars' }, stars: 0 },
  { id: 'baskets', name: { ro: 'Coșuri de răchită', en: 'Wicker Baskets' }, stars: 24 },
  { id: 'crates', name: { ro: 'Lădițe pictate', en: 'Painted Crates' }, stars: 72 },
  { id: 'pots', name: { ro: 'Oale aurii', en: 'Golden Pots' }, stars: 132 },
];
