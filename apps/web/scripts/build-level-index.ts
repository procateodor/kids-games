// Writes src/content/levels/index.generated.json: the metadata the shell needs without loading level bodies (doc 05 §4.4).
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const LEVELS = join(import.meta.dirname, '../src/content/levels');
const PLUS = join(import.meta.dirname, '../../../content/levels');

import type { LevelIndexEntry } from '../src/platform/catalog/types';
export type { LevelIndexEntry };


/** The index lists every level, free or plus, so the library can show what exists (doc 05 §4.4). */
export function buildIndex(): LevelIndexEntry[] {
  const source = existsSync(PLUS) ? PLUS : LEVELS;
  const out: LevelIndexEntry[] = [];
  for (const game of readdirSync(source).sort()) {
    const dir = join(source, game);
    for (const f of readdirSync(dir).filter((f) => /^[a-z]+-\d{2}\.json$/.test(f)).sort()) {
      const l = JSON.parse(readFileSync(join(dir, f), 'utf8'));
      out.push({
        id: l.id, gameId: l.gameId, engine: l.engine, order: l.order, access: l.access, title: l.title,
        ageBand: l.ageBand, grades: l.grades, subject: l.subject, competencies: l.competencies,
        difficulty: l.difficulty, pedagogy: l.pedagogy, sticker: l.success.sticker,
      });
    }
  }
  return out;
}

export function indexText(): string {
  return JSON.stringify(buildIndex(), null, 1) + '\n';
}

if (import.meta.url === `file://${process.argv[1]}`) {
  mkdirSync(LEVELS, { recursive: true });
  const text = indexText();
  writeFileSync(join(LEVELS, 'index.generated.json'), text);
  console.log(`build:index: ${JSON.parse(text).length} level(s) indexed`);
}
