import { CHILDREN, childPlays } from './child';
import { FREE, configFromLevel, helped } from './game';
import { LEVELS } from './levels';
import { rulesKept } from './scoring';
import type { LevelDef } from './types';

/** Simulated children play every level (child.ts), the same ones each time: whoever changes a rule or a row sees here at once for whom it has become too hard. */
const TIMES = 60;
const play = (l: LevelDef, who: keyof typeof CHILDREN, help = 0) => Array.from({ length: TIMES }, (_, n) => childPlays(helped(configFromLevel(l, n * 77 + 82), help), CHILDREN[who], 'drag', (n + 1) * 131 + l.unit * 1000 + l.index * 17));
const share = (n: number, of: number) => n / Math.max(1, of);

describe.each([1, 2, 3, 4, 5, 6, 7, 8])('unit %i', (unit) => {
  const levels = LEVELS.filter((l) => l.unit === unit);
  test('an average child wins every level more often than not, and the second star asks for more than winning', () => {
    for (const l of levels) {
      const won = play(l, 'average').filter((s) => s.status === 'won');
      expect(share(won.length, TIMES), `${l.id} won`).toBeGreaterThanOrEqual(0.55);
      const second = share(won.filter((s) => rulesKept(s)[0]).length, won.length);
      expect(second, `${l.id} second star`).toBeGreaterThanOrEqual(0.4);
      if (unit > 1 && l.crumbs < FREE) expect(second, `${l.id} second star`).toBeLessThanOrEqual(0.88);
    }
  });
  test('a small child with all the help a lost level brings wins three times in four', () => {
    for (const l of levels) expect(share(play(l, 'small', 3).filter((s) => s.status === 'won').length, TIMES), l.id).toBeGreaterThanOrEqual(0.75);
  });
});

test('a table where no slip is counted is won by everybody', () => {
  const free = LEVELS.filter((l) => l.crumbs === FREE);
  expect(free.length).toBeGreaterThan(0);
  for (const l of free) expect(play(l, 'small').every((s) => s.status === 'won'), l.id).toBe(true);
});
