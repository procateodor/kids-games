import { describe, expect, it } from 'vitest';
import { applyOutcome, buyStreakFreeze, normalize } from '../engine';
import { selectStreak } from '../selectors';
import { emptyData } from '../state';
import type { GamificationData } from '../types';
import { at, loss, run, inBucharestTime, win } from './helpers';

inBucharestTime();

const play = (d: GamificationData, when: string, o = run()) => applyOutcome(d, o, at(when)).data;

describe('streak', () => {
  it('starts at 1 on the first activity and counts a day once', () => {
    const r = applyOutcome(emptyData(), run(), at('2026-12-14T10:00'));
    expect(r.summary.streak).toMatchObject({ extended: true, current: 1, longest: 1 });
    const again = applyOutcome(r.data, run(), at('2026-12-14T18:00'));
    expect(again.summary.streak).toMatchObject({ extended: false, current: 1 });
    expect(selectStreak(again.data, at('2026-12-14T20:00'))).toMatchObject({ current: 1, todayDone: true, atRisk: false });
  });

  it('an activity awarding no XP does not count', () => {
    const r = applyOutcome(emptyData(), loss({ xp: 0 }), at('2026-12-14T10:00'));
    expect(r.summary.streak.extended).toBe(false);
    expect(r.data.streak.current).toBe(0);
  });

  it('grows on consecutive days, across midnight', () => {
    let d = play(emptyData(), '2026-12-14T23:59');
    d = play(d, '2026-12-15T00:01');
    expect(d.streak.current).toBe(2);
    expect(selectStreak(d, at('2026-12-16T09:00'))).toMatchObject({ current: 2, todayDone: false, atRisk: true });
  });

  it('a missed day breaks it (no freeze), and the longest is kept', () => {
    let d = play(emptyData(), '2026-12-10T10:00');
    d = play(d, '2026-12-11T10:00');
    d = play(d, '2026-12-12T10:00');
    expect(selectStreak(d, at('2026-12-14T10:00')).current).toBe(0);
    const r = applyOutcome(d, run(), at('2026-12-14T10:00'));
    expect(r.summary.streak).toMatchObject({ current: 1, longest: 3, extended: true });
    expect(normalize(d, at('2026-12-14T10:00')).events.streakLost).toBe(3);
  });

  it('counts calendar days across the DST nights (23 h and 25 h days)', () => {
    let d = play(emptyData(), '2026-03-28T23:30');
    d = play(d, '2026-03-29T23:30');
    d = play(d, '2026-03-30T00:10');
    expect(d.streak.current).toBe(3);
    let e = play(emptyData(), '2026-10-24T00:30');
    e = play(e, '2026-10-25T23:50');
    e = play(e, '2026-10-26T00:05');
    expect(e.streak.current).toBe(3);
  });

  it('a freeze covers one missed day and is spent', () => {
    let d = play(emptyData(), '2026-12-10T10:00');
    d = { ...d, streak: { ...d.streak, freezes: 1 } };
    const n = normalize(d, at('2026-12-12T09:00'));                    // 11 December missed
    expect(n.events.freezesUsed).toBe(1);
    expect(n.data.streak).toMatchObject({ current: 1, freezes: 0, coveredThrough: '2026-12-11', frozenDays: ['2026-12-11'] });
    const r = applyOutcome(d, run(), at('2026-12-12T09:00'));
    expect(r.summary.streak).toMatchObject({ current: 2, freezesUsed: 1, extended: true });
    const week = selectStreak(r.data, at('2026-12-12T09:00')).week;
    expect(week).toHaveLength(7);
    expect(week.at(-1)).toMatchObject({ day: '2026-12-12', done: true, isToday: true });
    expect(week.at(-2)).toMatchObject({ day: '2026-12-11', done: false, frozen: true });
    expect(week.at(-3)).toMatchObject({ day: '2026-12-10', done: true });
  });

  it('two freezes cover two missed days; one freeze cannot save two and is kept', () => {
    const base = play(emptyData(), '2026-12-10T10:00');
    const two = normalize({ ...base, streak: { ...base.streak, freezes: 2 } }, at('2026-12-13T10:00'));
    expect(two.data.streak).toMatchObject({ current: 1, freezes: 0 });
    expect(two.events.freezesUsed).toBe(2);
    const one = normalize({ ...base, streak: { ...base.streak, freezes: 1 } }, at('2026-12-13T10:00'));
    expect(one.data.streak).toMatchObject({ current: 0, freezes: 1, coveredThrough: null });
    expect(one.events).toMatchObject({ freezesUsed: 0, streakLost: 1 });
  });

  it('no freeze is spent while the streak is alive (played yesterday)', () => {
    const d = play(emptyData(), '2026-12-10T10:00');
    const n = normalize({ ...d, streak: { ...d.streak, freezes: 2 } }, at('2026-12-11T23:00'));
    expect(n.data.streak.freezes).toBe(2);
  });

  it('a clock set back does not break the streak', () => {
    const d = play(emptyData(), '2026-12-10T10:00');
    expect(normalize(d, at('2026-12-09T10:00')).data.streak.current).toBe(1);
  });

  it('playing with the clock set back keeps the streak, and it grows again the day after', () => {
    let d = emptyData();
    for (const day of ['10', '11', '12', '13']) d = play(d, `2026-12-${day}T10:00`);
    expect(selectStreak(d, at('2026-12-12T18:00'))).toMatchObject({ current: 4, todayDone: true, atRisk: false });
    const back = applyOutcome(d, run(), at('2026-12-12T18:00'));
    expect(back.summary.streak).toMatchObject({ current: 4, extended: false });
    expect(applyOutcome(back.data, run(), at('2026-12-13T10:00')).summary.streak).toMatchObject({ current: 5, extended: true });
  });

  it('pays each milestone once (7 days: 50 gems)', () => {
    let d = emptyData();
    for (let day = 1; day <= 6; day++) d = play(d, `2026-12-0${day}T10:00`);
    const r = applyOutcome(d, run(), at('2026-12-07T10:00'));
    expect(r.summary.streak).toMatchObject({ current: 7, milestone: 7 });
    expect(r.summary.gems.gained).toContainEqual({ source: 'streakMilestone', amount: 50 });
    const next = applyOutcome(r.data, run(), at('2026-12-08T10:00'));
    expect(next.summary.streak.milestone).toBeNull();
  });

  it('buying freezes: at most 2, 200 gems each', () => {
    const now = at('2026-12-10T10:00');
    let d: GamificationData = { ...emptyData(), gems: 650 };
    for (let i = 0; i < 2; i++) {
      const r = buyStreakFreeze(d, now);
      expect(r.ok).toBe(true);
      if (r.ok) d = r.data;
    }
    expect(d).toMatchObject({ gems: 250, streak: { freezes: 2 } });
    expect(buyStreakFreeze(d, now)).toEqual({ ok: false, reason: 'max-freezes' });
    expect(buyStreakFreeze({ ...emptyData(), gems: 199 }, now)).toEqual({ ok: false, reason: 'not-enough-gems' });
  });

  it('a win counts too', () => {
    expect(applyOutcome(emptyData(), win(), at('2026-12-10T10:00')).data.streak.current).toBe(1);
  });
});
