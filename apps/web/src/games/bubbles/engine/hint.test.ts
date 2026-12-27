import { describe, expect, it } from 'vitest';
import { bestShot } from './bot';
import { configFromLevel } from './config';
import { aimAt, createGame, fire, swap, tick } from './game';
import { LEVELS } from './levels';
import type { GameState } from './types';

const still = (s: GameState) => { for (let i = 0; i < 400 && s.shot.on; i++) tick(s); };

describe('the shot that is shown', () => {
  it('wins every level when it is followed, a little off as a child aims', () => {
    for (const level of LEVELS) {
      const s = createGame(configFromLevel(level));
      for (let n = 0; n < 200 && s.status === 'playing'; n++) {
        const shot = bestShot(s)!;
        expect(shot, level.id).not.toBeNull();
        if (shot.swap) { swap(s); tick(s); }
        // (a hand is never quite there: a little to one side, then to the other)
        aimAt(s, shot.angle + (n % 2 ? 0.012 : -0.012));
        const out = () => s.popped + s.dropped + s.flies;
        const was = out();
        fire(s);
        tick(s);
        still(s);
        // what it says pops, pops
        if (shot.pops.length && s.status === 'playing') expect(out() - was, `${level.id} ${n}`).toBeGreaterThanOrEqual(shot.pops.length);
      }
      expect(s.status, level.id).toBe('won');
    }
  }, 20_000);

  it('leaves the run as it was', () => {
    const s = createGame(configFromLevel(LEVELS[8]!));
    const was = JSON.stringify(s);
    bestShot(s);
    expect(JSON.stringify(s)).toBe(was);
  });
});
