/**
 * The pure reducers of the gamification layer: (data, input, now) → new data (+ what changed). No clock reads, no
 * storage; the store (store.ts) wraps them.
 */
import { evaluateAchievements, tierGems } from './achievements';
import {
  BOOST_PRICES, DAILY_GOALS, DEFAULT_PRACTICE_MIN_SCORE, HEART_REFILL_COST, KEEP_DAYS, LEVEL_GEMS_BY_STARS, MAX_HEARTS, MAX_LEVEL_HELP, MAX_TRIES,
  STREAK_FREEZE_COST, STREAK_MILESTONE_GEMS, XP_BONUS, isBoostKind, type BoostKind, type DailyGoal, type XpBonusKind,
} from './constants';
import { fullHearts, gainHeart, loseHeart, nextHeartAt, normalizeHearts } from './hearts';
import { playerRank, rolloverLeague, standings } from './league';
import { chestGems, dailyQuests, noteDressed, progressQuests, questsFor, unopenedGems } from './quests';
import { DEFAULT_DIFFICULTY, emptyGameRecord, emptyLevelRecord } from './records';
import { canHoldFreeze, extendStreak, normalizeStreak } from './streak';
import { dayKey, daysBetween, weekStartKey, type Clock } from './time';
import { isGameSave } from './schema';
import type { GameSave, GamificationData, GemGain, Outcome, OutcomeSummary, RolloverEvents, Stars } from './types';

const int = (n: unknown): number => (typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0);

/** Clamps whatever a game sends into the shape the rules expect. */
export function sanitizeOutcome(o: Outcome): Outcome {
  return {
    ...o,
    stars: Math.min(3, int(o.stars)) as Stars,
    score: int(o.score), foodEaten: int(o.foodEaten), maxLength: int(o.maxLength), durationMs: int(o.durationMs),
    powerUpsUsed: int(o.powerUpsUsed), xp: int(o.xp), maxCombo: int(o.maxCombo),
    won: o.won === true,
  };
}

function prune(d: GamificationData, today: string): GamificationData {
  const byDay = Object.fromEntries(Object.entries(d.xp.byDay).filter(([k]) => daysBetween(k, today) < KEEP_DAYS));
  return Object.keys(byDay).length === Object.keys(d.xp.byDay).length ? d : { ...d, xp: { ...d.xp, byDay } };
}

/**
 * Brings the data up to `now`: missed days (freezes or a broken streak), hearts back over time, the day's quests
 * (the gems of yesterday's unopened chests are added first),
 * the league week. Idempotent; selectors call it on a copy, the store persists it through `sync`.
 */
export function normalize(data: GamificationData, now: Clock): { data: GamificationData; events: RolloverEvents } {
  const today = dayKey(now);
  const s = normalizeStreak(data.streak, now);
  const { league, result } = rolloverLeague(data, now);
  const chestsLeft = data.quests.day && data.quests.day !== today ? unopenedGems(data.quests) : 0;
  let d: GamificationData = {
    ...data,
    streak: s.streak,
    hearts: normalizeHearts(data.hearts, now),
    quests: questsFor(data.quests, today),
    league,
    gems: data.gems + (result?.gems ?? 0) + chestsLeft,
  };
  d = prune(d, today);
  return { data: d, events: { freezesUsed: s.freezesUsed, streakLost: s.lost, leagueResult: result, chestsLeft } };
}

/**
 * The achievements the record has already earned and was never given, with their gems: those that came with an update, or
 * that a sticker put in the album brings. They are there the next time the page is seen; a run tells only its own (D-255).
 */
export function creditDue(data: GamificationData): GamificationData {
  const { achievements, unlocked } = evaluateAchievements(data);
  return unlocked.length ? { ...data, achievements, gems: data.gems + unlocked.reduce((n, u) => n + tierGems(u.tier), 0) } : data;
}

const rankNow = (d: GamificationData, now: Clock) => playerRank(standings(d, d.league.weekStart ?? weekStartKey(now), now));

/** What a run brings to the album: the stickers it won, and those the record had earned before the album was there to give them. */
export type StickerJudge = (o: Outcome, before: GamificationData, after: GamificationData) => { won: string[]; quiet: string[] };

