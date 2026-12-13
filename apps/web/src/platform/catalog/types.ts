import type { AgeBand, CompetencyRef, Difficulty, GradeId, LevelAccess, LocalizedText, SubjectId } from '@/engine-kit/types';

/** One row of `src/content/levels/index.generated.json` (doc 05 §4.4). The pedagogy is apart (`pedagogy.ts`). */
export interface LevelIndexEntry {
  id: string; gameId: string; engine: string; order: number; access: LevelAccess;
  title: LocalizedText; ageBand: AgeBand; grades: GradeId[]; subject: SubjectId;
  competencies: CompetencyRef[]; difficulty: Difficulty;
  sticker: string;
}

/** A level's teaching notes: `src/content/levels/pedagogy.generated.json`, keyed by level id. */
export interface LevelPedagogy { objective: LocalizedText; newConcept: LocalizedText; buildsOn: LocalizedText }

export interface LibraryFilters { ages: AgeBand[]; grades: GradeId[]; subjects: SubjectId[]; competency: string | null }
export const NO_FILTERS: LibraryFilters = { ages: [], grades: [], subjects: [], competency: null };
