import { hashString } from '../../kit/rng';
import { BREATH_AT } from './levels';
import type { Difficulty, GameConfig, LevelDef } from './types';

/** The colours a cluster's signs use (a to f). */
export const colorsIn = (layout: readonly string[]): number => new Set(layout.join('').replace(/[^a-f]/g, '')).size;

/** A level's run. Its seed comes from its id, so the frog is handed the same bubbles every time for the same shots. */
export function configFromLevel(def: LevelDef, seed = hashString(def.id)): GameConfig {
  const colors = colorsIn(def.layout);
  return {
    mode: 'adventure',
    levelId: def.id,
    seed,
    layout: def.layout,
    goal: def.goal,
    shots: def.shots,
    preview: def.preview,
    sinkEvery: def.sinkEvery ?? 0,
    rainbowEvery: def.rainbowEvery ?? 0,
    splashEvery: def.splashEvery ?? 0,
    paintEvery: def.paintEvery ?? 0,
    breathAt: def.breath ?? 0,
    colors, maxColors: colors, rows: 0, missLimit: [0, 0], stones: false,
    par: { score: def.par, shots: def.spare },
  };
}

type Endless = Pick<GameConfig, 'colors' | 'maxColors' | 'rows' | 'missLimit' | 'stones' | 'preview' | 'rainbowEvery' | 'splashEvery' | 'starsAt'>;

/**
 * Endless: a pond that never empties. A new row pushes in after so many shots that pop nothing (fewer as the run goes),
 * a cleared cluster brings a bonus and a new, bigger one, and more colours join as the run goes. Calm shows the
 * shot's whole way; classic up to the first wall; turbo only its start.
 */
export const ENDLESS: Record<Difficulty, Endless> = {
  calm: { colors: 3, maxColors: 5, rows: 4, missLimit: [7, 5], stones: false, preview: 'full', rainbowEvery: 7, splashEvery: 11, starsAt: [1500, 6000, 15000] },
  classic: { colors: 4, maxColors: 6, rows: 5, missLimit: [6, 4], stones: true, preview: 'bounce', rainbowEvery: 9, splashEvery: 14, starsAt: [1800, 8500, 22000] },
  turbo: { colors: 5, maxColors: 6, rows: 6, missLimit: [5, 3], stones: true, preview: 'short', rainbowEvery: 11, splashEvery: 0, starsAt: [2500, 11000, 29000] },
};

export function configForEndless(difficulty: Difficulty, seed: number): GameConfig {
  return {
    mode: 'endless', levelId: `endless-${difficulty}`, difficulty, seed, layout: null, goal: { kind: 'clear' }, shots: 0, sinkEvery: 0, paintEvery: 0, breathAt: BREATH_AT,
    par: { score: 0, shots: 0 }, ...ENDLESS[difficulty],
  };
}
