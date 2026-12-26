import { describe, expect, it } from 'vitest';
import { mulberry, type Rand } from '../../kit/testChild';
import { botFly } from './bot';
import { configFromLevel } from './config';
import { createGame, helped, setThrust, tick } from './game';
import { LEVELS } from './levels';
import type { GameState, LevelDef } from './types';

/** A small child at the thrusters: the way it means to fly changes only now and then, and its fingers follow late; slower or quicker from child to child. */
function flownBy(r: Rand, def: LevelDef, help: number): GameState {
  const s = createGame(configFromLevel(def));
  helped(s, help);
  const slow = 0.7 + r() * 1.1;
  const every = Math.round(10 * slow);
  const late = Math.round(11 * slow);
  const queue: Array<{ left: boolean; right: boolean }> = [];
  let want = { ...botFly(s) };
  let away = 0;
  for (let n = 0; s.status === 'playing' && s.timeMs < 240_000; n++) {
    // (now and then it looks away for half a second or so, and its fingers stay as they were)
    if (away > 0) away--;
    else if (r() < 1 / 240) away = Math.round(36 * slow * (0.5 + r()));
    else if (n % every === 0) want = { ...botFly(s) };
    queue.push(want);
    const fire = queue.length > late ? queue.shift()! : queue[0]!;
    setThrust(s, fire.left, fire.right);
    tick(s);
  }
  return s;
}

describe('the flights against the clock', () => {
  const CLOCK = LEVELS.filter((l) => l.timeLimitSec);

  it('there is one in every unit', () => expect(CLOCK.map((l) => l.unit)).toEqual([1, 2, 3]));

  it('help gives a crash forgiven and more time, and none of it changes the flight', () => {
    const s = createGame(configFromLevel(CLOCK[0]!));
    const limit = s.cfg.timeLimitMs;
    helped(s, 0);
    expect([s.spare, s.cfg.timeLimitMs]).toEqual([0, limit]);
    helped(s, 2);
    expect([s.spare, s.cfg.timeLimitMs]).toEqual([2, limit + 40_000]);
    const free = createGame(configFromLevel(LEVELS[0]!));
    helped(free, 3);
    expect([free.spare, free.cfg.timeLimitMs]).toEqual([3, 0]);
  });

  // (a lost level is tried again with one step more of help each time, three at most: kit/help.ts)
  it.each(['u2-7', 'u3-3', 'u3-7', 'u3-8'])('%s is no wall: most small children are through within six tries, as the help grows', (id) => {
    const def = LEVELS.find((l) => l.id === id)!;
    let through = 0;
    for (let k = 0; k < 16; k++) for (let n = 0; n < 6; n++) if (flownBy(mulberry(k * 131 + n * 17 + 7), def, Math.min(3, n)).status === 'won') { through++; break; }
    expect(through / 16).toBeGreaterThanOrEqual(0.75);
  }, 60_000);

  it.each(CLOCK.map((l) => [l.id, l] as const))('%s: a small child with all the help there is gets there about every other time or better', (_id, def) => {
    let won = 0;
    for (let k = 0; k < 24; k++) if (flownBy(mulberry(k * 131 + 7), def, 3).status === 'won') won++;
    expect(won / 24).toBeGreaterThanOrEqual(0.45);
  });
});
