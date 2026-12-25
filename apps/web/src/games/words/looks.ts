import type { Look } from '../kit/panels';
import type { Material } from './render/palette';

/**
 * What the letters are written on (D-216): at first each place's own (river stones, shells, apples…); the others open
 * with the stars won on the path and stay open. Nothing here is bought.
 */
export type LookId = 'place' | 'cookie' | 'button' | 'moon';

export const LOOKS: ReadonlyArray<Look & { id: LookId }> = [
  { id: 'place', name: { ro: 'Pietrele locului', en: 'The Stones of the Place' }, stars: 0 },
  { id: 'cookie', name: { ro: 'Biscuiți', en: 'Cookies' }, stars: 24 },
  { id: 'button', name: { ro: 'Nasturi', en: 'Buttons' }, stars: 72 },
  { id: 'moon', name: { ro: 'Luni', en: 'Moons' }, stars: 132 },
];
/** The look as the picture knows it (null: what the place has). */
export const materialOf = (id: LookId): Material | null => (id === 'place' ? null : id);
