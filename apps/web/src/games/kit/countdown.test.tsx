import { useState } from 'react';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COUNT_FROM, COUNT_MS, GO_MS, useCountdown } from './run';
import type { GameSound } from './sound';

describe('the countdown', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  const begin = (from: number) => {
    const beeps: boolean[] = [];
    const sound = { count: (final: boolean) => { beeps.push(final); } } as unknown as GameSound;
    const onGo = vi.fn();
    const onDone = vi.fn();
    const { rerender } = renderHook(({ active }) => {
      const [count, setCount] = useState(from);
      useCountdown({ active, count, setCount, sound, go: 'Go!', onGo, onDone });
    }, { initialProps: { active: false } });
    expect(beeps).toEqual([]);
    rerender({ active: true });
    // (one number at a time: each asks for the next)
    const wait = (ms: number) => { for (let t = 0; t < ms; t += 10) act(() => { vi.advanceTimersByTime(10); }); };
    return { beeps, onGo, onDone, wait };
  };

  it('is 3, 2, 1 and the word before a first go', () => {
    const c = begin(COUNT_FROM.start);
    c.wait(COUNT_MS * 3 + 40);
    expect(c.beeps).toEqual([false, false, false, true]);
    expect(c.onDone).not.toHaveBeenCalled();
    c.wait(GO_MS);
    expect(c.onGo).toHaveBeenCalledTimes(1);
    expect(c.onDone).toHaveBeenCalledTimes(1);
  });

  it('is one number and the word when trying again', () => {
    const c = begin(COUNT_FROM.again);
    c.wait(COUNT_MS + GO_MS + 40);
    expect(c.beeps).toEqual([false, true]);
    expect(c.onDone).toHaveBeenCalledTimes(1);
  });

  it('is the word alone where nothing hurries, still heard and read out', () => {
    const c = begin(0);
    expect(c.beeps).toEqual([true]);
    expect(c.onGo).toHaveBeenCalledWith('Go!');
    c.wait(GO_MS + 20);
    expect(c.onGo).toHaveBeenCalledTimes(1);
    expect(c.onDone).toHaveBeenCalledTimes(1);
  });
});
