import { DEFAULT_DAILY_GOAL, MAX_HEARTS } from './constants';
import type { GamificationData } from './types';

/** A first visit: no XP, a full set of hearts, no gems, Bronze league. */
export const emptyData = (): GamificationData => ({
  xp: { total: 0, byDay: {} },
  dailyGoal: DEFAULT_DAILY_GOAL,
  streak: { current: 0, longest: 0, coveredThrough: null, freezes: 0, activeDays: [], frozenDays: [], milestones: [] },
  hearts: { count: MAX_HEARTS, regenFrom: null },
  gems: 0,
  quests: { day: '', progress: {}, claimed: [] },
  achievements: {},
  stats: { bestLength: 0, bestCombo: 0, foodTotal: 0, powerUpsTotal: 0, playMs: 0, runs: 0, wins: 0 },
  league: { weekStart: null, tier: 0, pending: null },
  games: {},
  boosts: {},
  saves: {},
  stickers: [],
});
