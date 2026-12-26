import { describe, expect, it } from 'vitest';
import { STRINGS } from '../strings';

/** The callout over the board is one line: on a phone 320 px wide it holds about 27 letters, and cuts the rest. */
const FITS = 27;

describe.each(['ro', 'en'] as const)('the callouts of the harvest are whole on the smallest phone (%s)', (locale) => {
  const { short } = STRINGS[locale];
  it('the stork leaves the row and the power beside it their place', () => {
    expect(short.stork.length).toBeLessThanOrEqual(12);
  });
  it('a mistake, with those left, up to the shop\'s twelve; the goal', () => {
    for (const left of [-1, 0, 1, 2, 5, 12]) for (const words of [short.rotten(left), short.missed(left)]) expect(words.length, words).toBeLessThanOrEqual(FITS);
    expect(short.goal.length).toBeLessThanOrEqual(FITS);
    // (how many are left is still told, but for the last one, when none is)
    expect(short.missed(2)).toContain('2');
    expect(short.missed(0)).not.toMatch(/\d/);
  });
});
