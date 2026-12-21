import { describe, expect, it, vi } from 'vitest';
import {
  COLLECTIBLE_KINDS, COLLECTIBLE_VARIANTS, CollectEffects, CollectibleSprites, POP_MS, POP_STILL_MS, bob, collectiblePalette,
  drawCollectible, drawGlints, drawRays, drawRingHalf, flap, sway, twinkle, type CanvasFactory,
} from './collectibles';
import { readThemePalette } from './palette';
import { drawPowerToken, type TokenSign } from './token';

/** A 2D context that records the calls made on it and does nothing (jsdom has no canvas). */
function fakeContext() {
  const calls: string[] = [];
  const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
    get: (t, k) => (k in t ? t[k as string] : (...args: unknown[]) => { calls.push(String(k)); void args; }),
    set: (t, k, v) => { t[k as string] = v; return true; },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls };
}

/** Canvases made by the sprite cache, each with a fake context. */
function fakeFactory() {
  const made: { w: number; h: number; calls: string[] }[] = [];
  const factory: CanvasFactory = (w, h) => {
    const { ctx, calls } = fakeContext();
    made.push({ w, h, calls });
    return { width: w, height: h, getContext: () => ctx } as unknown as HTMLCanvasElement;
  };
  return { factory, made };
}

/** The theme's palette (jsdom has no tokens, so the kit's fallbacks); at night, the dark card a night board has. */
const pal = (dark = false) => {
  const t = readThemePalette(document.body);
  return collectiblePalette(dark ? { ...t, dark: true, card: [19, 31, 36] } : t, 'sans-serif');
};

