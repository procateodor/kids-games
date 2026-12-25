import { KEEP_DAYS, MAX_STREAK_FREEZES, STREAK_MILESTONES } from './constants';
import { addDays, dayKey, daysBetween, type Clock } from './time';
import type { GamificationData } from './types';

type Streak = GamificationData['streak'];

const recent = (days: string[], today: string) => days.filter((d) => daysBetween(d, today) < KEEP_DAYS);

/**
 * Brings the streak up to `now`. Days missed since the last covered day are bridged by freezes, one per day, when
 * there are enough of them; otherwise the streak ends and the freezes are kept (spending them could not save it).
 */
export function normalizeStreak(s: Streak, now: Clock): { streak: Streak; freezesUsed: number; lost: number } {
  const today = dayKey(now);
  if (!s.coveredThrough) return { streak: s.current === 0 ? s : { ...s, current: 0 }, freezesUsed: 0, lost: 0 };
  // a run played while the clock was set back left that day as the last one covered: once the clock is right again, the
  // last day covered is the latest one the child really has
  const last = [s.coveredThrough, ...s.activeDays, ...s.frozenDays].filter((d) => daysBetween(d, today) >= 0).sort().at(-1);
  if (last && last !== s.coveredThrough && daysBetween(s.coveredThrough, today) > 1) return normalizeStreak({ ...s, coveredThrough: last }, now);
  const gap = daysBetween(s.coveredThrough, today);
  if (gap <= 1) return { streak: s, freezesUsed: 0, lost: 0 };       // today or yesterday (or a clock set back)
  const missed = gap - 1;
  if (s.current > 0 && s.freezes >= missed) {
    const bridged = Array.from({ length: missed }, (_, i) => addDays(s.coveredThrough!, i + 1));
    return {
      streak: { ...s, freezes: s.freezes - missed, coveredThrough: addDays(today, -1), frozenDays: recent([...s.frozenDays, ...bridged], today) },
      freezesUsed: missed,
      lost: 0,
    };
  }
  return { streak: { ...s, current: 0, coveredThrough: null }, freezesUsed: 0, lost: s.current };
}

/** A finished activity that awarded XP today (call on a normalized streak). */
export function extendStreak(s: Streak, now: Clock): { streak: Streak; extended: boolean; milestone: number | null } {
  const today = dayKey(now);
  if (s.coveredThrough === today) return { streak: s, extended: false, milestone: null };
  // a clock put back: the days counted stay the child's (playing started the streak again from 1), and it goes on from today
  if (s.coveredThrough && daysBetween(today, s.coveredThrough) > 0) {
    return { streak: { ...s, coveredThrough: today, activeDays: recent([...s.activeDays.filter((d) => d !== today), today], today) }, extended: false, milestone: null };
  }
  const current = s.coveredThrough === addDays(today, -1) ? s.current + 1 : 1;
  const milestone = STREAK_MILESTONES.find((m) => current >= m && !s.milestones.includes(m)) ?? null;
  return {
    streak: {
      ...s,
      current,
      longest: Math.max(s.longest, current),
      coveredThrough: today,
      activeDays: recent([...s.activeDays.filter((d) => d !== today), today], today),
      milestones: milestone === null ? s.milestones : [...s.milestones, milestone],
    },
    extended: true,
    milestone,
  };
}

export const canHoldFreeze = (s: Streak): boolean => s.freezes < MAX_STREAK_FREEZES;

export interface StreakDay {
  day: string;
  done: boolean;
  frozen: boolean;
  isToday: boolean;
}

/** The last seven days, oldest first, ending today (for the StreakWeek widget). */
export function streakWeek(s: Streak, now: Clock): StreakDay[] {
  const today = dayKey(now);
  return Array.from({ length: 7 }, (_, i) => {
    const day = addDays(today, i - 6);
    return { day, done: s.activeDays.includes(day), frozen: s.frozenDays.includes(day), isToday: day === today };
  });
}
