import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { gamificationActions, useGamificationStore } from '@/platform/gamification';
import { FirstKeys, useFirstKeys, type Way } from './firstKeys';

vi.stubGlobal('Path2D', class {});

/** A context that only counts what is painted: 0 is nothing on the board, a hand strokes its white edge with a path. */
function board() {
  const seen = { fills: 0, hands: 0 };
  const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
    get: (o, k: string) => k in o ? o[k] : k === 'fill' ? () => { seen.fills++; } : k === 'stroke' ? (p?: unknown) => { if (p) seen.hands++; } : () => {},
    set: (o, k: string, v) => { o[k] = v; return true; },
  }) as unknown as CanvasRenderingContext2D;
  const draw = (keys: FirstKeys, need: Way | null, now = 1000) => {
    seen.fills = seen.hands = 0;
    keys.draw(ctx, need, 100, 100, 48, now, false);
    return seen.hands ? `hands ${seen.hands}` : seen.fills ? 'key' : 'nothing';
  };
  return { draw };
}

describe('the first key (kit/firstKeys.ts)', () => {
  const { draw } = board();

  it('shows only while the game needs it, and goes for good once the child has done that very thing', () => {
    const keys = new FirstKeys(false);
    expect(draw(keys, 'left')).toBe('nothing'); // not a first level
    keys.begin(true);
    expect(draw(keys, null)).toBe('nothing');
    expect(draw(keys, 'left')).toBe('key');
    keys.did('right');
    expect(draw(keys, 'left')).toBe('key');
    keys.did('left');
    expect(draw(keys, 'left')).toBe('nothing');
    keys.begin(true); // the next try
    expect(draw(keys, 'left')).toBe('nothing');
  });

  it('comes back on the next try when nothing was done', () => {
    const keys = new FirstKeys(false);
    keys.begin(true);
    draw(keys, 'up');
    keys.begin(true);
    expect(draw(keys, 'up')).toBe('key');
  });

  it('comes back for a whole run to a child who keeps losing here, and never stops play (D-274)', () => {
    const keys = new FirstKeys(false);
    keys.begin(false, true);
    expect(draw(keys, 'up')).toBe('key');
    draw(keys, 'up', 60_000);
    expect(keys.waits).toBe(false);
    keys.did('up');
    expect(draw(keys, 'up', 61_000)).toBe('key');
    keys.begin(false);
    expect(draw(keys, 'up')).toBe('nothing');
  });

  it('is a finger for a finger, two for both sides, and nothing for a gamepad', () => {
    const keys = new FirstKeys(true);
    keys.begin(true);
    keys.with('touch');
    expect(draw(keys, 'right')).toBe('hands 1');
    expect(draw(keys, 'both')).toBe('hands 2');
    keys.pad();
    expect(draw(keys, 'right')).toBe('nothing');
  });

  it('play waits for a child who only looks, once the hint has been up for a second, until anything is pressed', () => {
    const keys = new FirstKeys(false);
    keys.begin(true);
    draw(keys, 'left', 1000);
    expect(keys.waits).toBe(false);
    draw(keys, 'left', 2100);
    expect(keys.waits).toBe(true);
    draw(keys, null, 2200); // nothing is needed: nothing to wait for
    expect(keys.waits).toBe(false);
    draw(keys, 'left', 3000);
    draw(keys, 'left', 4100);
    expect(keys.waits).toBe(true);
    keys.did('right'); // not what was needed, but a child who plays is not held
    expect(keys.waits).toBe(false);
    draw(keys, 'left', 9000);
    expect(keys.waits).toBe(false);
    keys.begin(true); // the next try waits again
    draw(keys, 'left', 10000);
    draw(keys, 'left', 11100);
    expect(keys.waits).toBe(true);
    keys.did('left');
    expect(keys.waits).toBe(false);
  });

  it('never waits where no hint is shown: a gamepad, another level', () => {
    const keys = new FirstKeys(true);
    draw(keys, 'left', 1000);
    draw(keys, 'left', 5000);
    expect(keys.waits).toBe(false);
    keys.begin(true);
    keys.pad();
    draw(keys, 'left', 6000);
    draw(keys, 'left', 9000);
    expect(keys.waits).toBe(false);
  });

  describe('in a game', () => {
    beforeEach(() => { gamificationActions().reset(); });
    const mount = (levelId: string | undefined, coarse = false, bot = false) => {
      const { result } = renderHook(() => useFirstKeys('sarpele', levelId, coarse, bot));
      result.current.start();
      return result.current;
    };

    it('follows what was played with last: the screen’s own way first, then a finger or a key, never the mouse', () => {
      expect(draw(mount('u1-1', true).keys, 'left')).toBe('hands 1');
      const { keys } = mount('u1-1');
      expect(draw(keys, 'left')).toBe('key');
      const down = (pointerType: string) => act(() => { window.dispatchEvent(Object.assign(new Event('pointerdown'), { pointerType })); });
      down('mouse');
      expect(draw(keys, 'left')).toBe('key');
      down('touch');
      expect(draw(keys, 'left')).toBe('hands 1');
      act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' })); });
      expect(draw(keys, 'left')).toBe('key');
    });

    it('is for the first level alone, never where the bot steers', () => {
      expect(draw(mount('u1-2').keys, 'left')).toBe('nothing');
      expect(draw(mount(undefined).keys, 'left')).toBe('nothing');
      expect(draw(mount('u1-1', false, true).keys, 'left')).toBe('nothing');
    });

    it('is not shown again once the level has been won', () => {
      const { data } = useGamificationStore.getState();
      const won = { stars: 1 as const, bestScore: 10, completed: true, plays: 1 };
      useGamificationStore.setState({ data: { ...data, games: { ...data.games, sarpele: { levels: { 'u1-1': won }, endlessBest: {} } } } });
      expect(draw(mount('u1-1').keys, 'left')).toBe('nothing');
    });
  });
});