describe('the collectibles kit (D-179)', () => {
  it('draws every kind in every variant, at small and large sizes, without throwing', () => {
    const p = pal();
    for (const kind of COLLECTIBLE_KINDS) {
      for (const variant of COLLECTIBLE_VARIANTS) {
        for (const r of [4, 8, 22, 60]) {
          const { ctx, calls } = fakeContext();
          expect(() => drawCollectible(ctx, kind, variant, r, p, kind === 'gem' ? 3 : 0)).not.toThrow();
          // a sticker: something is filled for the border, the lip and the face
          expect(calls.filter((c) => c === 'fill').length).toBeGreaterThanOrEqual(3);
        }
      }
    }
  });

  it('gives a gem its number and a poison item its frown', () => {
    const p = pal();
    const gem = fakeContext();
    drawCollectible(gem.ctx, 'gem', 'plain', 20, p, 4);
    expect(gem.calls).toContain('fillText');
    const plain = fakeContext();
    drawCollectible(plain.ctx, 'apple', 'plain', 20, p);
    const poison = fakeContext();
    drawCollectible(poison.ctx, 'apple', 'poison', 20, p);
    expect(poison.calls.filter((c) => c === 'arc').length).toBeGreaterThan(plain.calls.filter((c) => c === 'arc').length);
  });

  it('builds a palette by day and at night: the items keep their colours, no white border, and the glow grows', () => {
    const day = pal(false);
    const night = pal(true);
    expect(night.apple).toEqual(day.apple);
    expect(night.golden).toEqual(day.golden);
    // the owner did not like a white border round the collectibles (D-179)
    expect(day.border).toBeNull();
    expect(night.border).toBeNull();
    expect(night.glowAlpha).toBeGreaterThan(day.glowAlpha);
  });

  it('draws each item once per size and reuses its sprite after that', () => {
    const { factory, made } = fakeFactory();
    const sprites = new CollectibleSprites(pal(), 2, factory);
    const { ctx, calls } = fakeContext();
    for (let f = 0; f < 50; f++) {
      sprites.draw(ctx, 'carrot', 'plain', 10, 10, 12);
      sprites.draw(ctx, 'carrot', 'golden', 30, 10, 14);
      sprites.draw(ctx, 'gem', 'plain', 50, 10, 12, 2);
      sprites.draw(ctx, 'gem', 'plain', 70, 10, 12, 3);
    }
    expect(made.length).toBe(4);
    expect(sprites.drawn).toBe(4);
    expect(calls.filter((c) => c === 'drawImage').length).toBe(200);
    // a sprite is drawn at the pixel ratio, large enough for the item and its border
    expect(made[0]!.w).toBeGreaterThanOrEqual(Math.ceil(12 * 2 * 2 * 1.4));
    // a size within a quarter of a pixel is the same sprite
    sprites.draw(ctx, 'carrot', 'plain', 0, 0, 12.05);
    expect(made.length).toBe(4);
  });

  it('starts again on a new palette or pixel ratio, and keeps its size bounded', () => {
    const { factory, made } = fakeFactory();
    const sprites = new CollectibleSprites(pal(), 1, factory);
    const { ctx } = fakeContext();
    sprites.draw(ctx, 'apple', 'plain', 0, 0, 10);
    sprites.setScale(1);
    expect(sprites.size).toBe(1);
    sprites.setScale(2);
    expect(sprites.size).toBe(0);
    sprites.draw(ctx, 'apple', 'plain', 0, 0, 10);
    sprites.setPalette(pal(true));
    expect(sprites.size).toBe(0);
    for (let r = 4; r < 80; r += 0.25) sprites.draw(ctx, 'drop', 'plain', 0, 0, r);
    expect(sprites.size).toBeLessThanOrEqual(160);
    expect(made.length).toBeGreaterThan(160);
  });

  it('draws each power token once per colour, sign and size, and copies it after that (D-179)', () => {
    const { factory, made } = fakeFactory();
    const sprites = new CollectibleSprites(pal(), 2, factory);
    const { ctx, calls } = fakeContext();
    for (let f = 0; f < 30; f++) {
      sprites.drawToken(ctx, 0, 0, 14, 'shield', 'rgb(28 176 246)', '#ffffff');
      sprites.drawToken(ctx, 0, 0, 14, 'double', 'rgb(205 121 0)', '#ffffff');
    }
    expect(made.length).toBe(2);
    expect(calls.filter((c) => c === 'drawImage').length).toBe(60);
    // the token's own drawing went to its sprite, not to the board
    expect(made[0]!.calls).toContain('arc');
    // another sign colour starts the tokens again
    sprites.drawToken(ctx, 0, 0, 14, 'shield', 'rgb(28 176 246)', '#eeeeee');
    expect(made.length).toBe(3);
  });

  it('copies a finished offscreen sprite as an image bitmap', () => {
    const bitmap = { bitmap: true };
    const factory: CanvasFactory = (w, h) => {
      const { ctx } = fakeContext();
      return { width: w, height: h, getContext: () => ctx, transferToImageBitmap: () => bitmap } as unknown as OffscreenCanvas;
    };
    const sprites = new CollectibleSprites(pal(), 1, factory);
    const drawn: unknown[] = [];
    const ctx = { drawImage: (src: unknown) => { drawn.push(src); } } as unknown as CanvasRenderingContext2D;
    sprites.draw(ctx, 'acorn', 'plain', 0, 0, 10);
    sprites.draw(ctx, 'acorn', 'plain', 0, 0, 10);
    expect(drawn).toEqual([bitmap, bitmap]);
  });

  it('draws a firefly with its glow, its wings and its body', () => {
    const { factory } = fakeFactory();
    const sprites = new CollectibleSprites(pal(), 1, factory);
    const { ctx, calls } = fakeContext();
    sprites.drawFirefly(ctx, 'plain', 0, 0, 10, 0.5, 1);
    expect(calls.filter((c) => c === 'drawImage').length).toBe(2);
    expect(calls).toContain('arc');
  });

  it('holds still under reduced motion', () => {
    for (const now of [0, 123, 4567, 99999]) {
      for (const id of [0, 1, 7]) {
        expect(bob(now, id, true)).toBe(0);
        expect(sway(now, id, true)).toBe(0);
        expect(twinkle(now, id, true)).toBe(1);
        expect(flap(now, id, true)).toBe(1);
      }
    }
    // and moves otherwise, gently
    const bobs = [0, 200, 400, 800].map((t) => bob(t, 3, false));
    expect(new Set(bobs).size).toBeGreaterThan(1);
    for (let t = 0; t < 5000; t += 37) {
      expect(Math.abs(bob(t, 2, false))).toBeLessThanOrEqual(1);
      expect(Math.abs(sway(t, 2, false))).toBeLessThanOrEqual(0.09 + 1e-9);
      expect(twinkle(t, 2, false)).toBeGreaterThanOrEqual(0);
      expect(twinkle(t, 2, false)).toBeLessThanOrEqual(1);
    }
  });

  it('draws the same glints and rays at any time under reduced motion', () => {
    const record = (now: number) => {
      const log: unknown[] = [];
      const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
        get: (t, k) => (k in t ? t[k as string] : (...args: unknown[]) => { log.push([k, ...args]); }),
        set: (t, k, v) => { t[k as string] = v; return true; },
      }) as unknown as CanvasRenderingContext2D;
      drawRays(ctx, 0, 0, 10, now, true, '#fc0');
      drawGlints(ctx, 0, 0, 10, now, 5, true, '#fff');
      return log;
    };
    expect(record(0)).toEqual(record(5000));
  });

  it('draws a ring half', () => {
    const { ctx, calls } = fakeContext();
    const p = pal();
    drawRingHalf(ctx, 0, 0, 10, 30, true, p.carrot, 5);
    drawRingHalf(ctx, 0, 0, 10, 30, false, p.carrot, 5);
    expect(calls.filter((c) => c === 'stroke').length).toBe(6);
  });
});

