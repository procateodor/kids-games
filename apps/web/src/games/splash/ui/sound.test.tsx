import { sounding } from '@/test/sounding';
import { SplashGame } from './SplashGame';
import { SplashSound } from './sound';

vi.mock('../engine/game', async (real) => (await import('@/test/sounding')).told(await real()));
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

test('each thing that happens calls its own cue', () => {
  const on = sounding(SplashSound, SplashGame);
  expect(on({ type: 'spray', x: 3, y: 3 })).toBe('spray');
  expect(on({ type: 'hit', x: 3, y: 3, blocked: true })).toBe('hit(true)');
  expect(on({ type: 'wash', x: 3, y: 3, r: 1, kind: 'blob', boss: -1, points: 10 })).toBe('giggle');
  expect(on({ type: 'wash', x: 3, y: 3, r: 1, kind: 'blob', boss: 0, points: 10 })).toBe('bossGone');
  expect(on({ type: 'splat', x: 3, y: 3, left: 2, saved: false })).toBe('splat');
  expect(on({ type: 'splat', x: 3, y: 3, left: 2, saved: true })).toBe('pop');
  expect(on({ type: 'pick', kind: 'coin', value: 1, x: 3, y: 3 })).toBe('drop');
  expect(on({ type: 'pick', kind: 'bubble', value: 1, x: 3, y: 3 })).toBe('power(shield)');
  expect(on({ type: 'skill', skill: 'pump', level: 1 })).toBe('power');
  expect(on({ type: 'phase', boss: 0, phase: 1 })).toBe('warn');
  expect(on({ type: 'shut' })).toBe('knock');
  expect(on({ type: 'second' })).toBe('power');
  expect(on({ type: 'heal', left: 3 })).toBe('heal');
  expect(on({ type: 'lost', cause: 'splat' })).toBe('lose');
  expect(on({ type: 'won', bonus: 10 })).toBe('win');
});
