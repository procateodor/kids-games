import { describe, expect, it } from 'vitest';
import { configFromLevel } from './config';
import { createGame, feed, pickTool, pointAt, press, tick } from './game';
import { wayOn } from './hint';
import { LEVELS } from './levels';

describe('what is shown to help the friend in the tub', () => {
  it('done as shown, finishes every level with no wrong pick', () => {
    for (const level of LEVELS) {
      const s = createGame(configFromLevel(level));
      for (let i = 0; i < 40_000 && s.status === 'playing'; i++) {
        const way = wayOn(s);
        if (!way) { press(s, false); tick(s); continue; }
        if (way.do === 'feed') { press(s, false); feed(s, way.i); tick(s); continue; }
        if (way.tool) pickTool(s, way.tool);
        // rubbed to and fro across the spot, as the hand does
        pointAt(s, way.x + Math.sin(i * 0.7) * way.r, way.y);
        press(s, true);
        tick(s);
      }
      expect(s.status, level.id).toBe('won');
      expect(s.misses, level.id).toBe(0);
    }
  });
});
