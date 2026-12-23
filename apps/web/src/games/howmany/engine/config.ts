import { hashString } from '../../kit/rng';
import { RANGES } from './levels';
import type { GameConfig, LevelDef } from './types';

/**
 * A level's run. Its idea and its size are the level's; the seed chooses the numbers, the things and where they
 * lie, so each play differs (the session gives a new seed on every try). The stars ask for care, never for speed:
 * few wrong tries in all, and nearly every task at the first try.
 */
export function configFromLevel(def: LevelDef, seed = hashString(def.id)): GameConfig {
  return {
    mode: 'adventure',
    levelId: def.id,
    seed,
    level: def,
    range: RANGES[def.unit - 1]!,
    tasks: def.forms.length,
    par: { misses: def.misses, first: def.forms.length - def.slips },
  };
}
