import { sounding } from '@/test/sounding';
import { SnakeGame } from './SnakeGame';
import { SnakeSound } from './sound';

vi.mock('../engine/game', async (real) => (await import('@/test/sounding')).told(await real()));
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

test('each thing that happens calls its own cue', () => {
  const on = sounding(SnakeSound, SnakeGame);
  expect(on({ type: 'eat', item: 'apple', multiplier: 5 }, { combo: 7 })).toBe('eat(7)');
  expect(on({ type: 'eat', item: 'golden' })).toBe('golden');
  expect(on({ type: 'eat', item: 'gem' })).toBe('gem');
  expect(on({ type: 'poison' })).toBe('poison');
  expect(on({ type: 'power', power: 'shrink' })).toBe('power(shrink)');
  expect(on({ type: 'powerEnd' })).toBe('fade');
  expect(on({ type: 'shieldBreak' })).toBe('shield');
  expect(on({ type: 'ring' })).toBe('ring');
  expect(on({ type: 'dance' })).toBe('dance');
  expect(on({ type: 'grace' })).toBe('bump');
  expect(on({ type: 'portal' })).toBe('portal');
  expect(on({ type: 'crash' })).toBe('crash');
  expect(on({ type: 'lose', cause: 'time' })).toBe('lose');
  expect(on({ type: 'lose', cause: 'wall' })).toBe('');
  expect(on({ type: 'win' })).toBe('win');
});