/** Puts stickers in the album, each once. */
export const addStickers = (data: GamificationData, ids: readonly string[]): GamificationData =>
  ids.every((id) => data.stickers.includes(id)) ? data : { ...data, stickers: [...new Set([...data.stickers, ...ids])] };

export interface RecordOptions {
  /** A practice (endless) run scoring at least this gives a heart back. */
  practiceMinScore?: number;
  /** Who says which stickers the run won (`album/stickers.ts`; the feats are not part of the first load). */
  stickers?: StickerJudge;
}

/** One finished level or run: updates everything at once and says what changed. */
export function applyOutcome(data: GamificationData, outcome: Outcome, now: Clock, opts: RecordOptions = {}): { data: GamificationData; summary: OutcomeSummary } {
  const o = sanitizeOutcome(outcome);
  const { data: caughtUp, events } = normalize(data, now);
  const start = creditDue(caughtUp);
  const today = dayKey(now);
  const rankBefore = rankNow(start, now);
  const gems: GemGain[] = [];
  let d = start;

  // game records
  const game = d.games[o.gameId] ?? emptyGameRecord();
  let level: OutcomeSummary['level'] = null;
  let endless: OutcomeSummary['endless'] = null;
  let firstClear = false;
  // the first loss at a level is on the house: a small child meets a new level by losing it once (D-241)
  let free = false;
  if (o.mode === 'adventure' && o.levelId) {
    const prev = game.levels[o.levelId] ?? emptyLevelRecord();
    firstClear = o.won && !prev.completed;
    free = !o.won && !prev.lost;
    const stars = (o.won ? Math.max(prev.stars, o.stars) : prev.stars) as Stars;
    if (o.won && o.stars > prev.stars) gems.push({ source: 'level', amount: LEVEL_GEMS_BY_STARS[o.stars] });
    level = { levelId: o.levelId, previousStars: prev.stars, stars, firstClear, newBestScore: o.score > prev.bestScore };
    d = { ...d, games: { ...d.games, [o.gameId]: { ...game, levels: { ...game.levels, [o.levelId]: {
      stars, bestScore: Math.max(prev.bestScore, o.score), completed: prev.completed || o.won, plays: prev.plays + 1,
      ...((prev.lost || !o.won) && { lost: true as const }),
      // (the promise of the lost card is the record's: it held only while the page stayed open, D-246)
      ...(!o.won && { help: Math.min(MAX_LEVEL_HELP, (prev.help ?? 0) + 1), tries: Math.min(MAX_TRIES, (prev.tries ?? prev.help ?? 0) + 1), ...(prev.skipped && { skipped: true as const }) }),
    } } } } };
  } else if (o.mode === 'endless') {
    const difficulty = o.difficulty || DEFAULT_DIFFICULTY;
    const previousBest = game.endlessBest[difficulty] ?? 0;
    endless = { difficulty, previousBest, best: Math.max(previousBest, o.score), newBest: o.score > previousBest };
    d = { ...d, games: { ...d.games, [o.gameId]: { ...game, endlessBest: { ...game.endlessBest, [difficulty]: endless.best } } } };
  }

  // XP
  const bonuses: { kind: XpBonusKind; amount: number }[] = [];
  if (o.mode === 'adventure' && o.won && o.stars === 3) bonuses.push({ kind: 'perfect', amount: XP_BONUS.perfect });
  if (firstClear) bonuses.push({ kind: 'firstClear', amount: XP_BONUS.firstClear });
  const xpTotal = o.xp + bonuses.reduce((n, b) => n + b.amount, 0);
  const before = d.xp.byDay[today] ?? 0;
  d = { ...d, xp: { total: d.xp.total + xpTotal, byDay: { ...d.xp.byDay, [today]: before + xpTotal } } };

  // streak
  let extended = false;
  let milestone: number | null = null;
  if (xpTotal > 0) {
    const e = extendStreak(d.streak, now);
    extended = e.extended;
    milestone = e.milestone;
    d = { ...d, streak: e.streak };
    if (milestone !== null) gems.push({ source: 'streakMilestone', amount: STREAK_MILESTONE_GEMS[milestone as keyof typeof STREAK_MILESTONE_GEMS] });
  }

  // hearts
  let hearts = d.hearts;
  let lost = 0;
  let gained = 0;
  if (o.mode === 'adventure' && !o.won && !free && hearts.count > 0) { hearts = loseHeart(hearts, now); lost = 1; }
  if (o.mode === 'endless' && o.score >= (opts.practiceMinScore ?? DEFAULT_PRACTICE_MIN_SCORE) && hearts.count < MAX_HEARTS) {
    hearts = gainHeart(hearts);
    gained = 1;
  }
  d = { ...d, hearts };

  // stats
  const st = d.stats;
  d = { ...d, stats: {
    bestLength: Math.max(st.bestLength, o.maxLength), bestCombo: Math.max(st.bestCombo, o.maxCombo ?? 0),
    foodTotal: st.foodTotal + o.foodEaten, powerUpsTotal: st.powerUpsTotal + o.powerUpsUsed, playMs: st.playMs + o.durationMs,
    runs: st.runs + 1, wins: st.wins + (o.won ? 1 : 0),
  } };

  // quests
  const q = progressQuests(d.quests, o, xpTotal, !!level && !!start.games[o.gameId]?.levels[level.levelId]?.completed);
  d = { ...d, quests: q.quests };

  // the album
  const album = opts.stickers?.(o, start, d) ?? { won: [], quiet: [] };
  // (what the quiet ones bring is given as quietly)
  const due = creditDue(addStickers(start, album.quiet));
  d = { ...addStickers(d, [...album.quiet, ...album.won]), achievements: due.achievements, gems: d.gems + due.gems - start.gems };

  // achievements
  const a = evaluateAchievements(d);
  d = { ...d, achievements: a.achievements };
  for (const u of a.unlocked) gems.push({ source: 'achievement', amount: tierGems(u.tier) });

  const gemTotal = gems.reduce((n, g) => n + g.amount, 0);
  d = { ...d, gems: d.gems + gemTotal };

  return {
    data: d,
    summary: {
      xp: { base: o.xp, bonuses, total: xpTotal, today: before + xpTotal, dailyGoal: d.dailyGoal, dailyGoalReached: before < d.dailyGoal && before + xpTotal >= d.dailyGoal },
      streak: { extended, current: d.streak.current, longest: d.streak.longest, freezesUsed: events.freezesUsed, milestone },
      hearts: { lost, gained, count: hearts.count, nextHeartAt: nextHeartAt(hearts) },
      gems: { gained: gems, total: gemTotal, balance: d.gems },
      level,
      endless,
      quests: q.changes,
      achievements: a.unlocked,
      stickers: album.won,
      league: { tier: d.league.tier, rankBefore, rankAfter: rankNow(d, now) },
    },
  };
}

