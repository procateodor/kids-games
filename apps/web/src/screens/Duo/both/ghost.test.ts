import { describe, expect, it, vi } from 'vitest';
import { FACE, Shade } from './ghost';

const ink = { face: '#00f', edge: '#008', dark: false };
/** How strong it is drawn, `ms` after it was asked for (frames 50 ms apart). */
function strength(shade: Shade, ms: number, shown = true, from = 1000): number {
  for (let t = 0; t <= ms; t += 50) shade.frame(shown, from + t);
  const ctx = { save() {}, restore() {}, fill() { this.seen = this.globalAlpha; }, stroke() {}, globalAlpha: 1, seen: 0 };
  shade.shape(ctx as unknown as CanvasRenderingContext2D);
  return ctx.seen / FACE.light;
}

describe('the other child’s figure', () => {
  it('comes softly, is paler while nothing can hit it, and goes softly', () => {
    const shade = new Shade(ink, () => false);
    shade.tell((n) => n.push(1), true);
    shade.frame(true, 1000);
    expect(strength(shade, 150)).toBeLessThan(0.9);
    expect(strength(shade, 600, true, 1200)).toBe(1);
    shade.tell((n) => n.push(1), false, true);
    expect(strength(shade, 600, true, 2000)).toBeLessThan(0.5);
    expect(shade.frame(false, 2700)).not.toBeNull();
    for (let t = 2750; t < 3300; t += 50) shade.frame(false, t);
    expect(shade.frame(false, 3350)).toBeNull();
  });
  it('is stronger on a dark ground, and never as strong as what matters', () => {
    expect(FACE.dark).toBeGreaterThan(FACE.light);
    expect(FACE.dark).toBeLessThanOrEqual(0.36);
  });
  it('with motion off is there at once', () => {
    const shade = new Shade(ink, () => true);
    shade.tell((n) => n.push(1), true);
    expect(strength(shade, 0)).toBe(1);
  });
  it('paints each look of a figure once', () => {
    const real = document.createElement.bind(document);
    const pad = new Proxy({}, { get: (_, k) => (k === 'canvas' ? {} : () => {}), set: () => true });
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => (tag === 'canvas' ? ({ getContext: () => pad } as unknown as HTMLCanvasElement) : real(tag)));
    const ctx = { getTransform: () => ({ a: 1 }), save() {}, restore() {}, drawImage: vi.fn() };
    const shade = new Shade(ink, () => true);
    const paint = vi.fn();
    for (let i = 0; i < 40; i++) shade.figure(ctx as unknown as CanvasRenderingContext2D, i, 0, 30, `tup ${i % 4}`, paint);
    expect([paint.mock.calls.length, ctx.drawImage.mock.calls.length]).toEqual([4, 40]);
    vi.restoreAllMocks();
  });
});
