import { expect, it } from 'vitest';
import { LOOKS } from './looks';

it('opens its meadows with stars: the first is open from the start', () => {
  expect(LOOKS.map((l) => l.id)).toEqual(['meadow', 'pond', 'autumn', 'night']);
  expect(LOOKS.map((l) => l.stars)).toEqual([0, 24, 72, 132]);
  for (const l of LOOKS) expect(l.name.ro && l.name.en, l.id).toBeTruthy();
});
