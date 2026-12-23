import type { Look } from '../kit/panels';

/**
 * The table a child builds on (D-203): the paper one is everyone's, the others open with the stars won on the path
 * and stay open. Nothing here is bought.
 */
export type LookId = 'paper' | 'meadow' | 'sea' | 'night';

export const LOOKS: ReadonlyArray<Look & { id: LookId }> = [
  { id: 'paper', name: { ro: 'Hârtia cu buline', en: 'The Dotted Paper' }, stars: 0 },
  { id: 'meadow', name: { ro: 'Iarba poienii', en: 'The Meadow Grass' }, stars: 24 },
  { id: 'sea', name: { ro: 'Valurile mării', en: 'The Sea Waves' }, stars: 72 },
  { id: 'night', name: { ro: 'Cerul cu stele', en: 'The Starry Sky' }, stars: 132 },
];
