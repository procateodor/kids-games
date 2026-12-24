import { z } from 'zod';
import { DAILY_GOALS, DEFAULT_DAILY_GOAL, MAX_HEARTS, MAX_SAVE_CHARS, MAX_STREAK_FREEZES, isBoostKind, type BoostKind } from './constants';
import { TOP_TIER } from './league';
import { emptyData } from './state';
import { isDayKey } from './time';
import type { GameSave, GamificationData } from './types';

/**
 * Stored data is read through this schema: every field falls back to its default on its own, so one bad value never
 * throws away the rest (doc 11 §A.7: the app never crashes on stored data).
 */
const count = (fallback = 0) => z.number().int().nonnegative().catch(fallback);
const day = z.string().refine(isDayKey);
const days = z.array(z.unknown()).transform((a) => a.filter(isDayKey)).catch(() => []);
const nums = z.record(z.string(), count()).catch(() => ({}));

const levelRecord = z.object({
  stars: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]).catch(0),
  bestScore: count(),
  completed: z.boolean().catch(false),
  plays: count(),
});

const gameRecord = z.object({
  levels: z.record(z.string(), levelRecord).catch(() => ({})),
  endlessBest: nums,
});

const leagueResult = z.object({
  weekStart: day,
  rank: z.number().int().min(1),
  xp: z.number().int().nonnegative(),
  fromTier: z.number().int().min(0).max(TOP_TIER),
  toTier: z.number().int().min(0).max(TOP_TIER),
  // (a record from before D-213 may tell of a step down: it is read as staying)
  outcome: z.enum(['promoted', 'demoted', 'stayed']).transform((o) => (o === 'demoted' ? 'stayed' : o)),
  gems: z.number().int().nonnegative(),
});

export const dataSchema = z.object({
  xp: z.object({ total: count(), byDay: z.record(day, count()).catch(() => ({})) }).catch(() => emptyData().xp),
  dailyGoal: z.number().refine((n) => (DAILY_GOALS as readonly number[]).includes(n)).catch(DEFAULT_DAILY_GOAL),
  streak: z.object({
    current: count(),
    longest: count(),
    coveredThrough: day.nullable().catch(null),
    freezes: z.number().int().min(0).max(MAX_STREAK_FREEZES).catch(0),
    activeDays: days,
    frozenDays: days,
    milestones: z.array(z.number().int()).catch(() => []),
  }).catch(() => emptyData().streak),
  hearts: z.object({
    count: z.number().int().min(0).max(MAX_HEARTS).catch(MAX_HEARTS),
    regenFrom: z.number().finite().nullable().catch(null),
  }).catch(() => emptyData().hearts),
  gems: count(),
  quests: z.object({
    day: z.string().catch(''),
    progress: nums,
    claimed: z.array(z.string()).catch(() => []),
  }).catch(() => emptyData().quests),
  achievements: nums,
  stats: z.object({
    bestLength: count(), bestCombo: count(), foodTotal: count(), powerUpsTotal: count(), playMs: count(), runs: count(), wins: count(),
  }).catch(() => emptyData().stats),
  league: z.object({
    weekStart: day.nullable().catch(null),
    tier: z.number().int().min(0).max(TOP_TIER).catch(0),
    pending: leagueResult.nullable().catch(null),
  }).catch(() => emptyData().league),
  games: z.record(z.string(), gameRecord).catch(() => ({})),
  // D-174: a record saved before boosts existed has none bought; a kind no longer sold, or one listed twice, is dropped
  boosts: z.record(z.string(), z.array(z.unknown()).catch(() => []))
    .transform((r) => {
      const out: Record<string, BoostKind[]> = {};
      for (const [game, list] of Object.entries(r)) {
        const kinds = [...new Set(list.filter(isBoostKind))];
        if (kinds.length) out[game] = kinds;
      }
      return out;
    })
    .catch(() => ({})),
  // D-194: a record saved before the games' own saves existed has none; a save that is not a plain object, or is
  // heavier than a save may be, is dropped (the game then starts its camp afresh, the levels' records untouched)
  saves: z.record(z.string(), z.unknown())
    .transform((r) => {
      const out: Record<string, GameSave> = {};
      for (const [game, save] of Object.entries(r)) if (isGameSave(save)) out[game] = save;
      return out;
    })
    .catch(() => ({})),
});

/** A save as the record keeps it: a plain object, within the weight a save may have. */
export function isGameSave(save: unknown): save is GameSave {
  if (!save || typeof save !== 'object' || Array.isArray(save)) return false;
  try { return JSON.stringify(save).length <= MAX_SAVE_CHARS; } catch { return false; }
}

/** Anything read from storage → valid data (defaults where it is missing or wrong). */
export function parseData(raw: unknown): GamificationData {
  const r = dataSchema.safeParse(raw && typeof raw === 'object' ? raw : {});
  if (!r.success) return emptyData();
  const d = r.data as GamificationData;
  // a streak without a covered day cannot be extended; keep the pair consistent
  if (d.streak.coveredThrough === null && d.streak.current > 0) d.streak = { ...d.streak, current: 0 };
  if (d.streak.longest < d.streak.current) d.streak = { ...d.streak, longest: d.streak.current };
  if (d.hearts.count >= MAX_HEARTS) d.hearts = { count: MAX_HEARTS, regenFrom: null };
  return d;
}
