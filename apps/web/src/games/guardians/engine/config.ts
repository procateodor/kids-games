import { hashString } from '../../kit/rng';
import { beamsOfSky } from './data';
import { BASE_LOADOUT } from './save';
import type { Difficulty, GameConfig, GameState, LevelDef, Loadout } from './types';

const more = (loadout: Loadout, bubbles: number): Loadout => ({ ...loadout, bubbles: loadout.bubbles + bubbles });

/** A stage's run with the rocket the camp gives. Its seed comes from its id, so a stage is the same every time. */
export function configFromLevel(def: LevelDef, loadout: Loadout = BASE_LOADOUT, seed = hashString(def.id), help = 0): GameConfig {
  return {
    mode: 'adventure', levelId: def.id, seed, sky: def.sky, waves: def.waves, hp: def.hp, pace: def.pace, beams: def.beams,
    loadout: more(loadout, help), ease: true, help, par: { score: def.par, bumps: 1 },
  };
}

/** The endless sky: wave after wave from every sky in turn, a boss every tenth, sulkier and busier as it goes. */
export const ENDLESS: Record<Difficulty, { hp: number; pace: number; bubbles: number; starsAt: readonly [number, number, number] }> = {
  calm: { hp: 0.8, pace: 0.5, bubbles: 2, starsAt: [1500, 5000, 11000] },
  classic: { hp: 1, pace: 0.72, bubbles: 0, starsAt: [2000, 7000, 16000] },
  turbo: { hp: 1.3, pace: 0.95, bubbles: 0, starsAt: [2500, 9000, 20000] },
};

export function configForEndless(difficulty: Difficulty, seed: number, loadout: Loadout = BASE_LOADOUT): GameConfig {
  const d = ENDLESS[difficulty];
  return {
    mode: 'endless', levelId: `endless-${difficulty}`, difficulty, seed, sky: 0, waves: null, hp: d.hp, pace: d.pace, beams: beamsOfSky(11),
    loadout: more(loadout, d.bubbles), ease: false, par: { score: 0, bumps: 0 }, starsAt: d.starsAt,
  };
}

/**
 * Before a run's first step: the rocket as the camp has it now. The start panel opens the hangar, and a part bought
 * or a pilot changed there counts for the run that is waiting behind the panel.
 */
export function equip(s: GameState, loadout: Loadout): void {
  if (s.step > 0) return;
  const L = more(loadout, s.cfg.mode === 'endless' ? ENDLESS[s.cfg.difficulty ?? 'classic'].bubbles : s.cfg.help ?? 0);
  s.cfg = { ...s.cfg, loadout: L };
  s.rocket.bubbles = L.bubbles;
  s.rocket.power = L.power;
  s.rocket.beam = L.beam;
  s.rocket.flashes = L.flashes;
}
