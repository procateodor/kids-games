import type { GroundId } from '../kit/ground';
import type { Look } from '../kit/panels';

/**
 * The meadow a child counts in (D-202): the flowering one is everyone's, the others open with the stars won on the
 * path and stay open. Nothing here is bought.
 */
export type LookId = GroundId;

export const LOOKS: ReadonlyArray<Look & { id: LookId }> = [
  { id: 'meadow', name: { ro: 'Poiana cu flori', en: 'The Flower Meadow' }, stars: 0 },
  { id: 'pond', name: { ro: 'Balta cu nuferi', en: 'The Lily Pond' }, stars: 24 },
  { id: 'autumn', name: { ro: 'Frunze de toamnă', en: 'Autumn Leaves' }, stars: 72 },
  { id: 'night', name: { ro: 'Noaptea cu licurici', en: 'The Firefly Night' }, stars: 132 },
];
