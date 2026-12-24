import { starsFor, type GameOutcome, type RulesKept } from '../../kit/types';
import { WAVE } from './game';
import type { GameState } from './types';

/** XP: 10 for a finished level and 5 per star, as in the other games; in endless a point per 100 score, at most 50. */
export const XP = { base: 10, perStar: 5, endlessDivisor: 100, endlessCap: 50 } as const;

/** Stars, each earned on its own: ★ finish; ★ so many lines in a row at the first go; ★ few slips. Endless: one for each score passed. */
export const rulesKept = (s: GameState): RulesKept => [s.maxStreak >= s.cfg.par.streak, s.slips <= s.cfg.par.slips];
export const adventureStars = (s: GameState): number => (s.status === 'won' ? starsFor(rulesKept(s)) : 0);
export const endlessStars = (s: GameState): number => (s.cfg.starsAt ?? []).filter((n) => s.score >= n).length;

/** The report of a finished run. In endless `won` means a new best score. */
export function outcomeOf(s: GameState, bestScore = 0): GameOutcome {
  const { mode, levelId, difficulty } = s.cfg;
  const endless = mode === 'endless';
  const newBest = s.score > bestScore && s.score > 0;
  const won = endless ? newBest : s.status === 'won';
  const stars = endless ? endlessStars(s) : adventureStars(s);
  return {
    mode, levelId, won, stars, score: s.score,
    // the platform's counters, in this game's terms: food is what was shared out and eaten, a combo is lines in a row at the first go
    foodEaten: s.eaten, maxLength: 0, maxCombo: s.maxStreak, powerUpsUsed: 0,
    durationMs: Math.round(s.timeMs),
    xp: endless ? Math.min(XP.endlessCap, Math.floor(s.score / XP.endlessDivisor)) : won ? XP.base + XP.perStar * stars : 0,
    ...(endless ? { difficulty, newBest } : won ? { kept: rulesKept(s) } : {}),
    ...(s.status === 'lost' && s.cause ? { cause: s.cause } : {}),
  };
}

/** How far along: a level's things; in endless, this table's. */
export const goalProgress = (s: GameState): { value: number; max: number } => ({ value: s.done - s.from, max: s.cfg.mode === 'endless' ? WAVE : s.cfg.things.length });
