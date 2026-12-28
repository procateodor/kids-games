import { FIRST_DAY_GOAL, GOAL_KEYS, GOAL_OF } from './constants';
import { emptyData } from './state';
import { dayKey, type Clock } from './time';
import type { GamificationData } from './types';

/**
 * A day's goal, in XP: the one chosen; on the first day of all the smallest, so that nobody leaves their first win with
 * „not yet”; and on the day kept in `goalDay` the one written there.
 */
export function goalOn(data: GamificationData, day: string): number {
  if (data.goalDay.day === day && data.goalDay.goal > 0) return data.goalDay.goal;
  // (all the XP there are came that day)
  return data.xp.total <= (data.xp.byDay[day] ?? 0) ? FIRST_DAY_GOAL : GOAL_OF[data.dailyGoal];
}

/** Picks one of the four goals. It stands from this moment on, on a day with a goal of its own too. */
export function setDailyGoal(data: GamificationData, goal: number, now: Clock): GamificationData {
  const key = GOAL_KEYS.find((k) => GOAL_OF[k] === goal);
  if (!key) return data;
  const day = dayKey(now);
  const d = { ...data, dailyGoal: key, goalDay: emptyData().goalDay };
  return goalOn(d, day) === goal ? d : { ...d, goalDay: { day, goal } };
}
