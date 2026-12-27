import { hashString } from '../../kit/rng';
import type { Course, Difficulty, GameConfig, LevelDef } from './types';

const whole = (c: Course): Required<Course> => ({ mud: 0, boost: 0, ...c });

/** The springs (D-285) are met in the second world's third level and stay from there on. */
export const hasSprings = (def: LevelDef): boolean => def.unit > 2 || (def.unit === 2 && def.index > 2);

/** A level's drive. The seed comes from the level's id, so a level is the same land every time. */
export function configFromLevel(def: LevelDef, seed = hashString(def.id)): GameConfig {
  return {
    mode: 'adventure',
    levelId: def.id,
    seed,
    goal: def.goal,
    timeLimitMs: (def.timeLimitSec ?? 0) * 1000,
    course: whole(def.course),
    grow: 0,
    sizeMax: def.course.size,
    powerUps: def.powerUps ?? [],
    powerEvery: def.powerEvery ?? 70,
    par: def.par,
    ...(hasSprings(def) ? { springs: true as const } : {}),
  };
}

/** Endless: the land never ends; its shapes grow the further the car drives. */
export const ENDLESS: Record<Difficulty, Omit<GameConfig, 'mode' | 'levelId' | 'difficulty' | 'seed' | 'goal' | 'timeLimitMs' | 'par'>> = {
  calm: {
    course: whole({ shapes: ['hill', 'hill', 'dip', 'rise', 'fall', 'bumps', 'ramp'], size: 0.7, acorns: 2.6 }),
    grow: 0.08, sizeMax: 1.8, patient: true,
    powerUps: ['shield', 'magnet', 'balloon'], powerEvery: 52, starsAt: [1500, 5000, 12000],
  },
  classic: {
    course: whole({ shapes: ['hill', 'dip', 'rise', 'fall', 'bumps', 'logs', 'ramp'], size: 1, acorns: 2.6, mud: 0.15, boost: 0.1 }),
    grow: 0.1, sizeMax: 2, close: { from: 150, over: 300 },
    powerUps: ['shield', 'magnet', 'double', 'balloon'], powerEvery: 60, starsAt: [2000, 7000, 15000],
  },
  turbo: {
    course: whole({ shapes: ['hill', 'rise', 'fall', 'logs', 'ramp', 'ramp', 'bumps'], size: 1.3, acorns: 2.6, mud: 0.2, boost: 0.3 }),
    grow: 0.12, sizeMax: 2, close: { from: 250, over: 600 },
    powerUps: ['shield', 'magnet', 'double', 'balloon'], powerEvery: 67, starsAt: [2500, 8000, 18000],
  },
};

export function configForEndless(difficulty: Difficulty, seed: number): GameConfig {
  return { mode: 'endless', levelId: `endless-${difficulty}`, difficulty, seed, goal: null, timeLimitMs: 0, springs: true, par: { score: 0, seconds: 0 }, ...ENDLESS[difficulty] };
}
