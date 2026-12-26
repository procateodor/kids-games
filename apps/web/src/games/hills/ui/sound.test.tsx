import { sounding } from '@/test/sounding';
import { HillsGame } from './HillsGame';
import { HillsSound } from './sound';

vi.mock('../engine/game', async (real) => (await import('@/test/sounding')).told(await real()));
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

test('each thing that happens calls its own cue', () => {
  const on = sounding(HillsSound, HillsGame);
  expect(on({ type: 'acorn', multiplier: 3 })).toBe('acorn(3)');
  expect(on({ type: 'power', power: 'balloon' })).toBe('power(balloon)');
  expect(on({ type: 'powerEnd', power: 'balloon' })).toBe('pops');
  expect(on({ type: 'powerEnd', power: 'shield' })).toBe('fade');
  expect(on({ type: 'shieldBreak' })).toBe('shield');
  expect(on({ type: 'thud', speed: 5 })).toBe('thud(5)');
  expect(on({ type: 'rear', nose: false })).toBe('rear');
  expect(on({ type: 'rainbow' })).toBe('rainbow');
  expect(on({ type: 'jump' })).toBe('jump');
  expect(on({ type: 'summit' })).toBe('summit');
  expect(on({ type: 'saved' })).toBe('saved');
  expect(on({ type: 'lose', cause: 'time' })).toBe('lose');
  expect(on({ type: 'lose', cause: 'crash' })).toBe('');
  expect(on({ type: 'crash' })).toBe('crash');
  expect(on({ type: 'win' })).toBe('win');
});
