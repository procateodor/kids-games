// Writes src/content/levels/index.generated.json: the metadata the shell needs without loading level bodies (doc 05 §4.4),
// and pedagogy.generated.json beside it: each level's objective, new concept and prior knowledge, which only the details
// and progress pages show, so they stay out of the first bundle (D-102 budgets).
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const LEVELS = join(import.meta.dirname, '../src/content/levels');
const PLUS = join(import.meta.dirname, '../../../content/levels');

import type { LevelIndexEntry, LevelPedagogy } from '../src/platform/catalog/types';
export type { LevelIndexEntry };


/** The index lists every level, free or plus, so the library can show what exists (doc 05 §4.4). */
function levelFiles(): Array<Record<string, any>> {  // eslint-disable-line @typescript-eslint/no-explicit-any
  const source = existsSync(PLUS) ? PLUS : LEVELS;
  const out: Array<Record<string, any>> = [];  // eslint-disable-line @typescript-eslint/no-explicit-any
  for (const game of readdirSync(source).sort()) {    // every game folder: games are discovered, not listed
    const dir = join(source, game);
    if (!statSync(dir).isDirectory()) continue;
    for (const f of readdirSync(dir).filter((f) => /^[a-z]+-\d{2}\.json$/.test(f)).sort()) {
      out.push(JSON.parse(readFileSync(join(dir, f), 'utf8')));
    }
  }
  return out;
}

export function buildIndex(): Array<Omit<LevelIndexEntry, 'title'>> {
  return levelFiles().map((l) => ({
    id: l.id, gameId: l.gameId, engine: l.engine, order: l.order, access: l.access,
    ageBand: l.ageBand, grades: l.grades, subject: l.subject, competencies: l.competencies,
    difficulty: l.difficulty, sticker: l.success.sticker,
  }));
}

/** The levels' titles (D-121): apart from the index, loaded with the screens behind the landing (catalog.ts). */
export function buildTitles(): Record<string, { ro: string; en: string }> {
  return Object.fromEntries(levelFiles().map((l) => [l.id, l.title]));
}

export function buildPedagogy(): Record<string, LevelPedagogy> {
  return Object.fromEntries(levelFiles().map((l) => [l.id, l.pedagogy]));
}

export function indexText(): string {
  return JSON.stringify(buildIndex(), null, 1) + '\n';
}
export function titlesText(): string {
  return JSON.stringify(buildTitles(), null, 1) + '\n';
}
export function pedagogyText(): string {
  return JSON.stringify(buildPedagogy(), null, 1) + '\n';
}

if (import.meta.url === `file://${process.argv[1]}`) {
  mkdirSync(LEVELS, { recursive: true });
  const text = indexText();
  writeFileSync(join(LEVELS, 'index.generated.json'), text);
  writeFileSync(join(LEVELS, 'pedagogy.generated.json'), pedagogyText());
  writeFileSync(join(LEVELS, 'titles.generated.json'), titlesText());
  console.log(`build:index: ${JSON.parse(text).length} level(s) indexed`);
}
