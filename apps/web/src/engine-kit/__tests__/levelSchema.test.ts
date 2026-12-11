import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { levelEnvelope } from '../level-schema';

const root = join(import.meta.dirname, '../../../../../content/levels');
const files = readdirSync(root).flatMap((g) => readdirSync(join(root, g)).filter((f) => f.endsWith('.json')).map((f) => join(root, g, f)));
const good = () => JSON.parse(readFileSync(files[0]!, 'utf8'));

describe('level envelope schema (doc 05 §4.1)', () => {
  it.each(files.map((f) => [f.split('/').slice(-1)[0], f]))('%s passes', (_n, f) => {
    expect(levelEnvelope.safeParse(JSON.parse(readFileSync(f as string, 'utf8'))).success).toBe(true);
  });
  const broken: Array<[string, (l: Record<string, unknown>) => void, string]> = [
    ['unknown top-level key', (l) => { l.extra = 1; }, ''],
    ['bad id', (l) => { l.id = 'Nav7'; }, 'id'],
    ['missing English title', (l) => { l.title = { ro: 'x' }; }, 'title.en'],
    ['empty Romanian instruction', (l) => { (l.instruction as { text: { ro: string } }).text.ro = ''; }, 'instruction.text.ro'],
    ['unknown grade', (l) => { l.grades = ['clasa-9']; }, 'grades.0'],
    ['no competency', (l) => { l.competencies = []; }, 'competencies'],
    ['difficulty 6', (l) => { l.difficulty = 6; }, 'difficulty'],
    ['four hints', (l) => { const h = (l.hints as unknown[])[0]; l.hints = [h, h, h, h]; }, 'hints'],
    ['idle hint under 3 s', (l) => { (l.hints as Array<{ trigger: unknown }>)[0]!.trigger = { idleMs: 1000 }; }, 'hints.0.trigger.idleMs'],
    ['bad sticker id', (l) => { (l.success as { sticker: string }).sticker = 'Carrot'; }, 'success.sticker'],
    ['bad access', (l) => { l.access = 'paid'; }, 'access'],
  ];
  it.each(broken)('%s fails with a readable path', (_name, mutate, path) => {
    const l = good();
    mutate(l);
    const r = levelEnvelope.safeParse(l);
    expect(r.success).toBe(false);
    if (path) expect(r.error!.issues.map((i) => i.path.join('.'))).toContain(path);
  });
});
