import { describe, expect, it } from 'vitest';
import { BOOK, LEX, level, rest, run, typed } from '../dev/testing';
import { botMove, newMind } from './bot';
import { configForEndless } from './config';
import { JOKER_EVERY, WISH, ask, createGame, reach, stoneById, submit } from './game';
import { Lexicon } from './lexicon';
import { LEVELS } from './levels';
import { outcomeOf } from './scoring';
import { meant, wordsIn } from './search';
import { JOKER, type GameState } from './types';

const endless = (seed = 3, d: 'calm' | 'classic' | 'turbo' = 'classic', loc: 'ro' | 'en' = 'ro'): GameState =>
  createGame(configForEndless(d, loc, seed, new Set(Object.keys(BOOK[loc].clues))), LEX[loc]);
const say = (s: GameState, ids: readonly number[]): void => { for (const id of ids) reach(s, id); submit(s); };
const isBird = (s: GameState, id: number): boolean => stoneById(s, id)!.ch === JOKER;
const birds = (s: GameState): number => s.stones.filter((a) => a.ch === JOKER).length;

describe('the ladybird (D-254)', () => {
  const lex = new Lexicon(['cal', 'sare'], ['cel', 'sari']);

  it('stands for the letter that makes a word: a common one first, and one that is asked for before that', () => {
    expect(meant(lex, ['c', JOKER, 'l'])).toBe('cal');
    expect(meant(lex, ['c', JOKER, 'l'], (w) => w === 'cel')).toBe('cel');
    expect(meant(lex, ['s', 'a', 'r', JOKER])).toBe('sare');
    expect(meant(lex, ['x', JOKER, 'l'])).toBeNull();
  });

  it('is counted among the words that lie there, but not where a letter does as well', () => {
    const next = [[1, 2, 3], [0, 2, 3], [0, 1, 3], [0, 1, 2]];
    const found = wordsIn({ ch: ['c', 'a', 'l', JOKER], next }, lex);
    expect(found.get('cal')).toMatchObject({ wild: false, ids: [0, 1, 2] });
    expect(found.get('cel')).toMatchObject({ wild: true, ids: [0, 3, 2] });
  });

  it('comes in endless after six words with no empty try before them, one at a time', () => {
    const s = endless(5);
    const word = () => { say(s, s.lying!.find((q) => !q.wild)!.ids); return rest(s); };
    rest(s);
    word(); word();
    expect(s.clean).toBe(2);
    // a try that finds nothing takes nothing away: the word after it is just not counted
    s.missRow = 1;
    word();
    expect(s.clean).toBe(2);
    for (let i = 3; i < JOKER_EVERY; i++) word();
    expect(birds(s)).toBe(0);
    expect(word().filter((e) => e.type === 'joker')).toHaveLength(1);
    expect(birds(s)).toBe(1);
    for (let i = 0; i < JOKER_EVERY + 1; i++) word();
    expect(birds(s)).toBeLessThanOrEqual(1);
  });

  it('becomes the letter as the word is said, and is counted among what the quests ask', () => {
    const s = level('u5-4');
    rest(s);
    expect(birds(s)).toBe(1);
    const w = s.lying!.find((q) => q.wild && q.word.length > 3)!;
    const bird = w.ids.find((id) => isBird(s, id))!;
    say(s, w.ids);
    const became = s.events.find((e) => e.type === 'became');
    const found = s.events.find((e) => e.type === 'found');
    if (became?.type !== 'became' || found?.type !== 'found') throw new Error('nothing was found');
    expect(became.id).toBe(bird);
    expect(LEX.ro.has(found.word)).toBe(true);
    expect(found.word[w.ids.indexOf(bird)]).toBe(became.ch);
    expect(s.got).toBe(1);
    expect(outcomeOf(s).powerUpsUsed).toBe(1);
  });

  it('typed, she is the letter that was typed', () => {
    let done = 0;
    for (let seed = 1; seed < 30 && !done; seed++) {
      const s = level('u5-4', 'ro', seed);
      rest(s);
      const w = s.lying!.find((q) => q.wild && q.word.length === 4 && meant(LEX.ro, q.ids.map((id) => stoneById(s, id)!.ch)) !== q.word);
      if (!w || !typed(s, w.word) || !s.path.some((id) => isBird(s, id))) continue;
      submit(s);
      expect(s.longest).toBe(w.word);
      done++;
    }
    expect(done).toBe(1);
  });

  it('a friend who is asked points at a word of letters while there is one', () => {
    for (let seed = 1; seed < 8; seed++) {
      const s = level('u5-4', 'ro', seed);
      rest(s);
      ask(s);
      if (s.lying!.some((q) => !q.wild && q.word.length > 3)) expect(s.hint!.ids.some((id) => isBird(s, id)), `seed ${seed}`).toBe(false);
    }
  });

  it('is met with a tip in the forest’s crate, then in the snowy one', () => {
    for (const loc of ['ro', 'en'] as const) {
      const where = LEVELS.filter((l) => BOOK[loc].rounds.get(l.id)!.some((r) => r.jokers));
      expect(where.map((l) => l.id)).toEqual(['u5-4', 'u7-4']);
      expect(where[0]!.idea).toBe('joker');
    }
  });
});

describe('the picture a friend holds up (D-254)', () => {
  /** Plays on until a picture is held up. */
  const until = (s: GameState): string | null => {
    const mind = newMind(2);
    for (let i = 0; i < 60 * 120 && s.status === 'playing'; i++) {
      if (s.wish && s.lying) { s.path = []; return s.wish; }
      botMove(s, mind);
      run(s, 1);
    }
    return null;
  };

  it('is of a word that lies there; found, it counts twice and brings letters for the sack', () => {
    let seen = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const s = endless(seed);
      const word = until(s);
      if (!word) continue;
      seen++;
      expect(s.words).toBeGreaterThanOrEqual(WISH.first);
      expect(BOOK.ro.clues[word]).toBeTruthy();
      const { ids } = s.lying!.find((q) => q.word === word)!;
      const { sack, score } = s;
      const gold = ids.some((id) => stoneById(s, id)!.gold);
      const plain = [0, 0, 0, 30, 60, 100, 150, 210][word.length]!;
      say(s, ids);
      expect(s.events).toContainEqual({ type: 'granted', word, letters: WISH.letters });
      expect(s.score - score).toBe(plain * 2 * (gold ? 2 : 1));
      expect(s.sack).toBe(sack - word.length + s.crate!.back[word.length]! + WISH.letters);
      expect(s.wish).toBeNull();
      expect(s.wishAt).toBe(s.words + WISH.every);
    }
    expect(seen).toBeGreaterThan(3);
  });

  it('is taken down without a word when its letters have gone apart, and costs nothing', () => {
    let gone = 0;
    for (let seed = 1; seed < 12 && !gone; seed++) {
      const s = endless(seed);
      const word = until(s);
      if (!word) continue;
      const mine = s.lying!.find((q) => q.word === word)!.ids;
      const other = s.lying!.find((q) => q.word !== word && q.ids.some((id) => mine.includes(id)));
      if (!other) continue;
      say(s, other.ids);
      const ev = rest(s);
      if (s.wish === word) continue;
      gone++;
      expect(ev).toContainEqual({ type: 'wish', word: null });
      expect(ev.some((e) => e.type === 'no' || e.type === 'granted')).toBe(false);
    }
    expect(gone).toBe(1);
  });

  it('is not held up in a level', () => {
    const s = level('u5-4');
    rest(s);
    expect(s.cfg.wishes).toBeUndefined();
    expect(s.wish).toBeNull();
  });
});
