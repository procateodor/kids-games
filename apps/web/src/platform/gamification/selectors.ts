/**
 * Read-only views for screens. Each takes the stored data and `now`, and works on a normalized copy, so what it shows
 * is right even before the store has been synced (hearts back, a new day, a new week).
 */
import { achievementViews, type AchievementView } from './achievements';
import { HEART_REFILL_COST, MAX_HEARTS, MAX_STREAK_FREEZES, STREAK_FREEZE_COST } from './constants';
import { normalize } from './engine';
import { fullHeartsAt, nextHeartAt } from './hearts';
import { LEAGUE_TIERS, standings, weekXp, type LeagueRow, type LeagueTier } from './league';
import { questViews, type QuestView } from './quests';
import { gameRecord, levelStatus, nextLevel } from './records';
import { streakWeek, type StreakDay } from './streak';
import { addDays, dayKey, startOfDayMs, type Clock } from './time';
import type { GamificationData, LeagueResult, LevelStatus, UnitLayout } from './types';

const at = (d: GamificationData, now: Clock) => normalize(d, now).data;

export interface DailyGoalView { goal: number; xpToday: number; progress: number; met: boolean }
export function selectDailyGoal(data: GamificationData, now: Clock): DailyGoalView {
  const xpToday = data.xp.byDay[dayKey(now)] ?? 0;
  return { goal: data.dailyGoal, xpToday, progress: Math.min(1, xpToday / data.dailyGoal), met: xpToday >= data.dailyGoal };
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
  const todayDone = s.coveredThrough === dayKey(now);
  return {
    current: s.current, longest: s.longest, todayDone, atRisk: s.current > 0 && !todayDone,
    freezes: s.freezes, maxFreezes: MAX_STREAK_FREEZES, week: streakWeek(s, now),
  };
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
  /** The last week's result, until acknowledged. */
  pending: LeagueResult | null;
}
export function selectLeague(data: GamificationData, now: Clock): LeagueView {
  const d = at(data, now);
  const weekStart = d.league.weekStart!;
  const playerXp = weekXp(d, weekStart);
  const rows = standings(weekStart, d.league.tier, playerXp, now);
  return {
    tier: d.league.tier, tierId: LEAGUE_TIERS[d.league.tier]!, weekStart, endsAt: startOfDayMs(addDays(weekStart, 7)),
    rows, playerRank: rows.find((r) => r.isPlayer)!.rank, playerXp, pending: d.league.pending,
  };
}

export const selectLevelStatus = (data: GamificationData, gameId: string, units: readonly UnitLayout[], levelId: string): LevelStatus =>
  levelStatus(gameRecord(data, gameId), units, levelId);

export const selectNextLevel = (data: GamificationData, gameId: string, units: readonly UnitLayout[]): string | null =>
  nextLevel(gameRecord(data, gameId), units);

export const selectLevelRecord = (data: GamificationData, gameId: string, levelId: string) => gameRecord(data, gameId).levels[levelId] ?? null;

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
