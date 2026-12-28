/**
 * Read-only views for screens. Each takes the stored data and `now`, and works on a normalized copy, so what it shows
 * is right even before the store has been synced (hearts back, a new day, a new week).
 */
import { achievementViews, type AchievementView } from './achievements';
import { BOOST_PRICES, DAILY_GOALS, GOAL_OF, HEART_REFILL_COST, MATCHED_FROM, MAX_HEARTS, MAX_STREAK_FREEZES, STREAK_FREEZE_COST, isBoostKind, type BoostKind, type DailyGoal } from './constants';
import { normalize } from './engine';
import { goalOn } from './goal';
import { fullHeartsAt, nextHeartAt } from './hearts';
import { LEAGUE_TIERS, standings, usualWeek, weekXp, type LeagueRow, type LeagueTier } from './league';
import { questViews, type QuestView } from './quests';
import { canSkip, gameRecord, levelStatus, nextLevel } from './records';
import { streakWeek, type StreakDay } from './streak';
import { addDays, dayKey, daysBetween, startOfDayMs, type Clock } from './time';
import type { GameSave, GamificationData, LeagueResult, LevelStatus, UnitLayout } from './types';

const at = (d: GamificationData, now: Clock) => normalize(d, now).data;

export interface DailyGoalView { goal: number; xpToday: number; progress: number; met: boolean; /** Which of the four choices stands: today's goal, or the one from tomorrow on where today has a goal of its own. */ choice: DailyGoal }
export function selectDailyGoal(data: GamificationData, now: Clock): DailyGoalView {
  const today = dayKey(now);
  const xpToday = data.xp.byDay[today] ?? 0;
  const goal = goalOn(data, today);
  return { goal, xpToday, progress: Math.min(1, xpToday / goal), met: xpToday >= goal, choice: DAILY_GOALS.find((g) => g === goal) ?? GOAL_OF[data.dailyGoal] };
}

export const selectXp = (data: GamificationData, now: Clock) => ({ total: data.xp.total, today: data.xp.byDay[dayKey(now)] ?? 0 });

export interface StreakView {
  current: number;
  longest: number;
  todayDone: boolean;
  /** Played yesterday (or bridged) but not yet today: the streak ends at midnight unless a freeze covers it. */
  atRisk: boolean;
  freezes: number;
  maxFreezes: number;
  week: StreakDay[];
}
export function selectStreak(data: GamificationData, now: Clock): StreakView {
  const s = at(data, now).streak;
  // (a clock put back: the day covered is ahead of today, and today adds nothing to it)
  const todayDone = s.coveredThrough !== null && daysBetween(dayKey(now), s.coveredThrough) >= 0;
  return {
    current: s.current, longest: s.longest, todayDone, atRisk: s.current > 0 && !todayDone,
    freezes: s.freezes, maxFreezes: MAX_STREAK_FREEZES, week: streakWeek(s, now),
  };
}

/**
 * How many days since the child last played (0: today), or null when nothing tells (a first visit). The days played are
 * read as they were left: a streak that has ended keeps its days.
 */
export function selectDaysAway(data: GamificationData, now: Clock): number | null {
  const last = [...data.streak.activeDays, ...Object.keys(data.xp.byDay).filter((k) => data.xp.byDay[k]! > 0)].sort().at(-1);
  return last === undefined ? null : Math.max(0, daysBetween(last, dayKey(now)));
}

export interface HeartsView {
  hearts: number;
  max: number;
  /** Epoch ms of the next heart, null when full. */
  nextHeartAt: number | null;
  fullAt: number | null;
  /** No hearts: adventure levels wait for a refill (practice still works). */
  adventureLocked: boolean;
  canBuyRefill: boolean;
  refillCost: number;
}
export function selectHearts(data: GamificationData, now: Clock): HeartsView {
  const d = at(data, now);
  const h = d.hearts;
  return {
    hearts: h.count, max: MAX_HEARTS, nextHeartAt: nextHeartAt(h), fullAt: fullHeartsAt(h), adventureLocked: h.count <= 0,
    canBuyRefill: h.count < MAX_HEARTS && d.gems >= HEART_REFILL_COST, refillCost: HEART_REFILL_COST,
  };
}

export interface GemsView { gems: number; canBuyFreeze: boolean; freezeCost: number; refillCost: number }
export function selectGems(data: GamificationData, now: Clock): GemsView {
  const d = at(data, now);
  return { gems: d.gems, canBuyFreeze: d.streak.freezes < MAX_STREAK_FREEZES && d.gems >= STREAK_FREEZE_COST, freezeCost: STREAK_FREEZE_COST, refillCost: HEART_REFILL_COST };
}

export const selectQuests = (data: GamificationData, now: Clock): QuestView[] => questViews(at(data, now).quests);

export const selectAchievements = (data: GamificationData): AchievementView[] => achievementViews(data);

