import { hashString } from '../../kit/rng';
import { LAUGH_CHAIN, buildScript, scriptWorth } from './script';
import type { Difficulty, GameConfig, LevelDef, Pace, Plan } from './types';

/** An adventure garden has five carrots, and the third friend tapped by mistake ends the round. */
export const CARROTS = 5;
export const OOPS = 3;

/** Whether friends come to a round at all. */
export const hasFriends = (plan: Plan): boolean => (plan.mix.friend ?? 0) > 0 || plan.first.includes('friend');

/** The second star's score: a share of what the round's moles are worth with no combo (a few tickled in a row bring it). */
export function parScore(def: LevelDef, seed = hashString(def.id)): number {
  const { worth } = scriptWorth(buildScript({ rng: seed | 0 }, def.plan, def.grid[0], def.grid[1]));
  return Math.round((worth * def.parShare) / 10) * 10;
}

/** A level's round. Its seed comes from its id, so its moles come the same way every time. */
export function configFromLevel(def: LevelDef, seed = hashString(def.id)): GameConfig {
  return {
    mode: 'adventure',
    levelId: def.id,
    seed,
    grid: { cols: def.grid[0], rows: def.grid[1] },
    carrots: CARROTS,
    oops: OOPS,
    friends: hasFriends(def.plan),
    goal: def.goal,
    plan: def.plan,
    pace: null,
    par: { score: parScore(def, seed), mistakes: def.mistakes },
    ...(def.laugh ? { laugh: def.laugh } : {}),
    ...(def.ring ? { ring: def.ring } : {}),
  };
}

/**
 * Endless: no clock. Waves of moles, each a little quicker than the last, with a calm moment between them. The garden
 * starts with its carrots and the run ends when they are gone; one grows back every so many points.
 */
export const ENDLESS: Record<Difficulty, { grid: readonly [number, number]; carrots: number; oops: number; pace: Pace; starsAt: readonly [number, number, number] }> = {
  calm: { grid: [3, 2], carrots: 7, oops: 5, pace: { gap: [2, 0.8], stay: [3.4, 1.4], tell: 0.65, ramp: 0.95, waveSec: 18, restSec: 4, regrow: 1200 }, starsAt: [600, 2500, 8000] },
  classic: { grid: [3, 3], carrots: 5, oops: 4, pace: { gap: [1.5, 0.55], stay: [2.6, 1.05], tell: 0.5, ramp: 0.93, waveSec: 18, restSec: 3, regrow: 2000 }, starsAt: [1000, 4000, 12000] },
  turbo: { grid: [4, 3], carrots: 4, oops: 3, pace: { gap: [1.1, 0.4], stay: [2, 0.85], tell: 0.42, ramp: 0.91, waveSec: 18, restSec: 2.5, regrow: 3000 }, starsAt: [1500, 6000, 18000] },
};

export function configForEndless(difficulty: Difficulty, seed: number): GameConfig {
  const e = ENDLESS[difficulty];
  return {
    mode: 'endless', levelId: `endless-${difficulty}`, difficulty, seed,
    grid: { cols: e.grid[0], rows: e.grid[1] }, carrots: e.carrots, oops: e.oops, friends: true,
    goal: null, plan: null, pace: e.pace, par: { score: 0, mistakes: 0 }, starsAt: e.starsAt, laugh: LAUGH_CHAIN + (difficulty === 'turbo' ? 1 : 0),
  };
}
