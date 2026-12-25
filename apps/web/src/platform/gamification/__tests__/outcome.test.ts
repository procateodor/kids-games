import { describe, expect, it } from 'vitest';
import { XP_BONUS } from '../constants';
import { applyOutcome, normalize, sanitizeOutcome, setDailyGoal } from '../engine';
import { selectDailyGoal, selectGems, selectXp } from '../selectors';
import { emptyData } from '../state';
import type { GamificationData } from '../types';
import { at, loss, run, inBucharestTime, win } from './helpers';

inBucharestTime();
const NOW = at('2026-12-18T10:00');

describe('recordOutcome summary', () => {
  it('a first 3-star clear: XP with both bonuses, level gems, achievements, streak, goal', () => {
    const { data, summary } = applyOutcome(emptyData(), win({ stars: 3, xp: 10, maxLength: 5, powerUpsUsed: 0, foodEaten: 0 }), NOW);
    expect(summary.xp).toEqual({
      base: 10,
      bonuses: [{ kind: 'perfect', amount: XP_BONUS.perfect }, { kind: 'firstClear', amount: XP_BONUS.firstClear }],
      total: 25, today: 25, dailyGoal: 20, dailyGoalReached: true,
    });
    expect(summary.level).toEqual({ levelId: 'u1-l1', previousStars: 0, stars: 3, firstClear: true, newBestScore: true });
    expect(summary.streak).toMatchObject({ extended: true, current: 1, freezesUsed: 0, milestone: null });
    expect(summary.hearts).toEqual({ lost: 0, gained: 0, count: 5, nextHeartAt: null });
    expect(summary.achievements).toEqual([{ id: 'levels', tier: 1 }, { id: 'perfect', tier: 1 }]);
    expect(summary.gems.gained).toEqual([
      { source: 'level', amount: 15 },
      { source: 'achievement', amount: 10 },
      { source: 'achievement', amount: 10 },
    ]);
    expect(summary.gems).toMatchObject({ total: 35, balance: 35 });
    expect(data).toMatchObject({ gems: 35, xp: { total: 25, byDay: { '2026-12-18': 25 } } });
    expect(summary.endless).toBeNull();
  });

  it('replaying without improving earns XP but no level gems or first-clear bonus', () => {
    const first = applyOutcome(emptyData(), win({ stars: 2 }), NOW).data;
    const again = applyOutcome(first, win({ stars: 2 }), NOW).summary;
    expect(again.xp.bonuses).toEqual([]);
    expect(again.gems.gained.filter((g) => g.source === 'level')).toEqual([]);
    const better = applyOutcome(first, win({ stars: 3 }), NOW).summary;
    expect(better.gems.gained).toContainEqual({ source: 'level', amount: 15 });
    expect(better.level).toMatchObject({ previousStars: 2, stars: 3, firstClear: false });
  });

  it('a level lost again: a heart lost, no completion', () => {
    const { summary } = applyOutcome(applyOutcome(emptyData(), loss(), NOW).data, loss(), NOW);
    expect(summary.hearts).toEqual({ lost: 1, gained: 0, count: 4, nextHeartAt: NOW + 30 * 60_000 });
    expect(summary.level).toMatchObject({ firstClear: false, stars: 0 });
    expect(summary.streak.extended).toBe(false);
  });

  it('the daily goal is reported once, when crossed', () => {
    let d = applyOutcome(emptyData(), run({ xp: 15 }), NOW).data;
    const cross = applyOutcome(d, run({ xp: 6 }), NOW);
    expect(cross.summary.xp).toMatchObject({ today: 21, dailyGoalReached: true });
    d = cross.data;
    expect(applyOutcome(d, run({ xp: 6 }), NOW).summary.xp.dailyGoalReached).toBe(false);
    expect(selectDailyGoal(d, NOW)).toEqual({ goal: 20, xpToday: 21, progress: 1, met: true });
    expect(selectDailyGoal(d, at('2026-12-19T08:00'))).toMatchObject({ xpToday: 0, met: false });
    expect(selectXp(d, NOW)).toEqual({ total: 21, today: 21 });
  });

  it('the daily goal accepts only 10/20/30/50', () => {
    expect(setDailyGoal(emptyData(), 50).dailyGoal).toBe(50);
    expect(setDailyGoal(emptyData(), 25).dailyGoal).toBe(20);
    expect(selectDailyGoal(setDailyGoal(emptyData(), 10), NOW).goal).toBe(10);
  });

  it('stats accumulate', () => {
    let d: GamificationData = emptyData();
    d = applyOutcome(d, run({ foodEaten: 7, powerUpsUsed: 2, durationMs: 1000, maxLength: 12, maxCombo: 4 }), NOW).data;
    d = applyOutcome(d, win({ foodEaten: 3, powerUpsUsed: 1, durationMs: 500, maxLength: 9, maxCombo: 6 }), NOW).data;
    expect(d.stats).toEqual({ bestLength: 12, bestCombo: 6, foodTotal: 10, powerUpsTotal: 3, playMs: 1500, runs: 2, wins: 1 });
  });

  it('bad numbers from a game are clamped', () => {
    const o = sanitizeOutcome({ ...run(), xp: -5, score: Number.NaN, stars: 7 as never, foodEaten: 2.6, won: 'yes' as never });
    expect(o).toMatchObject({ xp: 0, score: 0, stars: 3, foodEaten: 3, won: false });
    expect(applyOutcome(emptyData(), { ...run(), xp: -100 }, NOW).summary.xp.total).toBe(0);
  });

  it('does not mutate its input', () => {
    const d = emptyData();
    const copy = structuredClone(d);
    applyOutcome(d, win({ stars: 3 }), NOW);
    normalize(d, NOW + 10 * 86_400_000);
    expect(d).toEqual(copy);
  });

  it('gems view', () => {
    expect(selectGems({ ...emptyData(), gems: 250 }, NOW)).toEqual({ gems: 250, canBuyFreeze: true, freezeCost: 200, refillCost: 350 });
  });

  it('old per-day XP is pruned, recent days kept', () => {
    const d: GamificationData = { ...emptyData(), xp: { total: 30, byDay: { '2026-10-01': 10, '2026-12-10': 20 } } };
    expect(normalize(d, NOW).data.xp).toEqual({ total: 30, byDay: { '2026-12-10': 20 } });
  });
});
