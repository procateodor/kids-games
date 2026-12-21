import { describe, expect, it } from 'vitest';
import { layoutFor } from './layout';
import { readPalette } from './palette';
import { BlocksRenderer } from './renderer';

/** A canvas whose 2D context does nothing (jsdom has none): enough to size the board and read its layout. */
function fakeCanvas(): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  const ctx = new Proxy({}, { get: () => () => undefined, set: () => true });
  cv.getContext = (() => ctx) as unknown as HTMLCanvasElement['getContext'];
  return cv;
}

describe('the garden drawn full screen (D-177)', () => {
  it.each([[390, 640], [668, 330], [1104, 680], [2560, 1320]] as const)('a box of %d × %d is laid out as it was; only the canvas grows to the screen', (w, h) => {
    const r = new BlocksRenderer(fakeCanvas(), readPalette(document.body));
    r.resize(w, h, 1, { top: 120, right: 30, bottom: 84, left: 30 });
    // the plot, the tray and every place a touch is read by: the box's alone
    expect(r.layout).toEqual(layoutFor(w, h));
    const cv = (r as unknown as { canvas: HTMLCanvasElement }).canvas;
    expect([cv.width, cv.height]).toEqual([w + 60, h + 204]);
  });

  it('caps the whole screen at about four million pixels, not the box alone', () => {
    const r = new BlocksRenderer(fakeCanvas(), readPalette(document.body));
    r.resize(2400, 1300, 2, { top: 120, right: 80, bottom: 20, left: 80 });
    const cv = (r as unknown as { canvas: HTMLCanvasElement }).canvas;
    expect(cv.width * cv.height).toBeLessThanOrEqual(4_210_000);
  });
});
