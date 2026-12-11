import { describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useHints, type HintsDeps } from '../useHints';
import type { HintSpec } from '../../types';

/** Doc 09 §11 item 15: with automatic hints off nothing is spoken unprompted; the Hint button speaks. */
const hints = [
  { trigger: { idleMs: 8000 }, voice: 'nav-01.hint.1', text: { ro: 'a', en: 'a' } },
  { trigger: { failedRuns: 1 }, voice: 'nav-01.hint.2', text: { ro: 'b', en: 'b' } },
] as unknown as HintSpec[];

function setup(autoOn: boolean) {
  const show = vi.fn();
  const deps: HintsDeps = {
    hints, autoOn, show,
    fired: () => [false, false],
    cursor: () => 0,
    attempt: () => ({ failedRuns: 1, movesSinceProgress: 0 }) as unknown as ReturnType<HintsDeps['attempt']>,
  };
  return { show, ...renderHook(() => useHints(deps)) };
}

describe('useHints', () => {
  it('with automatic hints off, due idle and struggle hints show nothing; the button shows a hint', () => {
    const { show, result } = setup(false);
    act(() => { result.current.onIdle(9000); result.current.checkStruggle(); });
    expect(show).not.toHaveBeenCalled();
    expect(result.current.pulsing).toBe(true);
    act(() => result.current.showNext());
    expect(show).toHaveBeenCalledWith(0, false);
    expect(result.current.pulsing).toBe(false);
  });

  it('with automatic hints on, due hints are shown automatically', () => {
    const { show, result } = setup(true);
    act(() => result.current.onIdle(9000));
    expect(show).toHaveBeenLastCalledWith(0, true);
    act(() => result.current.checkStruggle());
    expect(show).toHaveBeenCalledTimes(2);
  });
});
