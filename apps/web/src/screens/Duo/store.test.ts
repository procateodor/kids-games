import { act } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { CHARACTER_IDS } from '@poiana/ui';
import { DUO_KEY, FIRST_FACES, cleanFaces, helperFor, useDuo, withFace } from './store';

beforeEach(() => act(() => useDuo.setState(FIRST_FACES)));

describe('the two friends', () => {
  it('are never the same one: taking the other’s hands one’s own over', () => {
    expect(withFace({ left: 'tup', right: 'mimi' }, 'left', 'mimi')).toEqual({ left: 'mimi', right: 'tup' });
    expect(withFace({ left: 'tup', right: 'mimi' }, 'right', 'oac')).toEqual({ left: 'tup', right: 'oac' });
    for (const left of CHARACTER_IDS) for (const who of CHARACTER_IDS) {
      const now = withFace({ left, right: CHARACTER_IDS.find((id) => id !== left)! }, 'left', who);
      expect(now.left).toBe(who);
      expect(now.right).not.toBe(who);
    }
  });

  it('stay on this device, and nothing else of the two does', () => {
    act(() => useDuo.getState().choose('right', 'nori'));
    expect(JSON.parse(localStorage.getItem(DUO_KEY)!)).toEqual({ state: { left: 'tup', right: 'nori' }, version: 1 });
  });

  it.each([null, 'x', {}, { left: 'tup' }, { left: 'tup', right: 'tup' }, { left: 'tup', right: 'somebody' }])('what else was stored is let go: %j', (stored) => {
    expect(cleanFaces(stored)).toEqual(FIRST_FACES);
  });

  it('a friend who is not one of them finishes the bridge', () => {
    for (const left of CHARACTER_IDS) for (const right of CHARACTER_IDS) if (left !== right) expect([left, right]).not.toContain(helperFor({ left, right }));
  });
});
