import type { Look } from '../kit/panels';

/**
 * The paddles a child can play with (D-184): the plank is everyone's, the others open with the stars won in the
 * adventure and stay open. Nothing here is bought.
 */
export type LookId = 'plank' | 'leaf' | 'cloud' | 'rainbow';

export const LOOKS: ReadonlyArray<Look & { id: LookId }> = [
  { id: 'plank', name: { ro: 'Scândura', en: 'The Plank' }, stars: 0 },
  { id: 'leaf', name: { ro: 'Frunza', en: 'The Leaf' }, stars: 12 },
  { id: 'cloud', name: { ro: 'Norul', en: 'The Cloud' }, stars: 30 },
  { id: 'rainbow', name: { ro: 'Curcubeul', en: 'The Rainbow' }, stars: 54 },
];
