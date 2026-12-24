import { starsFor, type GameOutcome, type RulesKept } from '../../kit/types';
import type { GameState } from './types';

/** XP: 10 for a finished level and 5 per star, as in the other games. */
export const XP = { base: 10, perStar: 5 } as const;

/** Stars, each earned on its own: ★ finish; ★ some clean snaps in a row; ★ few slips. */
export const rulesKept = (s: GameState): RulesKept => [s.maxStreak >= s.cfg.par.streak, s.slips <= s.cfg.par.slips];
export const adventureStars = (s: GameState): number => (s.status === 'won' ? starsFor(rulesKept(s)) : 0);

export function outcomeOf(s: GameState): GameOutcome {
  const won = s.status === 'won';
  const stars = adventureStars(s);
  return {
    mode: s.cfg.mode, levelId: s.cfg.levelId, won, stars, score: s.score,
    foodEaten: s.eaten, maxLength: 0, maxCombo: s.maxStreak, powerUpsUsed: 0,
    durationMs: Math.round(s.timeMs),
    xp: won ? XP.base + XP.perStar * stars : 0,
    ...(won ? { kept: rulesKept(s) } : {}),
    ...(s.status === 'lost' && s.cause ? { cause: s.cause } : {}),
  };
}

export const goalProgress = (s: GameState): { value: number; max: number } => ({ value: s.done, max: s.cfg.things.length });
