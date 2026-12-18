import type { LevelEnvelope } from '@/engine-kit/types';
import logic from '../logic';
import { describe as describeState } from '../logic/describe';
import { lint } from '../logic/lint';
import { solve } from '../logic/solver';
import { mainWord, oddOne, rightChoice } from '../logic/task';
import { cfg, run, types, word } from './helpers';

/* The twists of the longer path (D-120): „how does it end?”, the odd one out, and the word chain. */
const mere = word('mere', ['ME', 'RE']);
const pere = word('pere', ['PE', 'RE']);
const urs = word('urs', ['URS']);
const casa = word('casa', ['CA', 'SĂ']);
const fluture = word('fluture', ['FLU', 'TU', 'RE']);
const masa = word('masa', ['MA', 'SĂ']);
const sapun = word('sapun', ['SĂ', 'PUN']);
const pijama = word('pijama', ['PI', 'JA', 'MA']);
const peste = word('peste', ['PEȘ', 'TE']);
const telefon = word('telefon', ['TE', 'LE', 'FON']);
const env = (ageBand: '3-6' | '7-10', hints: unknown[] = []) => ({ ageBand, hints, grades: ['clasa-1'] }) as unknown as LevelEnvelope;

describe('„first” with at: end („Cu ce se termină?”)', () => {
  const c = cfg({ mode: 'first', syllable: 'RE', options: [urs, fluture, casa], at: 'end' });
  it('the picture that ends with the syllable wins; another one claps the syllable', () => {
    expect(rightChoice(c)).toBe(1);
    const wrong = logic.reduce(logic.init(c), { type: 'choose', index: 2 }, c);
    expect(types(wrong)).toEqual(['sil/choose', 'feedback/notice', 'sil/clap']);
    expect(wrong.events[2]).toMatchObject({ syllables: ['RE'] });
    const right = logic.reduce(logic.init(c), { type: 'choose', index: 1 }, c);
    expect(types(right)).toEqual(['sil/choose', 'sil/grow', 'sil/read', 'sil/word', 'sil/nibble']);
    expect(right.state).toMatchObject({ status: 'won', chosen: 1 });
  });
  it('without `at` a word that ends with the syllable does not win (as before)', () => {
    const start = cfg({ mode: 'first', syllable: 'RE', options: [urs, fluture, casa] });
    expect(rightChoice(start)).toBe(-1);
    expect(solve(start).solvable).toBe(false);
  });
  it('describe names the tail, then the word that ends so', () => {
    expect(describeState(logic.init(c), c, 'ro')).toBe('La coada Ilincăi scrie RE. Care cuvânt se termină așa? Imaginile: urs, fluture și casă.');
    const won = run(c, [{ type: 'choose', index: 1 }]);
    expect(describeState(won, c, 'ro')).toBe('FLUTURE se termină cu RE.');
    expect(describeState(won, c, 'en')).toBe('FLUTURE ends with RE.');
  });
  it('lint: exactly one picture ends with the syllable; a word spelt so but split otherwise is named', () => {
    expect(lint(c)).toEqual([]);
    expect(lint(cfg({ mode: 'first', syllable: 'RE', options: [mere, pere], at: 'end' })).join('\n')).toContain('2 options end with RE');
    expect(lint(cfg({ mode: 'first', syllable: 'SĂ', options: [urs, mere], at: 'end' })).join('\n')).toContain('0 options end with SĂ');
    const looks = lint(cfg({ mode: 'first', syllable: 'URE', options: [fluture, casa], at: 'end' })).join('\n');
    expect(looks).toContain('fluture is spelt ending with URE but its last syllable is RE');
    expect(lint(cfg({ mode: 'first', syllable: 'MER', options: [mere, urs] })).join('\n')).toContain('starting with MER but its first syllable is ME');
  });
});

