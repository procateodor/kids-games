import { describe, expect, it } from 'vitest';
import { formatCount } from '@poiana/ui';
import { enCount, roCount } from '@/games/kit/strings';
import { GAMES_STRINGS } from './strings';

// D-176 (owner's note): counts in counters, cards and tiles are short from ten thousand up (from a thousand until D-216), in the reader's language.
const plain = (s: string) => s.replace(/\s/g, ' ');

describe('formatCount', () => {
  it('writes numbers under ten thousand out', () => {
    expect(formatCount(0, 'ro')).toBe('0');
    expect(formatCount(960, 'ro')).toBe('960');
    expect(formatCount(999, 'en')).toBe('999');
    expect(formatCount(1500, 'ro')).toBe('1.500');
    expect(formatCount(1500, 'en')).toBe('1,500');
    expect(formatCount(9_999, 'en')).toBe('9,999');
  });
  it('shortens from ten thousand up, one decimal while the lead is under a hundred', () => {
    expect(plain(formatCount(10_000, 'ro'))).toBe('10 K');
    expect(formatCount(12_340, 'en')).toBe('12.3k');
    expect(plain(formatCount(12_340, 'ro'))).toBe('12,3 K');
    expect(plain(formatCount(145_678, 'ro'))).toBe('146 K');
    expect(plain(formatCount(1_200_000, 'ro'))).toBe('1,2 mil.');
    expect(formatCount(1_200_000, 'en')).toBe('1.2m');
  });
  it('stays at most five characters for any count the app keeps', () => {
    for (const n of [1000, 9_999, 99_949, 99_999, 999_499, 999_999, 12_345_678, 987_654_321]) {
      expect(plain(formatCount(n, 'en')).length, String(n)).toBeLessThanOrEqual(5);
    }
  });
});

it('a counted number has its thousands apart, as the counters have', () => {
  expect(roCount(2334, 'stea', 'stele')).toBe('2.334 de stele');
  expect(roCount(1002, 'stea', 'stele')).toBe('1.002 stele');
  expect(roCount(999, 'stea', 'stele')).toBe('999 de stele');
  expect(enCount(2334, 'star', 'stars')).toBe('2,334 stars');
});

it('XP of five digits is written as the gems beside it are, in both languages (it stood as „12480 XP azi”)', () => {
  const { ro, en } = GAMES_STRINGS;
  expect([ro.pop.xpToday(12_480), ro.stats.xp(12_480), ro.dayDone.xp(12_480), ro.leaguePage.next(12_480, 'Pisica'), ro.leaguePage.lastWeek(12_480)].filter((s) => !s.includes('12.480'))).toEqual([]);
  expect([en.pop.xpToday(12_480), en.stats.xp(12_480), en.dayDone.xp(12_480), en.leaguePage.next(12_480, 'Cat'), en.leaguePage.lastWeek(12_480)].filter((s) => !s.includes('12,480 XP'))).toEqual([]);
});
