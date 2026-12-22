import type { Look } from '../kit/panels';

/**
 * What the harvest is laid out in (D-188): the wooden crate is everyone's, the others open with the stars won in the
 * adventure and stay open. Nothing here is bought.
 */
export type LookId = 'crate' | 'cloth' | 'tray' | 'gold';

export const LOOKS: ReadonlyArray<Look & { id: LookId }> = [
  { id: 'crate', name: { ro: 'Lada de lemn', en: 'The Wooden Crate' }, stars: 0 },
  { id: 'cloth', name: { ro: 'Pătura de picnic', en: 'The Picnic Cloth' }, stars: 12 },
  { id: 'tray', name: { ro: 'Tava albastră', en: 'The Blue Tray' }, stars: 30 },
  { id: 'gold', name: { ro: 'Tava de aur', en: 'The Golden Tray' }, stars: 54 },
];
