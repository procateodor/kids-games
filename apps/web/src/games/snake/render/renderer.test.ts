import { afterEach, describe, expect, it, vi } from 'vitest';
import { configFromLevel, configForEndless } from '../engine/config';
import { createGame } from '../engine/game';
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

/** A 2D context that writes down every call it is given, with its arguments. */
function recorder(log: Array<[string, unknown[]]>): CanvasRenderingContext2D {
  return new Proxy({}, { get: (_, name) => (...args: unknown[]) => { log.push([String(name), args]); }, set: () => true }) as unknown as CanvasRenderingContext2D;
}

describe('the field is part of the meadow, not a card on it (D-178)', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  /** What the picture's still layer is drawn with, for `cfg` in a 390 × 640 box with a full-screen bleed. */
  function layerCalls(cfg: ReturnType<typeof configFromLevel>) {
    const log: Array<[string, unknown[]]> = [];
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => recorder(log)) as never);
    const r = new SnakeRenderer(fakeCanvas(), readPalette(document.body));
    r.setConfig(cfg);
    r.resize(390, 640, 1, { top: 120, right: 0, bottom: 84, left: 0 });
    // (with nothing on the field: the things to eat are stickers drawn on canvases of their own, with strokes of their
    // own that round their corners, D-179, and every canvas writes to this one log)
    const st = createGame(cfg);
    st.items.length = 0;
    r.draw(st, [], 1, 1000);
    return { r, log, W: cfg.w * r.cell, H: cfg.h * r.cell };
  }

  it('draws the lawn square to the cells, with no rounded slab, drop or outline round it', () => {
    const { r, log, W, H } = layerCalls(configFromLevel(levelById('u1-1')!, 1));
    // no rounded rectangle at the field's corner (the card and its drop were), and no line drawn round it
    expect(log.filter(([n, a]) => n === 'roundRect' && a[0] === r.ox)).toEqual([]);
    expect(log.some(([n]) => n === 'stroke')).toBe(false);
    // the lawn is the field's own rectangle
    expect(log).toContainEqual(['rect', [r.ox, r.oy, W, H]]);
  });

  it('a walled edge has a hedge round it; an edge the snake goes through has stepping marks and no hedge', () => {
    const walled = layerCalls(configFromLevel(levelById('u1-1')!, 1));
    expect(walled.log.some(([n, a]) => n === 'clip' && a[0] === 'evenodd')).toBe(true);
    vi.restoreAllMocks();
    const wraps = layerCalls(configForEndless('calm', 1));
    expect(wraps.log.some(([n, a]) => n === 'clip' && a[0] === 'evenodd')).toBe(false);
  });
});
