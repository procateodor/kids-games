import { sounding } from '@/test/sounding';
import { MolesGame } from './MolesGame';
import { MolesSound } from './sound';

vi.mock('../engine/game', async (real) => (await import('@/test/sounding')).told(await real()));
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

test('each thing that happens calls its own cue', () => {
  const on = sounding(MolesSound, MolesGame);
  expect(on({ type: 'tell', hole: 1 })).toBe('stir');
  expect(on({ type: 'up', hole: 1, kind: 'mole', who: 0 })).toBe('pop');
  expect(on({ type: 'up', hole: 1, kind: 'friend', who: 0 })).toBe('wave');
  expect(on({ type: 'tickle', hole: 1, kind: 'mole', points: 10, combo: 3 })).toBe('tickle(3, false)');
  expect(on({ type: 'tickle', hole: 1, kind: 'gold', points: 10, combo: 3 })).toBe('tickle(3, true)');
  expect(on({ type: 'pot', hole: 1 })).toBe('pot');
  expect(on({ type: 'yawn', hole: 1, to: 2, points: 5, combo: 1 })).toBe('yawn');
  expect(on({ type: 'oops', hole: 1, who: 0, left: 2, spare: false })).toBe('oops');
  expect(on({ type: 'miss', hole: 1 })).toBe('miss');
  expect(on({ type: 'gift', hole: 1, kind: 'slow' })).toBe('power(slow)');
  expect(on({ type: 'brush', hole: 1, reached: 3 })).toBe('brush');
  expect(on({ type: 'parade' })).toBe('parade');
  expect(on({ type: 'stolen', hole: 1, left: 2, saved: null })).toBe('stolen');
  expect(on({ type: 'stolen', hole: 1, left: 2, saved: 'fence' })).toBe('saved');
  expect(on({ type: 'grown', carrots: 3 })).toBe('grown');
  expect(on({ type: 'wave', wave: 1 })).toBe('cleared');
  // laughter that catches: the first laugh is the tickle's own, and the rolling one is a single sound
  expect(on({ type: 'laugh', hole: 1, n: 1, need: 3 })).toBe('');
  expect(on({ type: 'laugh', hole: 1, n: 2, need: 3 })).toBe('caught(2)');
  expect(on({ type: 'ball', hole: 1, balls: 1, from: [1] })).toBe('ball(1)');
  expect(on({ type: 'roll', big: true })).toBe('roll(true)');
  expect(on([{ type: 'tickle', hole: 1, kind: 'mole', points: 10, combo: 3, wave: true }, { type: 'pot', hole: 1, wave: true }])).toBe('');
  expect(on({ type: 'goal' })).toBe('goal');
  expect(on({ type: 'more' })).toBe('more');
  expect(on({ type: 'lost', cause: 'time' })).toBe('lose');
  expect(on({ type: 'won', bonus: 10 })).toBe('win');
});
