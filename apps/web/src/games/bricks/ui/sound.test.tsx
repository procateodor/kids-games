import { sounding } from '@/test/sounding';
import { BricksGame } from './BricksGame';
import { BricksSound } from './sound';

vi.mock('../engine/game', async (real) => (await import('@/test/sounding')).told(await real()));
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

test('each thing that happens calls its own cue', () => {
  const on = sounding(BricksSound, BricksGame);
  expect(on({ type: 'serve' })).toBe('serve');
  expect(on([{ type: 'paddle', x: 5, y: 17 }], { paddle: { x: 5, px: 5, w: 2 } })).toBe('paddle(0)');
  expect(on([{ type: 'paddle', x: 6, y: 17 }], { paddle: { x: 5, px: 5, w: 2 } })).toBe('paddle(1)');
  expect(on({ type: 'wall', x: 0, y: 3 })).toBe('side');
  expect(on({ type: 'brick', kind: 'clay', hue: 1, broke: true, points: 10, combo: 4 })).toBe('brick(4)');
  expect(on({ type: 'brick', kind: 'stone', hue: 1, broke: false, points: 0, combo: 0 })).toBe('stone');
  expect(on({ type: 'brick', kind: 'tough', hue: 1, broke: false, points: 0, combo: 0 })).toBe('tough');
  expect(on({ type: 'caught', kind: 'coin', points: 10 })).toBe('coin');
  expect(on({ type: 'caught', kind: 'kite', points: 5 })).toBe('power(kite)');
  expect(on({ type: 'net', x: 4 })).toBe('net');
  expect(on({ type: 'dropped', left: 2, spare: false })).toBe('drop');
  expect(on({ type: 'sink', danger: true })).toBe('sink(true)');
  expect(on({ type: 'lifted' })).toBe('lift');
  expect(on({ type: 'guest', x: 4, y: 3, given: false })).toBe('magpie');
  expect(on({ type: 'guest', x: 4, y: 3, given: true })).toBe('basket');
  expect(on({ type: 'wave', wave: 1, bonus: 10, life: false, feast: false })).toBe('cleared');
  expect(on({ type: 'wave', wave: 1, bonus: 10, life: false, feast: true })).toBe('feast');
  expect(on({ type: 'bloom', n: 2 })).toBe('bloom(2)');
  expect(on({ type: 'blow', big: true })).toBe('blow(true)');
  expect(on({ type: 'lean', on: false })).toBe('lean(false)');
  expect(on({ type: 'brick', kind: 'plain', hue: 1, broke: true, points: 10, combo: 4, seed: true })).toMatch(/^land/);
  expect(on({ type: 'lost', cause: 'balls' })).toBe('lose');
  expect(on({ type: 'won', bonus: 10 })).toBe('win');
});
