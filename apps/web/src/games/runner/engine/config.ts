import { hashString } from '../../kit/rng';
import { ALL_ROWS, type Course, type Difficulty, type Fruit, type GameConfig, type LevelDef, type RowKind } from './types';

/** How many stumbles a run forgives before it ends: the third ends it. */
export const LIVES = 3;
/** What each unit of the adventure gathers. */
export const UNIT_FRUIT: Record<1 | 2 | 3, Fruit> = { 1: 'carrot', 2: 'berry', 3: 'acorn' };

const whole = (c: Course): GameConfig['course'] => ({
  every: c.every,
  rows: Object.fromEntries(ALL_ROWS.map((k) => [k, c.rows[k] ?? 0])) as Record<RowKind, number>,
});

/** A level's run. The seed comes from the level's id, so a level is the same path every time. */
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
    everyMin: def.course.every[0],
    items: def.items,
    goldenChance: def.goldenChance ?? 0,
    powerUps: def.powerUps ?? [],
    powerEvery: def.powerEvery ?? 150,
    fruit: UNIT_FRUIT[def.unit],
    // a clean run is over at its first stumble
    lives: def.goal.kind === 'clean' ? 1 : LIVES,
    par: def.par,
  };
}

/**
 * Endless: the path never ends; it gets faster, and its rows closer, the further the runner goes. The stars ask for
 * about half of what the bot scores in its first minute, two thirds of its first two, and seven tenths of its first
 * three (measured on four seeds, D-165): a child who runs a minute well has one, a long clean run has all three.
 */
export const ENDLESS: Record<Difficulty, Omit<GameConfig, 'mode' | 'levelId' | 'difficulty' | 'seed' | 'goal' | 'timeLimitMs' | 'par' | 'lives'>> = {
  calm: {
    speed: { start: 6.5, max: 9, accel: 0.03 },
    course: whole({ every: [1.8, 2.3], rows: { side: 3, pair: 2, logs: 2, hop: 1, bough: 1 } }), tighten: 0.012, everyMin: 1.4,
    items: 0.9, goldenChance: 0.06, powerUps: ['shield', 'magnet', 'kite'], powerEvery: 150, feastEvery: 300, fruit: 'carrot', starsAt: [2500, 9000, 15000],
  },
  classic: {
    speed: { start: 7.5, max: 11.5, accel: 0.045 },
    course: whole({ every: [1.5, 2], rows: { side: 2, pair: 3, logs: 2, hop: 2, bough: 2, duck: 1, pick: 2, puddles: 2 } }), tighten: 0.018, everyMin: 1.1,
    items: 0.85, goldenChance: 0.08, powerUps: ['shield', 'magnet', 'double', 'kite'], powerEvery: 165, feastEvery: 350, fruit: 'berry', starsAt: [3000, 11000, 20000],
  },
  turbo: {
    speed: { start: 9, max: 14, accel: 0.06 },
    course: whole({ every: [1.25, 1.7], rows: { side: 2, pair: 3, logs: 2, hop: 2, bough: 2, duck: 2, pick: 2, puddles: 2, roller: 2, hog: 2 } }), tighten: 0.02, everyMin: 0.95,
    items: 0.8, goldenChance: 0.1, powerUps: ['shield', 'magnet', 'slow', 'double', 'kite'], powerEvery: 185, feastEvery: 400, fruit: 'acorn', starsAt: [4000, 14000, 24000],
  },
};

export function configForEndless(difficulty: Difficulty, seed: number): GameConfig {
  return { mode: 'endless', levelId: `endless-${difficulty}`, difficulty, seed, goal: null, timeLimitMs: 0, lives: LIVES, par: { score: 0, items: 0, seconds: 0 }, ...ENDLESS[difficulty] };
}
