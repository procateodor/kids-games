import { hashString } from '../../kit/rng';
import { PLACE_KINDS } from './data';
import { BASE_LOADOUT, MAX_HELP } from './save';
import type { Difficulty, GameConfig, KindId, LevelDef, Loadout } from './types';

/**
 * A trail's run. Its seed comes from its id, so a trail is laid out the same way on every try. `wide`: its rooms on
 * their side, for a screen wider than tall (the screen says so once, as the trail is made); `'low'`: long and low as
 * well, for a phone held sideways. `help`: how many times running the trail has been lost.
 */
export type Shape = boolean | 'low';
export function configFromLevel(def: LevelDef, loadout: Loadout = BASE_LOADOUT, seed = hashString(def.id), wide: Shape = false, help = 0): GameConfig {
  return {
    mode: 'adventure', levelId: def.id, seed, unit: def.place, stage: def.stage, rooms: def.rooms, kinds: def.kinds,
    hpK: def.hpK, paceK: def.paceK, coinK: def.coinK, loadout, par: def.par, splats: def.splats, growth: 0, ease: true,
    // the very first trails are about walking and standing: the bar and its skills come with the fourth
    skills: def.stage >= 4,
    wide: !!wide, low: wide === 'low', help: Math.min(MAX_HELP, help),
  };
}

/** Every Mudling there is, in the order the path brings them. */
export const ALL_KINDS: readonly KindId[] = PLACE_KINDS.flat();

/** The long trail: room after room, a skill every second room, a big one every tenth; each difficulty its own pace. */
export const ENDLESS: Record<Difficulty, { hpK: number; paceK: number; growth: number; shine: number; starsAt: readonly [number, number, number] }> = {
  calm: { hpK: 0.8, paceK: 0.85, growth: 0.7, shine: 2, starsAt: [1200, 3200, 6500] },
  classic: { hpK: 1, paceK: 0.95, growth: 1, shine: 0, starsAt: [1500, 4000, 8000] },
  turbo: { hpK: 1.2, paceK: 1.08, growth: 1.35, shine: 0, starsAt: [1800, 4800, 9500] },
};

/** What the hero walks the long trail with: its own, and the shine the difficulty adds. */
export function endlessLoadout(difficulty: Difficulty, loadout: Loadout = BASE_LOADOUT): Loadout {
  return { ...loadout, shine: loadout.shine + ENDLESS[difficulty].shine };
}

export function configForEndless(difficulty: Difficulty, seed: number, loadout: Loadout = BASE_LOADOUT, wide: Shape = false): GameConfig {
  const d = ENDLESS[difficulty];
  return {
    mode: 'endless', levelId: `endless-${difficulty}`, difficulty, seed, unit: 0, stage: 1, rooms: null, kinds: ALL_KINDS,
    hpK: d.hpK, paceK: d.paceK, coinK: 1, loadout: endlessLoadout(difficulty, loadout), par: 0, splats: 0, starsAt: d.starsAt, growth: d.growth,
    ease: false, skills: true, wide: !!wide, low: wide === 'low', help: 0,
  };
}
