import pedagogyJson from '@/content/levels/pedagogy.generated.json';
import type { LevelPedagogy } from './types';

/**
 * Each level's objective, new concept and prior knowledge (doc 05 §4.4). Apart from the level index because only the
 * details page and the progress page show them: importing this module from those lazy screens keeps about 8 kB gzip
 * out of the first bundle (D-102 budgets).
 */
const pedagogy = pedagogyJson as Record<string, LevelPedagogy>;
const EMPTY = { ro: '', en: '' };

export const pedagogyOf = (levelId: string): LevelPedagogy =>
  pedagogy[levelId] ?? { objective: EMPTY, newConcept: EMPTY, buildsOn: EMPTY };