export type SpendResult =
  | { ok: true; data: GamificationData }
  | { ok: false; reason: 'not-enough-gems' | 'hearts-full' | 'max-freezes' | 'unknown-quest' | 'quest-not-done' | 'already-claimed' | 'unknown-boost' | 'boost-ready' };

/**
 * Buys a boost for the next endless run of `gameId` (D-174): one of each kind at most, paid at once. It waits, saved,
 * until a run of that game starts (`takeBoosts`), however long that is.
 */
export function buyBoost(data: GamificationData, gameId: string, kind: string, now: Clock): SpendResult {
  if (!isBoostKind(kind) || !gameId) return { ok: false, reason: 'unknown-boost' };
  const d = normalize(data, now).data;
  const ready = d.boosts[gameId] ?? [];
  if (ready.includes(kind)) return { ok: false, reason: 'boost-ready' };
  const price = BOOST_PRICES[kind];
  if (d.gems < price) return { ok: false, reason: 'not-enough-gems' };
  return { ok: true, data: { ...d, gems: d.gems - price, boosts: { ...d.boosts, [gameId]: [...ready, kind] } } };
}

/**
 * A run of `gameId` starts: it takes the boosts bought for it, of the kinds it offers (`offered`; all of them when left
 * out). Those are spent whatever happens next; a kind the run does not offer (one bought on another difficulty) stays
 * for a run that does.
 */
