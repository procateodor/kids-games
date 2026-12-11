import { useSearchParams } from 'react-router';
import type { AgeBand, GradeId, SubjectId } from '@/engine-kit/types';
import type { LibraryFilters } from '@/platform/catalog/types';

const list = <T extends string>(v: string | null) => (v ? (v.split(',').filter(Boolean) as T[]) : []);

/** Filter state lives in the query string, so a filtered library can be bookmarked and Back restores it (doc 04 §2). */
export function useLibraryFilters(): [LibraryFilters, (f: LibraryFilters) => void] {
  const [params, setParams] = useSearchParams();
  const filters: LibraryFilters = {
    ages: list<AgeBand>(params.get('varsta')),
    grades: list<GradeId>(params.get('clasa')),
    subjects: list<SubjectId>(params.get('domeniu')),
    competency: params.get('competenta'),
  };
  const set = (f: LibraryFilters) => {
    const next = new URLSearchParams();
    if (f.ages.length) next.set('varsta', f.ages.join(','));
    if (f.grades.length) next.set('clasa', f.grades.join(','));
    if (f.subjects.length) next.set('domeniu', f.subjects.join(','));
    if (f.competency) next.set('competenta', f.competency);
    setParams(next, { replace: true });
  };
  return [filters, set];
}
