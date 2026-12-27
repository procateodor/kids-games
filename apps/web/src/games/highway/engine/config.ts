import { hashString } from '../../kit/rng';
import type { Difficulty, GameConfig, LevelDef } from './types';

/** The traffic drives at half the player's speed, so half of the road speed is the speed the two close at. */
export const RATIO = 0.5;

/** A level's run. The seed comes from the level's id, so a level is the same road every time. */
export function configFromLevel(def: LevelDef, seed = hashString(def.id)): GameConfig {
  return {
    mode: 'adventure',
    levelId: def.id,
    seed,
    lanes: def.lanes,
    goal: def.goal,
    timeLimitMs: (def.timeLimitSec ?? 0) * 1000,
    speed: def.speed,
    ratio: RATIO,
    traffic: { gap: def.traffic.gap, block: def.traffic.block, trucks: def.traffic.trucks ?? 0, movers: def.traffic.movers ?? 0 },
    tighten: 0,
    gapMin: def.traffic.gap,
    carrots: def.carrots,
    goldenChance: def.goldenChance ?? 0,
    powerUps: def.powerUps ?? [],
    powerEvery: def.powerEvery ?? 90,
    par: def.par,
  };
}

/** Endless: the road never ends; it gets faster and the waves closer the further the car drives. */
export const ENDLESS: Record<Difficulty, Omit<GameConfig, 'mode' | 'levelId' | 'difficulty' | 'seed' | 'goal' | 'timeLimitMs' | 'ratio' | 'par'>> = {
  calm: {
    lanes: 3, speed: { start: 5, max: 8, accel: 0.03 },
    traffic: { gap: 8.5, block: [1, 1], trucks: 0.15, movers: 0 }, tighten: 0.02, gapMin: 6.6,
    carrots: 0.7, goldenChance: 0.05, powerUps: ['shield', 'magnet', 'siren'], powerEvery: 100, visitEvery: 400, starsAt: [300, 1000, 2500],
  },
  classic: {
    lanes: 4, speed: { start: 6.5, max: 11, accel: 0.06 },
    traffic: { gap: 7.5, block: [1, 2], trucks: 0.25, movers: 0.12 }, tighten: 0.03, gapMin: 6.5,
    carrots: 0.6, goldenChance: 0.07, powerUps: ['shield', 'magnet', 'double', 'siren'], powerEvery: 110, visitEvery: 500, starsAt: [500, 1800, 4500],
  },
  turbo: {
    lanes: 5, speed: { start: 8.5, max: 14, accel: 0.1 },
    traffic: { gap: 7, block: [2, 3], trucks: 0.3, movers: 0.2 }, tighten: 0.035, gapMin: 6.4,
    carrots: 0.55, goldenChance: 0.1, powerUps: ['shield', 'magnet', 'slow', 'double', 'siren'], powerEvery: 120, visitEvery: 600, starsAt: [800, 3000, 7000],
  },
};

/**
 * The road two children drive at once, a half of the screen each (screens/Duo/both): without what would part them or make
 * two roads of one. Slow-motion leaves whoever took it behind for the rest of the round; the carrot truck comes in the lane
 * its own player drives in, and late in a round of two at that.
 */
export const forTwo = (cfg: GameConfig): GameConfig => ({ ...cfg, powerUps: cfg.powerUps.filter((p) => p !== 'slow'), visitEvery: undefined });

export function configForEndless(difficulty: Difficulty, seed: number): GameConfig {
  return { mode: 'endless', levelId: `endless-${difficulty}`, difficulty, seed, goal: null, timeLimitMs: 0, ratio: RATIO, par: { score: 0, carrots: 0, seconds: 0 }, ...ENDLESS[difficulty] };
}
