import type { Look } from '../kit/panels';

/**
 * What Oac sits on (D-187): the lily pad is everyone's, the others open with the stars won in the adventure and stay
 * open. Nothing here is bought.
 */
export type LookId = 'pad' | 'flower' | 'shell' | 'gold';

export const LOOKS: ReadonlyArray<Look & { id: LookId }> = [
  { id: 'pad', name: { ro: 'Frunza de nufăr', en: 'The Lily Pad' }, stars: 0 },
  { id: 'flower', name: { ro: 'Frunza cu floare', en: 'The Flowered Pad' }, stars: 12 },
  { id: 'shell', name: { ro: 'Scoica', en: 'The Shell' }, stars: 30 },
  { id: 'gold', name: { ro: 'Frunza de aur', en: 'The Golden Pad' }, stars: 54 },
];
