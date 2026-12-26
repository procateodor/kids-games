import { starsFor, type GameOutcome, type RulesKept } from '../../kit/types';
import { POINTS, multiplier } from './game';
import type { GameState } from './types';

/** XP: 10 for a round won and 5 per star (as every game's adventure). */
export const XP = { base: 10, perStar: 5 } as const;

/** The stars, each earned on its own: ★ the round won; ★ every answer right; ★ won without a help. A lost round has none. */
export function adventureStars(s: GameState): number {
  if (s.status !== 'won') return 0;
  return starsFor(rulesKept(s));
}
/** The rules of the second and the third star the run kept; the result's card names the first one missed. */
export const rulesKept = (s: GameState): RulesKept => [allRight(s), noHelp(s)];
export const allRight = (s: GameState) => s.right === s.cfg.questions.length && s.spared + s.sparked === 0;
/** (the spark is no help that was asked for: it was earned by answers, and leaves this star as it is) */
export const noHelp = (s: GameState) => s.used === 0 && s.spared === 0;

/** What a round of `n` questions gives when every answer is right. */
export function perfectScore(n: number): number {
  let sum = 0;
  for (let i = 1; i <= n; i++) sum += POINTS * multiplier(i);
  return sum;
}

export function xpFor(s: GameState, stars: number): number {
  return s.status === 'won' ? XP.base + XP.perStar * stars : 0;
}

/** The report of a finished round. */
export function outcomeOf(s: GameState): GameOutcome {
  const stars = adventureStars(s);
  return {
    mode: 'adventure',
    levelId: s.cfg.levelId,
    won: s.status === 'won',
    stars,
    score: s.score,
    // the platform's counters, in this game's terms: the right answers are the food eaten; the helps and the sparks used are the powers
    foodEaten: s.right,
    maxLength: 0,
    maxCombo: s.maxStreak,
    durationMs: Math.round(s.timeMs),
    powerUpsUsed: s.used + s.sparked,
    xp: xpFor(s, stars),
    ...(s.status === 'won' ? { kept: rulesKept(s) } : {}),
    ...(s.status === 'lost' ? { cause: 'few' } : {}),
  };
}

/** How far along the round is: questions answered of the round's questions. */
export function goalProgress(s: GameState): { value: number; max: number } {
  return { value: s.picks.length, max: s.cfg.questions.length };
}
