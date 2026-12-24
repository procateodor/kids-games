import type { LevelDef } from './types';

/**
 * The levels of the first stage: the first one, one of four letters and one as the third unit's will be. Each language
 * has its own letters and its own crossing (dev/weave.mts lays them); a word's place is its first letter's column and row.
 */
export const LEVELS: readonly LevelDef[] = [
  {
    id: 'u1-1', unit: 1, index: 1, title: { ro: 'Primul cuvânt', en: 'The First Word' },
    tip: { ro: 'Trage o linie prin litere, de la prima la ultima.', en: 'Draw a line through the letters, from the first to the last.' },
    board: {
      ro: { letters: 'cal', put: [['cal', 1, 1], ['lac', 3, 1, 1]] },
      en: { letters: 'top', put: [['top', 1, 1], ['pot', 3, 1, 1]] },
    },
    leaves: 12, misses: 4, more: 0, patience: 1.2, given: 1,
  },
  {
    id: 'u1-4', unit: 1, index: 4, title: { ro: 'Patru litere', en: 'Four Letters' },
    tip: { ro: 'Un cuvânt care nu e pe tablă sare în borcan.', en: 'A word that is not on the board hops into the jar.' },
    board: {
      ro: { letters: 'ceas', put: [['ceas', 1, 2], ['sac', 3, 1, 1], ['ace', 1, 1, 1]] },
      en: { letters: 'star', put: [['star', 1, 1], ['art', 3, 1, 1], ['rat', 1, 3]] },
    },
    leaves: 12, misses: 4, more: 1, patience: 8, given: 1,
  },
  {
    id: 'u3-1', unit: 3, index: 1, title: { ro: 'Castelul de cuvinte', en: 'The Planet of Words' },
    tip: { ro: 'Cuvintele se ajută: unde se întâlnesc, litera e aceeași.', en: 'Words help each other: where they meet, the letter is the same.' },
    board: {
      ro: { letters: 'castel', put: [['castel', 1, 3], ['ceas', 2, 1], ['stea', 5, 1, 1], ['cal', 1, 3, 1], ['sac', 3, 3, 1], ['lac', 1, 5]] },
      en: { letters: 'planet', put: [['planet', 1, 5], ['plate', 3, 3], ['plant', 3, 3, 1], ['ant', 6, 1, 1], ['pen', 1, 5, 1], ['net', 1, 7]] },
    },
    leaves: 10, misses: 5, more: 2, patience: 12, given: 0,
  },
];
export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
