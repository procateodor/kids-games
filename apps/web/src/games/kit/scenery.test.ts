import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SceneryRenderer, paintScenery, readSceneryPalette, type SceneSpec } from './scenery';

/** A context that only counts what is asked of it (jsdom draws nothing), and the pictures copied into it. */
function recorder() {
  const calls: string[] = [];
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (own, key: string) => own[key] ?? (() => { calls.push(key); }),
    set: (own, key: string, value) => { own[key] = value; return true; },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls };
}

const LAKE: SceneSpec = { seed: 1, season: 'summer', hour: 'day', lake: true, props: [{ what: 'boat', side: 1, at: 0.8, tall: 1 }] };
const HILLS: SceneSpec = { seed: 2, season: 'winter', hour: 'dusk', mountains: true, props: [{ what: 'pine', side: -1, at: 0.4, tall: 1 }, { what: 'house', side: 1, at: 1.9, tall: 1, wide: true }] };

describe('a chapter\'s place', () => {
  const all: ReturnType<typeof recorder>[] = [];
  beforeEach(() => {
    all.length = 0;
    vi.stubGlobal('Path2D', class {});
    // one recorder for each canvas: the one on the screen and the one the place is painted to
    const own = new WeakMap<HTMLCanvasElement, ReturnType<typeof recorder>>();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function get(this: HTMLCanvasElement) {
      let r = own.get(this);
      if (!r) { r = recorder(); own.set(this, r); all.push(r); }
      return r.ctx as never;
    });
  });
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  it('is painted once off the screen and copied, again only when something changes', () => {
    const pal = readSceneryPalette(document.body);
    const r = new SceneryRenderer(document.createElement('canvas'), pal, LAKE);
    r.resize(390, 844, 2);
    for (let i = 0; i < 60; i++) r.draw();
    expect(r.paints).toBe(1);
    // the screen's canvas is given a finished picture, never a shape
    expect(all[0]!.calls).toEqual(['setTransform', 'drawImage']);
    r.setScene(LAKE);
    r.resize(390, 844, 2);
    r.draw();
    expect(r.paints).toBe(1);
    r.setScene(HILLS);
    r.draw(); r.draw();
    expect(r.paints).toBe(2);
    r.setPalette(pal);
    r.draw(); r.draw();
    r.resize(844, 390, 2);
    r.draw(); r.draw();
    expect(r.paints).toBe(4);
  });

  it('keeps what is only for a wide screen off a phone', () => {
    const pal = readSceneryPalette(document.body);
    const on = (w: number, h: number) => { const { ctx, calls } = recorder(); paintScenery(ctx, w, h, HILLS, pal); return calls.filter((c) => c === 'translate').length; };
    expect(on(390, 844)).toBe(1);
    expect(on(1280, 800)).toBe(2);
  });
});
