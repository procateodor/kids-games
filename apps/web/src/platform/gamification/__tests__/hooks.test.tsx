import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { gamificationActions, useGamification, useNow } from '../hooks';
import { selectHearts } from '../selectors';
import { useGamificationStore } from '../store';
import { at, loss, inBucharestTime } from './helpers';

inBucharestTime();
afterEach(() => useGamificationStore.getState().reset());

describe('hooks', () => {
  it('useGamification re-renders with the selected view after an action', () => {
    const now = at('2026-12-18T10:00');
    const { result } = renderHook(() => useGamification((d) => selectHearts(d, now)));
    expect(result.current.hearts).toBe(5);
    act(() => { gamificationActions().recordOutcome(loss(), { now }); });
    expect(result.current.hearts).toBe(5);  // a level's first loss is free (D-241)
    act(() => { gamificationActions().recordOutcome(loss(), { now }); });
    expect(result.current).toMatchObject({ hearts: 4, nextHeartAt: now + 30 * 60_000 });
  });

  it('useNow returns a time', () => {
    const { result } = renderHook(() => useNow(1000));
    expect(typeof result.current).toBe('number');
  });
});
