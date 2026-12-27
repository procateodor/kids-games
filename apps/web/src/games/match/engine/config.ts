import { hashString } from '../../kit/rng';
import { EVERY } from './board';
import { HINT_STEPS } from './game';
import type { Difficulty, GameConfig, LevelDef } from './types';

/** A level's run. Its seed comes from its id (or is the one it names), so a level deals the same crate every time. */
export function configFromLevel(def: LevelDef, seed = def.seed ?? hashString(def.id)): GameConfig {
  return {
    mode: 'adventure',
    levelId: def.id,
    seed,
    shape: def.shape,
    stamps: def.stamps ?? [],
    kinds: def.kinds,
    moves: def.moves,
    goals: def.goals,
    specials: def.specials,
    ...(def.lesson ? { lesson: def.lesson } : {}),
    hintSteps: def.hintSec ? Math.round(def.hintSec * 60) : HINT_STEPS,
    par: def.par,
  };
}

/**
 * Endless: a basket of moves in place of a goal. A move comes back for every match of four or more and every clearing
 * after the first, never past the basket's size; the run ends when the basket is empty. Every thousand points the mix
 * grows harder (game.ts `stageUp`).
 */
export const ENDLESS: Record<Difficulty, Pick<GameConfig, 'kinds' | 'moves'> & { starsAt: readonly [number, number, number]; leafStage: number }> = {
  calm: { kinds: 4, moves: 30, starsAt: [1500, 5000, 10000], leafStage: 4 },
  classic: { kinds: 5, moves: 20, starsAt: [1000, 3500, 7000], leafStage: 2 },
  turbo: { kinds: 5, moves: 15, starsAt: [800, 2500, 5000], leafStage: 2 },
};

export function configForEndless(difficulty: Difficulty, seed: number): GameConfig {
  return {
    mode: 'endless', levelId: `endless-${difficulty}`, difficulty, seed, shape: null, stamps: [], goals: [], specials: EVERY,
    hintSteps: HINT_STEPS, par: { score: 0, moves: 0 }, ...ENDLESS[difficulty],
  };
}
