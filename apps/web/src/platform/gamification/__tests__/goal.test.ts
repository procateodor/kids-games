import { afterEach, describe, expect, it } from 'vitest';
import { DAILY_GOALS, GOAL_OF, STORAGE_KEY, XP_BONUS } from '../constants';
import { applyOutcome } from '../engine';
import { goalOn, setDailyGoal } from '../goal';
import { dailyQuests } from '../quests';
import { parseData } from '../schema';
import { selectDailyGoal, selectStreak } from '../selectors';
import { emptyData } from '../state';
import { useGamificationStore } from '../store';
import type { GamificationData, Stars } from '../types';
import { at, inBucharestTime, loss, win } from './helpers';

inBucharestTime();
const DAY = '2026-12-29';
const NOW = at(`${DAY}T16:00`);
const NEXT = at('2026-12-30T16:00');
/** A child who has played before today. */
const known = (over: Partial<GamificationData> = {}): GamificationData => ({ ...emptyData(), xp: { total: 90, byDay: { '2026-12-28': 90 } }, ...over });
/** As the games count it: 10 for a level won and 5 a star. */
const level = (n: number, stars: Stars) => win({ levelId: `u1-${n}`, stars, xp: 10 + 5 * stars });

describe('what the four goals ask for', () => {
  /** How many levels a day like this one takes: each with so many stars, new or won before. */
  const levels = (goal: number, stars: Stars, again = false) => {
    let d = setDailyGoal(known(), goal, NOW);
    if (again) for (let i = 1; i <= 12; i++) d = applyOutcome(d, level(i, 3), at('2026-12-28T10:00')).data;
    for (let i = 1; i <= 12; i++) {
      const r = applyOutcome(d, level(i, stars), NOW);
      d = r.data;
      if (r.summary.xp.dailyGoalReached) return i;
    }
    return 99;
  };
  const span = (goal: number) => ([1, 2, 3] as const).map((s) => levels(goal, s));

  it('one level; two or three; three or four; four to six, whatever stars they bring', () => {
    expect([...DAILY_GOALS]).toEqual([15, 60, 100, 150]);
    expect(DAILY_GOALS.map(span)).toEqual([[1, 1, 1], [3, 2, 2], [4, 4, 3], [6, 5, 4]]);
  });
  it('levels won again bring less: the smallest is still one of them, the usual one never five', () => {
    expect(([1, 2, 3] as const).map((s) => levels(15, s, true))).toEqual([1, 1, 1]);
    expect(([1, 2, 3] as const).map((s) => levels(60, s, true))).toEqual([4, 3, 2]);
  });
  it('the first level of the day brings the usual goal a good part of the way, and does not reach it', () => {
    for (const s of [1, 2, 3] as const) {
      const p = selectDailyGoal(applyOutcome(known(), level(1, s), NOW).data, NOW);
      expect([p.met, p.progress > 0.4 && p.progress < 0.7]).toEqual([false, true]);
    }
    expect(XP_BONUS).toEqual({ perfect: 5, firstClear: 10 });
  });
  it('no quest asks for the XP of a goal, or nearly', () => {
    for (let i = 0; i < 90; i++) {
      const day = new Date(at('2026-12-31T12:00') + i * 86_400_000).toISOString().slice(0, 10);
      for (const q of dailyQuests(day)) if (q.kind === 'xp') expect([30, 80]).toContain(q.target);
    }
    // (a day begun before keeps the quests it had)
    expect(dailyQuests('2026-12-30')[0]!.id).toBe('xp-50');
  });
});

describe('the first day of all', () => {
  it('the first level won reaches the goal, however few its stars; the day after has the usual one', () => {
    const r = applyOutcome(applyOutcome(emptyData(), loss(), NOW).data, level(1, 1), NOW);
    expect(r.summary.xp).toMatchObject({ dailyGoal: 15, dailyGoalReached: true });
    expect(selectDailyGoal(r.data, NOW)).toMatchObject({ goal: 15, met: true, choice: 15 });
    expect(applyOutcome(r.data, level(2, 3), NOW).summary.xp.dailyGoalReached).toBe(false);
    expect(selectDailyGoal(r.data, NEXT)).toMatchObject({ goal: 60, met: false, choice: 60 });
  });
  it('a goal picked on that day stands at once, the usual one too', () => {
    for (const g of DAILY_GOALS) {
      const d = setDailyGoal(emptyData(), g, NOW);
      expect(selectDailyGoal(d, NOW)).toMatchObject({ goal: g, choice: g });
      expect(selectDailyGoal(applyOutcome(d, level(1, 3), NOW).data, NEXT)).toMatchObject({ goal: g, choice: g });
    }
  });
});

