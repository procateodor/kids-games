import { describe, expect, it } from 'vitest';
import { configFromLevel, ease } from './config';
import { LEVELS } from './levels';

describe('a level lost before', () => {
  const turns = LEVELS.find((l) => l.turnLimit)!;
  const timed = LEVELS.find((l) => l.timeLimitSec)!;

  it('gives more tries, then no limit', () => {
    const at = (help: number) => { const cfg = configFromLevel(turns, 1); const said = ease(cfg, help); return [cfg.turnLimit, said]; };
    expect(at(0)).toEqual([turns.turnLimit, null]);
    expect(at(1)).toEqual([turns.turnLimit! + 2, { turns: 2 }]);
    expect(at(2)).toEqual([turns.turnLimit! + 4, { turns: 4 }]);
    expect(at(3)).toEqual([0, 'free']);
  });

  it('gives a clock half its time more at each step', () => {
    const cfg = configFromLevel(timed, 1);
    expect(ease(cfg, 2)).toBe('time');
    expect(cfg.clockMs).toBe(timed.timeLimitSec! * 2000);
  });

  it('leaves the levels nobody can lose as they are', () => {
    expect(ease(configFromLevel(LEVELS[0]!, 1), 3)).toBeNull();
  });
});
