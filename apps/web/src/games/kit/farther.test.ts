import { describe, expect, it } from 'vitest';
import { STRINGS as cloud } from '../cloud/strings';
import { STRINGS as highway } from '../highway/strings';
import { STRINGS as hills } from '../hills/strings';
import { STRINGS as jet } from '../jet/strings';

/** The callout is one line: on a phone 320 px wide it holds about 27 letters, and cuts the rest. */
const FITS = 27;

describe('the callouts of the moving games are whole on the smallest phone', () => {
  it.each(Object.entries({ cloud, highway, hills, jet }))('%s: further than last time', (_, t) => {
    for (const locale of ['ro', 'en'] as const) expect(t[locale].further.length, t[locale].further).toBeLessThanOrEqual(FITS);
  });
  it('hills: the shield that sets the car on its wheels', () => {
    for (const locale of ['ro', 'en'] as const) expect(hills[locale].shieldBroke.length).toBeLessThanOrEqual(FITS);
  });
});
