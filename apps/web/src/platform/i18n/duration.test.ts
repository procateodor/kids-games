import { describe, expect, it } from 'vitest';
import { timeLeft } from './duration';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

describe('a countdown shows the two largest units that matter (D-173)', () => {
  it('days and hours far off, hours and minutes within a day, minutes within the hour', () => {
    expect(timeLeft(6 * DAY + 12 * HOUR + 5 * MIN, 'ro')).toBe('6 z 12 h');
    expect(timeLeft(2 * DAY, 'ro')).toBe('2 z');
    expect(timeLeft(3 * HOUR + 20 * MIN, 'ro')).toBe('3 h 20 min');
    expect(timeLeft(5 * HOUR, 'ro')).toBe('5 h');
    expect(timeLeft(30 * MIN, 'ro')).toBe('30 min');
    expect(timeLeft(6 * DAY + 12 * HOUR, 'en')).toBe('6d 12h');
    expect(timeLeft(3 * HOUR + 20 * MIN, 'en')).toBe('3h 20m');
    expect(timeLeft(30 * MIN, 'en')).toBe('30 min');
  });

  it('never reads as nothing: a few seconds left is a minute, and past the end too', () => {
    expect(timeLeft(10_000, 'ro')).toBe('1 min');
    expect(timeLeft(0, 'ro')).toBe('1 min');
    expect(timeLeft(-5000, 'en')).toBe('1 min');
  });

  it('rounds the minutes up, so the hour turns over at the right moment', () => {
    expect(timeLeft(59 * MIN + 30_000, 'ro')).toBe('1 h');
    expect(timeLeft(HOUR + 1, 'ro')).toBe('1 h 1 min');
  });
});
