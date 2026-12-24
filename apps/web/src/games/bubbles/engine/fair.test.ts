import { describe, expect, it } from 'vitest';
import { botMove } from './bot';
import { configFromLevel } from './config';
import { createGame, tick } from './game';
import { LEVELS } from './levels';
import { rulesKept } from './scoring';

/** The stars measured with the bot's clumsy hand (a run counted from another shot has other whims, on the same bubbles). */
describe('the stars of the pond', () => {
  it.each(LEVELS.filter((l) => l.unit > 1).map((l) => [l.id, l] as const))('%s: a clumsy player who wins has the second star often and the third now and then', (_id, def) => {
    let won = 0;
    const kept = [0, 0];
    for (let k = 0; k < 24; k++) {
      const s = createGame(configFromLevel(def));
      s.fired = k * 1000;
      while (s.status === 'playing' && s.timeMs < 600_000) { botMove(s, false); tick(s); }
      if (s.status !== 'won') continue;
      won++;
      rulesKept(s).forEach((ok, i) => { if (ok) kept[i]!++; });
    }
    expect(won).toBeGreaterThan(0);
    expect(kept[0]! / won, `second star, ${kept[0]} of ${won}`).toBeGreaterThanOrEqual(0.3);
    expect(kept[1]! / won, `third star, ${kept[1]} of ${won}`).toBeGreaterThanOrEqual(0.12);
  });
});
