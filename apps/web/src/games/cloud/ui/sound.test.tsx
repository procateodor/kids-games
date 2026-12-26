import { sounding } from '@/test/sounding';
import { CloudGame } from './CloudGame';
import { CloudSound } from './sound';

vi.mock('../engine/game', async (real) => (await import('@/test/sounding')).told(await real()));
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

test('each thing that happens calls its own cue', () => {
  const on = sounding(CloudSound, CloudGame);
  expect(on({ type: 'drop', golden: false, multiplier: 3 })).toBe('drop(3)');
  expect(on({ type: 'drop', golden: true, multiplier: 3 })).toBe('golden');
  expect(on({ type: 'power', power: 'rain' })).toBe('power(rain)');
  expect(on({ type: 'powerEnd', power: 'shield' })).toBe('fade');
  expect(on({ type: 'shieldBreak' })).toBe('shield');
  expect(on({ type: 'flower', size: 2 })).toBe('flower(2)');
  expect(on({ type: 'flock' })).toBe('swallows');
  expect(on({ type: 'gate' })).toBe('gate');
  expect(on({ type: 'puff' })).toBe('puff');
  expect(on({ type: 'grass' })).toBe('grass');
  expect(on({ type: 'lose', cause: 'time' })).toBe('lose');
  expect(on({ type: 'lose', cause: 'crash' })).toBe('');
  expect(on({ type: 'crash' })).toBe('crash');
  expect(on({ type: 'win' })).toBe('win');
});
