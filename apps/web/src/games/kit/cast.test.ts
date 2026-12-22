import { describe, expect, it } from 'vitest';
import { CALM_FACE, FRIENDS, blinkAt, drawFriend, newFace } from './cast';

function fakeContext() {
  const calls: string[] = [];
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get: (t, k) => (k in t ? t[k] : () => { calls.push(String(k)); }),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls };
}

describe('the friends on a canvas', () => {
  it('draws each of the seven, in every mood, and leaves the canvas as it found it', () => {
    expect(FRIENDS).toHaveLength(7);
    for (const who of FRIENDS) {
      for (const mood of [-1, 0, 1, 2]) {
        const { ctx, calls } = fakeContext();
        const face = { ...newFace(), mood, blink: mood === 0 ? 1 : 0, lookX: 0.5, lookY: -0.5, stretch: mood === 1 ? 1.1 : 1 };
        drawFriend(ctx, who, 100, 100, 20, face, 1234);
        expect(calls.filter((k) => k === 'fill').length).toBeGreaterThanOrEqual(4);
        expect(calls.filter((k) => k === 'save').length).toBe(calls.filter((k) => k === 'restore').length);
      }
    }
    const { ctx, calls } = fakeContext();
    drawFriend(ctx, 'tup', 0, 0, 10);
    expect(calls.length).toBeGreaterThan(10);
    expect(CALM_FACE.stretch).toBe(1);
  });

  it('blinks now and then, each friend at a time of its own', () => {
    expect(blinkAt(70)).toBeGreaterThan(0.9);
    expect(blinkAt(1000)).toBe(0);
    expect(blinkAt(70, 1)).toBe(0);
    expect(blinkAt(3600 + 70)).toBeGreaterThan(0.9);
  });
});
