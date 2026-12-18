import { z } from 'zod';
import type { AgeBand, GradeId, LocalizedText, SubjectId } from '@/engine-kit/types';
import indexJson from '@/content/levels/index.generated.json';
import type { LevelIndexEntry, LibraryFilters } from './types';

const localized = z.object({ ro: z.string().min(1), en: z.string().min(1) }).strict();
const ageBand = z.enum(['3-6', '7-10']);
const subject = z.enum(['orientare-spatiala', 'numeratie', 'adunare-egalitate', 'siruri-numerice', 'limba-romana', 'modele-secvente']);

export const gameSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  engine: z.string().regex(/^[a-z][a-z0-9-]*$/),
  order: z.number().int().min(1),
  title: localized,
  tagline: localized,
  description: localized,
  /** The game page's search title and description (≤ 160 characters), written whole; without it the description is clipped. */
  seo: z.object({ title: localized, description: localized }).strict().optional(),
  mascot: z.string(),
  cover: z.object({ background: z.string().startsWith('--'), accent: z.string().startsWith('--') }).strict(),
  levelPrefix: z.string(),
  subjects: z.array(subject).min(1),
  bands: z.array(z.object({ ageBand, label: localized, fromOrder: z.number().int().min(1) }).strict()).min(1),
  classroomIdeas: z.array(localized),
}).strict();

export interface GameDefinition {
  id: string; engine: string; order: number;
  title: LocalizedText; tagline: LocalizedText; description: LocalizedText;
  seo?: { title: LocalizedText; description: LocalizedText };
  mascot: string; cover: { background: string; accent: string }; levelPrefix: string;
  subjects: SubjectId[]; bands: Array<{ ageBand: AgeBand; label: LocalizedText; fromOrder: number }>;
  classroomIdeas: LocalizedText[];
}

const files = import.meta.glob<{ default: unknown }>('/src/content/games/*.json', { eager: true });
export const games: GameDefinition[] = Object.values(files)
  .map((m) => gameSchema.parse(m.default) as GameDefinition)
  .sort((a, b) => a.order - b.order);

/**
 * The level index. Its titles are apart (titles.generated.json, D-121): the landing needs none, so they load with the
 * screens behind it (router.tsx, the command palette) through `loadLevelTitles()`, which fills `title` on every entry.
 * A screen that shows titles is only reached after that has resolved.
 */
export const levelIndex: LevelIndexEntry[] = (indexJson as Array<Omit<LevelIndexEntry, 'title'>>).map((l) => ({ ...l, title: { ro: '', en: '' } }));
let titles: Promise<void> | null = null;
export function loadLevelTitles(): Promise<void> {
  titles ??= import('@/content/levels/titles.generated.json').then((m) => {
    const all = (m.default ?? m) as Record<string, { ro: string; en: string }>;
    for (const l of levelIndex) if (all[l.id]) l.title = all[l.id]!;
  });
  return titles;
}

export const getGame = (id: string): GameDefinition | undefined => games.find((g) => g.id === id);
export const getLevel = (id: string): LevelIndexEntry | undefined => levelIndex.find((l) => l.id === id);
export const levelsOf = (gameId: string): LevelIndexEntry[] =>
  levelIndex.filter((l) => l.gameId === gameId).sort((a, b) => a.order - b.order);

/** A band runs from `fromOrder` to the level before the next band's `fromOrder`, or to the last level. */
export function bandOf(game: GameDefinition, order: number): number {
  let band = 0;
  game.bands.forEach((b, i) => { if (order >= b.fromOrder) band = i; });
  return band;
}
export const levelsOfBand = (game: GameDefinition, band: number): LevelIndexEntry[] =>
  levelsOf(game.id).filter((l) => bandOf(game, l.order) === band);

export const levelMatches = (l: LevelIndexEntry, f: LibraryFilters): boolean =>
  (f.ages.length === 0 || f.ages.includes(l.ageBand)) &&
  (f.grades.length === 0 || l.grades.some((g) => f.grades.includes(g))) &&
  (f.subjects.length === 0 || f.subjects.includes(l.subject)) &&
  (f.competency === null || l.competencies.some((c) => c.ref === f.competency));

export const hasActiveFilter = (f: LibraryFilters) =>
  f.ages.length > 0 || f.grades.length > 0 || f.subjects.length > 0 || f.competency !== null;

/** OR inside a group, AND across groups, per level: a game is shown when one of its levels matches every group. */
export function filterGames(f: LibraryFilters): GameDefinition[] {
  return games.filter((g) => levelsOf(g.id).some((l) => levelMatches(l, f)));
}
export const matchingLevels = (gameId: string, f: LibraryFilters) => levelsOf(gameId).filter((l) => levelMatches(l, f));

const GRADE_ORDER: GradeId[] = ['prescolar-3-5', 'prescolar-5-6', 'clasa-pregatitoare', 'clasa-1', 'clasa-2', 'clasa-3', 'clasa-4'];
/** Grades that at least one level is tagged with: no empty chip (doc 05 §12). */
export function availableGrades(index: LevelIndexEntry[] = levelIndex): GradeId[] {
  const used = new Set(index.flatMap((l) => l.grades));
  return GRADE_ORDER.filter((g) => used.has(g));
}
const SUBJECT_ORDER: SubjectId[] = ['orientare-spatiala', 'numeratie', 'adunare-egalitate', 'siruri-numerice', 'limba-romana', 'modele-secvente'];
export function availableSubjects(index: LevelIndexEntry[] = levelIndex): SubjectId[] {
  const used = new Set(index.map((l) => l.subject));
  return SUBJECT_ORDER.filter((s) => used.has(s));
}