describe('„odd”: the picture with a different number of syllables („Care e altfel?”)', () => {
  const c = cfg({ mode: 'odd', options: [mere, pere, urs] });
  it('oddOne: one count alone, every other alike', () => {
    expect(oddOne([mere, pere, urs])).toBe(2);
    expect(oddOne([fluture, mere, casa, pere])).toBe(0);
    expect(oddOne([urs, mere, fluture])).toBe(-1);            // three different counts
    expect(oddOne([urs, word('nor', ['NOR']), mere, pere])).toBe(-1);   // two and two
    expect(oddOne([mere, pere, casa])).toBe(-1);              // all alike
  });
  it('a wrong picture wobbles and Ilinca claps its word slowly on its card; nothing says „greșit”', () => {
    const s0 = logic.init(c);
    const step = logic.reduce(s0, { type: 'choose', index: 0 }, c);
    expect(types(step)).toEqual(['sil/choose', 'feedback/notice', 'sil/clap']);
    expect(step.events[1]).toMatchObject({ voice: 'sil.odd.same' });
    expect(step.events[2]).toMatchObject({ syllables: ['ME', 'RE'], slow: true, card: 0 });
    expect(step.state).toBe(s0);
    expect(step.counts).toEqual({ moves: 1 });
  });
  it('the different one: Ilinca grows its syllables and nibbles it', () => {
    const step = logic.reduce(logic.init(c), { type: 'choose', index: 2 }, c);
    expect(types(step)).toEqual(['sil/choose', 'sil/grow', 'sil/read', 'sil/word', 'sil/nibble']);
    expect(step.events[1]).toMatchObject({ syllables: ['URS'] });
    expect(step.events.at(-1)).toMatchObject({ picture: 2 });
    expect(logic.evaluate(step.state, c)).toEqual({ solved: true, progress: 1 });
    expect(solve(c)).toMatchObject({ solvable: true, script: [{ type: 'choose', index: 2 }], facts: { words: ['URS'], syllables: [1] } });
  });
  it('ignores out-of-range choices and actions of other modes', () => {
    const s0 = logic.init(c);
    for (const a of [{ type: 'choose', index: 3 }, { type: 'place', tile: 0, at: 0 }, { type: 'read' }, { type: 'cut', gap: 0 }, { type: 'clear', at: 0 }] as const) {
      expect(logic.reduce(s0, a, c).events).toEqual([]);
    }
    expect(logic.evaluate(s0, c)).toEqual({ solved: false, progress: 0 });
  });
  it('describe, audio and lint', () => {
    expect(describeState(logic.init(c), c, 'ro')).toBe('Imaginile: mere, pere și urs. Una are alt număr de silabe.');
    const won = run(c, [{ type: 'choose', index: 2 }]);
    expect(describeState(won, c, 'ro')).toBe('URS are o silabă, altfel decât celelalte.');
    expect(describeState(won, c, 'en')).toBe('URS has one syllable, unlike the others.');
    const four = cfg({ mode: 'odd', options: [fluture, mere, casa, pere] });
    expect(describeState(run(four, [{ type: 'choose', index: 0 }]), four, 'en')).toBe('FLU-TU-RE has 3 syllables, unlike the others.');
    expect(describeState(run(four, [{ type: 'choose', index: 0 }]), four, 'ro')).toBe('FLU-TU-RE are 3 silabe, altfel decât celelalte.');
    expect(logic.audio(c).voice).toEqual(expect.arrayContaining(['sil.odd.same', 'sil.word.urs', 'sil.syl.me']));
    expect(lint(c, env('3-6'))).toEqual([]);
    expect(lint(cfg({ mode: 'odd', options: [mere, mere, urs] })).join('\n')).toContain('the same picture twice');
    expect(lint(cfg({ mode: 'odd', options: [mere, pere, casa] })).join('\n')).toContain('exactly one picture must differ');
    expect(lint(c, env('7-10')).join('\n')).toContain('„odd” is for ages 3–6');
  });
});

