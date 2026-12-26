import { sounding } from '@/test/sounding';
import { RunnerGame } from './RunnerGame';
import { RunnerSound } from './sound';

vi.mock('../engine/game', async (real) => (await import('@/test/sounding')).told(await real()));
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

test('each thing that happens calls its own cue', () => {
  const on = sounding(RunnerSound, RunnerGame);
  expect(on({ type: 'item', golden: false, multiplier: 5 }, { streak: 13 })).toBe('item(13)');
  expect(on({ type: 'item', golden: true })).toBe('golden');
  expect(on({ type: 'power', power: 'kite' })).toBe('power(kite)');
  expect(on({ type: 'powerEnd' })).toBe('fade');
  expect(on({ type: 'shieldBreak' })).toBe('shield');
  expect(on({ type: 'stumble' })).toBe('stumble');
  expect(on({ type: 'feast' })).toBe('feast');
  for (const type of ['jump', 'land', 'slide', 'lane', 'splash']) expect(on({ type })).toBe(type);
  expect(on({ type: 'edge' })).toBe('knock');
  expect(on({ type: 'win' })).toBe('win');
  expect(on({ type: 'stumble' }, { status: 'lost' })).toBe('crash');
});
