import { sounding } from '@/test/sounding';
import { CatchGame } from './CatchGame';
import { CatchSound } from './sound';

vi.mock('../engine/game', async (real) => (await import('@/test/sounding')).told(await real()));
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

test('each thing that happens calls its own cue', () => {
  const on = sounding(CatchSound, CatchGame);
  expect(on({ type: 'catch', kind: 'berry', golden: false, counted: true, combo: 3, points: 10 })).toBe('catch(3, berry)');
  expect(on({ type: 'catch', kind: 'acorn', golden: false, counted: false, combo: 3, points: 5 })).toBe('other(acorn)');
  expect(on({ type: 'catch', kind: 'apple', golden: true, counted: true, combo: 3, points: 30 })).toBe('golden');
  expect(on({ type: 'gift', power: 'magnet', points: 5 })).toBe('power(magnet)');
  expect(on({ type: 'rotten', shielded: false, spare: false, left: 2 })).toBe('rotten');
  expect(on({ type: 'rotten', shielded: true, spare: false, left: 2 })).toBe('shield');
  expect(on({ type: 'miss', kind: 'apple', counted: true, spare: false, left: 2 })).toBe('miss(apple)');
  expect(on({ type: 'gone', variant: 'plain', gift: false })).toBe('');
  expect(on({ type: 'gust', dir: 1 })).toBe('gust');
  expect(on({ type: 'bounce' })).toBe('bounce');
  expect(on({ type: 'stork' })).toBe('stork');
  expect(on({ type: 'melon', points: 50 })).toBe('melon');
  expect(on({ type: 'goal' })).toBe('goal');
  expect(on({ type: 'more' })).toBe('more');
  expect(on({ type: 'wave', wave: 1 })).toBe('cleared');
  expect(on({ type: 'lost', cause: 'time' })).toBe('lose');
  expect(on({ type: 'won' })).toBe('win');
});
