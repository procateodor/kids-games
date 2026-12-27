import { describe, expect, it } from 'vitest';
import { configFromLevel } from './config';
import { createGame, judgeNow, movesLeft, press, rescue, takeHint } from './game';
import { LEVELS } from './levels';

/** Four levels with a limit of moves, one of each kind of board. */
const limited = LEVELS.filter((l) => createGame(configFromLevel(l)).limits.moveLimit).slice(0, 4);

describe('the hint a stuck child gets', () => {
  it('leads to the end from anywhere, with the moves that are missing added, and spends nothing', () => {
    expect(limited.length).toBeGreaterThan(1);
    for (const level of limited) {
      const s = createGame(configFromLevel(level));
      // a child who has wandered: the moves are nearly all gone
      s.moves = s.limits.moveLimit + s.extraMoves - 2;
      const hints = s.hintsLeft;
      for (let i = 0; i < 200 && s.status === 'playing'; i++) {
        judgeNow(s);
        if (s.verdict === 'dead') { rescue(s); continue; }
        const e = takeHint(s, true).find((q) => q.type === 'hint');
        expect(e, level.id).toBeDefined();
        expect(s.way!.length).toBeLessThanOrEqual(movesLeft(s)!);
        if (e?.type === 'hint') { press(s, e.from); press(s, e.to); }
      }
      expect(s.status, level.id).toBe('won');
      expect([s.hintsLeft, s.hintsUsed]).toEqual([hints, 0]);
    }
  });

  it('leaves the third star where it was, and is there when the counted hints are gone', () => {
    const s = createGame(configFromLevel(LEVELS[4]!));
    judgeNow(s);
    s.hintsLeft = 0;
    expect(takeHint(s)).toEqual([]);
    expect(takeHint(s, true).at(-1)?.type).toBe('hint');
    expect(s.hintsUsed).toBe(0);
    s.hintsLeft = 1;
    takeHint(s);
    expect(s.hintsUsed).toBe(1);
  });
});
