import registry from '@/content/curriculum/competencies.ro.json';
import type { GradeId } from '@/engine-kit/types';

export interface Competency {
  id: string; source: string; code: string; grades: GradeId[];
  /** The official wording, verbatim; null until copied from the source document (DECISIONS.md D-002). */
  text: string | null; page: number | null; glossEn: string | null;
}
export interface CurriculumSource { id: string; title: string; act: string | null }

const competencies = registry.competencies as unknown as Competency[];
const byId = new Map(competencies.map((c) => [c.id, c]));
export const sources: CurriculumSource[] = Object.entries(registry.sources).map(([id, s]) => ({ id, title: s.title, act: s.act }));

export const getCompetency = (id: string): Competency | undefined => byId.get(id);
export const allCompetencies = (): Competency[] => competencies;
export function listBySource(): Array<{ source: CurriculumSource; items: Competency[] }> {
  return sources.map((source) => ({ source, items: competencies.filter((c) => c.source === source.id) }));
}
