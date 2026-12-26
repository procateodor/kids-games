import { sounding } from '@/test/sounding';
import { JetGame } from './JetGame';
import { JetSound } from './sound';

vi.mock('../engine/game', async (real) => (await import('@/test/sounding')).told(await real()));
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

test('each thing that happens calls its own cue', () => {
  const on = sounding(JetSound, JetGame);
  expect(on({ type: 'berry', golden: false, multiplier: 3 })).toBe('berry(3)');
  expect(on({ type: 'berry', golden: true, multiplier: 3 })).toBe('golden');
  expect(on({ type: 'power', power: 'jelly' })).toBe('power(jelly)');
  expect(on({ type: 'powerEnd', power: 'shield' })).toBe('fade');
  expect(on({ type: 'shieldBreak' })).toBe('shield');
  expect(on({ type: 'splash', multiplier: 2 })).toBe('splash(2)');
  expect(on({ type: 'star', multiplier: 2 })).toBe('star(2)');
  expect(on({ type: 'starRoad' })).toBe('starRoad');
  expect(on({ type: 'gate' })).toBe('gate');
  expect(on({ type: 'kerb' })).toBe('kerb');
  expect(on({ type: 'lose', cause: 'time' })).toBe('lose');
  expect(on({ type: 'lose', cause: 'crash' })).toBe('');
  expect(on({ type: 'crash' })).toBe('crash');
  expect(on({ type: 'win' })).toBe('win');
});
