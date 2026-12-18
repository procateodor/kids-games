import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadEngines, loadStickerSets, validateLevel, type LevelContext } from './validate-level';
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
  const raw = JSON.parse(readFileSync(join(CONTENT, 'curriculum/competencies.ro.json'), 'utf8')) as RawRegistry;
  const proposedOnly = new Set(raw.competencies.filter((c) => (c as { alignment?: string }).alignment === 'proposed').map((c) => c.id));
  const registry = normalizeRegistry(raw);
  ctx = { lines, competence: new Map(registry.competencies.map((c) => [c.id, { ...c, proposedOnly: proposedOnly.has(c.id) }])), engines: await loadEngines(ROOT), stickers: await loadStickerSets(ROOT) };
});

type Fixture = [name: string, base: [string, string], breakIt: (l: Record<string, any>) => void, expected: string]; // eslint-disable-line @typescript-eslint/no-explicit-any
const NAV: [string, string] = ['drumul-lui-tup', 'nav-01'];
const BAL: [string, string] = ['balanta-lui-martinel', 'bal-01'];
const FIXTURES: Fixture[] = [
  ['envelope: an English title is missing', NAV, (l) => { delete l.title.en; }, 'nav-01.json: title.en: '],
  ['envelope: the id does not match the file name', NAV, (l) => { l.id = 'nav-99'; }, 'nav-01.json: id nav-99 does not match the file name'],
  ['curriculum: an unknown competence', NAV, (l) => { l.competencies[0].ref = 'ro.et2019.Z.9.9'; }, 'nav-01: unknown competence ro.et2019.Z.9.9'],
  ['curriculum: a direct link to a grade the level is not tagged for', BAL, (l) => { l.competencies = [{ ref: 'ro.mem.cp.1.4', alignment: 'direct' }]; }, 'bal-01: direct link ro.mem.cp.1.4 to a grade the level is not tagged for'],
  ['curriculum: a direct link to a competence not yet reviewed', BAL, (l) => { l.competencies = [{ ref: 'ro.mem.c1.3.1', alignment: 'direct' }]; }, 'bal-01: competence ro.mem.c1.3.1 may be linked only as proposed'],
  ['voice: the caption differs from the script', NAV, (l) => { l.instruction.text.ro = 'Alt text.'; }, 'nav-01: caption of nav-01.intro (ro) differs from the script'],
  ['text: a cedilla letter', NAV, (l) => { l.pedagogy.buildsOn.ro = 'şi'; }, 'nav-01: cedilla letter'],
  ['sticker: an unknown motif', NAV, (l) => { l.success.sticker = 'apple/sun'; }, 'nav-01: unknown sticker apple/sun'],
  ['sticker: an unknown background', BAL, (l) => { l.success.sticker = 'apple/red'; }, 'bal-01: unknown sticker apple/red'],
  ['text: a title over 28 characters', NAV, (l) => { l.title.en = 'A title that is much too long to fit'; }, 'nav-01: title (en): 36 characters > 28'],
  ['text: Romanian letters in the English text', BAL, (l) => { l.pedagogy.objective.en = 'Mere și pere.'; }, 'bal-01: objective: English text contains Romanian letters'],
  ['text: the English text is a copy of the Romanian', BAL, (l) => { l.pedagogy.newConcept.en = l.pedagogy.newConcept.ro; }, 'bal-01: newConcept: English text is a copy of the Romanian text'],
  ['text: Romanian quotation marks in English', NAV, (l) => { l.pedagogy.buildsOn.en = '„Go”'; }, 'nav-01: buildsOn: English text uses Romanian quotation marks'],
  ['config: an unknown control mode', NAV, (l) => { l.config.control.mode = 'mixed'; }, 'nav-01: config.control.mode: '],
  ['engine lint: two starts', NAV, (l) => { l.config.map = ['SSG']; }, 'nav-01: not exactly one S'],
  ['solvability: the carrot is walled off', NAV, (l) => { l.config.map = ['S#G']; }, 'nav-01: not solvable'],
  ['anchors: a hint points at something the engine does not draw', BAL, (l) => { l.hints[0].highlight = 'basket'; }, 'bal-01: anchor basket is not one the engine provides'],
  ['verified: the facts are out of date', BAL, (l) => { l.verified = { ...l.verified, solutions: 99 }; }, 'bal-01: verified block out of date'],
];

describe('content validator (doc 05 §9, doc 14 §2)', () => {
  it('reads every game\'s sticker set from src/ui/stickers/sets', () => {
    expect(ctx.stickers.get('nav')).toEqual(['carrot', 'burrow', 'rock', 'bush', 'butterfly', 'garden-hedgehog', 'gate-key', 'garden-gate', 'rain-boots', 'oak-acorn', 'four-leaf-clover']);
    expect(ctx.stickers.get('bal')).toEqual(['apple', 'number-block', 'scale', 'sack', 'bear-paw', 'giant-pumpkin', 'apple-basket', 'honey-pot', 'brass-weight', 'plum-branch']);
  });
  it('passes every real level', () => {
    for (const [g, n, count] of [['drumul-lui-tup', 'nav', 31], ['balanta-lui-martinel', 'bal', 30]] as const) {
      for (let i = 1; i <= count; i++) {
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
