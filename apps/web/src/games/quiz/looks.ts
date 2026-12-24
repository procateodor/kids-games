import type { Look } from '../kit/panels';

/**
 * The look of the quiz's cards (D-196): paper is everyone's, the others open with the stars won on the path (288 in
 * all) and stay open. Nothing here is bought, and a look changes nothing but the picture.
 */
export type LookId = 'paper' | 'chalk' | 'sky' | 'gold';

export const LOOKS: ReadonlyArray<Look & { id: LookId }> = [
  { id: 'paper', name: { ro: 'Hârtie', en: 'Paper' }, stars: 0 },
  { id: 'chalk', name: { ro: 'Tablă de școală', en: 'Chalkboard' }, stars: 24, prize: { ro: 'cartonașele „Tablă de școală”', en: 'the chalkboard cards' } },
  { id: 'sky', name: { ro: 'Cer senin', en: 'Clear Sky' }, stars: 72, prize: { ro: 'cartonașele „Cer senin”', en: 'the clear sky cards' } },
  { id: 'gold', name: { ro: 'Stele de aur', en: 'Gold Stars' }, stars: 132, prize: { ro: 'cartonașele „Stele de aur”', en: 'the gold star cards' } },
];
