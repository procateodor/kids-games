// Content validator (doc 05 §9). Phase 1 form: every content JSON parses, the two voice files have the same
// ids, the curriculum registry parses, the index is current. Grows with Phases 4–6.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { indexText } from './build-level-index';

const CONTENT = join(import.meta.dirname, '../src/content');
const errors: string[] = [];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.json') ? [p] : [];
  });
}
const parsed = new Map<string, unknown>();
for (const file of walk(CONTENT)) {
  try { parsed.set(file, JSON.parse(readFileSync(file, 'utf8'))); }
  catch (e) { errors.push(`${file}: ${(e as Error).message}`); }
}

const voice = (lang: string) => parsed.get(join(CONTENT, `voice/lines.${lang}.json`)) as { lines: Record<string, string> } | undefined;
const ro = voice('ro');
const en = voice('en');
if (!ro || !en) errors.push('voice: lines.ro.json or lines.en.json missing');
else {
  const a = Object.keys(ro.lines).sort().join();
  const b = Object.keys(en.lines).sort().join();
  if (a !== b) errors.push('voice: ro and en id sets differ');
}
if (!parsed.get(join(CONTENT, 'curriculum/competencies.ro.json'))) errors.push('curriculum: registry missing');

const levels = [...parsed.keys()].filter((p) => /levels\/[^/]+\/[a-z]+-\d{2}\.json$/.test(p));
const indexPath = join(CONTENT, 'levels/index.generated.json');
try {
  if (readFileSync(indexPath, 'utf8') !== indexText()) errors.push('levels/index.generated.json is out of date: run npm run build:index');
} catch { errors.push('levels/index.generated.json missing: run npm run build:index'); }

if (errors.length) {
  errors.forEach((e) => console.error(e));
  process.exit(1);
}
console.log(`validate:content: ${levels.length} level(s), ${Object.keys(ro!.lines).length} voice lines per language, ok`);
