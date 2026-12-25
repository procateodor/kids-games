import { beforeAll, describe, expect, it, vi } from 'vitest';
import { configForEndless, configFromLevel } from '../engine/config';
import { createGame, setPedal, tick } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import { readPalette } from './palette';
import { HillsRenderer } from './renderer';

/** A path of its own, which jsdom has none of. */
class Shape {}
beforeAll(() => { vi.stubGlobal('Path2D', Shape); });

/** A canvas whose 2D context does nothing but note its fills (jsdom has none): enough to size the land and read its layout. */
function fakeCanvas(fills: number[][] = []): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  const ctx = new Proxy({}, {
    get: (_, key) => (key === 'fillRect' ? (...a: number[]) => { fills.push(a); } : () => undefined),
    set: () => true,
  });
  cv.getContext = (() => ctx) as unknown as HTMLCanvasElement['getContext'];
  return cv;
}

/** What the play is laid out by, and where the camera stands after a frame. */
const layoutOf = (r: HillsRenderer) => {
  const p = r as unknown as { cell: number; at: number; cam: number; camY: number };
  return [p.cell, p.at, p.cam, p.camY];
};

describe('the hills drawn full screen (D-177)', () => {
  it.each([[320, 448], [390, 724], [844, 330], [568, 260], [1280, 680], [2560, 1320]] as const)('a box of %d × %d is laid out and followed as it was; only the canvas grows to the screen', (w, h) => {
    const cfg = configFromLevel(levelById('u1-1')!, 1);
    const s = createGame(cfg);
    // a little way along the land, so the camera has somewhere to go
    for (let i = 0; i < 120; i++) { setPedal(s, 1); tick(s); }
    const bleed = { top: 120, right: 30, bottom: 84, left: 30 };
    const plain = new HillsRenderer(fakeCanvas(), readPalette(document.body));
    plain.setConfig(cfg);
    plain.resize(w, h, 1);
    const full = new HillsRenderer(fakeCanvas(), readPalette(document.body));
    full.setConfig(cfg);
    full.resize(w, h, 1, bleed);
    expect(layoutOf(full)).toEqual(layoutOf(plain));
    plain.draw(s, 1, 1000);
    full.draw(s, 1, 1000);
    expect(layoutOf(full)).toEqual(layoutOf(plain));
    // (the fake canvas keeps the sizes it is given)
    const store = (r: HillsRenderer) => (r as unknown as { canvas: HTMLCanvasElement }).canvas;
    expect([store(plain).width, store(plain).height]).toEqual([w, h]);
    expect([store(full).width, store(full).height]).toEqual([w + 60, h + 204]);
  });

  it('paints the sky to the screen\'s edges, in the box\'s own coordinates', () => {
    const cfg = configFromLevel(levelById('u1-1')!, 1);
    const fills: number[][] = [];
    const r = new HillsRenderer(fakeCanvas(fills), readPalette(document.body));
    r.setConfig(cfg);
    r.resize(844, 330, 1, { top: 60, right: 0, bottom: 0, left: 0 });
    r.draw(createGame(cfg), 1, 1000);
    // (`+ 0`: the left edge is −0 where nothing bleeds to the left)
    expect(fills[0]!.map((n) => n + 0)).toEqual([0, -60, 844, 390]);
  });

  it('caps the whole screen at about four million pixels, not the box alone', () => {
    const r = new HillsRenderer(fakeCanvas(), readPalette(document.body));
    r.resize(2400, 1300, 2, { top: 120, right: 80, bottom: 20, left: 80 });
    const cv = (r as unknown as { canvas: HTMLCanvasElement }).canvas;
    expect(cv.width * cv.height).toBeLessThanOrEqual(4_210_000);
    expect(cv.width / cv.height).toBeCloseTo(2560 / 1440, 2);
  });
});

describe('the friend who waits where the last endless run ended', () => {
  it('is passed once; a very short run leaves him where he was, and a level has nobody', () => {
    const r = new HillsRenderer(fakeCanvas(), readPalette(document.body));
    const classic = configForEndless('classic', 1);
    r.setConfig(classic);
    expect(r.meets(500, 10)).toBe(false);
    r.ended(300);
    r.setConfig(classic);
    expect([299, 300, 301].map((at) => r.meets(at, 20))).toEqual([false, true, false]);
    r.ended(12);
    r.setConfig(classic);
    expect(r.meets(299, 30)).toBe(false);
    expect(r.meets(310, 30)).toBe(true);
    // each pace has its own, and a level none
    r.setConfig(configForEndless('calm', 1));
    expect(r.meets(9999, 40)).toBe(false);
    r.setConfig(configFromLevel(LEVELS[0]!, 1));
    r.ended(300);
    r.setConfig(configFromLevel(LEVELS[0]!, 1));
    expect(r.meets(9999, 50)).toBe(false);
  });
});

describe('the sign to let a pedal go (D-233)', () => {
  it('comes over the car while the pedal held lifts its nose, before it is up on its tail; not on level land, and it goes when the pedal is let go', () => {
    let hands = 0;
    const cv = document.createElement('canvas');
    cv.getContext = (() => new Proxy({}, { get: (_, k) => (k === 'fill' ? (p: unknown) => { if (p instanceof Shape) hands++; } : () => undefined), set: () => true })) as unknown as HTMLCanvasElement['getContext'];
    const r = new HillsRenderer(cv, readPalette(document.body));
    const cfg = configFromLevel(levelById('u1-1')!, 1);
    r.setConfig(cfg);
    r.resize(390, 724, 1);
    const s = createGame(cfg);
    let now = 1000;
    const shown = () => { hands = 0; now += 16; r.draw(s, 1, now); return hands > 0; };
    setPedal(s, 1);
    tick(s);
    expect(shown()).toBe(false);
    s.a = -0.8;
    expect(s.reared).toBe(false);
    expect(shown()).toBe(true);
    setPedal(s, 0);
    now += 400;
    expect(shown()).toBe(false);
  });
});
