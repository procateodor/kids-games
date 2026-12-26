import { starsFor, type GameOutcome, type RulesKept } from '../../kit/types';
import { asks, doneOf } from './game';
import type { GameState } from './types';

/** XP: 10 for a finished level and 5 per star, as in the other games; in endless a point per 40 score, at most 50. */
export const XP = { base: 10, perStar: 5, endlessDivisor: 40, endlessCap: 50 } as const;

/** Stars, each earned on its own: ★ every round to its end; ★ some words for the jar, or no help asked for; ★ few tries that found nothing. */
export const rulesKept = (s: GameState): RulesKept => [s.cfg.more ? s.jar.length >= s.cfg.more : s.asked <= s.cfg.asks, s.misses <= s.cfg.misses];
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
    // the platform's counters: words found are the food. (No length: that is the snake's, a long word must not finish „Crește șarpele”)
    foodEaten: s.words, maxLength: 0, maxCombo: 0, powerUpsUsed: s.jokers,
    durationMs: Math.round(s.timeMs),
    xp: endless ? Math.min(XP.endlessCap, Math.floor(s.score / XP.endlessDivisor)) : won ? XP.base + XP.perStar * stars : 0,
    ...(endless ? { difficulty, newBest } : won ? { kept: rulesKept(s) } : {}),
    ...(s.status === 'lost' && s.cause ? { cause: s.cause } : {}),
  };
}

/** How far a level has come, all its rounds together. */
export function goalProgress(s: GameState): { value: number; max: number } | null {
  if (s.cfg.crate) return null;
  let value = doneOf(s); let max = 0;
  s.cfg.rounds.forEach((r, i) => { const n = asks(r); max += n; if (i < s.round) value += n; });
  return { value, max };
}
