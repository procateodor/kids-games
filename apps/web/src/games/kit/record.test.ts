import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { newClock, recordFalls, useCallout } from './run';

describe('the record of an endless run', () => {
  const run = (score: number, status = 'playing') => ({ ...newClock(), s: { score, status } });
  it('falls once, at the step that passes it', () => {
    const r = run(90);
    expect(recordFalls(r, 'endless', 100)).toBe(false);
    r.s.score = 100;
    expect(recordFalls(r, 'endless', 100)).toBe(false);
    r.s.score = 101;
    expect(recordFalls(r, 'endless', 100)).toBe(true);
    r.s.score = 200;
    expect(recordFalls(r, 'endless', 100)).toBe(false);
  });
  it('is not there to beat in a first run or on a level, and is left to the result once the run is over', () => {
    expect(recordFalls(run(50), 'endless', 0)).toBe(false);
    expect(recordFalls(run(50), 'endless')).toBe(false);
    expect(recordFalls(run(50), 'adventure', 10)).toBe(false);
    expect(recordFalls(run(50, 'lost'), 'endless', 10)).toBe(false);
  });
});

describe('the message that tells it', () => {
  afterEach(() => { vi.useRealTimers(); });
  it('keeps its time against the messages after it, but not against a warning', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useCallout());
    const text = () => result.current.callout?.text;
    act(() => result.current.shout('record', 'gold', true));
    act(() => { vi.advanceTimersByTime(300); result.current.shout('soap bubbles', 'super'); });
    expect(text()).toBe('record');
    act(() => result.current.shout('careful', 'danger'));
    expect(text()).toBe('careful');
    act(() => result.current.shout('soap bubbles', 'super'));
    expect(text()).toBe('soap bubbles');
    act(() => result.current.shout('record', 'gold', true));
    act(() => { vi.advanceTimersByTime(1300); });
    expect(text()).toBeUndefined();
    act(() => result.current.shout('soap bubbles', 'super'));
    expect(text()).toBe('soap bubbles');
  });
});
