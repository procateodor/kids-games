import { describe, expect, it } from 'vitest';
import { configFromLevel } from '../engine/config';
import { levelById } from '../engine/levels';
import { readPalette } from './palette';
import { SnakeRenderer } from './renderer';

/** A canvas whose 2D context does nothing (jsdom has none): enough to size the board and read its layout. */
function fakeCanvas(): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  const ctx = new Proxy({}, { get: () => () => undefined, set: () => true });
  cv.getContext = (() => ctx) as unknown as HTMLCanvasElement['getContext'];
  return cv;
}

describe('the board drawn full screen (D-177)', () => {
  it.each([[390, 640], [668, 330], [1104, 680], [2560, 1320]] as const)('a box of %d × %d is laid out as it was; only the canvas grows to the screen', (w, h) => {
    const cfg = configFromLevel(levelById('u1-1')!, 1);
    const bleed = { top: 120, right: 30, bottom: 84, left: 30 };
    const plain = new SnakeRenderer(fakeCanvas(), readPalette(document.body));
    plain.setConfig(cfg);
    plain.resize(w, h, 1);
    const full = new SnakeRenderer(fakeCanvas(), readPalette(document.body));
    full.setConfig(cfg);
    full.resize(w, h, 1, bleed);
    expect([full.cell, full.ox, full.oy]).toEqual([plain.cell, plain.ox, plain.oy]);
    // (the fake canvas keeps the sizes it is given)
    const store = (r: SnakeRenderer) => (r as unknown as { canvas: HTMLCanvasElement }).canvas;
    expect([store(plain).width, store(plain).height]).toEqual([w, h]);
    expect([store(full).width, store(full).height]).toEqual([w + 60, h + 204]);
  });

  it('caps the whole screen at about four million pixels, not the box alone', () => {
    const r = new SnakeRenderer(fakeCanvas(), readPalette(document.body));
    r.resize(2400, 1300, 2, { top: 120, right: 80, bottom: 20, left: 80 });
    const cv = (r as unknown as { canvas: HTMLCanvasElement }).canvas;
    expect(cv.width * cv.height).toBeLessThanOrEqual(4_210_000);
    expect(cv.width / cv.height).toBeCloseTo(2560 / 1440, 2);
  });
});
