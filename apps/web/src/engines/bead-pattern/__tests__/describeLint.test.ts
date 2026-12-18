import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { LevelEnvelope } from '@/engine-kit/types';
import logic, { tokenName } from '../logic';
import { describe as describeState } from '../logic/describe';
import { lint } from '../logic/lint';
import { configSchema, type ModConfig } from '../schema';

const dir = join(import.meta.dirname, '../../../../../../content/levels/margelele-lui-martinel');
const raw = (id: string) => JSON.parse(readFileSync(join(dir, `${id}.json`), 'utf8'));
const cfgOf = (id: string): ModConfig => configSchema.parse(raw(id).config);
const base = (o: Partial<ModConfig> = {}): ModConfig => ({
  theme: 'orchard', sequence: ['circle-red', 'circle-white', 'circle-red', 'circle-white', 'circle-red', 'circle-white'],
  hidden: [5], decoys: [], tray: ['circle-white', 'circle-red'], rule: 'repeat', unitHint: 'none', checking: 'live', ...o,
});
const env = (ageBand: '3-6' | '7-10', hints: unknown[] = []) => ({ ageBand, hints }) as unknown as LevelEnvelope;

describe('bead-pattern lint (games plan §2.C)', () => {
  it('every shipped level is clean', () => {
    for (let n = 1; n <= 30; n++) {
      const id = `mod-${String(n).padStart(2, '0')}`;
      expect([id, lint(cfgOf(id), raw(id) as LevelEnvelope)]).toEqual([id, []]);
    }
  });
  it('names each broken rule', () => {
    const has = (c: ModConfig, text: string, level?: LevelEnvelope) => expect(lint(c, level).join('\n')).toContain(text);
    has(base({ hidden: [5, 5] }), 'duplicate hidden');
    has(base({ hidden: [9] }), 'beyond the cord');
    has(base({ decoys: [{ at: 5, shows: 'circle-red' }] }), 'also hidden');
    has(base({ hidden: [], decoys: [{ at: 3, shows: 'circle-white' }] }), 'shows the right token');
    has(base({ hidden: [], decoys: [{ at: 3, shows: 'pic-egg' }] }), 'not the same kind');
    has(base({ hidden: [] }), 'nothing to fill');
    has(base({ sequence: ['circle-red', 'pic-egg', 'circle-red'], hidden: [2], tray: ['circle-red', 'circle-white'] }), 'not mixed');
    has(base({ sequence: ['pic-egg', 'pic-cat', 'pic-hen'], hidden: [0, 1, 2], tray: ['pic-egg', 'pic-cat', 'pic-hen'], rule: 'given' }), 'unknown picture pic-cat');
    has(base({ sequence: ['pic-egg', 'pic-chick', 'pic-hen'], hidden: [0, 2], tray: ['pic-egg', 'pic-hen'], rule: 'given' }), 'every place but the first');
    has(base({ sequence: ['pic-egg', 'pic-hen'], hidden: [1], tray: ['pic-hen'], rule: 'given' }), 'at least two pictures');
    has(base({ sequence: ['pic-egg', 'pic-chick', 'pic-hen'], hidden: [0, 1], decoys: [{ at: 2, shows: 'pic-egg' }], tray: ['pic-egg', 'pic-chick'], rule: 'given' }), 'no decoy');
    has(base({ sequence: ['pic-egg', 'pic-chick', 'pic-hen'], hidden: [0, 1, 2], tray: ['pic-egg', 'pic-chick', 'pic-hen'] }), 'uses the rule „given”');
    has(base({ tray: ['circle-red', 'circle-yellow'] }), 'the tray lacks circle-white');
    has(base({ tray: ['circle-white', 'act-clap'] }), 'not the same kind of token as the cord');
    has(base({ rule: 'given', unitHint: 'after' }), 'a unit hint needs');
    has(base({ hidden: [], decoys: [{ at: 3, shows: 'circle-red' }, { at: 3, shows: 'circle-red' }] }), 'duplicate decoy positions');
    has(base({ sequence: ['circle-red', 'circle-blue', 'circle-white', 'circle-yellow'], hidden: [1, 3], tray: ['circle-blue', 'circle-yellow'] }), 'position 1 cannot be inferred');
    has(base({ sequence: ['circle-red', 'circle-white', 'circle-red', 'circle-red'], hidden: [3], tray: ['circle-red', 'circle-white'] }), 'gives circle-white, not circle-red');
    has(base({ sequence: ['circle-red', 'circle-white', 'circle-red', 'circle-white'], hidden: [3] }), 'ages 3-6 need at least 4', env('3-6'));
    has(base({ checking: 'on-request' }), 'ages 3–6 check live', env('3-6'));
    has(base({ tray: ['circle-white', 'circle-red', 'circle-red', 'circle-red', 'circle-red', 'circle-red'] }), 'at most 5 tray tiles', env('3-6'));
    has(base({ hidden: [], decoys: [{ at: 3, shows: 'circle-red' }] }), 'no decoy', env('3-6'));
    has(base(), 'failedRuns hint needs on-request', env('7-10', [{ trigger: { failedRuns: 1 } }]));
    has(base({ sequence: ['circle-green', 'square-violet', 'square-violet', 'circle-green', 'square-violet', 'square-violet'], hidden: [0, 4, 5], tray: ['circle-green', 'square-violet', 'square-violet'], unitHint: 'before', checking: 'on-request' }), 'the first unit must be visible', env('7-10'));
  });
  it('a picture story may show its first picture (egg → chick → hen: the order cannot be read backwards)', () => {
    const story = base({ sequence: ['pic-egg', 'pic-chick', 'pic-hen'], hidden: [1, 2], tray: ['pic-hen', 'pic-chick'], rule: 'given' });
    expect(lint(story, env('3-6'))).toEqual([]);
    expect(lint({ ...story, hidden: [0, 1, 2], tray: ['pic-hen', 'pic-egg', 'pic-chick'] }, env('3-6'))).toEqual([]);
  });
  it('a model shown first needs only one unit (unitHint „before”)', () => {
    expect(lint(cfgOf('mod-13'), env('7-10'))).toEqual([]);
    expect(lint({ ...cfgOf('mod-13'), unitHint: 'none' }, env('7-10')).join()).toContain('need at least 4');
  });
});

