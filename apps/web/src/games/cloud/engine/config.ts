import { hashString } from '../../kit/rng';
import type { Course, Difficulty, GameConfig, LevelDef } from './types';

const whole = (c: Course): Required<Course> => ({ storms: 0, sliders: 0, ...c });

/** A level's run. The seed comes from the level's id, so a level is the same sky every time. */
export function configFromLevel(def: LevelDef, seed = hashString(def.id)): GameConfig {
  return {
    mode: 'adventure',
    levelId: def.id,
    seed,
    goal: def.goal,
    timeLimitMs: (def.timeLimitSec ?? 0) * 1000,
    speed: def.speed,
    course: whole(def.course),
    tighten: 0,
    gapMin: def.course.gap,
    openMin: def.course.open[0],
    drops: def.drops,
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

/** Endless: the sky never ends; it gets faster, and the gates closer and narrower, the further he flies. */
export const ENDLESS: Record<Difficulty, Omit<GameConfig, 'mode' | 'levelId' | 'difficulty' | 'seed' | 'goal' | 'timeLimitMs' | 'par'>> = {
  calm: {
    speed: { start: 2.5, max: 3.4, accel: 0.01 },
    course: whole({ gap: 9, open: [4, 4.4], swing: 0.18 }), tighten: 0.01, gapMin: 7.5, openMin: 3.2,
    drops: 0.7, goldenChance: 0.05, powerUps: ['shield', 'magnet', 'rain'], powerEvery: 65, starsAt: [800, 2500, 6000],
  },
  classic: {
    speed: { start: 3, max: 4.4, accel: 0.025 },
    course: whole({ gap: 8, open: [3.1, 3.5], swing: 0.3, storms: 0.3 }), tighten: 0.02, gapMin: 7.2, openMin: 2.6,
    drops: 0.6, goldenChance: 0.07, powerUps: ['shield', 'magnet', 'double', 'rain'], powerEvery: 75, freshMs: FRESH_MS, starsAt: [1000, 3500, 8000],
  },
  turbo: {
    speed: { start: 3.6, max: 5.4, accel: 0.04 },
    course: whole({ gap: 8, open: [2.8, 3.2], swing: 0.35, storms: 0.4, sliders: 0.25 }), tighten: 0.025, gapMin: 7.4, openMin: 2.4,
    drops: 0.55, goldenChance: 0.1, powerUps: ['shield', 'magnet', 'slow', 'double', 'rain'], powerEvery: 85, freshMs: FRESH_MS, starsAt: [1200, 4000, 10000],
  },
};

/**
 * The sky two children fly at once, a half of the screen each (screens/Duo/both): no slow-motion on it. It is the one thing
 * that would part them: whoever took it would fly a few cells behind for the rest of the round, out of the other's picture.
 */
export const forTwo = (cfg: GameConfig): GameConfig => ({ ...cfg, powerUps: cfg.powerUps.filter((p) => p !== 'slow') });

export function configForEndless(difficulty: Difficulty, seed: number): GameConfig {
  return { mode: 'endless', levelId: `endless-${difficulty}`, difficulty, seed, goal: null, timeLimitMs: 0, par: { score: 0, drops: 0, seconds: 0 }, ...ENDLESS[difficulty] };
}
