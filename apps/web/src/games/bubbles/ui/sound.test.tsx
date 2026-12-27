import { sounding } from '@/test/sounding';
import { BubblesGame } from './BubblesGame';
import { BubblesSound } from './sound';

vi.mock('../engine/game', async (real) => (await import('@/test/sounding')).told(await real()));
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

test('each thing that happens calls its own cue', () => {
  const on = sounding(BubblesSound, BubblesGame);
  expect(on({ type: 'shoot', kind: 1 })).toBe('blow');
  expect(on({ type: 'bounce', x: 0, y: 5 })).toBe('wall');
  expect(on({ type: 'land', x: 3, y: 5, kind: 1 })).toBe('stick');
  expect(on({ type: 'burst', x: 3, y: 5, popped: 4, dropped: 0, flies: 0, points: 40, combo: 3 })).toBe('pop(3, 4)');
  expect(on({ type: 'burst', x: 3, y: 5, popped: 3, dropped: 0, flies: 1, points: 40, combo: 1 })).toBe('pop(1, 3) firefly');
  expect(on({ type: 'paint', x: 3, y: 5, kind: 1, first: true })).toBe('paint');
  expect(on({ type: 'paint', x: 3, y: 5, kind: 1, first: false })).toBe('');
  expect(on({ type: 'earned' })).toBe('power');
  expect(on({ type: 'thanks', x: 3, y: 5, kind: 1, n: 3 })).toBe('thanks');
  expect(on({ type: 'miss', left: 3 })).toBe('');
  expect(on({ type: 'swap' })).toBe('swap');
  expect(on({ type: 'breath', n: 1 })).toBe('kept');
  expect(on({ type: 'load', n: 2 })).toBe('inhale(2)');
  expect(on({ type: 'breathe', big: 2 })).toBe('longBlow(2)');
  expect(on({ type: 'gather', x: 3, y: 5, kind: 1, i: 4 })).toBe('gather(4)');
  expect(on({ type: 'swept', x: 3, y: 5, big: 1, carried: 7, dropped: 2, flies: 1, points: 200 })).toBe('burst(7) fall(2, 0.7) firefly');
  expect(on({ type: 'swept', x: 3, y: 5, big: 1, carried: 0, dropped: 0, flies: 0, points: 0 })).toBe('swap');
  expect(on({ type: 'warn' })).toBe('warn');
  expect(on({ type: 'sink', danger: false })).toBe('sink');
  expect(on({ type: 'cleared', bonus: 10 })).toBe('clear');
  expect(on({ type: 'chance' })).toBe('more');
  expect(on({ type: 'lost', cause: 'low' })).toBe('lose');
  expect(on({ type: 'won', bonus: 10 })).toBe('win');
});

test('what hung on the bubbles is heard when the picture has it in the water', () => {
  const on = sounding(BubblesSound, BubblesGame);
  const heard = on([{ type: 'drop', x: 3, y: 5, kind: 1, i: 0 }, { type: 'drop', x: 4, y: 9, kind: 1, i: 1 }, { type: 'burst', x: 3, y: 5, popped: 3, dropped: 2, flies: 0, points: 40, combo: 1 }]);
  const [, count, after] = /^pop\(1, 3\) fall\((\d), ([\d.]+)\)$/.exec(heard)!;
  expect(count).toBe('2');
  // (the lower one, 4 bubbles over the water: it holds on for 0.14 s, then falls)
  expect(Number(after)).toBeGreaterThan(0.45);
  expect(Number(after)).toBeLessThan(0.7);
});
