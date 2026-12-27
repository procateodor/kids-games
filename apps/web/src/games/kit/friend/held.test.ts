import { expect, it } from 'vitest';
import type { Way } from '../firstKeys';
import { Held } from './held';

const STEP = 1000 / 60;
/** What is shown for a row of presses, one a step, with how long each picture stood. */
function shown(held: Held, presses: ReadonlyArray<Way | null>): Array<[string, number]> {
  const out: Array<[string, number]> = [];
  for (const p of presses) {
    const now = held.see(p, STEP).join('+');
    const last = out.at(-1);
    if (last?.[0] === now) last[1] += STEP; else out.push([now, STEP]);
  }
  return out;
}
const times = <T>(n: number, of: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => of(i));

it('shows a press too short to be seen for a quarter of a second, and then lets it go', () => {
  const [tap, rest, ...more] = shown(new Held('tap'), ['up', ...times(40, () => null)]);
  expect(tap![0]).toBe('up');
  expect(tap![1]).toBeGreaterThanOrEqual(275);
  expect(tap![1]).toBeLessThan(320);
  expect(rest![0]).toBe('');
  expect(more).toEqual([]);
});

it('makes of two thrusters that change at every step two keys held and let go together, down for as long as they were pressed', () => {
  // (as over a rock: the left, the right, neither)
  const rows = shown(new Held('hold'), times(360, (i) => (['left', 'right', null] as const)[i % 3]!));
  // changes of one step between the two keys are not seen; what stands, stands long enough
  const long = rows.filter(([, ms]) => ms > 60);
  expect(new Set(long.map(([k]) => k))).toEqual(new Set(['left+right', '']));
  expect(rows.length).toBeLessThan(45);
  for (const [, ms] of long) expect(ms).toBeGreaterThan(180);
  const down = rows.reduce((sum, [k, ms]) => sum + (k.includes('left') ? ms : 0), 0) / 6000;
  expect(down).toBeGreaterThan(0.28);
  expect(down).toBeLessThan(0.42);
});

it('a key held stays down, and comes up soon after it is let go', () => {
  const rows = shown(new Held('hold'), [...times(120, () => 'right' as const), ...times(30, () => null)]);
  expect(rows.map(([k]) => k)).toEqual(['right', '']);
  expect(rows[0]![1]).toBeLessThan(2000 + 130);
});

it('a turn takes the last one’s place at once; where one steers freely two ways go together, but not against one another', () => {
  expect(shown(new Held('swipe'), ['left', 'up']).map(([k]) => k)).toEqual(['left', 'up']);
  expect(shown(new Held('board'), ['left', 'up']).map(([k]) => k)).toEqual(['left', 'left+up']);
  const shake = shown(new Held('board'), times(120, (i) => (Math.floor(i / 3) % 2 ? 'up' : 'down')));
  for (const [, ms] of shake.slice(0, -1)) expect(ms).toBeGreaterThan(130);
});
