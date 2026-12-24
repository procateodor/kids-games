import { describe, expect, it } from 'vitest';
import { LEX, level, run, typed } from '../dev/testing';
import { CLUES } from '../clues';
import { WORDS_LEVEL_COUNT } from '../count';
import { hasPicture } from '../render/pictures';
import { botMove, newMind } from './bot';
import { extent, faults, layBoard } from './board';
import { ask, back, reach, shuffle, spelt, submit, tap } from './game';
import { LEVELS } from './levels';
import { wordsUsable } from './lexicon';
import { outcomeOf, rulesKept } from './scoring';

const LOCALES = ['ro', 'en'] as const;
const say = (s: ReturnType<typeof level>, word: string) => { typed(s, word); submit(s); };

describe.each(LOCALES)('the levels in %s', (loc) => {
  it.each(LEVELS.map((l) => [l.id, l] as const))('%s: crosses rightly, fits a phone, has a picture and a clue for each word, and more words than it asks for', (_, l) => {
    const b = l.board[loc];
    expect(faults(b)).toEqual([]);
    const { cells, slots } = layBoard(b.put);
    const e = extent(cells, slots);
    expect(Math.max(e.w, e.h)).toBeLessThanOrEqual(7);
    for (const [w] of b.put) { expect(LEX[loc].has(w), w).toBe(true); expect(hasPicture(w), w).toBe(true); expect(CLUES[loc][w], w).toBeTruthy(); }
    expect(new Set(b.put.map(([w]) => w)).size).toBe(b.put.length);
    // the jar can be filled
    const more = wordsUsable(LEX[loc], b.letters).filter((w) => !b.put.some(([v]) => v === w));
    expect(more.length).toBeGreaterThanOrEqual(l.more * 2);
  });
  it.each(LEVELS.map((l) => [l.id]))('%s: the autopilot wins it', (id) => {
    const s = level(id, loc); const mind = newMind();
    for (let i = 0; i < 60 * 40 && s.status === 'playing'; i++) { botMove(s, mind); run(s, 1); }
    expect(s.status).toBe('won');
    expect(outcomeOf(s)).toMatchObject({ won: true });
  });
});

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
    const s = level('u1-1');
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
    const s = level('u1-1');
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
    const s = level('u1-1');
    say(s, 'cal'); say(s, 'lac');
    const seen = run(s, 260);
    expect(seen.filter((e) => e.type === 'whole')).toHaveLength(2);
    expect(s.status).toBe('won');
  });

  it('a good word that is not on the board goes in the jar, once', () => {
    const s = level('u1-4');
    say(s, 'case'); say(s, 'case');
    expect(run(s, 1).map((e) => e.type)).toEqual(expect.arrayContaining(['jar', 'again']));
    expect(s.jar).toEqual(['case']);
    expect(s.leaves).toBe(s.cfg.leaves);
  });

  it('a try that finds nothing costs one leaf, the same again costs none, two letters cost none, and a word grows one back', () => {
    const s = level('u1-4');
    say(s, 'aes'); say(s, 'aes'); say(s, 'ec');
    expect(s.leaves).toBe(s.cfg.leaves - 1);
    expect(s.misses).toBe(1);
    say(s, 'ceas');
    expect(s.leaves).toBe(s.cfg.leaves);
  });

  it('is over, kindly, only when every leaf has fallen', () => {
    const s = level('u3-1');
    const letters = s.stones.map((q) => q.ch);
    let n = 0;
    for (const a of letters) for (const b of letters) for (const c of letters) {
      const w = a + b + c;
      if (new Set(w).size < 3 || LEX.ro.has(w) || s.leaves <= 0) continue;
      say(s, w); n++;
    }
    expect(n).toBe(s.cfg.leaves);
    run(s, 60);
    expect(s.status).toBe('lost');
  });

  it('mixed letters are the same letters in other places', () => {
    const s = level('u3-1');
    const was = s.stones.map((q) => q.seat);
    shuffle(s);
    expect(s.stones.map((q) => q.seat)).not.toEqual(was);
    expect(s.stones.map((q) => q.seat).sort()).toEqual([0, 1, 2, 3, 4, 5]);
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
    const s = level('u3-1');
    const slot = s.slots.findIndex((q) => q.word === 'stea');
    ask(s, slot);
    expect(s.hint).toMatchObject({ slot, n: 1 });
    expect(spelt(s, s.hint!.ids)).toBe('stea');
    ask(s, slot);
    expect(s.hint!.n).toBe(2);
    expect(s.slots[slot]!.cells.map((c) => s.cells[c]!.told).slice(0, 3)).toEqual([true, true, false]);
    expect(s.asked).toBe(2);
  });
});
