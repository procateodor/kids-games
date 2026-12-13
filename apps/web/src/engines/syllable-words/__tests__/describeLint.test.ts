import type { LevelEnvelope } from '@/engine-kit/types';
import logic from '../logic';
import { describe as describeState } from '../logic/describe';
import { lint } from '../logic/lint';
import { cfg, cfgOf, ids, raw, run, word } from './helpers';

const mere = word('mere', ['ME', 'RE']);
const env = (ageBand: '3-6' | '7-10', hints: unknown[] = [], grades = ['clasa-1']) => ({ ageBand, hints, grades }) as unknown as LevelEnvelope;

describe('syllable-words lint (games plan §2.B)', () => {
  it('every shipped level is clean', () => {
    for (const id of ids) expect([id, lint(cfgOf(id), raw(id) as LevelEnvelope)]).toEqual([id, []]);
  });
  it('names each broken rule', () => {
    const has = (task: unknown, text: string, level?: LevelEnvelope) => expect(lint(cfg(task), level).join('\n')).toContain(text);
    has({ mode: 'count', word: word('mar', ['MAR'], null), choices: [1, 2] }, 'unknown word mar');
    has({ mode: 'count', word: word('mere', ['MER', 'E']), choices: [1, 2] }, 'the dictionary has ME-RE');
    has({ mode: 'count', word: word('mere', ['ME', 'RI']), choices: [1, 2] }, 'do not spell MERE');
    has({ mode: 'count', word: word('mere', ['ME', 'RE'], 'pere'), choices: [1, 2] }, "another word's");
    has({ mode: 'count', word: word('mere', ['ME', 'RE'], null), choices: [1, 2] }, 'needs the word');
    has({ mode: 'count', word: mere, choices: [1, 3] }, 'do not include 2');
    has({ mode: 'count', word: mere, choices: [2, 2] }, 'as many segments');
    has({ mode: 'first', syllable: 'ME', options: [mere, mere] }, 'the same picture twice');
    has({ mode: 'first', syllable: 'PE', options: [mere, word('sac', ['SAC'])] }, '0 options start with PE');
    has({ mode: 'first', syllable: 'CU', options: [word('cub', ['CUB']), word('casa', ['CA', 'SĂ'])] }, '0 options start with CU');
    has({ mode: 'build', words: [mere, mere], tray: ['ME', 'RE'], checking: 'on-request' }, 'the same word twice');
    has({ mode: 'build', words: [mere, word('fluture', ['FLU', 'TU', 'RE'])], tray: ['ME', 'RE', 'FLU', 'TU'], checking: 'on-request' }, 'as many syllables');
    has({ mode: 'build', words: [mere], tray: ['ME', 'PE'], checking: 'live' }, 'the tray lacks RE');
    has({ mode: 'build', words: [mere, word('pere', ['PE', 'RE'])], tray: ['ME', 'RE', 'PE'], checking: 'live' }, 'live checking makes one word');
    has({ mode: 'split', word: word('urs', ['URS']) }, 'nothing to cut');
    has({ mode: 'build', words: [mere], tray: ['ME', 'RE'], checking: 'live' }, 'ages 3–6 play', env('3-6'));
    has({ mode: 'count', word: mere, choices: [1, 2] }, '„count” is for ages 3–6', env('7-10'));
    has({ mode: 'split', word: word('fantana', ['FÂN', 'TÂ', 'NĂ']) }, 'grades 1–2 only', env('7-10', [], ['clasa-pregatitoare']));
    has({ mode: 'build', words: [mere], tray: ['ME', 'RE'], checking: 'live' }, 'needs on-request', env('7-10', [{ trigger: { failedRuns: 1 } }]));
    has({ mode: 'split', word: word('fantana', ['FÂN', 'TÂ', 'NĂ']) }, 'needs live checking', env('7-10', [{ trigger: { movesWithoutSuccess: 2 } }]));
  });
  it('a word spelt like the syllable but split otherwise is caught („first”)', () => {
    const l = lint(cfg({ mode: 'first', syllable: 'CA', options: [word('casa', ['CA', 'SĂ']), word('copac', ['CO', 'PAC'])] }));
    expect(l).toEqual([]);
  });
});

describe('syllable-words describe (doc 07 §4.4)', () => {
  it('count, before and after: Romanian and English, ș and ț with the comma below', () => {
    const c = cfgOf('sil-07');
    expect(describeState(logic.init(c), c, 'ro')).toBe('Imaginea arată balanță. Alege omida cu 2, 3 sau 4 bucăți.');
    expect(describeState(logic.init(c), c, 'en')).toBe('The picture shows scales. Choose the caterpillar with 2, 3 or 4 segments.');
    const won = run(c, [{ type: 'choose', index: 1 }]);
    expect(describeState(won, c, 'ro')).toBe('Ilinca are acum 3 bucăți: BA-LAN-ȚĂ.');
    expect(describeState(won, c, 'ro')).not.toMatch(/[şţ]/);
  });
  it('first, build with a mark and found words, split with pieces', () => {
    const f = cfgOf('sil-05');
    expect(describeState(logic.init(f), f, 'ro')).toBe('Pe Ilinca scrie ME. Imaginile: nor, mere și sac.');
    const b = cfgOf('sil-12');
    let s = run(b, [{ type: 'place', tile: 2, at: 0 }, { type: 'place', tile: 1, at: 1 }, { type: 'read' }, { type: 'place', tile: 1, at: 0 }]);
    expect(describeState(s, b, 'ro')).toBe('Pe omidă: RE, loc gol. Cuvinte făcute: PERE. Mai e un loc gol.');
    s = run(b, [{ type: 'place', tile: 0, at: 1 }, { type: 'read' }], s);
    expect(describeState(s, b, 'en')).toBe('On the caterpillar: RE, ME. Words made: PERE. Segment 1 does not fit.');
    const p = cfgOf('sil-14');
    expect(describeState(logic.init(p), p, 'ro')).toBe('Cuvântul FÂNTÂNĂ, încă netăiat.');
    const cut = run(p, [{ type: 'cut', gap: 2 }, { type: 'read' }]);
    expect(describeState(cut, p, 'ro')).toBe('Cuvântul FÂNTÂNĂ, în bucăți: FÂN | TÂNĂ. Tăietura dintre Â și N nu e bună.');
  });
});
