import { describe, expect, it } from 'vitest';
import { LEX, level, run, table, typed } from '../dev/testing';
import { WORDS_LEVEL_COUNT } from '../count';
import { ask, peek, back, reach, shuffle, spelt, submit, tap } from './game';
import { LEVELS } from './levels';
import { readRounds } from './rounds';
import { rulesKept } from './scoring';

const say = (s: ReturnType<typeof level>, word: string) => { typed(s, word); submit(s); };
/** Boards of the tests' own, so that the levels may change. */
const rounds = (...lines: string[]) => readRounds(['u1-1', ...lines].join('\n')).get('u1-1')!;
const two = () => table(rounds('+ cal cal10 lac30d'));
const four = () => table(rounds('+ ceas ceas10 sac40d'), { leaves: 5 });
const five = () => table(rounds('+ stean stea10'));

describe('a line on the board', () => {
  it('counts the levels', () => { expect(LEVELS).toHaveLength(WORDS_LEVEL_COUNT); });

  it('goes back when it comes to the letter before the last', () => {
    const s = level('u1-4');
    const [a, b, c] = s.stones.map((q) => q.id) as [number, number, number];
    reach(s, a); reach(s, b); reach(s, c);
    expect(s.path).toEqual([a, b, c]);
    expect(reach(s, b)).toBe(true);
    expect(s.path).toEqual([a, b]);
    // a letter already on the line cannot join again
    reach(s, c);
    expect(reach(s, a)).toBe(false);
    back(s);
    expect(s.path).toEqual([a, b]);
  });

  it('tapped letter by letter, is ready when the last is tapped again', () => {
    const s = two();
    const id = (ch: string) => s.stones.find((q) => q.ch === ch)!.id;
    tap(s, id('c')); tap(s, id('a')); tap(s, id('l')); tap(s, id('l'));
    expect(s.path).toEqual([]);
    expect(run(s, 1).some((e) => e.type === 'found' && e.word === 'cal')).toBe(true);
    // one letter tapped twice is put down again: no try
    tap(s, id('c')); tap(s, id('c'));
    expect(s.path).toEqual([]);
    expect(s.misses).toBe(0);
  });

  it('a word hops to its place stone by stone, and the board is won with the last', () => {
    const s = two();
    say(s, 'cal');
    const seen = run(s, 60);
    expect(seen.filter((e) => e.type === 'land')).toHaveLength(3);
    expect(seen.filter((e) => e.type === 'whole')).toHaveLength(1);
    expect(s.status).toBe('playing');
    say(s, 'cal');
    expect(run(s, 1).map((e) => e.type)).toContain('again');
    say(s, 'lac');
    run(s, 200);
    expect(s.status).toBe('won');
    expect(rulesKept(s)).toEqual([true, true]);
  });

  it('two words said one after the other both come home, however fast', () => {
    const s = two();
    say(s, 'cal'); say(s, 'lac');
    const seen = run(s, 260);
    expect(seen.filter((e) => e.type === 'whole')).toHaveLength(2);
    expect(s.status).toBe('won');
  });

  it('a good word that is not on the board goes in the jar, once', () => {
    const s = four();
    say(s, 'case'); say(s, 'case');
    expect(run(s, 1).map((e) => e.type)).toEqual(expect.arrayContaining(['jar', 'again']));
    expect(s.jar).toEqual(['case']);
    expect(s.leaves).toBe(s.cfg.leaves);
  });

  it('a level lost before has a leaf more for each loss, and its star is no easier (D-275)', () => {
    const [first, third] = [level('u8-1', 'ro', 3, 0), level('u8-1', 'ro', 3, 2)];
    expect(third.leaves).toBe(first.leaves + 2);
    expect(third.cfg.misses).toBe(first.cfg.misses);
  });

  it('a try that finds nothing costs one leaf, the same again costs none, two letters cost none, and a word grows one back', () => {
    const s = four();
    say(s, 'aes'); say(s, 'aes'); say(s, 'ec');
    expect(s.leaves).toBe(s.cfg.leaves - 1);
    expect(s.misses).toBe(1);
    say(s, 'ceas');
    expect(s.leaves).toBe(s.cfg.leaves);
  });

  it('two tries in a row may cost, the next are free until a word is found: a child is never sunk by one hard word', () => {
    const s = four();
    for (const w of ['aes', 'cse', 'sce', 'esc', 'aec']) { expect(LEX.ro.has(w)).toBe(false); say(s, w); }
    expect(s.leaves).toBe(3);
    expect(s.misses).toBe(5);
  });

  it('is over, kindly, only when every leaf has fallen', () => {
    const s = table(rounds('+ ceas ceas10 sac40d', '+ cal cal10'), { leaves: 3, grow: 'board' });
    say(s, 'aes'); say(s, 'cse'); say(s, 'ceas'); run(s, 60);
    expect([s.leaves, s.status]).toEqual([1, 'playing']);
    say(s, 'sce');
    run(s, 60);
    expect(s.status).toBe('lost');
  });

  it('mixed letters are the same letters in other places', () => {
    const s = five();
    const was = s.stones.map((q) => q.seat);
    shuffle(s);
    expect(s.stones.map((q) => q.seat)).not.toEqual(was);
    expect(s.stones.map((q) => q.seat).sort()).toEqual([0, 1, 2, 3, 4]);
  });
});

describe('a friend’s help', () => {
  it('shows the whole first word of the first level by itself, soon', () => {
    const s = level('u1-1');
    const seen = run(s, 60 * 2);
    expect(seen.some((e) => e.type === 'point' && !e.asked && e.ids.length === 3)).toBe(true);
    expect(s.asked).toBe(0);
  });
  it('asked for a word by its picture, tells its letters one at a time', () => {
    const s = five();
    const slot = s.slots.findIndex((q) => q.word === 'stea');
    ask(s, slot);
    expect(s.hint).toMatchObject({ slot, n: 1 });
    expect(spelt(s, s.hint!.ids)).toBe('stea');
    ask(s, slot);
    expect(s.hint!.n).toBe(2);
    expect(s.slots[slot]!.cells.map((c) => s.cells[c]!.told).slice(0, 3)).toEqual([true, true, false]);
    expect(s.asked).toBe(2);
  });
  it('a picture may be touched for nothing: it tells what it is, in the first unit its first letter too, and the bulb then helps with it', () => {
    const s = level('u1-2'); s.cfg.patience = 99; run(s, 1);
    peek(s, 1); peek(s, 1);
    expect(run(s, 1).filter((e) => e.type === 'tell')).toEqual([{ type: 'tell', slot: 1, first: s.cells[s.slots[1]!.cells[0]!]!.ch }, { type: 'tell', slot: 1, first: s.cells[s.slots[1]!.cells[0]!]!.ch }]);
    expect([s.asked, s.misses, s.hint, s.cells[s.slots[1]!.cells[0]!]!.told || s.cells[s.slots[1]!.cells[0]!]!.open, s.slots[1]!.cells.slice(1).some((c) => s.cells[c]!.told)]).toEqual([0, 0, null, true, false]);
    ask(s);
    expect([s.asked, s.hint!.slot]).toEqual([1, 1]);
    const later = level('u5-1'); peek(later, 0);
    expect(run(later, 1)).toContainEqual({ type: 'tell', slot: 0, first: '' });
    expect(later.cells.some((c) => c.told)).toBe(false);
  });
});
