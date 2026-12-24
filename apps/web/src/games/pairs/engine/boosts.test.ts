import { describe, expect, it } from 'vitest';
import { configForEndless } from './config';
import { BOOSTS, BOOST_MISTAKES, BOOST_PEEK_BOARDS, BOOST_TIME_MS, applyBoosts, createGame, partnerOf, tick, turn } from './game';
import type { GameState } from './types';

/* Perechile's boosts (D-174), each at the run's start. */

/** Finds every pair of the board on the table (the run moves on to the next board after a moment). */
const clearBoard = (s: GameState) => {
  for (const c of s.cards) {
    if (c.matched) continue;
    turn(s, c.id);
    turn(s, partnerOf(s, c).id);
  }
};
/** Two cards of different pairs, the second one already seen: a mistake. */
const mistake = (s: GameState) => {
  const a = s.cards.find((c) => !c.matched)!;
  const b = s.cards.find((c) => !c.matched && c.pair !== a.pair)!;
  b.seen = true;
  turn(s, a.id);
  turn(s, b.id);
  turn(s, a.id); // turns the two back at once
};
const untilNextBoard = (s: GameState) => { const board = s.board; for (let i = 0; i < 400 && s.board === board; i++) tick(s); };

describe('Perechile\'s boosts', () => {
  it('offers the peek everywhere, mistakes in calm and time where a clock runs', () => {
    expect(BOOSTS).toEqual({ calm: ['peek', 'mistakes'], classic: ['peek', 'time'], turbo: ['peek', 'time'] });
  });

  it('the peek shows the board on the table at once, and the next boards with no peek of their own', () => {
    const s = createGame(configForEndless('classic', 4));
    expect(s.stage).toBe('play');
    applyBoosts(s, ['peek']);
    expect(s.stage).toBe('peek');
    expect(s.cards.every((c) => c.up && c.seen)).toBe(true);
    const shown: boolean[] = [true];
    for (let b = 1; b < BOOST_PEEK_BOARDS + 1; b++) {
      turn(s, 0); // ends the peek
      clearBoard(s);
      untilNextBoard(s);
      shown.push(s.stage === 'peek');
    }
    // three boards in all, then the run is as it was
    expect(shown).toEqual([true, true, true, false]);
  });

  it('in calm the peek waits for the boards that have none of their own', () => {
    const s = createGame(configForEndless('calm', 4));
    applyBoosts(s, ['peek']);
    expect(s.peeksLeft).toBe(BOOST_PEEK_BOARDS);
  });

  it('time goes on the clock where there is one; none where there is none', () => {
    const s = createGame(configForEndless('turbo', 2));
    const before = s.clockMs;
    applyBoosts(s, ['time']);
    expect(s.clockMs).toBe(before + BOOST_TIME_MS);
    const calm = createGame(configForEndless('calm', 2));
    applyBoosts(calm, ['time']);
    expect(calm.clockMs).toBe(0);
  });

  it('time given stays given: a pair found on a clock past its top never takes any away', () => {
    for (const difficulty of ['classic', 'turbo'] as const) {
      const s = createGame(configForEndless(difficulty, 7));
      applyBoosts(s, ['time']);
      const before = s.clockMs;
      expect(before).toBeGreaterThan(s.cfg.clockCapMs);
      const a = s.cards[0]!;
      turn(s, a.id);
      turn(s, partnerOf(s, a).id);
      expect(s.found, difficulty).toBe(1);
      expect(s.clockMs, difficulty).toBe(before);
    }
  });

  it('two more mistakes in calm: the run ends two mistakes later', () => {
    const plain = createGame(configForEndless('calm', 9));
    const boosted = createGame(configForEndless('calm', 9));
    applyBoosts(boosted, ['mistakes']);
    for (const s of [plain, boosted]) {
      // a board big enough to make mistakes on, its peek over
      while (s.spec.pairs < 4) { if (s.stage === 'peek') turn(s, 0); clearBoard(s); untilNextBoard(s); }
      if (s.stage === 'peek') turn(s, 0);
    }
    for (let i = 0; i < plain.cfg.mistakeBudget; i++) { mistake(plain); mistake(boosted); }
    expect(plain.status).toBe('lost');
    expect(boosted.status).toBe('playing');
    for (let i = 0; i < BOOST_MISTAKES; i++) mistake(boosted);
    expect(boosted.status).toBe('lost');
  });

  it('a run with none of its boosts is the run as it was', () => {
    const a = createGame(configForEndless('classic', 5));
    const b = createGame(configForEndless('classic', 5));
    applyBoosts(b, ['shield', 'chance']);
    expect(b).toEqual(a);
  });
});
