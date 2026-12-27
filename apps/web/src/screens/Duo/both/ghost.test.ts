import { describe, expect, it, vi } from 'vitest';
import { EDGE, FACE, Shade, WARM, WHITE_EDGE, dropPictures, dropWhenBack, inkOf } from './ghost';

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
  it('the orange one is stronger on a sunlit ground, where it is nearly the ground’s own colour, and only there', () => {
    const real = document.createElement.bind(document);
    let seen: number[] = [];
    const pad = new Proxy({} as Record<string | symbol, unknown>, { get: (_, k) => (k === 'canvas' ? {} : () => {}), set: (_, k, v) => { if (k === 'globalAlpha') seen.push(v as number); return true; } });
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => (tag === 'canvas' ? ({ getContext: () => pad } as unknown as HTMLCanvasElement) : real(tag)));
    const strengths = (more: object, look: string) => { seen = []; new Shade({ ...ink, ...more }, () => true).figure({ getTransform: () => ({ a: 1 }), save() {}, restore() {}, drawImage() {} } as unknown as CanvasRenderingContext2D, 0, 0, 30, look, () => {}); return seen; };
    expect(strengths({ warm: true }, 'a')).toEqual([WARM.face, WARM.edge]);
    expect(strengths({}, 'b')).toEqual([FACE.light, EDGE]);
    expect(strengths({ warm: true, dark: true }, 'c')).toEqual([FACE.dark, EDGE]);
    vi.restoreAllMocks();
    expect(WARM.face).toBeLessThan(0.45);
  });
  it('is of the child’s colour in every game that does not ask for a pale one, which is white with its line in that colour', () => {
    const real = document.createElement.bind(document);
    let seen: unknown[] = [];
    const pad = new Proxy({} as Record<string | symbol, unknown>, { get: (_, k) => (k === 'canvas' ? {} : () => {}), set: (_, k, v) => { if (k === 'globalAlpha' || k === 'fillStyle') seen.push(v); return true; } });
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => (tag === 'canvas' ? ({ getContext: () => pad } as unknown as HTMLCanvasElement) : real(tag)));
    const on = { getTransform: () => ({ a: 1 }), save() {}, restore() {}, drawImage() {} } as unknown as CanvasRenderingContext2D;
    // (the line's colour, the figure's, how strong the figure is, how strong the line)
    dropPictures();
    const drawn = (dark: boolean, ...pale: number[]) => { seen = []; new Shade({ ...ink, dark }, () => true).figure(on, 0, 0, 30, `one ${dark}`, () => {}, 1, ...pale); return seen; };
    expect(drawn(false)).toEqual(['#008', '#00f', 0.26, 0.5]);
    expect(drawn(true)).toEqual(['#008', '#00f', 0.34, 0.5]);
    expect(drawn(false, 0.6)).toEqual(['#00f', '#fff', 0.6, WHITE_EDGE]);
    expect(drawn(true, 0.22)).toEqual(['#00f', '#fff', 0.22, WHITE_EDGE]);
    vi.restoreAllMocks();
  });
  it('has a bright line and the strength of a dark ground on the black boards of high contrast too', () => {
    const root = document.createElement('div');
    for (const n of [300, 500, 700]) root.style.setProperty(`--color-blue-${n}`, `blue ${n}`);
    document.body.append(root);
    const inks = ['light', 'contrast'].map((theme) => { root.dataset.theme = theme; return inkOf('blue', root); });
    root.className = 'dark';
    root.dataset.theme = 'dark';
    expect(inks[0]).toEqual({ face: 'blue 500', edge: 'blue 700', dark: false });
    expect(inks[1]).toEqual({ face: 'blue 500', edge: 'blue 300', dark: true });
    expect(inkOf('blue', root)).toEqual(inks[1]);
    root.remove();
  });
  it('is painted anew once the app is seen again, for the phone may have taken its pictures', () => {
    vi.useFakeTimers();
    const real = document.createElement.bind(document);
    let made = 0;
    const pad = new Proxy({} as Record<string | symbol, unknown>, { get: (_, k) => (k === 'canvas' ? {} : () => {}), set: () => true });
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => (tag === 'canvas' ? ({ getContext: () => { made++; return pad; } } as unknown as HTMLCanvasElement) : real(tag)));
    const on = { getTransform: () => ({ a: 1 }), save() {}, restore() {}, drawImage() {} } as unknown as CanvasRenderingContext2D;
    const drawn = () => { made = 0; new Shade(ink, () => true).figure(on, 0, 0, 30, 'one', () => {}); return made; };
    dropPictures();
    const stop = dropWhenBack();
    expect([drawn() > 0, drawn()]).toEqual([true, 0]);
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(500);
    expect(drawn()).toBeGreaterThan(0);
    stop();
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(500);
    expect(drawn()).toBe(0);
    vi.useRealTimers();
    vi.restoreAllMocks();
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
