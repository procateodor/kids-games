import { describe, expect, it } from 'vitest';
import { newClock, recordFalls } from './run';

describe('the record of an endless run', () => {
  const run = (score: number, status = 'playing') => ({ ...newClock(), s: { score, status } });
  it('falls once, at the step that passes it', () => {
    const r = run(90);
    expect(recordFalls(r, 'endless', 100)).toBe(false);
    r.s.score = 100;
    expect(recordFalls(r, 'endless', 100)).toBe(false);
    r.s.score = 101;
    expect(recordFalls(r, 'endless', 100)).toBe(true);
    r.s.score = 200;
    expect(recordFalls(r, 'endless', 100)).toBe(false);
  });
  it('is not there to beat in a first run or on a level, and is left to the result once the run is over', () => {
    expect(recordFalls(run(50), 'endless', 0)).toBe(false);
    expect(recordFalls(run(50), 'endless')).toBe(false);
    expect(recordFalls(run(50), 'adventure', 10)).toBe(false);
    expect(recordFalls(run(50, 'lost'), 'endless', 10)).toBe(false);
  });
});
