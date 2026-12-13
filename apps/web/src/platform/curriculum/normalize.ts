/**
 * The curriculum registry as Appendix A ships it (`content/curriculum/competencies.ro.json`, doc 19 §5.5), turned into
 * the shape the app and the content validator use. Pure and dependency-free, so the scripts can import it too.
 * Nothing here writes or rewords a competence: `text` is the official wording, verbatim; `unofficialEn` is the gloss.
 */
export interface RawSource { id: string; title: string; act: string; url?: string; host?: string; readOn?: string }
export interface RawCompetency {
  id: string; source: string; grade: string; code: string; text: string; unofficialEn: string; page: number;
  status: string; domain?: string; dimension?: string; note?: string; officialActivities?: string[];
}
export interface RawRegistry { schemaVersion: number; locale: string; notes: string[]; sources: RawSource[]; competencies: RawCompetency[] }

export interface Competency {
  id: string; source: string;
  /** Display code, as doc 04 prints it: „ET 2019 · A 2.2”, „MEM · CP · 2.1”, „MAT · III · 3.1”, „CLR · CP · 1.3”. */
  code: string;
  /** The app's grade ids this competence belongs to. */
  grades: string[];
  /** The official wording, verbatim from the source document (never translated, never edited). */
  text: string;
  page: number;
  /** Our own English gloss; shown only with the label „unofficial translation” (doc 19 §5.5). */
  glossEn: string;
}
export interface CurriculumSource { id: string; title: string; act: string }

/** Short source labels of the code chips (doc 04 §2–§3). */
const SOURCE_LABEL: Record<string, string> = { 'ro.et2019': 'ET 2019', 'ro.mem': 'MEM', 'ro.mat': 'MAT', 'ro.clr': 'CLR' };
/** Grade labels inside a code chip; early education has none. */
const GRADE_LABEL: Record<string, string> = {
  'clasa-pregatitoare': 'CP', 'clasa-1': 'I', 'clasa-2': 'II', 'clasa-3': 'III', 'clasa-4': 'IV',
};
/** The registry's `prescolar` covers both kindergarten groups the levels are tagged with. */
const GRADES: Record<string, string[]> = { prescolar: ['prescolar-3-5', 'prescolar-5-6'] };

export function displayCode(c: Pick<RawCompetency, 'source' | 'grade' | 'code'>): string {
  const src = SOURCE_LABEL[c.source] ?? c.source;
  const grade = GRADE_LABEL[c.grade];
  return grade ? `${src} · ${grade} · ${c.code}` : `${src} · ${c.code}`;
}

export function normalizeRegistry(raw: RawRegistry): { sources: CurriculumSource[]; competencies: Competency[] } {
  return {
    sources: raw.sources.map(({ id, title, act }) => ({ id, title, act })),
    competencies: raw.competencies.map((c) => ({
      id: c.id, source: c.source, code: displayCode(c), grades: GRADES[c.grade] ?? [c.grade],
      text: c.text, page: c.page, glossEn: c.unofficialEn,
    })),
  };
}
