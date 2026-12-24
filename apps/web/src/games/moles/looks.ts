import type { Look } from '../kit/panels';

/**
 * What the moles wear (D-186): nothing at first; a straw hat, a crown of flowers and sunglasses open with the stars
 * won in the adventure and stay open. Nothing here is bought.
 */
export type LookId = 'plain' | 'hat' | 'crown' | 'shades';

export const LOOKS: ReadonlyArray<Look & { id: LookId }> = [
  { id: 'plain', name: { ro: 'Cum sunt ele', en: 'Just as They Are' }, stars: 0 },
  { id: 'hat', name: { ro: 'Pălărie de paie', en: 'Straw Hat' }, stars: 12, prize: { ro: 'pălăria de paie', en: 'the straw hat' } },
  { id: 'crown', name: { ro: 'Coroniță de flori', en: 'Flower Crown' }, stars: 30, prize: { ro: 'coronița de flori', en: 'the flower crown' } },
  { id: 'shades', name: { ro: 'Ochelari de soare', en: 'Sunglasses' }, stars: 54, prize: { ro: 'ochelarii de soare', en: 'the sunglasses' } },
];
