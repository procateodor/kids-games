import { describe, expect, it } from 'vitest';
import { configFromLevel } from './config';
import { createGame, dropInto, lift, tick } from './game';
import { thingToShow } from './hint';
import { LEVELS } from './levels';

describe('the thing that is shown, and its container', () => {
  it('done as shown, finishes every level without a miss', () => {
    for (const level of LEVELS) {
      const s = createGame(configFromLevel(level));
      for (let i = 0; i < 30_000 && s.status === 'playing'; i++) {
        tick(s);
        const way = thingToShow(s);
        if (!way) continue;
        lift(s, way.thing.id);
        expect(dropInto(s, way.bin), `${level.id} ${s.round}`).toBe(true);
      }
      expect(s.status, level.id).toBe('won');
      expect(s.misses).toBe(0);
    }
  });
});
