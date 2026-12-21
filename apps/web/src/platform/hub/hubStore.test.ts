import { beforeEach, describe, expect, it } from 'vitest';
import { HUB_KEY, cleanHubMemory, defaultHubMemory, foldActivity, useHub } from './hubStore';

// The hub's memory on the device (D-168): favourites, the order last picked, and when each game was last played.
describe('hub store', () => {
  beforeEach(() => {
    localStorage.clear();
    useHub.setState({ ...defaultHubMemory });
  });

  it('hearts and un-hearts a game, in the order they were hearted, and keeps it on the device', () => {
    const { toggleFavourite } = useHub.getState();
    toggleFavourite('racheta');
    toggleFavourite('sarpele');
    expect(useHub.getState().favourites).toEqual(['racheta', 'sarpele']);
    toggleFavourite('racheta');
    expect(useHub.getState().favourites).toEqual(['sarpele']);
    expect(JSON.parse(localStorage.getItem(HUB_KEY)!).state.favourites).toEqual(['sarpele']);
  });

  it('remembers the order picked', () => {
    useHub.getState().setSort('az');
    expect(JSON.parse(localStorage.getItem(HUB_KEY)!).state.sort).toBe('az');
  });

  it('a first look only records how much each game was played; a later growth marks it played then', () => {
    const first = foldActivity({ played: {}, seen: {} }, { sarpele: 5, racheta: 0 }, 1000);
    expect(first).toEqual({ played: {}, seen: { sarpele: 5, racheta: 0 } });
    const second = foldActivity(first, { sarpele: 5, racheta: 2 }, 2000);
    expect(second).toEqual({ played: { racheta: 2000 }, seen: { sarpele: 5, racheta: 2 } });
    // nothing moved: the very same objects come back (the store then leaves its state alone)
    const third = foldActivity(second, { sarpele: 5, racheta: 2 }, 3000);
    expect(third.played).toBe(second.played);
    expect(third.seen).toBe(second.seen);
  });

  it('a smaller number (a reset) is recorded without counting as a play', () => {
    expect(foldActivity({ played: { sarpele: 10 }, seen: { sarpele: 9 } }, { sarpele: 0 }, 50)).toEqual({ played: { sarpele: 10 }, seen: { sarpele: 0 } });
  });

  it('drops what was stored badly and keeps the rest', () => {
    expect(cleanHubMemory({ favourites: ['a', 3, 'a', 'b'], sort: 'sideways', played: { a: 'x' }, seen: { a: 4 } })).toEqual({ favourites: ['a', 'b'], seen: { a: 4 } });
    expect(cleanHubMemory(null)).toEqual({});
  });
});