describe('a record from before the goals grew', () => {
  const old = (dailyGoal: unknown, byDay: Record<string, number>, total = 300) => {
    const { goalDay: _, ...d } = emptyData();
    return JSON.parse(JSON.stringify({ ...d, dailyGoal, xp: { total, byDay } })) as Record<string, unknown>;
  };

  it('each choice becomes the one in its place; a number nobody knows, the usual one', () => {
    for (const [was, is] of [[10, 15], [20, 60], [30, 100], [50, 150], [25, 60], ['x', 60], [undefined, 60]]) {
      expect(selectDailyGoal(parseData(old(was, { '2026-12-28': 40 })), NOW)).toMatchObject({ goal: is, choice: is });
    }
  });
  it('the day it comes on keeps the goal it had: what was reached stays reached and is not told twice, what was near stays near', () => {
    const met = parseData(old(20, { '2026-12-28': 40, [DAY]: 25 }));
    expect(selectDailyGoal(met, NOW)).toEqual({ goal: 20, xpToday: 25, progress: 1, met: true, choice: 60 });
    expect(applyOutcome(met, level(1, 3), NOW).summary.xp.dailyGoalReached).toBe(false);
    const near = parseData(old(30, { [DAY]: 25 }));
    expect(applyOutcome(near, level(1, 1), NOW).summary.xp).toMatchObject({ dailyGoal: 30, dailyGoalReached: true });
    expect([met, near].map((d) => selectDailyGoal(d, NEXT).goal)).toEqual([60, 100]);
  });
  it('once and for good: read again and again it stays so, and the days after are never given the old goal', () => {
    let d = parseData(old(20, { [DAY]: 25 }));
    d = parseData(JSON.parse(JSON.stringify(d)));
    d = applyOutcome(d, level(1, 3), NEXT).data;
    d = parseData(JSON.parse(JSON.stringify(d)));
    expect(selectDailyGoal(d, NEXT)).toMatchObject({ goal: 60, xpToday: 40, met: false });
  });
  it('the streak asks for any play, as before, and not for the goal', () => {
    const d = applyOutcome(known({ streak: { ...emptyData().streak, current: 3, longest: 3, coveredThrough: '2026-12-28', activeDays: ['2026-12-28'] } }), win({ stars: 1, xp: 3, levelId: undefined, mode: 'endless', won: false }), NOW).data;
    expect(selectDailyGoal(d, NOW).met).toBe(false);
    expect(selectStreak(d, NOW)).toMatchObject({ current: 4, todayDone: true });
  });
  it('a damaged day of its own does no harm', () => {
    for (const goalDay of [{ day: DAY, goal: 0 }, { day: 'x', goal: 20 }, 7, null]) expect(goalOn(parseData({ ...known(), goalDay }), DAY)).toBe(60);
  });
});

describe('the record as an older copy of the app reads it', () => {
  afterEach(() => { useGamificationStore.getState().reset(); localStorage.clear(); });

  it('holds only goals that copy knows, whatever is picked, and under the same version', async () => {
    for (const [was, goal] of Object.entries(GOAL_OF)) {
      useGamificationStore.getState().setDailyGoal(goal, NOW);
      const kept = JSON.parse(localStorage.getItem(STORAGE_KEY)!) as { version: number; state: { data: GamificationData } };
      expect([kept.version, kept.state.data.dailyGoal]).toEqual([2, Number(was)]);
    }
    expect(selectDailyGoal(useGamificationStore.getState().data, NOW).goal).toBe(150);
    useGamificationStore.getState().setDailyGoal(20, NOW); // (no choice any more)
    expect(selectDailyGoal(useGamificationStore.getState().data, NOW).goal).toBe(150);
  });

  it('a record it wrote is taken in once: the first write keeps the day, and nothing is left to do again', async () => {
    const { goalDay: _, ...before } = known({ dailyGoal: 30 });
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ state: { data: { ...before, xp: { total: 40, byDay: { [DAY]: 40 } } } }, version: 2 }));
    await useGamificationStore.persist.rehydrate();
    useGamificationStore.getState().sync(NOW);
    const kept = JSON.parse(localStorage.getItem(STORAGE_KEY)!) as { state: { data: GamificationData } };
    expect(kept.state.data).toMatchObject({ dailyGoal: 30, goalDay: { day: DAY, goal: 30 } });
    await useGamificationStore.persist.rehydrate();
    expect(goalOn(useGamificationStore.getState().data, '2026-12-30')).toBe(100);
  });
});
