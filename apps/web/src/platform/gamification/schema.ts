import * as z from 'zod/mini';
import { DEFAULT_GOAL_KEY, GOAL_KEYS, MAX_HEARTS, MAX_LEVEL_HELP, MAX_SAVE_CHARS, MAX_STREAK_FREEZES, MAX_TRIES, isBoostKind, type BoostKind } from './constants';
import { TOP_TIER } from './league';
import { emptyData } from './state';
import { isDayKey } from './time';
import type { GameSave, GamificationData } from './types';

/**
 * Stored data is read through this schema: every field falls back to its default on its own, so one bad value never
 * throws away the rest (doc 11 §A.7: the app never crashes on stored data).
 * Written with zod's small build (`zod/mini`): this schema is the only one the first page needs, and the full build
 * weighs 15 kB more in it.
 */
const count = (fallback = 0) => z.catch(z.int().check(z.nonnegative()), fallback);
const upTo = (max: number, min = 0) => z.int().check(z.gte(min), z.lte(max));
const day = z.string().check(z.refine(isDayKey));
const days = z.catch(z.pipe(z.array(z.unknown()), z.transform((a) => a.filter(isDayKey))), () => []);
const nums = z.catch(z.record(z.string(), count()), () => ({}));

const levelRecord = z.object({
  stars: z.catch(z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]), 0),
  bestScore: count(),
  completed: z.catch(z.boolean(), false),
  plays: count(),
  // (a record from before D-241 does not say: its next loss is taken for the first)
  lost: z.optional(z.catch(z.optional(z.literal(true)), undefined)),
  help: z.optional(z.catch(z.optional(upTo(MAX_LEVEL_HELP, 1)), undefined)),
  tries: z.optional(z.catch(z.optional(upTo(MAX_TRIES, 1)), undefined)),
  skipped: z.optional(z.catch(z.optional(z.literal(true)), undefined)),
});

const gameRecord = z.object({
  levels: z.catch(z.record(z.string(), levelRecord), () => ({})),
  endlessBest: nums,
});

const leagueResult = z.object({
  weekStart: day,
  rank: z.int().check(z.gte(1)),
  xp: z.int().check(z.nonnegative()),
  fromTier: upTo(TOP_TIER),
  toTier: upTo(TOP_TIER),
  // (a record from before D-213 may tell of a step down: it is read as staying)
  outcome: z.pipe(z.enum(['promoted', 'demoted', 'stayed']), z.transform((o) => (o === 'demoted' ? 'stayed' : o))),
  gems: z.int().check(z.nonnegative()),
});

// (a run whose record is not whole is not counted at all)
const pendingRun = z.object({
  id: z.string(),
  at: z.number(),
  outcome: z.object({
    gameId: z.string(), mode: z.literal('endless'), difficulty: z.optional(z.string()), won: z.boolean(), stars: upTo(3),
    score: count(), foodEaten: count(), maxLength: count(), durationMs: count(), powerUpsUsed: count(), xp: count(), maxCombo: z.optional(count()),
  }),
});

export const dataSchema = z.object({
  xp: z.catch(z.object({ total: count(), byDay: z.catch(z.record(day, count()), () => ({})) }), () => emptyData().xp),
  dailyGoal: z.catch(z.number().check(z.refine((n) => (GOAL_KEYS as readonly number[]).includes(n))), DEFAULT_GOAL_KEY),
  goalDay: z.optional(z.catch(z.object({ day: z.union([z.literal(''), day]), goal: z.int().check(z.nonnegative()) }), () => emptyData().goalDay)),
  streak: z.catch(z.object({
    current: count(),
    longest: count(),
    coveredThrough: z.catch(z.nullable(day), null),
    freezes: z.catch(upTo(MAX_STREAK_FREEZES), 0),
    activeDays: days,
    frozenDays: days,
    milestones: z.catch(z.array(z.int()), () => []),
  }), () => emptyData().streak),
  hearts: z.catch(z.object({
    count: z.catch(upTo(MAX_HEARTS), MAX_HEARTS),
    regenFrom: z.catch(z.nullable(z.number()), null),
  }), () => emptyData().hearts),
  gems: count(),
  quests: z.catch(z.object({
    day: z.catch(z.string(), ''),
    progress: nums,
    claimed: z.catch(z.array(z.string()), () => []),
    games: z.catch(z.optional(z.array(z.string())), undefined),
  }), () => emptyData().quests),
  achievements: nums,
  stats: z.catch(z.object({
    bestLength: count(), bestCombo: count(), foodTotal: count(), powerUpsTotal: count(), playMs: count(), runs: count(), wins: count(),
  }), () => emptyData().stats),
  league: z.catch(z.object({
    weekStart: z.catch(z.nullable(day), null),
    tier: z.catch(upTo(TOP_TIER), 0),
    pending: z.catch(z.nullable(leagueResult), null),
  }), () => emptyData().league),
  games: z.catch(z.record(z.string(), gameRecord), () => ({})),
  // D-174: a record saved before boosts existed has none bought; a kind no longer sold, or one listed twice, is dropped
  boosts: z.catch(z.pipe(z.record(z.string(), z.catch(z.array(z.unknown()), () => [])), z.transform((r) => {
    const out: Record<string, BoostKind[]> = {};
    for (const [game, list] of Object.entries(r)) {
      const kinds = [...new Set(list.filter(isBoostKind))];
      if (kinds.length) out[game] = kinds;
    }
    return out;
  })), () => ({})),
  // D-194: a record saved before the games' own saves existed has none; a save that is not a plain object, or is
  // heavier than a save may be, is dropped (the game then starts its camp afresh, the levels' records untouched)
  saves: z.catch(z.pipe(z.record(z.string(), z.unknown()), z.transform((r) => {
    const out: Record<string, GameSave> = {};
    for (const [game, save] of Object.entries(r)) if (isGameSave(save)) out[game] = save;
    return out;
  })), () => ({})),
  // D-255: a record saved before the album has none; one of a game this version does not know is kept, for a later one
  stickers: z.catch(z.pipe(z.array(z.unknown()), z.transform((a) => [...new Set(a.filter((id): id is string => typeof id === 'string' && /^[\w-]{1,24}\/[\w-]{1,24}$/.test(id)))])), () => []),
  pending: z.optional(z.catch(z.optional(pendingRun), undefined)),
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
  // the first time since the goals grew: the last day played keeps the goal it had, so what was reached that day stays
  // reached, and what was nearly there does not move away; the new one begins with the day after
  if (!d.goalDay) {
    const last = Object.keys(d.xp.byDay).filter((k) => d.xp.byDay[k]! > 0).sort().at(-1);
    d.goalDay = last ? { day: last, goal: d.dailyGoal } : emptyData().goalDay;
  }
  // a streak without a covered day cannot be extended; keep the pair consistent
  if (d.streak.coveredThrough === null && d.streak.current > 0) d.streak = { ...d.streak, current: 0 };
  if (d.streak.longest < d.streak.current) d.streak = { ...d.streak, longest: d.streak.current };
  if (d.hearts.count >= MAX_HEARTS) d.hearts = { count: MAX_HEARTS, regenFrom: null };
  return d;
}
