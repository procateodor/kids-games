import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useGamificationStore } from '@/platform/gamification';
import { readGameSave, useGameSave } from './save';

interface Camp { coins: number; heroes: string[] }
/** The game's own reading of whatever was kept: numbers and lists it knows, defaults for the rest. */
const read = (raw: unknown): Camp => {
  const r = (raw ?? {}) as Partial<Camp>;
  return {
    coins: typeof r.coins === 'number' && r.coins >= 0 ? Math.floor(r.coins) : 0,
    heroes: Array.isArray(r.heroes) ? r.heroes.filter((h): h is string => typeof h === 'string') : ['tup'],
  };
};

afterEach(() => {
  useGamificationStore.getState().reset();
  localStorage.clear();
});

describe('useGameSave', () => {
  it('starts from the game\'s defaults and keeps what is set, whole or from the one before', () => {
    const { result } = renderHook(() => useGameSave('eroii', read));
    expect(result.current[0]).toEqual({ coins: 0, heroes: ['tup'] });
    act(() => { expect(result.current[1]({ coins: 10, heroes: ['tup', 'oac'] })).toBe(true); });
    expect(result.current[0]).toEqual({ coins: 10, heroes: ['tup', 'oac'] });
    act(() => { result.current[1]((s) => ({ ...s, coins: s.coins + 5 })); result.current[1]((s) => ({ ...s, coins: s.coins + 5 })); });
    expect(result.current[0].coins).toBe(20);
    expect(readGameSave('eroii', read)).toEqual({ coins: 20, heroes: ['tup', 'oac'] });
  });

  it('reads a broken save through the game\'s own reading, and is the same object until the save changes', () => {
    useGamificationStore.getState().saveGame('eroii', { coins: -4, heroes: 'none' });
    const { result, rerender } = renderHook(() => useGameSave('eroii', read));
    expect(result.current[0]).toEqual({ coins: 0, heroes: ['tup'] });
    const first = result.current[0];
    rerender();
    expect(result.current[0]).toBe(first);
  });

  it('answers false and keeps the save before when the next one is refused', () => {
    const { result } = renderHook(() => useGameSave('eroii', read));
    act(() => { result.current[1]({ coins: 1, heroes: [] }); });
    act(() => { expect(result.current[1]({ coins: 2, heroes: ['x'.repeat(60_000)] })).toBe(false); });
    expect(result.current[0]).toEqual({ coins: 1, heroes: [] });
  });

  it('keeps each game\'s save apart', () => {
    const a = renderHook(() => useGameSave('eroii', read));
    const b = renderHook(() => useGameSave('arena', read));
    act(() => { a.result.current[1]({ coins: 7, heroes: [] }); });
    expect(b.result.current[0]).toEqual({ coins: 0, heroes: ['tup'] });
  });
});
