import { starsFor, type GameOutcome, type RulesKept } from '../../kit/types';
import type { GameState } from './types';

/** XP for the platform: 10 for a match won and 5 per star (as the other games'). */
export const XP = { base: 10, perStar: 5 } as const;

/**
 * The stars, each earned on its own: ★ win the match; ★ never let the balance fall under a third; ★ win within the
 * match's number of turns. A lost match has none; one won by the referee's call has the first only.
 */
export function adventureStars(s: GameState): number {
  if (s.status !== 'won') return 0;
  // a match the referee had to call is a win, and one star
  if (s.out?.cause === 'call') return 1;
  return starsFor(rulesKept(s));
}
/** The rules of the second and the third star the match kept (a match the referee called was not won within its turns); the result's card names the first one missed. */
export const rulesKept = (s: GameState): RulesKept => [s.steady, s.out?.cause !== 'call' && inTime(s)];
export const inTime = (s: GameState): boolean => s.turns <= s.cfg.par;

export const xpFor = (s: GameState, stars: number): number => (s.status === 'won' ? XP.base + XP.perStar * stars : 0);

/** The match as a number: the win, the balance kept, the turns spared and the nudges landed. */
export function scoreOf(s: GameState): number {
  const me = s.side[0];
  const kept = Math.round((100 * me.balance) / me.maxBalance);
  return s.landed * 10 + (s.status === 'won' ? 100 + kept + 10 * Math.max(0, s.cfg.par - s.turns) : 0);
}

/** The report of a finished match. */
export function outcomeOf(s: GameState): GameOutcome {
  const stars = adventureStars(s);
  return {
    mode: 'adventure',
    levelId: s.cfg.levelId,
    won: s.status === 'won',
    stars,
    score: scoreOf(s),
    // the platform's counters, in this game's terms: the nudges landed are the food, the most in a row the combo
    foodEaten: s.landed,
    maxLength: 0,
    maxCombo: s.maxRow,
    durationMs: Math.round(s.timeMs),
    powerUpsUsed: 0,
    xp: xpFor(s, stars),
    ...(s.status === 'won' ? { kept: rulesKept(s) } : {}),
    ...(s.status === 'lost' && s.out ? { cause: s.out.cause } : {}),
  };
}

/**
 * How the turns stand against the match's length (the referee calls it when they run out). A match won is over, however
 * few turns it took: its bar is full, as every other game's is on a win.
 */
export const goalProgress = (s: GameState): { value: number; max: number } => {
  const value = Math.min(s.turns, s.cfg.limit);
  return { value, max: s.status === 'won' && value > 0 ? value : s.cfg.limit };
};
