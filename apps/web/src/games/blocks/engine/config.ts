import { hashString } from '../../kit/rng';
import { N } from './plot';
import { FREE, SUN, WEED, type Cell, type Difficulty, type GameConfig, type LevelDef } from './types';

/** A level's plot from its eight lines: `#` a weed, `s` a sunflower, a digit 1 to 7 a seedling of that kind, anything else free ground. */
export function readPlot(lines: readonly string[] | undefined): Cell[] {
  if (!lines) return [];
  const cells: Cell[] = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const c = lines[y]?.[x] ?? '.';
    cells.push(c === '#' ? WEED : c === 's' ? SUN : c >= '1' && c <= '7' ? Number(c) : FREE);
  }
  return cells;
}

/** A level's run. The seed is the level's own (from its id, or the one it names), so a level deals the same patches on every try. */
export function configFromLevel(def: LevelDef, seed = def.seed ?? hashString(def.id)): GameConfig {
  return {
    mode: 'adventure',
    levelId: def.id,
    seed,
    goal: def.goal,
    budget: def.budget ?? 0,
    plot: readPlot(def.plot),
    weeds: 0,
    sun: def.sun ?? false,
    dew: def.dew ?? null,
    mix: def.mix,
    rampDeals: 0,
    par: def.par,
  };
}

/**
 * Endless: the classic run for a best score. Calm deals small patches and, very slowly, more of the middling
 * ones, so that a run comes to an end by itself (with small ones for good, a careful player's went past a thousand patches); classic deals the usual mix and moves to larger patches over its first deals; turbo deals large patches from the start, on a plot with a few weeds.
 * Small patches seldom complete two beds at once: in calm a sunflower also grows by itself, where none has stood for `sunAfter` beds (D-283).
 */
export const ENDLESS: Record<Difficulty, Pick<GameConfig, 'weeds' | 'mix' | 'mixLate' | 'rampDeals' | 'starsAt' | 'sunAfter'>> = {
  calm: { weeds: 0, mix: { tiny: 3, small: 5, mid: 2 }, mixLate: { tiny: 1, small: 3, mid: 6 }, rampDeals: 65, starsAt: [1200, 4800, 12000], sunAfter: 6 },
  classic: { weeds: 0, mix: { tiny: 1, small: 4, mid: 4, big: 1 }, mixLate: { tiny: 1, small: 3, mid: 4, big: 3 }, rampDeals: 30, starsAt: [1500, 5000, 12500] },
  turbo: { weeds: 6, mix: { small: 2, mid: 4, big: 3 }, mixLate: { small: 1, mid: 4, big: 5 }, rampDeals: 30, starsAt: [1900, 6500, 16000] },
};

export function configForEndless(difficulty: Difficulty, seed: number): GameConfig {
  return { mode: 'endless', levelId: `endless-${difficulty}`, difficulty, seed, goal: null, budget: 0, plot: [], sun: true, stands: difficulty === 'turbo' ? 0 : 1, dew: null, par: { patches: 0 }, ...ENDLESS[difficulty] };
}
