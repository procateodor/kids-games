import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NO_FILTERS, useGameFilters, type GameFilters } from './Filters';

// an address that is drawn only when the test says so, as on a slow tablet
let written: URLSearchParams;
let show: (() => void) | null = null;
vi.mock('react-router', async (original) => {
  const { useState } = await import('react');
  return {
    ...(await original<object>()),
    useSearchParams: () => {
      const [params, setParams] = useState(new URLSearchParams());
      return [params, (next: (p: URLSearchParams) => URLSearchParams) => {
        written = next(params);
        show = () => setParams(written);
      }];
    },
  };
});

describe('the filters', () => {
  it('two quick choices both count, though the address is drawn later', () => {
    const { result } = renderHook(() => useGameFilters());
    const choose = (more: Partial<GameFilters>) => act(() => result.current[1]({ ...result.current[0], ...more }));
    choose({ age: ['3-6'] });
    choose({ domain: ['math'] });
    expect(result.current[0]).toEqual({ ...NO_FILTERS, age: ['3-6'], domain: ['math'] });
    expect([written.get('varsta'), written.get('domeniu')]).toEqual(['3-6', 'matematica']);
    act(() => show!());
    expect(result.current[0]).toEqual({ ...NO_FILTERS, age: ['3-6'], domain: ['math'] });
    choose(NO_FILTERS);
    act(() => show!());
    expect(result.current[0]).toEqual(NO_FILTERS);
  });
});
