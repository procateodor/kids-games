import { describe, expect, it } from 'vitest';
import { crate, level, rest, run, table, typed } from '../dev/testing';
import { faults, layBoard } from './board';
import { ask, submit } from './game';
import { readRounds } from './rounds';
import { outcomeOf, rulesKept } from './scoring';
import type { GameEvent, GameState } from './types';

const read = (...lines: string[]) => readRounds(['u1-1', ...lines].join('\n')).get('u1-1')!;
const say = (s: GameState, word: string) => { typed(s, word); submit(s); };
const types = (e: readonly GameEvent[]) => e.map((q) => q.type);

describe('how a round is written', () => {
  it('knows every kind by its sign', () => {
    const all = read('+ cală cal00', '~ ca,să ca-să10', '# food pere pere10', '_ aeo cAl', '* castel s 4', '" lapte lapte Pisica bea ____.', '< caprl cal lac', '= calpr cal cap', 'o gold 3 16 20');
    expect(all.map((r) => r.kind)).toEqual(['cross', 'cross', 'cross', 'gap', 'free', 'say', 'mirror', 'ladder', 'crate']);
    expect(all[1]!.letters).toEqual(['ca', 'să']);
    expect(all[4]).toMatchObject({ gold: 2, need: 4 });
    expect(all[8]).toMatchObject({ aim: 'gold', need: 3, stones: 16, sack: 20 });
  });
  it('says what is wrong with a bad one', () => {
    const bad = (line: string) => faults(read(line)[0]!).join(' ');
    expect(bad('+ calup cal10 lup30d')).toBe('');
    expect(bad('+ calup cal10 lup20d')).toMatch(/crosses/);
    expect(bad('+ cal cap10')).toMatch(/no p among/);
    expect(bad('+ calups cal10 lup30d sac40d')).toMatch(/is read where no word is/);
    expect(bad('+ caluprs cal10 lup51d')).toMatch(/falls apart/);
    expect(bad('< caplr cal cap')).toMatch(/no mirror/);
    expect(bad('= calup cal lup')).toMatch(/not one letter/);
    expect(bad('_ aeo cal')).toMatch(/one letter must be missing/);
  });
});

describe('each kind is played its own way', () => {
  it('a lacking letter: one tap puts it in its place, a letter that fits nowhere slides back', () => {
    const s = table(read('_ aeou cAl nOr'));
    typed(s, 'a'); submit(s);
    run(s, 90);
    expect(s.slots.map((q) => q.got)).toEqual([true, false]);
    typed(s, 'e'); submit(s);
    expect(types(run(s, 1))).toContain('no');
    typed(s, 'o'); submit(s);
    run(s, 300);
    expect(s.status).toBe('won');
  });
  it('any words will do: the one through the golden letter counts as two, and the list stands in for the board', () => {
    const s = table(read('* castel s 4'));
    say(s, 'lac');
    expect(run(s, 1)).toContainEqual(expect.objectContaining({ type: 'listed', word: 'lac', gold: false }));
    say(s, 'lac');
    expect(types(run(s, 1))).toContain('again');
    say(s, 'castel');
    expect(run(s, 1)).toContainEqual(expect.objectContaining({ type: 'listed', word: 'castel', gold: true }));
    say(s, 'case');
    run(s, 400);
    expect(s.status).toBe('won');
  });
  it('syllables are joined whole', () => {
    const s = table(read('~ ca,să,ma ca-să10 ma-să11'));
    expect(s.stones.map((q) => q.ch).sort()).toEqual(['ca', 'ma', 'să']);
    const id = (ch: string) => s.stones.find((q) => q.ch === ch)!.id;
    s.path = [id('ca'), id('să')]; submit(s);
    expect(run(s, 1)).toContainEqual(expect.objectContaining({ type: 'found', word: 'casă' }));
  });
  it('mirrors stand two and two, a ladder changes a letter at a time, a sentence waits for its word', () => {
    expect(layBoard(read('< podcal pod dop cal lac')[0]!).slots.map((q) => [q.word, q.card])).toEqual([['pod', 'none'], ['dop', 'mirror'], ['cal', 'none'], ['lac', 'mirror']]);
    for (const [line, words] of [['= calpr cal cap car', ['cal', 'cap', 'car']], ['" lapter lapte Pisica bea ____.', ['lapte']]] as const) {
      const s = table(read(line));
      for (const w of words) { if (!s.slots.find((q) => q.word === w)!.got) say(s, w); run(s, 120); }
      run(s, 200);
      expect(s.status, line).toBe('won');
    }
  });
  it('rounds follow one another, with letters of their own', () => {
    const s = table(read('+ cal cal10', '+ sac sac10'));
    say(s, 'cal');
    const seen = run(s, 400);
    expect(seen).toContainEqual(expect.objectContaining({ type: 'round' }));
    expect(s.round).toBe(1);
    expect(s.stones.map((q) => q.ch).sort().join('')).toBe('acs');
    say(s, 'sac'); run(s, 400);
    expect(s.status).toBe('won');
  });
  it('the last board of a unit opens its picture before it is won', () => {
    const s = table(read('+ cal cal10'), { feast: true });
    say(s, 'cal');
    const seen: string[] = [];
    for (let i = 0; i < 900 && s.status !== 'won'; i++) seen.push(...types(run(s, 1)));
    expect(seen).toContain('feast'); expect(s.status).toBe('won');
  });
});

describe('what a leaf costs', () => {
  it('a try while a friend helps costs none, and asking is always free', () => {
    const s = level('u3-3'); const full = s.leaves;
    ask(s); say(s, 'aeo');
    expect(s.leaves).toBe(full);
    expect(outcomeOf(s).stars).toBe(0);
  });
  it('the second star asks for a word for the jar, or to do without help', () => {
    const jar = level('u7-3'); expect(jar.cfg.more).toBeGreaterThan(0); expect(rulesKept(jar)[0]).toBe(false);
    const own = level('u2-1'); expect(own.cfg.more).toBe(0); expect(rulesKept(own)[0]).toBe(true);
    ask(own); expect(rulesKept(own)[0]).toBe(false);
    const twice = level('u4-1'); expect(twice.cfg.asks).toBe(2);
    expect([0, 2, 3].map((n) => { twice.asked = n; return rulesKept(twice)[0]; })).toEqual([true, true, false]);
  });
});

describe('a level’s crate', () => {
  it('every aim starts with a word that lies there, and the golden letters are as many as asked for', () => {
    for (const [id, aim] of [['u2-4', 'low'], ['u4-4', 'gold'], ['u5-4', 'long'], ['u6-4', 'animals']] as const) {
      const s = level(id); rest(s);
      expect(s.crate!.aim, id).toBe(aim);
      expect(s.lying!.length, id).toBeGreaterThan(0);
      if (aim === 'gold') expect(s.stones.filter((a) => a.gold).length).toBeGreaterThan(0);
    }
  });
  it('the endless one tells when the sack is empty', () => {
    const s = crate('calm', 'ro', 4); s.sack = 1;
    rest(s);
    const w = s.lying![0]!; s.path = [...w.ids]; submit(s);
    expect(types(run(s, 400))).toContain('last');
  });
});
