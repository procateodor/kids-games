import type { GameMeta } from '../registry';
import { WORDS_LEVEL_COUNT } from './count';

/**
 * The words game before it is finished: its real addresses (`/joaca/cuvintel/nivel/u1-1`) in a build with the dev tools,
 * and in no list, no search and no released build. When the game is whole this becomes its entry in the registry.
 */
export const WORDS_PREVIEW: GameMeta = {
  id: 'cuvintel',
  slug: 'cuvintel',
  title: { ro: 'Cuvințel', en: 'Pebble Words' },
  tagline: { ro: 'Trage o linie prin litere și cuvântul sare la locul lui.', en: 'Draw a line through the letters and the word hops into place.' },
  keywords: [],
  levelCount: WORDS_LEVEL_COUNT,
  facets: { ages: ['3-6', '7-10'], domains: ['reading'], modes: ['levels', 'endless'] },
  landing: { scene: 'bucatele', host: { who: 'tup', pose: 'wave' }, tint: 'bg-green-50 dark:bg-night-800' },
  seoDescription: 'seo.piecesDescription',
  load: () => import('.').then((m) => m.wordsModule),
};
