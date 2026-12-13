import logic from '../logic';
import { cfg, run, types, word } from './helpers';

const mere = word('mere', ['ME', 'RE']);
const pere = word('pere', ['PE', 'RE']);

describe('syllable-words reducer: count and first (ages 3–6, live)', () => {
  const count = cfg({ mode: 'count', word: mere, choices: [1, 2, 3] });
  it('the right caterpillar: Ilinca grows, reads the word, says it and nibbles the picture', () => {
    const step = logic.reduce(logic.init(count), { type: 'choose', index: 1 }, count);
    expect(types(step)).toEqual(['sil/choose', 'sil/grow', 'sil/read', 'sil/word', 'sil/nibble']);
    expect(step.events[1]).toMatchObject({ syllables: ['ME', 'RE'] });
    expect(step.events[3]).toMatchObject({ word: 'mere' });
    expect(step.state).toMatchObject({ status: 'won', chosen: 1 });
    expect(step.counts).toEqual({ moves: 1 });
    expect(logic.evaluate(step.state, count)).toEqual({ solved: true, progress: 1 });
  });
  it('a wrong caterpillar wobbles; Ilinca claps the word again slowly; nothing says „greșit”', () => {
    const s0 = logic.init(count);
    const step = logic.reduce(s0, { type: 'choose', index: 2 }, count);
    expect(types(step)).toEqual(['sil/choose', 'feedback/notice', 'sil/clap']);
    expect(step.events[0]).toMatchObject({ ok: false, index: 2 });
    expect(step.events[1]).toMatchObject({ voice: 'sil.clap' });
    expect(step.events[2]).toMatchObject({ syllables: ['ME', 'RE'], slow: true });
    expect(step.events.some((e) => e.type === 'feedback/retry')).toBe(false);
    expect(step.state).toBe(s0);
    expect(step.counts).toEqual({ moves: 1 });
  });
  it('first: the picture that starts with the syllable wins; another one claps the syllable', () => {
    const first = cfg({ mode: 'first', syllable: 'ME', options: [word('nor', ['NOR']), mere, word('sac', ['SAC'])] });
    const wrong = logic.reduce(logic.init(first), { type: 'choose', index: 0 }, first);
    expect(types(wrong)).toEqual(['sil/choose', 'feedback/notice', 'sil/clap']);
    expect(wrong.events[2]).toMatchObject({ syllables: ['ME'] });
    const right = logic.reduce(logic.init(first), { type: 'choose', index: 1 }, first);
    expect(right.events.at(-1)).toMatchObject({ type: 'sil/nibble', picture: 1 });
    expect(right.state.status).toBe('won');
  });
  it('ignores what does not belong to the mode, out-of-range choices, and everything once won', () => {
    const s0 = logic.init(count);
    for (const a of [{ type: 'choose', index: 3 }, { type: 'choose', index: -1 }, { type: 'place', tile: 0, at: 0 }, { type: 'read' }, { type: 'cut', gap: 0 }] as const) {
      expect(logic.reduce(s0, a, count).events).toEqual([]);
    }
    const won = run(count, [{ type: 'choose', index: 1 }]);
    expect(logic.reduce(won, { type: 'choose', index: 0 }, count).events).toEqual([]);
  });
});

describe('syllable-words reducer: build, live checking', () => {
  const c = cfg({ mode: 'build', words: [mere], tray: ['RE', 'ME', 'PE'], checking: 'live' });
  it('a right leaf lands and is progress; the last one makes the word', () => {
    const a = logic.reduce(logic.init(c), { type: 'place', tile: 1, at: 0 }, c);
    expect(types(a)).toEqual(['sil/place', 'feedback/partial']);
    expect(a.events[0]).toMatchObject({ ok: true });
    expect(a.events[1]).toMatchObject({ found: 1, of: 2 });
    const b = logic.reduce(a.state, { type: 'place', tile: 0, at: 1 }, c);
    expect(types(b)).toEqual(['sil/place', 'sil/read', 'sil/word', 'sil/nibble']);
    expect(b.state.status).toBe('won');
  });
  it('a wrong leaf lands, wobbles and floats back; the segments stay as they were', () => {
    const s0 = logic.init(c);
    const step = logic.reduce(s0, { type: 'place', tile: 2, at: 0 }, c);
    expect(types(step)).toEqual(['sil/place', 'sil/slide-back', 'feedback/notice']);
    expect(step.events[0]).toMatchObject({ ok: false });
    expect(step.events[1]).toMatchObject({ wrong: true, tile: 2 });
    expect(step.events[2]).toMatchObject({ voice: 'sil.not-yet' });
    expect(step.state.placed).toEqual([null, null]);
  });
  it('a leaf already on Ilinca cannot be placed twice; a full segment swaps its leaf', () => {
    const s = run(c, [{ type: 'place', tile: 1, at: 0 }]);
    expect(logic.reduce(s, { type: 'place', tile: 1, at: 1 }, c).events).toEqual([]);
    const oc = cfg({ mode: 'build', words: [mere], tray: ['RE', 'ME', 'PE'], checking: 'on-request' });
    const s2 = run(oc, [{ type: 'place', tile: 2, at: 0 }]);
    const swap = logic.reduce(s2, { type: 'place', tile: 1, at: 0 }, oc);
    expect(types(swap)).toEqual(['sil/slide-back', 'sil/place']);
    expect(swap.state.placed).toEqual([1, null]);
  });
});

