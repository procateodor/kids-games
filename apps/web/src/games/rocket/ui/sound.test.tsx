import { sounding } from '@/test/sounding';
import { RocketGame } from './RocketGame';
import { RocketSound } from './sound';

vi.mock('../engine/game', async (real) => (await import('@/test/sounding')).told(await real()));
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

test('each thing that happens calls its own cue', () => {
  const on = sounding(RocketSound, RocketGame);
  expect(on({ type: 'firefly', multiplier: 3 })).toBe('firefly(3)');
  expect(on({ type: 'power', power: 'lantern' })).toBe('power(lantern)');
  expect(on({ type: 'powerEnd', power: 'shield' })).toBe('fade');
  expect(on({ type: 'shieldBreak' })).toBe('shield');
  expect(on({ type: 'bloom', multiplier: 2 })).toBe('bloom(2)');
  expect(on({ type: 'bump', speed: 3 })).toBe('bump(3)');
  expect(on({ type: 'ring' })).toBe('ring');
  expect(on({ type: 'star' })).toBe('star');
  expect(on({ type: 'starfall' })).toBe('starfall');
  expect(on({ type: 'lose', cause: 'time' })).toBe('lose');
  expect(on({ type: 'lose', cause: 'crash' })).toBe('');
  expect(on({ type: 'crash' })).toBe('crash');
  expect(on([{ type: 'land', soft: true }, { type: 'win' }])).toBe('land(true) win(0.3)');
  expect(on({ type: 'win' })).toBe('win(0)');
  expect(on([{ type: 'bump', speed: 3 }, { type: 'land', soft: false }], { status: 'won' })).toBe('land(false)');
});
