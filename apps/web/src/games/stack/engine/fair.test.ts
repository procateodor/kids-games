import { describe, expect, it } from 'vitest';
import { mulberry, wobble, type Rand } from '../../kit/testChild';
import { botTarget } from './bot';
import { configFromLevel } from './config';
import { createGame, drop, nextX, tick } from './game';
import { LEVELS } from './levels';
import { rulesKept } from './scoring';
import type { GameState, LevelDef } from './types';

/** A child of average hands: it lets the plank go a little early or late, by about a twelfth of a second. */
function built(r: Rand, def: LevelDef): GameState {
  const s = createGame(configFromLevel(def));
  let off: number | null = null;
  while (s.status === 'playing' && s.timeMs < 300_000) {
    if (s.phase !== 'moving') off = null;
    else {
      off ??= wobble(r) * 5;
      const v = nextX(s) - s.mover!.x;
      if (v && Math.abs((botTarget(s) - s.mover!.x) / v + off) <= 0.51) drop(s);
    }
    tick(s);
  }
  return s;
}

describe('the second star in the wind', () => {
  it.each(LEVELS.filter((l) => l.unit === 3).map((l) => [l.id, l] as const))('%s: a child of average hands has it about every other time', (_id, def) => {
    let stars = 0;
    let won = 0;
    for (let k = 0; k < 80; k++) { const s = built(mulberry(k * 97 + 5), def); if (s.status === 'won') { won++; if (rulesKept(s)[0]) stars++; } }
    expect(won).toBeGreaterThan(60);
    expect(stars / won).toBeGreaterThanOrEqual(0.4);
  });
});
