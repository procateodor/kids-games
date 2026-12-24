import { describe, expect, it } from 'vitest';
import { applyOutcome } from '../engine';
import { nextRival, passedRivals, selectDaysAway, selectLeague } from '../selectors';
import { emptyData } from '../state';
import { at, inBucharestTime, win } from './helpers';

inBucharestTime();
const NOW = at('2026-12-23T16:00');

describe('the rival just ahead', () => {
  const withXp = (xp: number) => {
    const d = emptyData();
    d.league = { weekStart: '2026-12-21', tier: 1, pending: null };
    d.xp = { total: xp, byDay: xp ? { '2026-12-23': xp } : {} };
    return d;
  };

  it('is the row over the player’s, and the XP named is exactly what passes it', () => {
    for (const xp of [2, 30, 66, 95, 127]) {
      const league = selectLeague(withXp(xp), NOW);
      const next = nextRival(league)!;
      expect(next.rival.rank).toBe(league.playerRank - 1);
      expect(selectLeague(withXp(xp + next.xp), NOW).playerRank).toBeLessThan(league.playerRank);
      expect(selectLeague(withXp(xp + next.xp - 1), NOW).playerRank).toBe(league.playerRank);
    }
  });

  it('is nobody in the first place, and before a first level of the week', () => {
    expect(nextRival(selectLeague(withXp(5000), NOW))).toBeNull();
    expect(nextRival(selectLeague(withXp(0), NOW))).toBeNull();
  });

  it('a run names those it passed, the highest first', () => {
    const before = selectLeague(withXp(2), NOW);
    const { data, summary } = applyOutcome(withXp(2), win({ xp: 25 }), NOW);
    const after = selectLeague(data, NOW);
    const passed = passedRivals(after.rows, summary.league.rankBefore, summary.league.rankAfter);
    expect(passed.length).toBe(before.playerRank - after.playerRank);
    expect(passed.length).toBeGreaterThan(0);
    expect(passed.every((r) => !r.isPlayer && r.xp <= after.playerXp)).toBe(true);
    expect(passed[0]!.rank).toBe(after.playerRank + 1);
    expect(passedRivals(after.rows, after.playerRank, after.playerRank)).toEqual([]);
  });
});

describe('days away', () => {
  it('counts from the last day played, also after the streak has ended and its XP was let go', () => {
    const d = emptyData();
    expect(selectDaysAway(d, NOW)).toBeNull();
    d.xp.byDay['2026-12-23'] = 10;
    expect(selectDaysAway(d, NOW)).toBe(0);
    d.xp.byDay = {};
    d.streak.activeDays = ['2026-12-12', '2026-12-13'];
    expect(selectDaysAway(d, NOW)).toBe(10);
  });
});
