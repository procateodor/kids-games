import { starsFor, type GameOutcome, type RulesKept } from '../../kit/types';
import type { GameState } from './types';

/** XP: 10 for a finished level and 5 per star, as in the other games; in endless a point per 40 score, at most 50. */
export const XP = { base: 10, perStar: 5, endlessDivisor: 40, endlessCap: 50 } as const;

/** Stars, each earned on its own: ★ every word of the board; ★ few tries that found nothing; ★ some words for the jar, or no help asked for. */
export const rulesKept = (s: GameState): RulesKept => [s.misses <= s.cfg.misses, s.cfg.more ? s.jar.length >= s.cfg.more : s.asked === 0];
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
    // the platform's counters, in this game's terms: words found are the food, the longest word the length
    foodEaten: s.words, maxLength: s.longest.length, maxCombo: 0, powerUpsUsed: 0,
    durationMs: Math.round(s.timeMs),
    xp: endless ? Math.min(XP.endlessCap, Math.floor(s.score / XP.endlessDivisor)) : won ? XP.base + XP.perStar * stars : 0,
    ...(endless ? { difficulty, newBest } : won ? { kept: rulesKept(s) } : {}),
    ...(s.status === 'lost' && s.cause ? { cause: s.cause } : {}),
  };
}

export const goalProgress = (s: GameState): { value: number; max: number } | null => (s.cfg.board ? { value: s.slots.filter((q) => q.got).length, max: s.slots.length } : null);
