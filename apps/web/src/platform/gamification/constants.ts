/** The numbers of the gamification layer, in one place so balancing is one edit. */

export const STORAGE_KEY = 'poiana.gamification.v1';
/** 2 since D-174 (the boosts bought for a game's next endless run); a record of version 1 loads as it was, with none bought. */
export const STORAGE_VERSION = 2;

/**
 * The day's goal: four choices, in XP, and what they ask for in levels. A level won for the first time brings 25, 30 or 40
 * XP by its stars, one won again 15, 20 or 30: the smallest goal is any one level, the usual one two or three (four at the
 * very worst), the third three or four, the largest four to six. (They were 10, 20, 30 and 50: a single level met three of them.)
 * The record keeps a choice under the number it had then, so whoever had chosen has the new goal of the same place without
 * anything being rewritten, and an older copy of the app, or a tab left open, reads a goal it knows.
 */
export const GOAL_OF = { 10: 15, 20: 60, 30: 100, 50: 150 } as const;
/** A choice as the record keeps it. */
export type GoalKey = keyof typeof GOAL_OF;
export const DEFAULT_GOAL_KEY: GoalKey = 20;
export const GOAL_KEYS = Object.keys(GOAL_OF).map(Number) as GoalKey[];
export const DAILY_GOALS = GOAL_KEYS.map((k) => GOAL_OF[k]);
export type DailyGoal = (typeof DAILY_GOALS)[number];
/** The goal of the first day of all: the first level won reaches it, whichever it is. */
export const FIRST_DAY_GOAL: DailyGoal = 15;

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

/** The most help a level's next run begins with, however often it was lost (games/kit/help.ts). */
export const MAX_LEVEL_HELP = 3;
/** The way round a level is offered from this many tries without a win on (D-274); the count is kept up to `MAX_TRIES`. */
export const SKIP_AFTER = 4;
export const MAX_TRIES = 99;

/** Gems: earned, never bought. */
export const LEVEL_GEMS_BY_STARS = [0, 5, 10, 15] as const;
export const HEART_REFILL_COST = 350;
export const STREAK_FREEZE_COST = 200;
export const LEAGUE_PROMOTION_GEMS = 50;
/** Gems for reaching tier 1, 2, 3, 4… of an achievement (the last value repeats). */
export const ACHIEVEMENT_TIER_GEMS = [10, 20, 40, 80] as const;

/**
 * Boosts (D-174): a help bought with gems for one endless run of one game, used up when that run starts. Every kind a
 * game may offer, with its price. A day's three quest chests hold 30 to 90 gems, so a child who opens one or two a day
 * buys a small boost (40) every day or two, and the larger ones (60, 80) after two or three days: something to save
 * for, never something to buy every run. Gems are never sold for money, and none of this may change that.
 */
export const BOOST_PRICES = {
  /** A power-up of the game's own, running from the first step for its usual time. */
  shield: 60,
  magnet: 40,
  slow: 40,
  double: 60,
  /** The first crash of the run is forgiven, as a shield would forgive it (a life more where the game counts lives). */
  chance: 80,
  /** Pairs: every card shown for a moment at the start of each of the first boards. */
  peek: 40,
  /** More time on the clock (Pairs) or on the first puzzles' clocks (Baskets). */
  time: 60,
  /** Pairs, calm: two more mistakes before the run ends. */
  mistakes: 60,
  /** Baskets: more moves on each of the first puzzles. */
  moves: 60,
  /** Baskets: more hints on each of the first puzzles. */
  hints: 40,
  /** Patches: a single seedling offered the first time nothing fits. */
  seedling: 60,
  /** Patches: the fullest row cleared the first time nothing fits. */
  clearing: 80,
} as const;
export type BoostKind = keyof typeof BOOST_PRICES;
export const BOOST_KINDS = Object.keys(BOOST_PRICES) as BoostKind[];
export const isBoostKind = (k: unknown): k is BoostKind => (BOOST_KINDS as readonly unknown[]).includes(k);

/** Quests. */
export const QUESTS_PER_DAY = 3;
/** From this day the larger of the XP quests asks for 80, a level past the usual goal: 50 stood beside its 60 as the same thing said twice. */
export const LARGER_XP_FROM = '2026-12-31';
/** From this day the quests come from the longer ring, of thirteen kinds (D-255); a day before it keeps those it had, so its unopened chests still count. */
export const LONG_RING_FROM = '2026-12-28';

/** League. */
export const LEAGUE_SIZE = 15;
export const LEAGUE_PROMOTE = 5;
/**
 * The rivals' week, measured against the child's own (D-213). The best of them ends at `best` times the child's usual
 * week (from an easier week to a harder one, set by the calendar), the others spread evenly down to `least` of the best.
 */
export const RIVAL_WEEK = {
  best: [0.78, 2.1],
  least: 0.12,
  /** The usual week of someone with no week behind them yet, and the smallest there is, in XP. */
  newcomer: 120,
  smallest: 40,
  /** For each week away the usual week counts this much less. */
  rest: 0.9,
} as const;
/** The first week with rivals like these: the Monday after the release. The week it finds in progress keeps the table it began with. */
export const MATCHED_FROM = '2026-12-28';
/** The rivals of the weeks before: the same for everyone, stronger with each tier. */
export const RIVAL_WEEK_XP_BEFORE = { min: 20, max: 260, tierFactor: 1.22 } as const;

/** How many days of per-day XP and streak days are kept. */
export const KEEP_DAYS = 35;

/** The most a game's own save may weigh as JSON (D-194): the record shares the browser's few megabytes with the rest. */
export const MAX_SAVE_CHARS = 48_000;
