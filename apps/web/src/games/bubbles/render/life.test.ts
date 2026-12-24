import { describe, expect, it } from 'vitest';
import type { Feeling } from '../../kit/watchers';
import { drawGuests, openAt, seat, type Open } from './life';
import { readPalette } from './palette';

const water = (w: number, h: number, u: number, field: number, floor: number): Open => ({ left: 0, right: w, top: 0, bottom: h, x0: (w - field) / 2, x1: (w + field) / 2, floor });

describe('who is on the pond', () => {
  it('the friends’ pads float on open water, whole on the screen and clear of the field', () => {
    let seats = 0;
    for (const [w, h] of [[390, 844], [820, 1180], [844, 390], [1280, 800], [1920, 1080]] as const) {
      const u = Math.min(w / 10.3, h / 15);
      const o = water(w, h, u, u * 10, h - u * 0.2);
      for (let i = 0; i < 4; i++) {
        const s = seat(o, u, i);
        if (!s) continue;
        seats++;
        expect(s.x - s.r >= 0 && s.x + s.r <= w && s.y + s.r * 0.5 <= h, `${w} ${i}`).toBe(true);
        expect(s.x + s.r < o.x0 - u || s.x - s.r > o.x1 + u, `${w} ${i}`).toBe(true);
        expect(openAt(o, u, s.x, s.y, u)).toBe(false);
      }
    }
    expect(seats).toBeGreaterThanOrEqual(8);
  });

  it('draws nothing where there is no open water, and something in every place where there is', () => {
    const f: Feeling = { now: 700, still: false, joy: 0.4, gasp: false };
    let calls = 0;
    const g = new Proxy({} as Record<string | symbol, unknown>, { get: (t, k) => (k in t ? t[k] : () => { calls++; }), set: (t, k, v) => { t[k] = v; return true; } }) as unknown as CanvasRenderingContext2D;
    const pal = readPalette(document.body);
    drawGuests(g, pal, 1, water(820, 1000, 78, 780, 990), 78, 3, f);
    expect(calls).toBe(0);
    for (const place of [1, 2, 3] as const) { calls = 0; for (let t = 0; t < 40; t += 5) drawGuests(g, pal, place, water(390, 840, 38, 380, 700), 38, t, f); expect(calls).toBeGreaterThan(100); }
  });
});
