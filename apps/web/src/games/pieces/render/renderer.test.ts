import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Bleed } from '../../kit/run';
import { LOOKS, type LookId } from '../looks';
import { readPalette } from './palette';
import { PiecesRenderer } from './renderer';

/** A canvas whose 2D context does nothing but note its calls, and any number handed to it that is not one. */
function fakeCanvas() {
  const calls: Array<[string, unknown[]]> = [];
  const bad: string[] = [];
  const fills: string[] = [];
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get: (t, k) => (k in t ? t[k] : (...a: unknown[]) => {
      calls.push([String(k), a]);
      if (a.some((v) => typeof v === 'number' && !Number.isFinite(v))) bad.push(`${String(k)}(${a.join(', ')})`);
    }),
    set: (t, k, v) => {
      if (typeof v === 'number' && !Number.isFinite(v)) bad.push(`${String(k)} = ${v}`);
      if (k === 'fillStyle') fills.push(String(v));
      t[k] = v;
      return true;
    },
  });
  const canvas = { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement;
  return { canvas, calls, bad, fills };
}
const BLEED: Bleed = { top: 92, right: 0, bottom: 0, left: 0 };
const make = () => { const f = fakeCanvas(); return { r: new PiecesRenderer(f.canvas, readPalette(document.body)), ...f }; };

/** The boxes the game is played in: a phone upright and sideways, small phones, a tablet, a desktop. */
const BOXES = [[390, 700], [844, 300], [320, 470], [568, 230], [667, 290], [768, 900], [1280, 700]] as const;

describe('Bits and Pieces’ backdrop', () => {
  // jsdom has no Path2D; what stands on the land is drawn with it
  beforeAll(() => { vi.stubGlobal('Path2D', class {}); });
  afterAll(() => { vi.unstubAllGlobals(); });

  it('needs a 2D canvas, and says so where there is none', () => {
    const canvas = { getContext: () => null } as unknown as HTMLCanvasElement;
    expect(() => new PiecesRenderer(canvas, readPalette(document.body))).toThrow(/2D canvas/);
  });

  it('is painted with whole numbers only, at every size, on every table', () => {
    for (const [w, h] of BOXES) {
      for (const look of LOOKS) {
        const { r, calls, bad, canvas } = make();
        r.setLook(look.id as LookId);
        r.resize(w, h, 2, BLEED);
        r.draw();
        expect(bad, `${look.id} ${w}×${h}`).toEqual([]);
        expect(calls.length, `${look.id} ${w}×${h}`).toBeGreaterThan(10);
        // the store covers the box and what bleeds past it, at the device's pixels
        expect(canvas.width).toBe(Math.round(w * 2));
        expect(canvas.height).toBe(Math.round((h + BLEED.top) * 2));
      }
    }
  });

  it('stands nothing behind the board on a tablet or a laptop: a house shows whole beside it, or not at all', () => {
    let stood = 0;
    for (const [w, h] of [[820, 1000], [1024, 660], [1180, 720], [1366, 670], [1536, 760], [1920, 980]] as const) {
      for (let unit = 1; unit <= 8; unit++) {
        const { r, calls } = make();
        r.setUnit(unit);
        r.resize(w, h, 1, BLEED);
        r.draw();
        const side = (w - Math.min(1024, w - 16)) / 2;
        // (each thing on the land is drawn about its foot)
        for (const [, [x]] of calls.filter(([what]) => what === 'translate') as Array<[string, number[]]>) {
          stood++;
          expect(x! < side || x! > w - side, `unit ${unit} ${w}: ${x}`).toBe(true);
        }
      }
    }
    expect(stood).toBeGreaterThan(20);
  });

  it('is painted once for a size, a theme and a look, not once a frame: nothing runs behind a panel', () => {
    const { r } = make();
    r.resize(390, 700, 2, BLEED);
    for (let i = 0; i < 120; i++) r.draw();
    expect(r.paints).toBe(1);
    // the same look, the same size: nothing to do
    r.setLook('paper');
    r.resize(390, 700, 2, BLEED);
    r.draw();
    expect(r.paints).toBe(1);
    r.setLook('sea');
    r.draw(); r.draw();
    expect(r.paints).toBe(2);
    r.resize(844, 300, 2, BLEED);
    r.draw(); r.draw();
    expect(r.paints).toBe(3);
    r.setPalette(readPalette(document.body));
    r.draw(); r.draw();
    expect(r.paints).toBe(4);
    // reduced motion changes nothing: the backdrop never moves
    r.reducedMotion = true;
    r.draw();
    expect(r.paints).toBe(4);
  });

  it('paints another chapter\'s land when the chapter changes, once', () => {
    const { r } = make();
    r.resize(390, 700, 2, BLEED);
    r.draw();
    r.setUnit(1);
    r.draw();
    expect(r.paints).toBe(1);
    r.setUnit(4);
    r.draw(); r.draw();
    expect(r.paints).toBe(2);
  });

  it('gives each of the four tables a ground of its own', () => {
    const pal = readPalette(document.body);
    expect(LOOKS.map((l) => l.id)).toEqual(['paper', 'meadow', 'sea', 'night']);
    for (const look of LOOKS) {
      const g = pal.looks[look.id as LookId];
      expect(g.ground && g.mark && g.more, look.id).toBeTruthy();
      const { r, fills } = make();
      r.setLook(look.id as LookId);
      r.resize(390, 700, 1);
      r.draw();
      expect(fills[0], look.id).toBe(g.ground);
      expect(fills, look.id).toContain(g.mark);
      expect(fills, look.id).toContain(g.more);
    }
    expect(new Set(LOOKS.map((l) => pal.looks[l.id as LookId].ground)).size).toBe(4);
  });

  it('caps a very large screen\'s store and a very dense one\'s, and survives a box of nothing', () => {
    const { r, canvas, bad } = make();
    r.resize(3840, 2160, 3);
    expect(canvas.width * canvas.height).toBeLessThanOrEqual(4_300_000);
    r.draw();
    r.resize(0, 0, 1);
    r.draw();
    expect(canvas.width).toBeGreaterThanOrEqual(1);
    expect(bad).toEqual([]);
  });

  it('opens its tables with stars: the first is open from the start', () => {
    expect(LOOKS.map((l) => l.stars)).toEqual([0, 24, 72, 132]);
    for (const l of LOOKS) expect(l.name.ro && l.name.en, l.id).toBeTruthy();
  });
});
