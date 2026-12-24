import type { GameMeta } from '../registry';
import { SNAP_LEVEL_COUNT } from './count';

/**
 * Snap! before it is finished: its real addresses (`/joaca/trosc/nivel/u1-1`) in a build with the dev tools, and in no
 * list, no search and no released build. When the game is whole this becomes its entry in the registry.
 */
export const SNAP_PREVIEW: GameMeta = {
  id: 'trosc',
  slug: 'trosc',
  title: { ro: 'Trosc!', en: 'Snap!' },
  tagline: { ro: 'Îndoaie, trosc și împarte cu prietenii.', en: 'Bend, snap and share with friends.' },
  keywords: [],
  levelCount: SNAP_LEVEL_COUNT,
  facets: { ages: ['3-6', '7-10'], domains: ['logic'], modes: ['levels'] },
  landing: { scene: 'bucatele', host: { who: 'tup', pose: 'wave' }, tint: 'bg-green-50 dark:bg-night-800' },
  seoDescription: 'seo.piecesDescription',
  load: () => import('.').then((m) => m.snapModule),
};
