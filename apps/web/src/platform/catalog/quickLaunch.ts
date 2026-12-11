import type { ProgressState } from '@/platform/progress/types';
import { suggestedNext } from '@/platform/progress/report';
import { isCompleted } from '@/platform/progress/report';
import type { LevelIndexEntry, LibraryFilters } from './types';
import { levelMatches } from './catalog';

/** The level the card's „Pornește” opens, given the library's filters (doc 04 §B). */
export function quickLaunchTarget(state: ProgressState, index: LevelIndexEntry[], gameId: string, f: LibraryFilters): string {
  const onlyAges = f.grades.length === 0 && f.subjects.length === 0 && f.competency === null;
  const onlyGrades = f.ages.length === 0 && f.subjects.length === 0 && f.competency === null;
  if (onlyAges && f.ages.length === 0) return suggestedNext(state, index, gameId);                       // 1
  if (onlyAges && f.ages.length === 1) return suggestedNext(state, index, gameId, { ageBand: f.ages[0] }); // 2
  const played = state.history.some((r) => r.gameId === gameId);
  if (onlyGrades && f.grades.length === 1 && !played) return suggestedNext(state, index, gameId, { grade: f.grades[0] }); // 3
  const matching = index.filter((l) => l.gameId === gameId && levelMatches(l, f)).sort((a, b) => a.order - b.order); // 4
  if (matching.length === 0) return suggestedNext(state, index, gameId);
  return (matching.find((l) => !isCompleted(state, l.id)) ?? matching[matching.length - 1]!).id;
}
