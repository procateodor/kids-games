import { sounding } from '@/test/sounding';
import { GuardiansGame } from './GuardiansGame';
import { GuardiansSound } from './sound';

vi.mock('../engine/game', async (real) => (await import('@/test/sounding')).told(await real()));
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

test('each thing that happens calls its own cue', () => {
  const on = sounding(GuardiansSound, GuardiansGame);
  expect(on({ type: 'fire', beam: 'sun' })).toBe('');
  expect(on({ type: 'block', x: 3, y: 3, how: 'ice' })).toBe('block');
  expect(on({ type: 'cheer', x: 3, y: 3, kind: 'puff', points: 10, combo: 3 })).toBe('giggle(3)');
  expect(on({ type: 'pick', kind: 'drop', x: 3, y: 3, points: 5, power: 1, beam: 'sun', changed: false })).toBe('drop');
  expect(on({ type: 'pick', kind: 'slow', x: 3, y: 3, points: 5, power: 1, beam: 'sun', changed: false })).toBe('power(slow)');
  expect(on({ type: 'charged', flashes: 1 })).toBe('charged');
  expect(on({ type: 'bump', x: 3, y: 3, left: 2 })).toBe('bump');
  expect(on({ type: 'flash', x: 3, y: 3, cleared: 3 })).toBe('flash');
  expect(on({ type: 'noflash', x: 3, y: 3 })).toBe('knock');
  expect(on({ type: 'tell', x: 3, y: 3 })).toBe('tell');
  expect(on({ type: 'wave', wave: 0, bonus: 10 })).toBe('cleared');
  expect(on({ type: 'wind', dir: 1 })).toBe('wind');
  expect(on({ type: 'phase', boss: 0, phase: 1 })).toBe('warn');
  expect(on({ type: 'weak', on: true })).toBe('laugh');
  expect(on({ type: 'lost', cause: 'bump' })).toBe('lose');
  expect(on([{ type: 'bossDown', boss: 0, x: 3, y: 3 }, { type: 'won', bonus: 10 }])).toBe('bossDown win(1)');
});