describe('the pop when an item is gathered (D-179)', () => {
  it('runs for about a third of a second, then frees its slot', () => {
    const { factory } = fakeFactory();
    const fx = new CollectEffects(new CollectibleSprites(pal(), 1, factory), 4);
    const { ctx, calls } = fakeContext();
    fx.spawn(10, 10, 12, 'carrot', 'golden', 1000, false);
    expect(fx.active).toBe(1);
    fx.draw(ctx, 1000 + POP_MS / 2);
    expect(calls).toContain('drawImage');
    // its sparks, in one path for each of their two colours
    expect(calls.filter((c) => c === 'fill').length).toBe(2);
    expect(calls).toContain('stroke');
    fx.draw(ctx, 1000 + POP_MS + 1);
    expect(fx.active).toBe(0);
    // with none running, a frame draws nothing at all
    const idle = fakeContext();
    fx.draw(idle.ctx, 5000);
    expect(idle.calls).toEqual([]);
    expect(POP_MS).toBeGreaterThanOrEqual(300);
    expect(POP_MS).toBeLessThanOrEqual(400);
  });

  it('only fades under reduced motion: no sparks, no ring, no swell', () => {
    const { factory } = fakeFactory();
    const fx = new CollectEffects(new CollectibleSprites(pal(), 1, factory), 4);
    const { ctx, calls } = fakeContext();
    fx.spawn(10, 10, 12, 'apple', 'plain', 0, true);
    fx.draw(ctx, POP_STILL_MS / 2);
    expect(calls).toEqual(['drawImage']);
    expect((ctx as unknown as { globalAlpha: number }).globalAlpha).toBe(1);
    fx.draw(ctx, POP_STILL_MS + 1);
    expect(fx.active).toBe(0);
  });

  it('takes the oldest slot when every slot is busy, and draws no new sprite for its swell', () => {
    const { factory, made } = fakeFactory();
    const sprites = new CollectibleSprites(pal(), 1, factory);
    const fx = new CollectEffects(sprites, 3);
    const { ctx } = fakeContext();
    for (let i = 0; i < 5; i++) fx.spawn(i, 0, 10, 'berry', 'plain', i * 10, false);
    expect(fx.active).toBe(3);
    for (let t = 40; t < 40 + POP_MS; t += 8) fx.draw(ctx, t);
    expect(made.length).toBe(1);
    fx.clear();
    expect(fx.active).toBe(0);
  });
});

describe('the power token in the sticker recipe (D-179)', () => {
  it.each(['shield', 'magnet', 'slow', 'double', 'ghost', 'shrink'] as TokenSign[])('draws %s with a lip and a face (no white border) and its sign twice', (sign) => {
    const { ctx, calls } = fakeContext();
    expect(() => drawPowerToken(ctx, 14, sign, 'rgb(28 176 246)', '#ffffff', 'sans-serif')).not.toThrow();
    // the lip and the face are the first two fills; nothing is filled round them before (the border was, D-179)
    expect(calls.filter((c) => c === 'fill').length).toBeGreaterThanOrEqual(2);
  });

  it('works its tones out once per colour', () => {
    const { ctx } = fakeContext();
    const spy = vi.spyOn(Map.prototype, 'set');
    drawPowerToken(ctx, 14, 'shield', '#123456', '#fff', 'sans-serif');
    const first = spy.mock.calls.length;
    for (let i = 0; i < 20; i++) drawPowerToken(ctx, 14, 'shield', '#123456', '#fff', 'sans-serif');
    expect(spy.mock.calls.length).toBe(first);
    spy.mockRestore();
  });
});
