import type { Look } from '../kit/panels';

/**
 * The wood the tower is built of (D-190): pine is everyone's, the others open with the stars won in the adventure and
 * stay open. Nothing here is bought.
 */
export type LookId = 'pine' | 'paint' | 'birch' | 'gold';

export const LOOKS: ReadonlyArray<Look & { id: LookId }> = [
  { id: 'pine', name: { ro: 'Brad', en: 'Pine' }, stars: 0 },
  { id: 'paint', name: { ro: 'Vopsite', en: 'Painted' }, stars: 12 },
  { id: 'birch', name: { ro: 'Mesteacăn', en: 'Birch' }, stars: 30 },
  { id: 'gold', name: { ro: 'Aurii', en: 'Golden' }, stars: 54 },
];
