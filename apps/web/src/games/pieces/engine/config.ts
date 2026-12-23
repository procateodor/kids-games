import { hashString } from '../../kit/rng';
import { PICTURES } from './pictures';
import type { GameConfig, LevelDef } from './types';

/**
 * A level's run. Its picture and how it is drawn are the level's; the seed chooses the colours, the tray and the
 * turns, so each play differs (the session gives a new seed on every try). The stars ask for care, never for
 * speed: few wrong drops in all, and nearly every piece at the first try.
 */
export function configFromLevel(def: LevelDef, seed = hashString(def.id)): GameConfig {
  const pieces = PICTURES[def.picture]!.rows.length;
  return { mode: 'adventure', levelId: def.id, seed, level: def, pieces, par: { misses: def.misses, first: pieces - def.slips } };
}
