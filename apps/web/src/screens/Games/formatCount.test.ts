import { describe, expect, it } from 'vitest';
import { formatCount } from '@poiana/ui';

// D-176 (owner's note): counts in counters, cards and tiles are short from a thousand up, in the reader's language.
const plain = (s: string) => s.replace(/\s/g, ' ');

describe('formatCount', () => {
  it('writes numbers under a thousand out', () => {
    expect(formatCount(0, 'ro')).toBe('0');
    expect(formatCount(960, 'ro')).toBe('960');
    expect(formatCount(999, 'en')).toBe('999');
  });
  it('shortens from a thousand up, one decimal while the lead is under a hundred', () => {
    expect(plain(formatCount(1500, 'ro'))).toBe('1,5 K');
    expect(formatCount(1500, 'en')).toBe('1.5k');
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
