import { describe, expect, it, vi } from 'vitest';
import { Watchers, type Watched, type Way } from './watchers';

const seen = vi.hoisted(() => ({ friends: [] as Array<{ id: string; x: number; y: number; u: number }> }));
vi.mock('./cast', async (real) => ({ ...(await real<object>()), drawFriend: (_: unknown, id: string, x: number, y: number, u: number) => { seen.friends.push({ id, x, y, u }); } }));
const g = new Proxy({}, { get: () => () => {}, set: () => true }) as CanvasRenderingContext2D;

const row = { first: 1.5, dense: 7, many: 4, far: 34, shift: 0.5, size: 0.27 };
const way = (w: number, lane: number, lanes: number): Way => ({ x0: 0, x1: w, y0: 0, y1: 800, left: (w - lane * lanes) / 2, right: (w + lane * lanes) / 2, cell: lane });
const calm: Watched = { now: 0, still: true, x: 100, y: 600, cheer: 0, gasp: false, won: false, near: 80 };
const at = (v: Way, zero: number) => { const w = new Watchers(['oac', 'tup', 'mimi', 'nori'], row); w.lay(v, zero, 16); seen.friends.length = 0; w.draw(g, calm, '#000', 'tup'); return w; };

describe('the friends beside a road', () => {
  it('stand whole on the screen and off the road, on a phone too', () => {
    for (const v of [way(390, 93, 3), way(820, 142, 3), way(1280, 118, 3)]) {
      at(v, 700);
      expect(seen.friends.length).toBeGreaterThan(4);
      for (const f of seen.friends) {
        expect(f.x - f.u).toBeGreaterThanOrEqual(v.x0);
        expect(f.x + f.u).toBeLessThanOrEqual(v.x1);
        expect(f.x < v.left ? f.x + f.u <= v.left : f.x - f.u >= v.right).toBe(true);
      }
    }
  });

  it('are left out where there is no room for one', () => {
    at(way(300, 93, 3), 700);
    expect(seen.friends).toEqual([]);
  });

  it('are the same ones in the same places however far the road has come', () => {
    const v = way(820, 142, 3);
    at(v, 3000);
    const far = seen.friends.map((f) => ({ ...f }));
    at(v, 3100);
    for (const f of far) if (f.y < 700) expect(seen.friends).toContainEqual({ ...f, y: f.y + 100 });
    // (and the one who plays does not watch itself)
    expect(seen.friends.some((f) => f.id === 'tup')).toBe(false);
  });

  it('are free of what would stand behind them', () => {
    const v = way(820, 142, 3);
    const w = at(v, 700);
    for (const f of seen.friends) { expect(w.free(f.x, f.y, 30)).toBe(false); expect(w.free(f.x, f.y - 60, 30)).toBe(false); }
    const f = seen.friends[0]!;
    expect(w.free(f.x + (f.x < v.left ? -1 : 1) * (f.u + 40), f.y, 30)).toBe(true);
  });
});
