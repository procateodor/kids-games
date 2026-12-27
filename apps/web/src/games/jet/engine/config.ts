import { hashString } from '../../kit/rng';
import type { Course, Difficulty, GameConfig, LevelDef } from './types';

const whole = (c: Course): Required<Course> => ({ rocks: 0, sliders: 0, ...c });

/** A level's run. The seed comes from the level's id, so a level is the same road every time. */
export function configFromLevel(def: LevelDef, seed = hashString(def.id)): GameConfig {
  return {
    mode: 'adventure',
    levelId: def.id,
    seed,
    width: def.width,
    goal: def.goal,
    timeLimitMs: (def.timeLimitSec ?? 0) * 1000,
    speed: def.speed,
    course: whole(def.course),
    tighten: 0,
    gapMin: def.course.gap,
    openMin: def.course.open[0],
    berries: def.berries,
    goldenChance: def.goldenChance ?? 0,
    powerUps: def.powerUps ?? [],
    powerEvery: def.powerEvery ?? 90,
    par: def.par,
  };
}

/**
 * A small child's run at these paces was over about ten seconds after it began. The pace, the openings and what lies
 * between them stay as they were, so records compare (D-208): only a first bump this early is let go.
 */
const FRESH_MS = 20_000;

/** Endless: the road never ends; it gets faster, and the gates closer and narrower, the further the car drives. */
export const ENDLESS: Record<Difficulty, Omit<GameConfig, 'mode' | 'levelId' | 'difficulty' | 'seed' | 'goal' | 'timeLimitMs' | 'par'>> = {
  calm: {
    width: 5, speed: { start: 3.8, max: 6, accel: 0.02 },
    course: whole({ gap: 14, open: [2.4, 2.8], swing: 0.8 }), tighten: 0.012, gapMin: 11, openMin: 2.1,
    berries: 0.7, goldenChance: 0.05, powerUps: ['shield', 'magnet', 'jelly'], powerEvery: 90, starsAt: [1500, 5000, 12000],
  },
  classic: {
    width: 6, speed: { start: 5.5, max: 9, accel: 0.05 },
    course: whole({ gap: 10.5, open: [2.2, 2.7], swing: 0.4, rocks: 0.3 }), tighten: 0.025, gapMin: 9, openMin: 1.7,
    berries: 0.6, goldenChance: 0.07, powerUps: ['shield', 'magnet', 'double', 'jelly'], powerEvery: 100, freshMs: FRESH_MS, starsAt: [2000, 7000, 15000],
  },
  turbo: {
    width: 6, speed: { start: 7, max: 11, accel: 0.08 },
    course: whole({ gap: 12, open: [1.9, 2.4], swing: 0.5, rocks: 0.4, sliders: 0.25 }), tighten: 0.03, gapMin: 11, openMin: 1.5,
    berries: 0.55, goldenChance: 0.1, powerUps: ['shield', 'magnet', 'slow', 'double', 'jelly'], powerEvery: 110, freshMs: FRESH_MS, starsAt: [2500, 8000, 18000],
  },
};

/**
 * The road two children drive at once, a half of the screen each (screens/Duo/both): one road for both, however each drives
 * it, and without slow-motion, which leaves whoever took it behind for the rest of the round.
 */
export const forTwo = (cfg: GameConfig): GameConfig => ({ ...cfg, shared: true, powerUps: cfg.powerUps.filter((p) => p !== 'slow') });

export function configForEndless(difficulty: Difficulty, seed: number): GameConfig {
  return { mode: 'endless', levelId: `endless-${difficulty}`, difficulty, seed, goal: null, timeLimitMs: 0, par: { score: 0, berries: 0, seconds: 0 }, ...ENDLESS[difficulty] };
}
