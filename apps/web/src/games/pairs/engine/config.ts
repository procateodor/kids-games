import type { BoardSpec, Difficulty, GameConfig, LevelDef, PairKind } from './types';

/** What a mistake takes off a level's clock. */
export const MISTAKE_COST_MS = 3000;

/** A level's run: its one board and what it asks. The seed deals the cards, so a level is a new deal on every try. */
export function configFromLevel(def: LevelDef, seed: number): GameConfig {
  return {
    mode: 'adventure',
    levelId: def.id,
    seed,
    boards: [def.board],
    turnLimit: def.turnLimit ?? 0,
    clockMs: (def.timeLimitSec ?? 0) * 1000,
    clockPerPairMs: 0,
    clockCapMs: 0,
    clockPerMistakeMs: def.timeLimitSec ? MISTAKE_COST_MS : 0,
    mistakeBudget: 0,
    swapEveryMs: (def.swapEverySec ?? 0) * 1000,
    par: def.par,
  };
}

const board = (pairs: number, kind: PairKind = 'same', peekSec = 0): BoardSpec => ({ pairs, kind, peekMs: peekSec * 1000 });

/**
 * Endless: board after board, growing, and the last of the list again and again.
 *
 * Calm has no clock: its boards stay small (six pairs at most, the first ones shown for a moment), and the run ends at
 * the eighth mistake. A set number of boards would end a good run and a poor one at the same place; a budget of
 * mistakes lets a child who remembers go on, which is what the score is for, and never hurries anyone.
 * Classic has a gentle clock that every pair found winds back a little; turbo deals bigger boards on a tighter one.
 * On both a mistake takes a little off the clock, so cards turned fast without looking do not keep a run going.
 * Now and then a board asks for a friend and their thing.
 */
export const ENDLESS: Record<Difficulty, Pick<GameConfig, 'boards' | 'clockMs' | 'clockPerPairMs' | 'clockCapMs' | 'clockPerMistakeMs' | 'mistakeBudget' | 'starsAt'>> = {
  calm: {
    boards: [board(2, 'same', 2.5), board(3, 'same', 2.5), board(3, 'same', 2), board(4), board(4), board(5), board(6)],
    clockMs: 0, clockPerPairMs: 0, clockCapMs: 0, clockPerMistakeMs: 0, mistakeBudget: 8, starsAt: [200, 600, 1400],
  },
  classic: {
    boards: [board(3), board(4), board(4, 'belong'), board(5), board(6), board(6, 'belong'), board(7), board(8), board(8), board(7, 'belong'), board(10), board(10), board(12)],
    clockMs: 60_000, clockPerPairMs: 4000, clockCapMs: 75_000, clockPerMistakeMs: 2000, mistakeBudget: 0, starsAt: [300, 900, 2000],
  },
  turbo: {
    boards: [board(4), board(6), board(6, 'belong'), board(8), board(8), board(10), board(7, 'belong'), board(10), board(12), board(12)],
    clockMs: 40_000, clockPerPairMs: 2500, clockCapMs: 50_000, clockPerMistakeMs: 3000, mistakeBudget: 0, starsAt: [400, 1100, 2300],
  },
};

export function configForEndless(difficulty: Difficulty, seed: number): GameConfig {
  return { mode: 'endless', levelId: `endless-${difficulty}`, difficulty, seed, turnLimit: 0, swapEveryMs: 0, par: { three: 0, two: 0 }, ...ENDLESS[difficulty] };
}

/**
 * A level lost before is eased (kit/help.ts, D-206): half as many tries again as there are pairs, then as many as the
 * pairs, then no limit at all; a clock gets half its time more at each step. A few more tries alone hardly helped a
 * small child on a big board. Says what was given, for the callout.
 */
export function ease(cfg: GameConfig, help: number): { turns: number } | 'free' | 'time' | null {
  if (help <= 0) return null;
  if (cfg.turnLimit) {
    if (help >= 3) { cfg.turnLimit = 0; return 'free'; }
    const turns = Math.round((cfg.boards[0]!.pairs * help) / 2);
    cfg.turnLimit += turns;
    return { turns };
  }
  if (cfg.clockMs) { cfg.clockMs *= 1 + help / 2; return 'time'; }
  return null;
}
