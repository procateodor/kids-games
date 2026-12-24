import { describe, expect, it } from 'vitest';
import { drawSides, drawSprig, type Seen } from './life';
import { readPalette } from './palette';

/** A context that notes where each friend's shadow is drawn (the only ellipse with the shadow's colour). */
function shadows() {
  const at: Array<{ x: number; rx: number }> = [];
  let calls = 0;
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get: (t, k) => (k in t ? t[k] : (...a: number[]) => { calls++; if (k === 'ellipse' && String(t.fillStyle).startsWith('rgb(0 0 0')) at.push({ x: a[0]!, rx: a[2]! }); }),
    set: (t, k, v) => { t[k] = v; return true; },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, at, calls: () => calls };
}
const seen: Seen = { now: 1000, still: false, x: 300, y: 200, joy: 0.5, gasp: false };

describe('who lives in the orchard', () => {
  it('friends sit whole on the screen and clear of the field, or not at all', () => {
    const pal = readPalette(document.body);
    for (const u of [22, 34, 50]) for (const room of [0, 20, 60, 110, 330, 700]) {
      const f = shadows();
      drawSides(f.ctx, pal, 0, room, room + 620, room * 2 + 620, 500, u, seen, 1);
      expect(f.at.length % 2).toBe(0);
      expect(f.at.length).toBeLessThanOrEqual(4);
      for (const { x } of f.at) {
        const r = u * 0.7;
        expect(x - r >= 0 && x + r <= room * 2 + 620, `${u} ${room}`).toBe(true);
        expect(x + r <= room || x - r >= room + 620, `${u} ${room}`).toBe(true);
      }
      if (room >= 330) expect(f.at.length).toBe(4);
    }
  });

  it('the sprig is gone once its fruit is well on its way', () => {
    const f = shadows();
    drawSprig(f.ctx, readPalette(document.body), 100, 100, 30, 1, 1, false, 500, 1);
    expect(f.calls()).toBe(0);
  });
});
