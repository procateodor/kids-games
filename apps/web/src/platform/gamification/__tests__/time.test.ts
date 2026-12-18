import { describe, expect, it } from 'vitest';
import { addDays, dayKey, daysBetween, hourOfDay, startOfDayMs, weekStartKey } from '../time';
import { at, inBucharestTime } from './helpers';

inBucharestTime();

describe('calendar helpers', () => {
  it('runs in Bucharest time (DST offsets differ across 29 March)', () => {
    expect(new Date(at('2026-03-29T02:30')).getTimezoneOffset()).toBe(-120);
    expect(new Date(at('2026-03-29T04:00')).getTimezoneOffset()).toBe(-180);
  });

  it('day keys are local days, around midnight', () => {
    expect(dayKey(at('2026-12-18T23:59'))).toBe('2026-12-18');
    expect(dayKey(at('2026-12-19T00:00'))).toBe('2026-12-19');
    expect(dayKey(new Date(at('2026-12-18T00:01')))).toBe('2026-12-18');
  });

  it('counts calendar days across DST changes, months and years', () => {
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2);
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
    expect(daysBetween('2026-12-18', '2026-12-17')).toBe(-1);
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
  });

  it('weeks start on Monday 00:00 local', () => {
    expect(weekStartKey(at('2026-12-18T12:00'))).toBe('2026-12-14');      // Friday
    expect(weekStartKey(at('2026-12-14T00:00'))).toBe('2026-12-14');      // Monday midnight
    expect(weekStartKey(at('2026-12-13T23:59'))).toBe('2026-12-07');      // Sunday night
    expect(weekStartKey(at('2026-03-29T23:00'))).toBe('2026-03-23');      // the DST Sunday
  });

  it('local midnight and hours on a DST day', () => {
    expect(dayKey(startOfDayMs('2026-03-29'))).toBe('2026-03-29');
    expect(startOfDayMs('2026-03-30') - startOfDayMs('2026-03-29')).toBe(23 * 3_600_000);
    expect(startOfDayMs('2026-10-26') - startOfDayMs('2026-10-25')).toBe(25 * 3_600_000);
    expect(hourOfDay(at('2026-03-29T05:30'))).toBeCloseTo(5.5);
  });
});