export interface LeagueView {
  tier: number;
  tierId: LeagueTier;
  weekStart: string;
  /** Epoch ms when the week closes (next Monday 00:00 local). */
  endsAt: number;
  rows: LeagueRow[];
  playerRank: number;
  playerXp: number;
  /** The child's own XP of the week before (0 when they did not play). */
  lastWeekXp: number;
  /** The rivals are measured against the child's own weeks (not in a first week). */
  matched: boolean;
  /** The last week's result, until acknowledged. */
  pending: LeagueResult | null;
}
export function selectLeague(data: GamificationData, now: Clock): LeagueView {
  const d = at(data, now);
  const weekStart = d.league.weekStart!;
  const playerXp = weekXp(d, weekStart);
  const rows = standings(d, weekStart, now);
  return {
    tier: d.league.tier, tierId: LEAGUE_TIERS[d.league.tier]!, weekStart, endsAt: startOfDayMs(addDays(weekStart, 7)),
    rows, playerRank: rows.find((r) => r.isPlayer)!.rank, playerXp, lastWeekXp: weekXp(d, addDays(weekStart, -7)),
    matched: weekStart >= MATCHED_FROM && usualWeek(d, weekStart) !== null, pending: d.league.pending,
  };
}

/** The rival just ahead in the week's table, and the XP that passes it now (ties are the player's); null in the first place, or before joining the table. */
export function nextRival(league: Pick<LeagueView, 'rows' | 'playerRank' | 'playerXp'>): { rival: LeagueRow; xp: number } | null {
  const rival = league.playerXp > 0 ? league.rows[league.playerRank - 2] : undefined;
  return rival ? { rival, xp: Math.max(1, rival.xp - league.playerXp) } : null;
}

/** The rivals a run has just passed, the highest first: those now right under the player, as many as the places climbed. */
export const passedRivals = (rows: readonly LeagueRow[], rankBefore: number, rankAfter: number): LeagueRow[] =>
  rows.filter((r) => r.rank > rankAfter && r.rank <= rankBefore);

export const selectLevelStatus = (data: GamificationData, gameId: string, units: readonly UnitLayout[], levelId: string): LevelStatus =>
  levelStatus(gameRecord(data, gameId), units, levelId);

export const selectNextLevel = (data: GamificationData, gameId: string, units: readonly UnitLayout[]): string | null =>
  nextLevel(gameRecord(data, gameId), units);

export const selectLevelRecord = (data: GamificationData, gameId: string, levelId: string) => gameRecord(data, gameId).levels[levelId] ?? null;

/** The help a level's next run begins with, after losses since it was last won: 0 for none, up to `MAX_LEVEL_HELP`. */
export const selectLevelHelp = (data: GamificationData, gameId: string, levelId: string): number => selectLevelRecord(data, gameId, levelId)?.help ?? 0;

/** How often a level was tried without a win since it was last won, and whether the way round it is offered now (D-274). */
export const selectTries = (data: GamificationData, gameId: string, levelId: string): number => { const l = selectLevelRecord(data, gameId, levelId); return l?.tries ?? l?.help ?? 0; };
export const selectCanSkip = (data: GamificationData, gameId: string, levelId: string): boolean => canSkip(gameRecord(data, gameId), levelId);

export const selectEndlessBest = (data: GamificationData, gameId: string, difficulty = 'normal'): number =>
  gameRecord(data, gameId).endlessBest[difficulty] ?? 0;

/** A game's adventure in two numbers, from its record alone (no level list): levels completed and the stars won on them. */
export function selectGameTotals(data: GamificationData, gameId: string): { done: number; stars: number } {
  let done = 0;
  let stars = 0;
  for (const l of Object.values(gameRecord(data, gameId).levels)) if (l.completed) { done += 1; stars += l.stars; }
  return { done, stars };
}

/** Whether an adventure level can be started now: open, and at least one heart. */
export const selectCanPlayLevel = (data: GamificationData, gameId: string, units: readonly UnitLayout[], levelId: string, now: Clock): boolean =>
  selectLevelStatus(data, gameId, units, levelId) !== 'locked' && !selectHearts(data, now).adventureLocked;

/** A game's own save as it was last kept (D-194), or nothing: the game reads its shape itself (`kit/save.ts`). */
export const selectSave = (data: GamificationData, gameId: string): GameSave | undefined => data.saves[gameId];

/** The boosts bought for the next endless run of a game (D-174), in the order they were bought. */
const NO_BOOSTS: readonly BoostKind[] = Object.freeze([]);
export const selectBoosts = (data: GamificationData, gameId: string): readonly BoostKind[] => data.boosts[gameId] ?? NO_BOOSTS;

export interface BoostItemView {
  kind: BoostKind;
  price: number;
  /** Bought, waiting for the run to start. */
  ready: boolean;
  /** Not bought yet, and the gems are there. */
  canBuy: boolean;
  /** Gems still missing (0 when it is ready or can be bought). */
  short: number;
}
export interface BoostShopView { gems: number; items: BoostItemView[] }

/** The shop on a game's endless start panel: the gems, and each boost the run offers with its price and state. */
export function selectBoostShop(data: GamificationData, gameId: string, offered: readonly string[], now: Clock): BoostShopView {
  const d = at(data, now);
  const ready = d.boosts[gameId] ?? [];
  const items = offered.filter(isBoostKind).map((kind): BoostItemView => {
    const price = BOOST_PRICES[kind];
    const isReady = ready.includes(kind);
    return { kind, price, ready: isReady, canBuy: !isReady && d.gems >= price, short: isReady ? 0 : Math.max(0, price - d.gems) };
  });
  return { gems: d.gems, items };
}
