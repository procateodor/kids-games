import { describe, expect, it } from 'vitest';
import { makeBot } from './bot';
import { configFromLevel } from './config';
import { createGame, hold, tick } from './game';
import { LEVELS } from './levels';
import { EMPTY_SAVE, loadoutOf, partsDue } from './save';

/**
 * The same sky by keys as by finger. The simulated player tells the rocket a place, as a finger or the mouse does;
 * a child at the keys holds a way, looks where the rocket has come to a few times a second and lets go a little late.
 * The stage two visits by keys were lost on (u6-3) must be won that way too, not only by a place that is reached exactly.
 */
function byKeys(id: string, k: number, every = 10, wobble = 0.15, behind = 0): string {
  const at = LEVELS.findIndex((l) => l.id === id);
  const def = LEVELS[at]!;
  const tier = partsDue(at + 1) - behind;
  const s = createGame(configFromLevel(def, loadoutOf({ ...EMPTY_SAVE, parts: { nose: tier, hull: tier, wings: tier, engine: tier, lamp: tier } })));
  const think = makeBot({ every: every + (k % 5), wobble });
  const seen: Array<{ at: number; x: number; y: number }> = [];
  let to: { x: number; y: number } | null = null;
  let press: { at: number; hx: number; hy: number } | null = null;
  while (s.status === 'playing' && s.timeMs < 240_000) {
    const { hx, hy } = s.input;
    think(s);
    if (!Number.isNaN(s.input.tx)) seen.push({ at: s.step + 12 + (k % 4), x: s.input.tx, y: s.input.ty });
    s.input.tx = s.input.ty = NaN;
    while (seen.length && seen[0]!.at <= s.step) to = seen.shift()!;
    if (to && s.step % 7 === 0) {
      const dx = to.x - s.rocket.x;
      const dy = to.y - s.rocket.y;
      press = { at: s.step + 4, hx: Math.abs(dx) < 0.3 ? 0 : Math.sign(dx), hy: Math.abs(dy) < 0.4 ? 0 : Math.sign(dy) };
    }
    if (press && press.at <= s.step) { hold(s, press.hx, press.hy); press = null; } else hold(s, hx, hy);
    tick(s);
  }
  return s.status;
}

describe('the sky’s guardians by the keyboard', () => {
  it('a careful child at the keys wins a stage half way along the path in most of its flights', () => {
    const flights = [0, 1, 2, 3, 4, 5].map((k) => byKeys('u6-3', k));
    expect(flights.filter((f) => f === 'won').length).toBeGreaterThanOrEqual(4);
  });

  // (D-234: the stage of a cloud that hides, by a careful child whose rocket is a step or two behind; big clouds that light
  // lane after lane, by a careless one: each was lost far more than those beside it)
  it.each([['u6-1', 10, 0.15, 1, 18], ['u6-4', 10, 0.15, 2, 12], ['u5-8', 36, 0.6, 0, 15], ['u6-8', 36, 0.6, 0, 15], ['u8-8', 36, 0.6, 0, 12]] as const)('%s is no wall beside its neighbours', (id, every, wobble, behind, least) => {
    let won = 0;
    for (let k = 0; k < 24; k++) if (byKeys(id, k, every, wobble, behind) === 'won') won++;
    expect(won).toBeGreaterThanOrEqual(least);
  });
});
