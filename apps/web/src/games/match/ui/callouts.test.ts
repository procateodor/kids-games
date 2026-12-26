import { describe, expect, it } from 'vitest';
import { STRINGS } from '../strings';

/** The callout over the board is one line: on a phone 320 px wide it holds about 27 letters, and cuts the rest. */
const FITS = 27;

describe.each(['ro', 'en'] as const)('the callouts of the orchard are whole on the smallest phone (%s)', (locale) => {
  const t = STRINGS[locale];
  it.each(['shuffle', 'newLeaves', 'ladder', 'feast'] as const)('%s, and the whole of it is said', (key) => {
    expect(t[key].length).toBeLessThanOrEqual(FITS);
    expect(t[`${key}Said`].length).toBeGreaterThan(t[key].length);
  });
});
