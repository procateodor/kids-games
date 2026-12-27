import { hashString } from '../../kit/rng';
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
    colors, maxColors: colors, rows: 0, missLimit: [0, 0, 1], stones: false,
    par: { score: def.par, shots: def.spare },
  };
}

type Endless = Pick<GameConfig, 'colors' | 'maxColors' | 'rows' | 'missLimit' | 'stones' | 'preview' | 'rainbowEvery' | 'splashEvery' | 'breathAt' | 'starsAt'>;

/**
 * Endless: a pond that never empties. A new row pushes in after so many shots that pop nothing (fewer as the run goes),
 * a cleared cluster brings a bonus and a new, bigger one, and more colours join as the run goes. Calm shows the
 * shot's whole way; classic up to the first wall; turbo only its start. A long breath
 * (D-283) asks for more than in the levels: large hauls are so many here that with six it did a third of the work, and a run
 * in turbo lasted twice as long.
 */
export const ENDLESS: Record<Difficulty, Endless> = {
  calm: { colors: 3, maxColors: 5, rows: 4, missLimit: [7, 5, 50], stones: false, preview: 'full', rainbowEvery: 7, splashEvery: 11, breathAt: 10, starsAt: [1200, 4800, 12000] },
  classic: { colors: 4, maxColors: 6, rows: 5, missLimit: [6, 4, 50], stones: true, preview: 'bounce', rainbowEvery: 9, splashEvery: 14, breathAt: 10, starsAt: [1700, 7500, 19000] },
  turbo: { colors: 5, maxColors: 6, rows: 6, missLimit: [5, 2, 80], stones: true, preview: 'short', rainbowEvery: 11, splashEvery: 0, breathAt: 12, starsAt: [2300, 9500, 24000] },
};

export function configForEndless(difficulty: Difficulty, seed: number): GameConfig {
  return {
    mode: 'endless', levelId: `endless-${difficulty}`, difficulty, seed, layout: null, goal: { kind: 'clear' }, shots: 0, sinkEvery: 0, paintEvery: 0,
    par: { score: 0, shots: 0 }, ...ENDLESS[difficulty],
  };
}
