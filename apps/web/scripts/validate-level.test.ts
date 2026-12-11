import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadEngines, validateLevel, type LevelContext } from './validate-level';
import { normalizeRegistry, type RawRegistry } from '../src/platform/curriculum/normalize';

/**
 * doc 14 §2, „Level files”: every real level passes, and ten deliberately broken fixtures fail, each with the
 * expected error path. Each fixture is a real level with one thing broken, so the expected error is the only one.
 */
const ROOT = join(import.meta.dirname, '..');
const CONTENT = join(ROOT, 'src/content');
const level = (game: string, id: string) => JSON.parse(readFileSync(join(ROOT, '../../content/levels', game, `${id}.json`), 'utf8'));
let ctx: LevelContext;
beforeAll(async () => {
  const lines = {
    ro: JSON.parse(readFileSync(join(CONTENT, 'voice/lines.ro.json'), 'utf8')).lines,
    en: JSON.parse(readFileSync(join(CONTENT, 'voice/lines.en.json'), 'utf8')).lines,
  };
  const registry = normalizeRegistry(JSON.parse(readFileSync(join(CONTENT, 'curriculum/competencies.ro.json'), 'utf8')) as RawRegistry);
  ctx = { lines, competence: new Map(registry.competencies.map((c) => [c.id, c])), engines: await loadEngines(ROOT) };
});

type Fixture = [name: string, base: [string, string], breakIt: (l: Record<string, any>) => void, expected: string]; // eslint-disable-line @typescript-eslint/no-explicit-any
const NAV: [string, string] = ['drumul-lui-tup', 'nav-01'];
const BAL: [string, string] = ['balanta-lui-martinel', 'bal-01'];
const FIXTURES: Fixture[] = [
  ['envelope: an English title is missing', NAV, (l) => { delete l.title.en; }, 'nav-01.json: title.en: '],
  ['envelope: the id does not match the file name', NAV, (l) => { l.id = 'nav-99'; }, 'nav-01.json: id nav-99 does not match the file name'],
  ['curriculum: an unknown competence', NAV, (l) => { l.competencies[0].ref = 'ro.et2019.Z.9.9'; }, 'nav-01: unknown competence ro.et2019.Z.9.9'],
  ['curriculum: a direct link to a grade the level is not tagged for', BAL, (l) => { l.competencies = [{ ref: 'ro.mem.cp.1.4', alignment: 'direct' }]; }, 'bal-01: direct link ro.mem.cp.1.4 to a grade the level is not tagged for'],
  ['voice: the caption differs from the script', NAV, (l) => { l.instruction.text.ro = 'Alt text.'; }, 'nav-01: caption of nav-01.intro (ro) differs from the script'],
  ['text: a cedilla letter', NAV, (l) => { l.pedagogy.buildsOn.ro = 'şi'; }, 'nav-01: cedilla letter'],
  ['sticker: an unknown motif', NAV, (l) => { l.success.sticker = 'apple/sun'; }, 'nav-01: unknown sticker apple/sun'],
  ['config: an unknown control mode', NAV, (l) => { l.config.control.mode = 'mixed'; }, 'nav-01: config.control.mode: '],
  ['engine lint: two starts', NAV, (l) => { l.config.map = ['SSG']; }, 'nav-01: not exactly one S'],
  ['solvability: the carrot is walled off', NAV, (l) => { l.config.map = ['S#G']; }, 'nav-01: not solvable'],
  ['anchors: a hint points at something the engine does not draw', BAL, (l) => { l.hints[0].highlight = 'basket'; }, 'bal-01: anchor basket is not one the engine provides'],
  ['verified: the facts are out of date', BAL, (l) => { l.verified = { ...l.verified, solutions: 99 }; }, 'bal-01: verified block out of date'],
];

describe('content validator (doc 05 §9, doc 14 §2)', () => {
  it('passes every real level', () => {
    for (const [g, n] of [['drumul-lui-tup', 'nav'], ['balanta-lui-martinel', 'bal']] as const) {
      for (let i = 1; i <= 15; i++) {
        const id = `${n}-${String(i).padStart(2, '0')}`;
        expect([id, validateLevel(level(g, id), `${id}.json`, ctx).errors]).toEqual([id, []]);
      }
    }
  });
  it.each(FIXTURES)('fails on %s', (_name, [game, id], breakIt, expected) => {
    const raw = level(game, id);
    breakIt(raw);
    const { errors } = validateLevel(raw, `${id}.json`, ctx);
    expect(errors.some((e) => e.startsWith(expected)), errors.join('\n')).toBe(true);
  });
});
