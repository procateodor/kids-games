import raw from '@/content/curriculum/competencies.ro.json';
import { normalizeRegistry, type Competency, type CurriculumSource, type RawRegistry } from './normalize';

export type { Competency, CurriculumSource };

/** Typed access to the curriculum registry of Appendix A (doc 05 §12, doc 19 §5.5); the texts are verbatim. */
const registry = normalizeRegistry(raw as RawRegistry);
const byId = new Map(registry.competencies.map((c) => [c.id, c]));
export const sources: CurriculumSource[] = registry.sources;

export const getCompetency = (id: string): Competency | undefined => byId.get(id);
export const allCompetencies = (): Competency[] => registry.competencies;
export function listBySource(): Array<{ source: CurriculumSource; items: Competency[] }> {
  return sources.map((source) => ({ source, items: registry.competencies.filter((c) => c.source === source.id) }));
}
