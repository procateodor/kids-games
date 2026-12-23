import { describe, expect, it } from 'vitest';
import { placeOf } from './place';

describe('the place a run is drawn in', () => {
  it('is the unit of its level', () => {
    expect(placeOf({ levelId: 'u1-8' })).toBe(1);
    expect(placeOf({ levelId: 'u2-3' })).toBe(2);
    expect(placeOf({ levelId: 'u3-1' })).toBe(3);
    // a game with more units than places stays in the last one
    expect(placeOf({ levelId: 'u12-1' })).toBe(3);
  });

  it('goes with the difficulty in an endless run', () => {
    expect((['calm', 'classic', 'turbo'] as const).map((difficulty) => placeOf({ levelId: `endless-${difficulty}`, difficulty }))).toEqual([1, 2, 3]);
    expect(placeOf({})).toBe(1);
  });
});
