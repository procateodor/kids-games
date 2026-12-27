import { act, fireEvent, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RESULT_DELAY_MS, newClock, useGameLoop } from './run';
import { useGameSession, type RunStatus } from './session';
import { GameSound } from './sound';
import { SHELL_STRINGS } from './strings';
import type { GameOutcome, GameProps } from './types';

/** The smallest game there is: a state that the test changes, and a bar that reads its combo. */
interface S { status: RunStatus; score: number; combo: number }
function play(over: { unhurried?: boolean } = {}) {
  const s: S = { status: 'playing', score: 0, combo: 0 };
  /** What the next step of the game comes to. */
  const next: { status: RunStatus } = { status: 'playing' };
  const props = { mode: 'adventure', levelId: 'u1-1', locale: 'ro', onExit: () => {}, onFinish: vi.fn() } as unknown as GameProps;
  const { result, unmount } = renderHook(() => useGameSession<S, never, { combo: number }>({
    props, t: SHELL_STRINGS.ro, sound: new GameSound(() => 0), create: () => s, stepMs: 16, tick: () => { s.status = next.status; return []; },
    outcome: () => ({ mode: 'adventure', won: s.status === 'won', stars: 0, score: 0, xp: 0, durationMs: 0 }) as unknown as GameOutcome,
    emptyHud: { combo: 0 }, readHud: () => ({ combo: s.combo }), sameHud: (a, b) => a.combo === b.combo, describe: () => '', draw: () => {}, ...over,
  }));
  const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
  act(() => result.current.start());
  // (each number of the countdown asks for the next)
  for (let i = 0; i < 30 && result.current.phase !== 'playing'; i++) wait(100);
  expect(result.current.phase).toBe('playing');
  return { s, next, result, wait, props, unmount };
}

it('the board behind a panel is drawn at once as the panel comes, then a few times a second: a new level’s was blank at first', () => {
  let next: FrameRequestCallback | null = null;
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { next = cb; return 1; });
  vi.stubGlobal('cancelAnimationFrame', () => {});
  const clock = newClock();
  let covered = true;
  let drawn = 0;
  const { unmount } = renderHook(() => useGameLoop({ outcome: () => null as never, clock: () => clock, running: () => false, covered: () => covered, stepMs: () => 16, step: () => {}, ended: () => {}, draw: () => { drawn++; } }));
  let t = 1000;
  const frames = (n: number) => { const before = drawn; for (let i = 0; i < n; i++) { t += 17; const cb = next!; act(() => cb(t)); } return drawn - before; };
  expect(frames(1)).toBe(1);
  expect(frames(12)).toBe(2);
  covered = false;
  expect(frames(3)).toBe(3);
  covered = true;
  expect(frames(1)).toBe(1);
  unmount();
  vi.unstubAllGlobals();
});

describe('a game under way', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it.each(['won', 'lost'] as const)('%s, and paused before its result has come: the result comes at once, with no pause panel ahead of it', (status) => {
    const { s, next, result, wait, props } = play();
    next.status = status;
    wait(100);
    expect(props.onFinish).toHaveBeenCalledTimes(1);
    expect(result.current.phase).toBe('playing');
    act(() => { fireEvent.keyDown(window, { key: 'p' }); });
    expect(result.current.phase).toBe('over');
    expect(result.current.outcome).not.toBeNull();
    // and it has come once: the timer that was to bring it brings nothing into the next try
    act(() => { s.status = next.status = 'playing'; result.current.restart(); });
    wait(RESULT_DELAY_MS.won - 200);
    expect(result.current.phase).not.toBe('over');
  });

  describe('with the phone turned in the hand', () => {
    const heard = new Set<() => void>();
    const real = window.matchMedia;
    beforeEach(() => {
      window.matchMedia = ((q: string) => ({ ...real(q), addEventListener: (_: string, cb: () => void) => { if (q.includes('orientation')) heard.add(cb); }, removeEventListener: (_: string, cb: () => void) => { heard.delete(cb); } })) as unknown as typeof window.matchMedia;
    });
    afterEach(() => { window.matchMedia = real; });
    const turn = () => act(() => { for (const cb of heard) cb(); });

    it('pauses: the run went on while the board was laid out anew and the keys went elsewhere', () => {
      const { result, unmount } = play();
      turn();
      expect(result.current.phase).toBe('paused');
      unmount();
      expect(heard.size).toBe(0);
    });

    it('goes on where nothing moves until the child does', () => {
      const { result, unmount } = play({ unhurried: true });
      turn();
      expect(result.current.phase).toBe('playing');
      unmount();
    });
  });

  it('a warning still up as the run is won goes away at once; a cheer keeps its time, and a loss keeps its warning', () => {
    const shown = (status: RunStatus, tone: 'danger' | 'gold') => {
      const { next, result, wait, unmount } = play();
      act(() => result.current.shout('Coboară!', tone));
      next.status = status;
      wait(100);
      expect(result.current.phase).toBe('playing');
      const text = result.current.callout?.text;
      unmount();
      return text;
    };
    expect(shown('won', 'danger')).toBeUndefined();
    expect(shown('won', 'gold')).toBe('Coboară!');
    expect(shown('lost', 'danger')).toBe('Coboară!');
  });

  it('a cheer that repeats the count of the combo’s pill is not shown beside it; a warning and another number are', () => {
    const { s, result } = play();
    const shown = () => result.current.callout?.text;
    s.combo = 21;
    act(() => result.current.shout('21 la rând!', 'super'));
    expect(shown()).toBeUndefined();
    act(() => result.current.shout('21 de secunde', 'info'));
    expect(shown()).toBe('21 de secunde');
    s.combo = 2;
    act(() => result.current.shout('21 la rând!', 'super'));
    expect(shown()).toBe('21 la rând!');
  });
});
