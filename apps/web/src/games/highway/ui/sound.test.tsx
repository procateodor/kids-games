import { sounding } from '@/test/sounding';
import { HighwayGame } from './HighwayGame';
import { HighwaySound } from './sound';

vi.mock('../engine/game', async (real) => (await import('@/test/sounding')).told(await real()));
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

test('each thing that happens calls its own cue', () => {
  const on = sounding(HighwaySound, HighwayGame);
  expect(on({ type: 'carrot', golden: false, multiplier: 3 })).toBe('carrot(3)');
  expect(on({ type: 'carrot', golden: true, multiplier: 3 })).toBe('golden');
  expect(on({ type: 'power', power: 'siren' })).toBe('power(siren)');
  expect(on({ type: 'powerEnd', power: 'shield' })).toBe('fade');
  expect(on({ type: 'shieldBreak' })).toBe('shield');
  expect(on({ type: 'pass' })).toBe('pass');
  expect(on({ type: 'way' })).toBe('way');
  expect(on({ type: 'visit' })).toBe('visit');
  expect(on({ type: 'lose', cause: 'time' })).toBe('lose');
  expect(on({ type: 'lose', cause: 'crash' })).toBe('');
  expect(on({ type: 'crash' })).toBe('crash');
  expect(on({ type: 'win' })).toBe('win');
});
