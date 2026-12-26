import { sounding } from '@/test/sounding';
import { useGamificationStore } from '@/platform/gamification';
import { EMPTY_SAVE } from '../engine/save';
import { ArenaGame, GAME_ID } from './ArenaGame';
import { ArenaSound } from './sound';

vi.mock('../engine/game', async (real) => (await import('@/test/sounding')).told(await real()));
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

const move = (id: string, more: object = {}) => ({ type: 'act', a: { who: 0, move: id, ok: true, chance: 100, from: [3, 5], to: [3, 5], force: 0, shift: 0, oof: 0, gain: 0, slip: 0, blocked: false, out: null, n: 1, ...more } });

test('each thing that happens calls its own cue, a touch when the picture has the two meet', () => {
  // (a champion of the child's own: the first match has no making of one before it)
  useGamificationStore.getState().saveGame(GAME_ID, { ...EMPTY_SAVE, made: true });
  const on = sounding(ArenaSound, ArenaGame);
  expect(on(move('fwd'))).toBe('step');
  expect(on(move('hop'))).toBe('hop');
  expect(on(move('rest', { gain: 2 }))).toBe('rest');
  expect(on(move('brace'))).toBe('brace');
  expect(on(move('cheer'))).toBe('cheer');
  expect(on(move('cheer', { ok: false }))).toBe('shrug');
  expect(on(move('push', { force: 1 }))).toMatch(/^bop\([123], 0\.4\)$/);
  expect(on(move('push', { force: 1, blocked: true }))).toBe('block(0.4)');
  expect(on(move('push', { ok: false }))).toBe('miss(0.3)');
  expect(on(move('push', { force: 9, out: 'pond' }))).toMatch(/^bop\([123], 0\.4\) splash\(0\.75\)$/);
  expect(on(move('push', { force: 9, out: 'flag' }))).toMatch(/^bop\([123], 0\.4\) flag\(0\.5\)$/);
  expect(on({ type: 'turn', who: 0 })).toBe('turn');
  expect(on({ type: 'turn', who: 1 })).toBe('');
  expect(on({ type: 'sig' })).toBe('power');
  expect(on({ type: 'wobbly', who: 0 }, {}, 1500)).toBe('wobbly');
  expect(on({ type: 'soon', left: 3 }, {}, 1500)).toBe('soon');
  expect(on({ type: 'call', winner: 0, by: 'balance' })).toBe('whistle');
  expect(on({ type: 'lost', cause: 'pond' })).toBe('lose');
  expect(on({ type: 'won', cause: 'pond' })).toMatch(/^win( levelUp| fresh)?$/);
});
