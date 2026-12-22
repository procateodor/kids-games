import { hashString } from '../../kit/rng';
import { roundThings } from './deal';
import { MAX_MULT, POINTS } from './game';
import type { GameConfig, LevelDef } from './types';

/** Things in a whole level. */
export const levelThings = (def: LevelDef): number => roundThings(def.rounds).reduce((sum, n) => sum + n, 0);

/**
 * What a level is worth played without a slip and with no golden thing counted for more: every thing at the row's
 * multiplier, which carries over from round to round, and each round's clean bonus. The second star asks for six
 * tenths of it, which a child keeps with a slip or two but not with guessing.
 */
export function cleanScore(def: LevelDef): number {
  let sum = def.rounds.length * POINTS.clean;
  for (let i = 1, n = levelThings(def); i <= n; i++) sum += POINTS.thing * Math.min(MAX_MULT, i);
  return sum;
}
export const parScore = (def: LevelDef): number => Math.round((cleanScore(def) * 0.6) / 10) * 10;

/**
 * A level's run. Its idea and its size are the level's; the seed chooses the colours, shapes and kinds and where
 * things lie, so each play differs (the session gives a new seed on every try).
 */
export function configFromLevel(def: LevelDef, seed = hashString(def.id)): GameConfig {
  return {
    mode: 'adventure',
    levelId: def.id,
    seed,
    rounds: def.rounds,
    total: levelThings(def),
    par: { score: parScore(def), misses: def.misses },
  };
}
