import type { Look } from '../kit/panels';

/** The cloths a child can lay on the tables: the checked one is everyone's (each place then has its own), the others open with the stars won in the levels and stay open. Nothing here is bought. */
export type LookId = 'check' | 'flowers' | 'tray' | 'suns';

export const LOOKS: ReadonlyArray<Look & { id: LookId }> = [
  { id: 'check', name: { ro: 'Fața de masă în carouri', en: 'The Checked Cloth' }, stars: 0 },
  { id: 'flowers', name: { ro: 'Fața de masă cu maci', en: 'The Poppy Cloth' }, stars: 24 },
  { id: 'tray', name: { ro: 'Tava de lemn', en: 'The Wooden Tray' }, stars: 72 },
  { id: 'suns', name: { ro: 'Fața de masă aurie', en: 'The Golden Cloth' }, stars: 132 },
];
