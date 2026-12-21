import { describe, expect, it } from 'vitest';
import { DIFFICULTIES, pickBoosts } from './kit/types';
import { BOOST_PRICES } from '@/platform/gamification/constants';
import * as cloud from './cloud/engine/game';
import * as cloudConfig from './cloud/engine/config';
import * as hills from './hills/engine/game';
import * as hillsConfig from './hills/engine/config';
import * as jet from './jet/engine/game';
import * as jetConfig from './jet/engine/config';
import * as rocket from './rocket/engine/game';
import * as rocketConfig from './rocket/engine/config';
import * as runner from './runner/engine/game';
import * as runnerConfig from './runner/engine/config';
import * as snake from './snake/engine/game';
import * as snakeConfig from './snake/engine/config';

/*
 * The boosts of the six games that run until a crash (D-174; the Highway has its own file): each power-up runs from
 * the first step, and one more chance forgives the crash that ends the same run without it. A run is played twice from
 * one seed with the same input, once plain and once boosted: the two are the same up to the crash.
 */

/** What the tests read of a run, the same in the six engines. */
interface Run { status: string; timeMs: number; powerUpsUsed: number; power: Record<string, number>; spare?: number; lives?: number }
interface Racer {
  BOOSTS: readonly string[];
  POWER_MS: Record<string, number>;
  createGame(cfg: never): Run;
  applyBoosts(s: never, boosts: readonly never[]): void;
  tick(s: never): readonly { type: string; spare?: boolean }[];
}
interface Case {
  name: string;
  game: Racer;
  config(seed: number): unknown;
  /** The input before each step (none: the run crashes by itself). */
  input?(s: Run, n: number): void;
  /** How the boost of one more chance is held: a spare (forgiven crash) or a life more. */
  chance: 'spare' | 'life';
}

const CASES: Case[] = [
  { name: 'Bolidul (jet)', game: jet as unknown as Racer, config: (seed) => jetConfig.configForEndless('classic', seed), chance: 'spare' },
  { name: 'Norișor (cloud)', game: cloud as unknown as Racer, config: (seed) => cloudConfig.configForEndless('classic', seed), chance: 'spare' },
  {
    name: 'Racheta (rocket)', game: rocket as unknown as Racer, config: (seed) => rocketConfig.configForEndless('classic', seed), chance: 'spare',
    // a burr right on the rocket every second (it flies clear of them by itself)
    input: (run, n) => {
      const s = run as unknown as ReturnType<typeof rocket.createGame>;
      if (n % 60 === 30) s.burrs.push({ id: s.nextId++, x: s.x, cy: s.y, amp: 0, phase: 0, rate: 0 });
    },
  },
  { name: 'Dealuri (hills)', game: hills as unknown as Racer, config: (seed) => hillsConfig.configForEndless('classic', seed), chance: 'spare', input: (s) => hills.setPedal(s as unknown as ReturnType<typeof hills.createGame>, 1) },
  { name: 'Goana (runner)', game: runner as unknown as Racer, config: (seed) => runnerConfig.configForEndless('classic', seed), chance: 'life' },
  { name: 'Șarpele (snake)', game: snake as unknown as Racer, config: (seed) => snakeConfig.configForEndless('classic', seed), chance: 'spare' },
];

const play = (c: Case, s: Run, max: number) => {
  const events: { type: string; spare?: boolean }[] = [];
  let n = 0;
  for (; n < max && s.status === 'playing'; n++) {
    c.input?.(s, n);
    events.push(...c.game.tick(s as never));
  }
  return { n, events };
};

describe.each(CASES)('$name', (c) => {
  it('offers two to four boosts, each one the platform sells', () => {
    expect(c.game.BOOSTS.length).toBeGreaterThanOrEqual(2);
    expect(c.game.BOOSTS.length).toBeLessThanOrEqual(4);
    for (const k of c.game.BOOSTS) expect(BOOST_PRICES).toHaveProperty(k);
    expect(c.game.BOOSTS).toContain('chance');
  });

  it('each power-up runs from the first step, for its usual time, not counted as picked up', () => {
    const powers = c.game.BOOSTS.filter((k) => k !== 'chance');
    for (const p of powers) {
      const s = c.game.createGame(c.config(3) as never);
      c.game.applyBoosts(s as never, [p] as never[]);
      expect(s.power[p]).toBe(c.game.POWER_MS[p]);
      c.game.tick(s as never);
      expect(s.power[p]).toBeGreaterThan(s.timeMs);
      expect(s.powerUpsUsed).toBe(0);
    }
  });

  it('one more chance forgives the crash that ends the same run without it, and only that one', () => {
    const plain = c.game.createGame(c.config(7) as never);
    const { n } = play(c, plain, 40_000);
    expect(plain.status).toBe('lost');

    const boosted = c.game.createGame(c.config(7) as never);
    c.game.applyBoosts(boosted as never, ['chance'] as never[]);
    const first = play(c, boosted, n);
    expect(boosted.status).toBe('playing');
    if (c.chance === 'spare') {
      expect(first.events).toContainEqual(expect.objectContaining({ type: 'shieldBreak', spare: true }));
      expect(boosted.spare).toBe(0);
    } else {
      expect(boosted.lives).toBe(1);
    }
    // the next crash is not forgiven
    play(c, boosted, 40_000);
    expect(boosted.status).toBe('lost');
  });

  it('a run with no boosts, or boosts of other games, is the run as it was', () => {
    const a = c.game.createGame(c.config(5) as never);
    const b = c.game.createGame(c.config(5) as never);
    c.game.applyBoosts(b as never, ['peek', 'seedling', 'moves'] as never[]);
    expect(b).toEqual(a);
  });
});

describe('pickBoosts', () => {
  it('keeps the kinds the run offers, in the offer\'s order, and nothing when none were bought', () => {
    expect(pickBoosts(['chance', 'shield', 'peek'], ['shield', 'magnet', 'chance'])).toEqual(['shield', 'chance']);
    expect(pickBoosts(undefined, ['shield'])).toEqual([]);
    expect(pickBoosts([], ['shield'])).toEqual([]);
    expect(DIFFICULTIES.length).toBe(3);
  });
});
