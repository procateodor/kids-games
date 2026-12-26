import { describe, expect, it } from 'vitest';
import { STRINGS } from '../strings';

/**
 * The callouts stand on the line of the pills, and here one of those is a reading („Greșeli: 0 din 8”) that gives up no
 * words: on a phone 390 px wide some 12 letters are left beside it and the row. A longer one pushed the row over it.
 */
const FITS = 12;

describe.each(['ro', 'en'] as const)('the callouts of the lantern and of the party table leave the reading whole (%s)', (locale) => {
  const { shout } = STRINGS[locale];
  it.each(['light', 'party'] as const)('%s', (key) => { expect(shout[key].length).toBeLessThanOrEqual(FITS); });
  it('a board done, with its points', () => { expect(shout.bonus(18).length).toBeLessThanOrEqual(FITS); });
});