describe('„chain”: the last syllable of each word starts the next (MA-SĂ → SĂ-PUN)', () => {
  const live = cfg({ mode: 'chain', words: [masa, sapun], tray: ['PUN', 'MA', 'SĂ', 'PE'], checking: 'live' });
  it('the first word made: read, said, its card joins the chain, the leaves fly back but SĂ, which moves to the first segment', () => {
    const a = logic.reduce(logic.init(live), { type: 'place', tile: 1, at: 0 }, live);
    expect(types(a)).toEqual(['sil/place', 'feedback/partial']);
    const b = logic.reduce(a.state, { type: 'place', tile: 2, at: 1 }, live);
    expect(types(b)).toEqual(['sil/place', 'sil/read', 'sil/word', 'sil/found', 'sil/return', 'sil/chain', 'feedback/notice', 'feedback/partial']);
    expect(b.events[2]).toMatchObject({ word: 'masa' });
    expect(b.events[3]).toMatchObject({ word: 0 });
    expect(b.events[4]).toMatchObject({ tiles: [1] });
    expect(b.events[5]).toMatchObject({ word: 0, tile: 2 });
    expect(b.events[6]).toMatchObject({ voice: 'sil.chain' });
    expect(b.events[7]).toMatchObject({ found: 1, of: 2 });
    expect(b.state).toMatchObject({ status: 'playing', found: [0], placed: [2, null] });
    expect(logic.evaluate(b.state, live).progress).toBe(0.5);
    expect(describeState(b.state, live, 'ro')).toBe('Pe omidă: SĂ, loc gol. Cuvinte făcute: MASĂ. Cuvântul următor începe cu SĂ. Mai e un loc gol.');
    expect(describeState(b.state, live, 'en')).toContain('The next word starts with SĂ.');
  });
  it('the next word is checked live against itself; its last leaf wins the level', () => {
    const s = run(live, [{ type: 'place', tile: 1, at: 0 }, { type: 'place', tile: 2, at: 1 }]);
    const wrong = logic.reduce(s, { type: 'place', tile: 3, at: 1 }, live);
    expect(types(wrong)).toEqual(['sil/place', 'sil/slide-back', 'feedback/notice']);
    expect(wrong.state.placed).toEqual([2, null]);
    const won = logic.reduce(s, { type: 'place', tile: 0, at: 1 }, live);
    expect(types(won)).toEqual(['sil/place', 'sil/read', 'sil/word', 'sil/nibble']);
    expect(won.events[2]).toMatchObject({ word: 'sapun' });
    expect(won.events[3]).toMatchObject({ picture: 1 });
    expect(won.state).toMatchObject({ status: 'won', found: [0, 1] });
    expect(describeState(won.state, live, 'ro')).toBe('Pe omidă: SĂ, PUN. Ai făcut cuvântul SĂPUN.');
  });
  it('the carried leaf can be taken back to the tray and put down again; nothing is lost', () => {
    const s = run(live, [{ type: 'place', tile: 1, at: 0 }, { type: 'place', tile: 2, at: 1 }]);
    const back = logic.reduce(s, { type: 'clear', at: 0 }, live);
    expect(types(back)).toEqual(['sil/slide-back']);
    expect(back.state.placed).toEqual([null, null]);
    expect(run(live, [{ type: 'place', tile: 2, at: 0 }, { type: 'place', tile: 0, at: 1 }], back.state).status).toBe('won');
  });

  const ask = cfg({ mode: 'chain', words: [peste, telefon], tray: ['FON', 'PEȘ', 'LE', 'TE', 'PES', 'LA'], checking: 'on-request' });
  it('on request: a wrong word is marked; the right one moves TE over and the row grows to three segments', () => {
    const s = run(ask, [{ type: 'place', tile: 4, at: 0 }, { type: 'place', tile: 3, at: 1 }]);   // PES-TE
    const miss = logic.reduce(s, { type: 'read' }, ask);
    expect(types(miss)).toEqual(['sil/read', 'sil/wiggle', 'feedback/retry']);
    expect(miss.state.mark).toBe(0);
    const ok = logic.reduce(run(ask, [{ type: 'place', tile: 1, at: 0 }], miss.state), { type: 'read' }, ask);
    expect(types(ok)).toEqual(['sil/read', 'sil/word', 'sil/found', 'sil/return', 'sil/chain', 'feedback/notice', 'feedback/partial']);
    expect(ok.counts).toEqual({ runs: 1 });
    expect(ok.state).toMatchObject({ found: [0], placed: [3, null, null], mark: null });
    const empty = logic.reduce(ok.state, { type: 'read' }, ask);
    expect(types(empty)).toEqual(['sil/empty', 'feedback/notice']);
    expect(empty.events[0]).toMatchObject({ slots: [1, 2] });
    // a made word read again is not a word to make: only the word being made counts in a chain
    const won = logic.reduce(run(ask, [{ type: 'place', tile: 2, at: 1 }, { type: 'place', tile: 0, at: 2 }], ok.state), { type: 'read' }, ask);
    expect(types(won)).toEqual(['sil/read', 'sil/word', 'sil/nibble']);
    expect(won.state).toMatchObject({ status: 'won', found: [0, 1] });
  });
  it('three words: the solver carries each last leaf over; live checking, no „Citește!”', () => {
    const three = cfg({ mode: 'chain', words: [pijama, masa, sapun], tray: ['MA', 'PI', 'SĂ', 'JA', 'PUN'], checking: 'live' });
    const r = solve(three);
    expect(r.solvable).toBe(true);
    expect(r.facts).toEqual({ words: ['PIJAMA', 'MASĂ', 'SĂPUN'], syllables: [3, 2, 2] });
    expect(r.script).toEqual([
      { type: 'place', tile: 1, at: 0 }, { type: 'place', tile: 3, at: 1 }, { type: 'place', tile: 0, at: 2 },
      { type: 'place', tile: 2, at: 1 }, { type: 'place', tile: 4, at: 1 },
    ]);
    let s = logic.init(three);
    expect(s.placed).toHaveLength(3);
    for (const a of r.script) s = logic.reduce(s, a, three).state;
    expect(s.status).toBe('won');
    expect(logic.audio(three).voice).toEqual(expect.arrayContaining(['sil.chain', 'sil.word.sapun', 'sil.syl.pun']));
    expect(logic.audio(three).voice).not.toContain('sil.read');
    expect(logic.audio(ask).voice).toEqual(expect.arrayContaining(['sil.read', 'sil.empty']));
  });
  it('the solver: a missing leaf, or a chain that does not link, is not solvable as written', () => {
    expect(solve(cfg({ mode: 'chain', words: [masa, sapun], tray: ['MA', 'SĂ'], checking: 'live' })).solvable).toBe(false);
    const broken = cfg({ mode: 'chain', words: [masa, peste], tray: ['MA', 'SĂ', 'PEȘ', 'TE'], checking: 'on-request' });
    const r = solve(broken);
    let s = logic.init(broken);
    for (const a of r.script) s = logic.reduce(s, a, broken).state;
    expect(s.status).toBe('won');                       // it still plays (the first leaf is swapped), but lint names it
    expect(lint(broken).join('\n')).toContain('peste does not start with SĂ, the last syllable of masa');
  });
  it('lint: the same word twice, a tray without a syllable, ages and hint triggers', () => {
    const has = (task: unknown, text: string, level?: LevelEnvelope) => expect(lint(cfg(task), level).join('\n')).toContain(text);
    expect(lint(live, env('7-10', [{ trigger: { movesWithoutSuccess: 2 } }]))).toEqual([]);
    has({ mode: 'chain', words: [masa, masa], tray: ['MA', 'SĂ'], checking: 'live' }, 'the same word twice');
    has({ mode: 'chain', words: [masa, sapun], tray: ['MA', 'SĂ'], checking: 'live' }, 'the tray lacks PUN for sapun');
    has({ mode: 'chain', words: [masa, sapun], tray: ['MA', 'SĂ', 'PUN'], checking: 'live' }, 'ages 3–6 play', env('3-6'));
    has({ mode: 'chain', words: [masa, sapun], tray: ['MA', 'SĂ', 'PUN'], checking: 'on-request' }, 'needs live checking', env('7-10', [{ trigger: { movesWithoutSuccess: 2 } }]));
    has({ mode: 'chain', words: [masa, sapun], tray: ['MA', 'SĂ', 'PUN'], checking: 'live' }, 'needs on-request', env('7-10', [{ trigger: { failedRuns: 1 } }]));
  });
});

describe('task helpers at the edges', () => {
  it('mainWord and rightChoice name nothing in the modes without them; a one-syllable split is not solvable', () => {
    const chain = cfg({ mode: 'chain', words: [masa, sapun], tray: ['MA', 'SĂ', 'PUN'], checking: 'live' });
    expect(mainWord(chain)).toBeNull();
    expect(rightChoice(chain)).toBe(-1);
    const split = cfg({ mode: 'split', word: urs });
    expect(mainWord(split)).toBe(split.task.mode === 'split' ? split.task.word : null);
    expect(solve(split).solvable).toBe(false);
  });
});

describe('a boss or a bonus level is only a look', () => {
  it('role is optional and changes nothing in the logic', () => {
    const task = { mode: 'count', word: mere, choices: [1, 2, 3] };
    expect(solve(cfg(task, { role: 'boss' }))).toEqual(solve(cfg(task)));
    expect(() => cfg(task, { role: 'secret' } as never)).toThrow();
  });
});