export function takeBoosts(data: GamificationData, gameId: string, offered?: readonly string[]): { data: GamificationData; boosts: BoostKind[] } {
  const ready = data.boosts[gameId] ?? [];
  const boosts = offered ? ready.filter((k) => offered.includes(k)) : ready;
  if (!boosts.length) return { data, boosts };
  const left = ready.filter((k) => !boosts.includes(k));
  const all = { ...data.boosts, [gameId]: left };
  if (!left.length) delete all[gameId];
  return { data: { ...data, boosts: all }, boosts };
}

export function buyHeartRefill(data: GamificationData, now: Clock): SpendResult {
  const d = normalize(data, now).data;
  if (d.hearts.count >= MAX_HEARTS) return { ok: false, reason: 'hearts-full' };
  if (d.gems < HEART_REFILL_COST) return { ok: false, reason: 'not-enough-gems' };
  return { ok: true, data: { ...d, gems: d.gems - HEART_REFILL_COST, hearts: fullHearts() } };
}

export function buyStreakFreeze(data: GamificationData, now: Clock): SpendResult {
  const d = normalize(data, now).data;
  if (!canHoldFreeze(d.streak)) return { ok: false, reason: 'max-freezes' };
  if (d.gems < STREAK_FREEZE_COST) return { ok: false, reason: 'not-enough-gems' };
  return { ok: true, data: { ...d, gems: d.gems - STREAK_FREEZE_COST, streak: { ...d.streak, freezes: d.streak.freezes + 1 } } };
}

/**
 * Pays `price` gems for something kept outside this record (a piece of the child's wardrobe, avatar/buy.ts): the price is
 * a whole number of gems, and short of it nothing changes.
 */
export function spendGems(data: GamificationData, price: number, now: Clock): SpendResult {
  const d = normalize(data, now).data;
  if (!Number.isInteger(price) || price <= 0 || d.gems < price) return { ok: false, reason: 'not-enough-gems' };
  return { ok: true, data: { ...d, gems: d.gems - price } };
}

/** The child changed something on their character (the quest `dress`). */
export function dressed(data: GamificationData, now: Clock): GamificationData {
  const d = normalize(data, now).data;
  const quests = noteDressed(d.quests);
  return quests === d.quests ? d : { ...d, quests };
}

/** Opens a finished quest's chest (once). */
export function claimQuest(data: GamificationData, questId: string, now: Clock): SpendResult & { gems?: number } {
  const d = normalize(data, now).data;
  const def = dailyQuests(d.quests.day).find((q) => q.id === questId);
  if (!def) return { ok: false, reason: 'unknown-quest' };
  if (d.quests.claimed.includes(questId)) return { ok: false, reason: 'already-claimed' };
  if ((d.quests.progress[questId] ?? 0) < def.target) return { ok: false, reason: 'quest-not-done' };
  const gems = chestGems(d.quests.day, def);
  return { ok: true, gems, data: { ...d, gems: d.gems + gems, quests: { ...d.quests, claimed: [...d.quests.claimed, questId] } } };
}

export const acknowledgeLeagueResult = (data: GamificationData): GamificationData =>
  data.league.pending ? { ...data, league: { ...data.league, pending: null } } : data;

export const setDailyGoal = (data: GamificationData, goal: number): GamificationData =>
  (DAILY_GOALS as readonly number[]).includes(goal) ? { ...data, dailyGoal: goal as DailyGoal } : data;

/**
 * Keeps a game's own save (D-194), whole: the game hands over all of it each time. A save that is not a plain object,
 * or is heavier than a save may be, is refused and the one before it stays.
 */
export function setSave(data: GamificationData, gameId: string, save: unknown): { ok: true; data: GamificationData } | { ok: false } {
  if (!gameId || !isGameSave(save)) return { ok: false };
  // through JSON, so what is kept is what a reload would read (no dates, no functions, no shared references)
  return { ok: true, data: { ...data, saves: { ...data.saves, [gameId]: JSON.parse(JSON.stringify(save)) as GameSave } } };
}
