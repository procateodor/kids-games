import { hashString } from '../../kit/rng';
import type { Course, Difficulty, GameConfig, LevelDef } from './types';

const whole = (c: Course): Required<Course> => ({ rings: 0, burrs: 0, movers: 0, wind: 0, ...c });

/** A level's flight. The seed comes from the level's id, so a level is the same course every time. */
export function configFromLevel(def: LevelDef, seed = hashString(def.id)): GameConfig {
  return {
    mode: 'adventure',
    levelId: def.id,
    seed,
    goal: def.goal,
    timeLimitMs: (def.timeLimitSec ?? 0) * 1000,
    course: whole(def.course),
    tighten: 0,
    openMin: def.course.open,
    thicken: 0,
    powerUps: def.powerUps ?? [],
    powerEvery: def.powerEvery ?? 70,
    par: def.par,
  };
}

/** Endless: the course never ends; its openings narrow and its burrs thicken the further the rocket flies. */
export const ENDLESS: Record<Difficulty, Omit<GameConfig, 'mode' | 'levelId' | 'difficulty' | 'seed' | 'goal' | 'timeLimitMs' | 'par'>> = {
  calm: {
    course: whole({ gap: 9, open: 5, shapes: ['floor', 'floor', 'float'], fireflies: 2.6, rings: 0.3, burrs: 0.25 }),
    tighten: 0.03, openMin: 4, thicken: 0.1,
    powerUps: ['shield', 'magnet', 'lantern'], powerEvery: 58, starsAt: [400, 1500, 4000],
  },
  classic: {
    course: whole({ gap: 8.5, open: 4.4, shapes: ['floor', 'both', 'float'], fireflies: 2.6, rings: 0.35, burrs: 0.6, movers: 0.3, wind: 0.12 }),
    tighten: 0.04, openMin: 3.3, thicken: 0.16,
    powerUps: ['shield', 'magnet', 'double', 'lantern'], powerEvery: 65, starsAt: [600, 2500, 6000],
  },
  turbo: {
    course: whole({ gap: 8, open: 3.8, shapes: ['both', 'both', 'float'], fireflies: 2.6, rings: 0.4, burrs: 1, movers: 0.5, wind: 0.2 }),
    tighten: 0.05, openMin: 2.9, thicken: 0.22,
    powerUps: ['shield', 'magnet', 'double', 'lantern'], powerEvery: 72, starsAt: [1000, 4000, 9000],
  },
};

export function configForEndless(difficulty: Difficulty, seed: number): GameConfig {
  return { mode: 'endless', levelId: `endless-${difficulty}`, difficulty, seed, goal: null, timeLimitMs: 0, par: { fireflies: 0, seconds: 0 }, ...ENDLESS[difficulty] };
}
