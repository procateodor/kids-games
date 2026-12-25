import { describe, expect, it } from 'vitest';
import { turnWeek, type Totals } from './week';

// Monday 4 January 2027; the weeks begin on 28 December, 4 and 11 January
const MON = new Date(2027, 0, 4, 17).getTime();
const DAY = 86_400_000;
const totals = (o: Partial<Totals> = {}): Totals => ({ stars: 60, levels: 20, seen: { sarpele: 12, baia: 4, oala: 0 }, byDay: { '2026-12-26': 90, '2026-12-28': 40, '2026-12-30': 25, '2027-01-02': 0, '2027-01-03': 30, '2027-01-04': 10 }, ...o });
const mark = { start: '2026-12-28', stars: 24, levels: 8, seen: { sarpele: 12, baia: 1 } };

describe('a week turned into a picture', () => {
  it('the first look of all only marks where the child is; the same week changes nothing', () => {
    expect(turnWeek(null, MON, totals())).toEqual({ week: { start: '2027-01-04', stars: 60, levels: 20, seen: totals().seen }, news: null });
    expect(turnWeek({ ...mark, start: '2027-01-04' }, MON + 6 * DAY, totals())).toBeNull();
  });

  it('the first look of a new week tells what the one before brought: that week’s days, stars, levels, XP and games', () => {
    expect(turnWeek(mark, MON, totals())).toEqual({
      week: { start: '2027-01-04', stars: 60, levels: 20, seen: totals().seen },
      news: { start: '2026-12-28', stars: 36, levels: 12, days: 3, xp: 95, games: ['baia'] },
    });
  });

  it('back after three weeks a child finds the picture of the days they last played, and no word of the others', () => {
    const news = turnWeek(mark, MON + 21 * DAY, totals())!.news!;
    expect(news).toMatchObject({ start: '2026-12-28', days: 4, stars: 36 });
    expect(Object.keys(news).sort()).toEqual(['days', 'games', 'levels', 'stars', 'start', 'xp']);
  });

  it('a week without play has no picture, and does not take away one still waiting', () => {
    const quiet = turnWeek({ ...mark, start: '2027-01-04', stars: 60, levels: 20, seen: totals().seen }, MON + 7 * DAY, totals({ byDay: { '2026-12-28': 40 } }))!;
    expect(quiet.week.start).toBe('2027-01-11');
    expect('news' in quiet).toBe(false);
  });

  it('a progress wiped, or a clock put back, starts a fresh mark and drops the picture that waited', () => {
    expect(turnWeek(mark, MON, totals({ stars: 0, levels: 0, seen: {}, byDay: {} }))).toEqual({ week: { start: '2027-01-04', stars: 0, levels: 0, seen: {} }, news: null });
    expect(turnWeek({ ...mark, start: '2027-02-01' }, MON, totals())!.news).toBeNull();
  });
});
