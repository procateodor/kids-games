import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { paintGarland, paintWallpaper, signPath, type Sign } from './rooms';
import { SceneryRenderer, StillPicture, paintScenery, readSceneryPalette, type SceneSpec } from './scenery';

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

  it('stands a thing beside the table a game says it has, whole; a game that says nothing has the place as it was', () => {
    const pal = readSceneryPalette(document.body);
    const spec: SceneSpec = { seed: 3, season: 'summer', hour: 'day', props: [{ what: 'house', side: 1, at: 2, tall: 1 }] };
    const drawn = (left: number | null): number => {
      const r = new SceneryRenderer(document.createElement('canvas'), pal, spec);
      if (left !== null) r.takenAt = (w, h, bleed) => { expect([w, h, bleed.top]).toEqual([1280, 800, 90]); return (l, _t, rt) => rt > left && l < w - left; };
      r.resize(1280, 710, 1, { top: 90, right: 0, bottom: 0, left: 0 });
      r.draw();
      return all.at(-1)!.calls.filter((c) => c === 'translate').length;
    };
    expect(drawn(null)).toBe(1);
    expect(drawn(200)).toBe(1);
    expect(drawn(20)).toBe(0);
  });

  it('keeps what is only for a wide screen off a phone', () => {
    const pal = readSceneryPalette(document.body);
    const on = (w: number, h: number) => { const { ctx, calls } = recorder(); paintScenery(ctx, w, h, HILLS, pal); return calls.filter((c) => c === 'translate').length; };
    expect(on(390, 844)).toBe(1);
    expect(on(1280, 800)).toBe(2);
  });

  it('moves what would stand on the play to free ground, and leaves it out where there is none', () => {
    const pal = readSceneryPalette(document.body);
    const at = (taken: (l: number, t: number, r: number, b: number) => boolean) => {
      const spots: number[][] = [];
      const { ctx } = recorder();
      ctx.translate = (x: number, y: number) => { spots.push([x, y]); };
      paintScenery(ctx, 820, 1180, { seed: 3, season: 'summer', hour: 'day', props: [{ what: 'house', side: 1, at: 0.7, tall: 1, back: true }, { what: 'bush', side: -1, at: 0.6, tall: 0.5 }] }, pal, { horizon: 500, taken });
      return spots;
    };
    // a board over the horizon from side to side: both stand under it, apart
    const under = at((_l, t, _r, b) => b > 300 && t < 800);
    expect(under).toHaveLength(2);
    for (const [, y] of under) expect(y).toBeGreaterThan(800);
    expect(Math.abs(under[0]![0]! - under[1]![0]!)).toBeGreaterThan(80);
    expect(at(() => true)).toHaveLength(0);
  });

  it('paints a room once for its key and its size, and copies it into every frame', () => {
    const screen = recorder();
    const still = new StillPicture();
    let painted = 0;
    const frame = (key: string, w = 390) => still.draw(screen.ctx, key, w, 844, 2, 0, -60, () => { painted++; });
    for (let i = 0; i < 60; i++) frame('wood:1');
    expect(painted).toBe(1);
    expect(screen.calls.filter((c) => c === 'drawImage')).toHaveLength(60);
    frame('wood:2');
    frame('wood:2', 400);
    still.forget();
    frame('wood:2', 400);
    expect(painted).toBe(4);
    expect(still.paints).toBe(4);
  });

  it('draws every sign with sound numbers, near its place, on a wall and on a string', () => {
    const signs: Sign[] = ['sprig', 'leaf', 'flake', 'drop', 'daisy', 'moon', 'cloud', 'clover', 'shell', 'tulip', 'mushroom'];
    const far: number[] = [];
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (own, key: string) => own[key] ?? ((...a: unknown[]) => {
        for (const n of a) if (typeof n === 'number' && !Number.isFinite(n)) throw new Error(`${key}(${a.join(', ')})`);
        if (key === 'moveTo' || key === 'lineTo') far.push(Math.hypot((a[0] as number) - 50, (a[1] as number) - 50));
      }),
      set: (own, key: string, value) => { own[key] = value; return true; },
    }) as unknown as CanvasRenderingContext2D;
    const pal = readSceneryPalette(document.body);
    for (const sign of signs) {
      far.length = 0;
      signPath(ctx, sign, 50, 50, 10);
      expect(far.length, sign).toBeGreaterThan(0);
      expect(Math.max(...far), sign).toBeLessThan(14);
      const room = { sign, wash: 'pink', view: LAKE } as const;
      paintWallpaper(ctx, room, pal, 0, 0, 390, 500, 44);
      paintGarland(ctx, room, pal, 0, 390, 30, 12);
    }
  });
});
