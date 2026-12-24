import { describe, expect, it } from 'vitest';
import { mulberry } from '../../kit/testChild';
import { botMove } from './bot';
import { configFromLevel } from './config';
import { createGame, dropInto, heldThing, hover, rightBin, tick } from './game';
import { LEVELS } from './levels';
import { rulesKept } from './scoring';

describe('the third star of a long level', () => {
  it.each(LEVELS.filter((l) => l.unit > 3).map((l) => [l.id, l] as const))('%s: a child who puts one thing in ten into the wrong container has it now and then', (_id, def) => {
    let stars = 0;
    for (let k = 0; k < 40; k++) {
      const r = mulberry(k * 53 + 11);
      const s = createGame(configFromLevel(def, k * 7919 + 3));
      while (s.status === 'playing' && s.timeMs < 1_200_000) {
        const held = s.phase === 'play' && s.step % 15 === 0 ? heldThing(s) : null;
        if (held && r() < 0.05) {
          // (a turn of the hand is two moves, so one in twenty of them is one thing in ten)
          const wrong = (rightBin(s, held) + 1) % s.bins.length;
          hover(s, wrong);
          dropInto(s, wrong);
        } else botMove(s);
        tick(s);
      }
      if (rulesKept(s)[1]) stars++;
    }
    expect(stars / 40).toBeGreaterThanOrEqual(0.25);
  });
});
