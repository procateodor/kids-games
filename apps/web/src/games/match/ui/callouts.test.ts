import { describe, expect, it } from 'vitest';
import { STRINGS } from '../strings';
import { BEE, BIG, COL, HIVE, JAR, ROW } from '../engine/types';

/** The callout over the board is one line: on a phone 320 px wide it holds about 27 letters, and cuts the rest. */
const FITS = 27;

describe.each(['ro', 'en'] as const)('the callouts of the orchard are whole on the smallest phone (%s)', (locale) => {
  const t = STRINGS[locale];
  it.each(['shuffle', 'newLeaves', 'ladder', 'feast'] as const)('%s, and the whole of it is said', (key) => {
    expect(t[key].length).toBeLessThanOrEqual(FITS);
    expect(t[`${key}Said`].length).toBeGreaterThan(t[key].length);
  });
  it('names every helper, and what comes of every two of them', () => {
    const all = [ROW, COL, JAR, BIG, HIVE, BEE];
    const pairs = new Set<string>();
    for (const one of all) {
      expect(t.made(one).length).toBeLessThanOrEqual(FITS);
      expect(t.madeSaid(one).length).toBeGreaterThan(t.made(one).length);
      for (const two of all) {
        expect(t.pair(one, two).length).toBeLessThanOrEqual(FITS);
        expect(t.pair(one, two)).toBe(t.pair(two, one));
        pairs.add(t.pair(one, two));
      }
    }
    // (the hive with the hedgehog and with the squirrel are two sights: rows, and columns)
    expect(pairs.size).toBe(11);
    expect(t.helpers.tap.length).toBeLessThanOrEqual(FITS);
  });
});
