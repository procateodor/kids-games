import { describe, expect, it } from 'vitest';
import { configForEndless } from './config';
import { BOOST, BOOSTS, BOOST_PUZZLES, applyBoosts, createGame, movesLeft, press, secondsLeft, tick } from './game';
import { HINTS } from './config';
import { carried, solve } from './solver';
import { board, isDone } from './game';
import type { GameState } from './types';

/* Coșurile's boosts (D-174): more moves, time and hints on each of the run's first three puzzles. */

/** Sorts the puzzle on the board by its shortest way, then waits for the next one. */
const sortIt = (s: GameState) => {
  const way = solve(board(s))!;
  for (const m of way) { press(s, m.from); press(s, m.to); }
  const n = s.puzzle;
  for (let i = 0; i < 400 && s.puzzle === n; i++) tick(s);
};

describe('Coșurile\'s boosts', () => {
  it('offers moves and hints everywhere, time where a clock runs', () => {
    expect(BOOSTS).toEqual({ calm: ['moves', 'hints'], classic: ['moves', 'time', 'hints'], turbo: ['moves', 'time', 'hints'] });
  });

  it('adds moves, seconds and hints to the first three puzzles, and nothing after', () => {
    const plain = createGame(configForEndless('classic', 8));
    const s = createGame(configForEndless('classic', 8));
    applyBoosts(s, ['moves', 'time', 'hints']);
    for (let n = 1; n <= BOOST_PUZZLES + 1; n++) {
      expect(s.puzzle).toBe(n);
      const on = n <= BOOST_PUZZLES;
      expect(movesLeft(s)).toBe(movesLeft(plain)! + (on ? BOOST.moves : 0));
      expect(secondsLeft(s)).toBe(secondsLeft(plain)! + (on ? BOOST.ms / 1000 : 0));
      expect(s.hintsLeft).toBe(HINTS + (on ? BOOST.hints : 0));
      sortIt(s);
      sortIt(plain);
    }
    // what a sorted puzzle pays is counted from its own limits: the boosted run scored the same
    expect(s.score).toBe(plain.score);
  });

  it('a puzzle runs out of moves later with the boost', () => {
    const plain = createGame(configForEndless('calm', 3));
    const s = createGame(configForEndless('calm', 3));
    applyBoosts(s, ['moves']);
    // the first move the rules allow, again and again (back and forth between two baskets) until the moves run out
    const shuffle = (g: GameState) => {
      for (let i = 0; i < 200 && g.status === 'playing'; i++) {
        const n = g.baskets.length;
        let made = false;
        for (let from = 0; from < n && !made; from++) {
          if (isDone(g, from)) continue;
          for (let to = 0; to < n && !made; to++) if (to !== from && carried(board(g), from, to)) { press(g, from); press(g, to); made = true; }
        }
        if (!made) break;
      }
    };
    shuffle(plain);
    shuffle(s);
    expect(plain.status).toBe('lost');
    expect(s.status).toBe('lost');
    expect(s.moves).toBe(plain.moves + BOOST.moves);
  });

  it('time where no clock runs, or none of its boosts, change nothing', () => {
    const a = createGame(configForEndless('calm', 5));
    const b = createGame(configForEndless('calm', 5));
    applyBoosts(b, ['time', 'shield']);
    expect(b.extraMs).toBe(0);
    expect(secondsLeft(b)).toBe(secondsLeft(a));
    expect(movesLeft(b)).toBe(movesLeft(a));
  });
});