describe('bead-pattern describe (doc 07 §4.4)', () => {
  it('names every bead in Romanian with agreeing adjectives, comma-below letters and no cedillas', () => {
    const c = cfgOf('mod-03');
    const ro = describeState(logic.init(c), c, 'ro');
    expect(ro).toBe('Pe șirag: inimă roșie, stea galbenă, inimă roșie, loc gol, inimă roșie, stea galbenă. Mai e un loc gol.');
    expect(ro).not.toMatch(/[şţŞŢ]/);
    expect(describeState(logic.init(c), c, 'en')).toBe('On the string: red heart, yellow star, red heart, empty place, red heart, yellow star. One place is still empty.');
  });
  it('says when the cord is tied, where the check stopped, and reads picture stories', () => {
    const c = cfgOf('mod-10');
    let s = logic.reduce(logic.init(c), { type: 'tie' }, c).state;
    expect(describeState(s, c, 'ro')).toMatch(/Locul 6 nu se potrivește\.$/);
    expect(describeState(s, c, 'en')).toMatch(/Place 6 does not fit\.$/);
    for (const a of logic.solve(c).script) s = logic.reduce(s, a, c).state;
    expect(describeState(s, c, 'ro')).toMatch(/Șiragul e legat\.$/);
    const p = cfgOf('mod-07');
    expect(describeState(logic.init(p), p, 'ro')).toBe('Pozele, în ordine: oul, loc gol, loc gol. Mai sunt 2 locuri goale.');
  });
  it('token names', () => {
    expect(tokenName('square-violet', 'ro')).toBe('pătrat mov');
    expect(tokenName('drop-white', 'ro')).toBe('picătură albă');
    expect(tokenName('triangle-blue', 'ro')).toBe('triunghi albastru');
    expect(tokenName('star-blue', 'ro')).toBe('stea albastră');
    expect(tokenName('square-violet', 'en')).toBe('purple square');
    expect(tokenName('act-stomp', 'ro')).toBe('tropăie');
    expect(tokenName('pic-apples', 'en')).toBe('the apples');
  });
});