describe('syllable-words reducer: build, „Citește!” on request', () => {
  const c = cfg({ mode: 'build', words: [mere, pere], tray: ['ME', 'RE', 'PE'], checking: 'on-request' });
  it('placing says nothing about right or wrong', () => {
    const step = logic.reduce(logic.init(c), { type: 'place', tile: 2, at: 1 }, c);
    expect(types(step)).toEqual(['sil/place']);
    expect(step.events[0]).toMatchObject({ ok: null });
  });
  it('with empty segments „Citește!” points at them and is not a run', () => {
    const step = logic.reduce(run(c, [{ type: 'place', tile: 0, at: 0 }]), { type: 'read' }, c);
    expect(types(step)).toEqual(['sil/empty', 'feedback/notice']);
    expect(step.events[0]).toMatchObject({ slots: [1] });
    expect(step.counts).toBeUndefined();
  });
  it('a wrong word: Ilinca reads up to the first wrong segment, frowns, marks it; every leaf stays', () => {
    const s = run(c, [{ type: 'place', tile: 0, at: 0 }, { type: 'place', tile: 2, at: 1 }]);   // ME-PE
    const step = logic.reduce(s, { type: 'read' }, c);
    expect(types(step)).toEqual(['sil/read', 'sil/wiggle', 'feedback/retry']);
    expect(step.events[0]).toMatchObject({ syllables: ['ME', 'PE'], upto: 1, ok: false });
    expect(step.state).toMatchObject({ mark: 1, placed: [0, 2] });
    expect(step.counts).toEqual({ runs: 1 });
    const fixed = logic.reduce(step.state, { type: 'clear', at: 1 }, c);
    expect(fixed.state.mark).toBeNull();
  });
  it('the first word found: its badge, the leaves fly back, progress; the second wins; a word made again is said again', () => {
    const s = run(c, [{ type: 'place', tile: 2, at: 0 }, { type: 'place', tile: 1, at: 1 }]);   // PE-RE
    const step = logic.reduce(s, { type: 'read' }, c);
    expect(types(step)).toEqual(['sil/read', 'sil/word', 'sil/found', 'sil/return', 'feedback/partial']);
    expect(step.events[2]).toMatchObject({ word: 1 });
    expect(step.events[3]).toMatchObject({ tiles: [2, 1] });
    expect(step.state).toMatchObject({ found: [1], placed: [null, null], status: 'playing' });
    expect(logic.evaluate(step.state, c).progress).toBe(0.5);
    const again = logic.reduce(run(c, [{ type: 'place', tile: 2, at: 0 }, { type: 'place', tile: 1, at: 1 }], step.state), { type: 'read' }, c);
    expect(types(again)).toEqual(['sil/read', 'sil/word', 'feedback/notice', 'sil/return']);
    expect(again.events[2]).toMatchObject({ voice: 'sil.found.again' });
    const won = logic.reduce(run(c, [{ type: 'place', tile: 0, at: 0 }, { type: 'place', tile: 1, at: 1 }], step.state), { type: 'read' }, c);
    expect(types(won)).toEqual(['sil/read', 'sil/word', 'sil/nibble']);
    expect(won.events.at(-1)).toMatchObject({ picture: 0 });
    expect(won.state).toMatchObject({ status: 'won', found: [1, 0] });
  });
  it('a word that is wrong from its first syllable is marked at segment 1', () => {
    const s = run(c, [{ type: 'place', tile: 1, at: 0 }, { type: 'place', tile: 0, at: 1 }]);   // RE-ME
    expect(logic.reduce(s, { type: 'read' }, c).state.mark).toBe(0);
  });
});

describe('syllable-words reducer: split', () => {
  const c = cfg({ mode: 'split', word: word('fantana', ['FÂN', 'TÂ', 'NĂ']) });
  it('a tap cuts, a second tap joins again', () => {
    const a = logic.reduce(logic.init(c), { type: 'cut', gap: 2 }, c);
    expect(types(a)).toEqual(['sil/cut']);
    expect(a.events[0]).toMatchObject({ gap: 2, on: true });
    const b = logic.reduce(a.state, { type: 'cut', gap: 2 }, c);
    expect(b.events[0]).toMatchObject({ on: false });
    expect(b.state.cuts).toEqual([]);
    expect(logic.reduce(a.state, { type: 'cut', gap: 6 }, c).events).toEqual([]);
  });
  it('„Citește!” before any cut asks for one; a wrong cut is marked and the cuts stay; the right cuts win', () => {
    expect(types(logic.reduce(logic.init(c), { type: 'read' }, c))).toEqual(['feedback/notice']);
    const s = run(c, [{ type: 'cut', gap: 2 }, { type: 'cut', gap: 3 }]);              // FÂN | T | ÂNĂ
    const step = logic.reduce(s, { type: 'read' }, c);
    expect(types(step)).toEqual(['sil/read', 'sil/gap-miss', 'feedback/retry']);
    expect(step.events[0]).toMatchObject({ syllables: ['FÂN', 'T', 'ÂNĂ'], upto: 1, ok: false });
    expect(step.events[1]).toMatchObject({ gap: 3 });
    expect(step.state).toMatchObject({ mark: 3, cuts: [2, 3] });
    const won = logic.reduce(run(c, [{ type: 'cut', gap: 3 }, { type: 'cut', gap: 4 }], step.state), { type: 'read' }, c);
    expect(types(won)).toEqual(['sil/read', 'sil/word', 'sil/nibble']);
    expect(won.events[0]).toMatchObject({ syllables: ['FÂN', 'TÂ', 'NĂ'] });
    expect(won.state.status).toBe('won');
  });
  it('a missing cut is marked where it should be', () => {
    const step = logic.reduce(run(c, [{ type: 'cut', gap: 2 }]), { type: 'read' }, c);
    expect(step.state.mark).toBe(4);
  });
});
