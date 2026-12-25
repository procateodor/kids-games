import { describe, expect, it } from 'vitest';
import { MAX_HELP, chances, helpFor, noteResult } from './help';

describe('a hand after losing', () => {
  it('comes after the first loss, grows, stops growing, and a win ends it', () => {
    const seen: number[] = [];
    for (let i = 0; i < 6; i++) { seen.push(helpFor('g', 'u1-1')); noteResult('g', 'u1-1', false); }
    expect(seen).toEqual([0, 1, 2, 3, MAX_HELP, MAX_HELP]);
    // its own level's only
    expect(helpFor('g', 'u1-2')).toBe(0);
    expect(helpFor('h', 'u1-1')).toBe(0);
    noteResult('g', 'u1-1', true);
    expect(helpFor('g', 'u1-1')).toBe(0);
    noteResult('g', 'u1-1', false);
    expect(helpFor('g', 'u1-1')).toBe(1);
  });

  it('is so many more chances', () => expect(chances(2)).toEqual(['chance', 'chance']));
});
