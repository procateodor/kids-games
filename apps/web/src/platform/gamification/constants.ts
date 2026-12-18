/** The numbers of the gamification layer, in one place so balancing is one edit. */

export const STORAGE_KEY = 'poiana.gamification.v1';
export const STORAGE_VERSION = 1;

/** Daily goal choices (XP per day). */
export const DAILY_GOALS = [10, 20, 30, 50] as const;
export type DailyGoal = (typeof DAILY_GOALS)[number];
export const DEFAULT_DAILY_GOAL: DailyGoal = 20;

/** XP bonuses on top of what the game awards. */
export const XP_BONUS = { perfect: 5, firstClear: 10 } as const;
export type XpBonusKind = keyof typeof XP_BONUS;

/** Streak. */
export const MAX_STREAK_FREEZES = 2;
export const STREAK_MILESTONES = [7, 30, 100] as const;
export const STREAK_MILESTONE_GEMS: Record<(typeof STREAK_MILESTONES)[number], number> = { 7: 50, 30: 150, 100: 500 };

/** Hearts. */
export const MAX_HEARTS = 5;
export const HEART_REGEN_MS = 30 * 60_000;
/** A practice (endless) run scoring at least this many points gives a heart back, unless the caller passes its own. */
export const DEFAULT_PRACTICE_MIN_SCORE = 50;

/** Gems: earned, never bought. */
export const LEVEL_GEMS_BY_STARS = [0, 5, 10, 15] as const;
export const HEART_REFILL_COST = 350;
export const STREAK_FREEZE_COST = 200;
export const LEAGUE_PROMOTION_GEMS = 50;
/** Gems for reaching tier 1, 2, 3, 4… of an achievement (the last value repeats). */
export const ACHIEVEMENT_TIER_GEMS = [10, 20, 40, 80] as const;

/** Quests. */
export const QUESTS_PER_DAY = 3;

/** League. */
export const LEAGUE_SIZE = 15;
export const LEAGUE_PROMOTE = 5;
export const LEAGUE_DEMOTE = 5;
/** A rival's weekly XP at the lowest tier is drawn from this range; each tier up multiplies it. */
export const RIVAL_WEEK_XP = { min: 20, max: 260, tierFactor: 1.22 } as const;

/** How many days of per-day XP and streak days are kept. */
export const KEEP_DAYS = 35;
