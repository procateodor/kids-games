import type { Look } from '../kit/panels';

/**
 * The rocket's paint jobs (D-200): the sunny one is everyone's, the others open with the stars won in the journey and
 * stay open. Nothing here is bought, and a paint changes nothing but the colours.
 */
export type PaintId = 'sun' | 'meadow' | 'sea' | 'berry' | 'night' | 'rainbow';

export const LOOKS: ReadonlyArray<Look & { id: PaintId }> = [
  { id: 'sun', name: { ro: 'Soare', en: 'Sunny' }, stars: 0 },
  { id: 'meadow', name: { ro: 'Poiană', en: 'Meadow' }, stars: 24, prize: { ro: 'culoarea Poiană', en: 'the meadow paint' } },
  { id: 'sea', name: { ro: 'Mare', en: 'Sea' }, stars: 72, prize: { ro: 'culoarea Mare', en: 'the sea paint' } },
  { id: 'berry', name: { ro: 'Zmeură', en: 'Raspberry' }, stars: 132, prize: { ro: 'culoarea Zmeură', en: 'the raspberry paint' } },
  { id: 'night', name: { ro: 'Noapte', en: 'Night' }, stars: 200, prize: { ro: 'culoarea Noapte', en: 'the night paint' } },
  { id: 'rainbow', name: { ro: 'Curcubeu', en: 'Rainbow' }, stars: 264, prize: { ro: 'culoarea Curcubeu', en: 'the rainbow paint' } },
];
