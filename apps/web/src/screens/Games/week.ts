import { weekStartKey } from '@/platform/gamification';
import type { WeekMark, WeekNews } from '@/platform/hub/hubStore';

/** The child's totals at a moment: what a week's picture is told from. */
export interface Totals { stars: number; levels: number; /** How much each game has been played (`activityOf`). */ seen: Record<string, number>; byDay: Readonly<Record<string, number>> }

/**
 * The first look of a new week closes the one before: what grew since its mark is its picture (stars, levels, the days
 * played since, the games), and the new week is marked. So a child back after three weeks still finds the picture of the
 * days they last played, and nothing is said of the others; without any play since the mark there is no picture. A
 * progress wiped takes the picture that waited with it. Returns null while nothing changes.
 */
export function turnWeek(mark: WeekMark | null, now: number, t: Totals): { week: WeekMark; news?: WeekNews | null } | null {
  const start = weekStartKey(now);
  const week = { start, stars: t.stars, levels: t.levels, seen: t.seen };
  // (a progress wiped, or a device's clock put back: a fresh mark, no picture)
  if (!mark || mark.start > start || mark.stars > t.stars || mark.levels > t.levels) return { week, news: null };
  if (mark.start === start) return null;
  const days = Object.entries(t.byDay).filter(([day, xp]) => day >= mark.start && day < start && xp > 0);
  const games = Object.keys(t.seen).filter((id) => t.seen[id]! > (mark.seen[id] ?? 0));
  if (!days.length || !games.length) return { week };
  return { week, news: { start: mark.start, stars: t.stars - mark.stars, levels: t.levels - mark.levels, days: days.length, xp: days.reduce((n, [, xp]) => n + xp, 0), games } };
}
