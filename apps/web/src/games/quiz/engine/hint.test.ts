import { describe, expect, it } from 'vitest';
import { createGame } from './game';
import { crossOut, toCross } from './hint';
import type { GameConfig, Question } from './types';

const q = (right: number, n = 4): Question => ({ id: 'x', key: 'x', idea: 'x', grade: 1, options: Array.from({ length: n }, (_, i) => `${i}`), right } as unknown as Question);
const game = (question: Question) => createGame({ mode: 'adventure', levelId: 'u1-1', seed: 4, questions: [question], need: 1, lifelines: ['half', 'friend'] } as unknown as GameConfig);

describe('the answer the friend crosses out', () => {
  it('is always a wrong one, and two answers stay to choose from', () => {
    for (const n of [2, 3, 4]) for (let right = 0; right < n; right++) {
      const s = game(q(right, n));
      while (crossOut(s)) { /* as often as it can */ }
      const stay = s.cfg.questions[0]!.options.map((_, i) => i).filter((i) => !s.hidden[i]);
      expect(stay).toContain(right);
      expect(stay.length).toBe(2);
      expect([s.used, s.left.length]).toEqual([0, 2]);
    }
  });

  it('is not the one a friend points at while there is another, and none while he thinks', () => {
    const s = game(q(0));
    s.hint = 3;
    expect(toCross(s)).toBe(2);
    s.hintIn = 10;
    expect(toCross(s)).toBe(-1);
  });
});
