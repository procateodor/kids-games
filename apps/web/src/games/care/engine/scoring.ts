import { starsFor, type GameOutcome, type RulesKept } from '../../kit/types';
import { spotDone } from './game';
import type { GameState } from './types';

/** XP: 10 for a finished level and 5 per star (as every game's adventure). */
export const XP = { base: 10, perStar: 5 } as const;

/**
 * The stars, each earned on its own: ★ everyone looked after; ★ the par score, or, where the level has a sun, done
 * before it sets; ★ no more wrong picks (a tool, a treat) than the level allows. A level cannot be lost (D-193), so
 * a finished one always has its first star.
 */
export function adventureStars(s: GameState): number {
  if (s.status !== 'won') return 0;
  return starsFor(rulesKept(s));
}
/** The rules of the second and the third star the run kept; the result's card names the first one missed. */
export const rulesKept = (s: GameState): RulesKept => [secondStar(s), fewMisses(s)];
export const enoughScore = (s: GameState) => s.score >= s.cfg.par.score;
export const inTime = (s: GameState) => s.sunLeft > 0;
export const secondStar = (s: GameState) => (s.cfg.sunSec > 0 ? inTime(s) : enoughScore(s));
export const fewMisses = (s: GameState) => s.misses <= s.cfg.par.misses;

export function xpFor(s: GameState, stars: number): number {
  return s.status === 'won' ? XP.base + XP.perStar * stars : 0;
}

/** The report of a finished run. */
export function outcomeOf(s: GameState): GameOutcome {
  const stars = adventureStars(s);
  return {
    mode: 'adventure',
    levelId: s.cfg.levelId,
    won: s.status === 'won',
    stars,
    score: s.score,
    // the platform's counters, in this game's terms: the treats given are the food eaten; nothing here has a length
    foodEaten: s.fed,
    maxLength: 0,
    maxCombo: s.maxCombo,
    durationMs: Math.round(s.timeMs),
    powerUpsUsed: 0,
    xp: xpFor(s, stars),
    ...(s.status === 'won' ? { kept: rulesKept(s) } : {}),
  };
}

/** How far along the level is: its spots cleaned where one friend comes, its friends looked after where several do. */
export function goalProgress(s: GameState): { value: number; max: number } {
  return s.cfg.goal === 'friends' ? { value: s.done, max: s.cfg.friends.length } : { value: s.spotsDone, max: s.spotsTotal };
}

/**
 * The same as the bar shows it (D-228): foam and water count too, each its share of a spot. The bar stood at nothing
 * for half a minute while a child soaped and rinsed five spots, and moved only with the towel.
 */
export function shownProgress(s: GameState): number {
  const { value, max } = goalProgress(s);
  if (s.phase !== 'wash' && s.phase !== 'feed') return value;
  const { first, last } = s.cfg;
  let part = 0;
  let done = 0;
  for (const sp of s.friend.spots) {
    if (spotDone(s, sp)) done++;
    else if (sp.kind !== 'leaf') part += (sp.stage - first) / (last - first);
  }
  return Math.min(max, value + (s.cfg.goal === 'friends' ? (done + part) / (s.friend.spots.length + 1) : part));
}
