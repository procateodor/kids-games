import { describe, expect, it } from 'vitest';
import { configFromLevel } from './config';
import { asking, createGame, current, tellTotal, tick } from './game';
import { showWay } from './hint';
import { LEVELS } from './levels';

describe('„Arată-mi”', () => {
  it('counts aloud to the end and points at the answer in every kind of task, and is no wrong try', () => {
    const seen = new Set<string>();
    for (const level of LEVELS) {
      const s = createGame(configFromLevel(level));
      const form = `${current(s).kind} ${current(s).form}`;
      if (seen.has(form)) continue;
      seen.add(form);
      expect(showWay(s)).toBe(false); // (nothing is asked yet)
      while (!asking(s)) tick(s);
      expect(showWay(s)).toBe(true);
      expect(s.hint).toBe(true);
      const total = tellTotal(current(s));
      let told = 0;
      for (let i = 0; i < 1500 && s.told < total; i++) for (const e of tick(s)) if (e.type === 'tell') told = e.n;
      expect(told, form).toBe(total);
      expect([s.wrongs, s.misses, s.queue.length]).toEqual([0, 0, createGame(configFromLevel(level)).queue.length]);
    }
    expect(seen.size).toBeGreaterThan(4);
  });
});
