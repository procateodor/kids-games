import { describe, expect, it } from 'vitest';
import { Dice, MAX_PIXELS, Particles, SCORE_POP_MS, ScorePops, Shake, Surface, clamp, clamp01, disc, easeInOut, easeOutBack, easeOutCubic, groundShadow, lerp, noise, slab, starPath } from './canvas';

function fakeCanvas() {
  const calls: Array<[string, unknown[]]> = [];
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get: (t, k) => (k in t ? t[k] : (...a: unknown[]) => { calls.push([String(k), a]); }),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  const canvas = { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement;
  return { canvas, calls, ctx: ctx as unknown as CanvasRenderingContext2D };
}

describe('the small sums', () => {
  it('clamps, blends and eases from 0 to 1', () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-1, 0, 3)).toBe(0);
    expect(clamp01(1.5)).toBe(1);
    expect(lerp(2, 4, 0.5)).toBe(3);
    for (const ease of [easeOutCubic, easeInOut, easeOutBack]) {
      expect(ease(0)).toBeCloseTo(0);
      expect(ease(1)).toBeCloseTo(1);
    }
    expect(easeOutBack(0.6)).toBeGreaterThan(1);
  });

  it('scrambles a whole number the same way every time, into [0, 1)', () => {
    const seen = new Set<number>();
    for (let i = -50; i < 50; i++) {
      const n = noise(i);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(1);
      expect(noise(i)).toBe(n);
      seen.add(Math.round(n * 1000));
    }
    expect(seen.size).toBeGreaterThan(80);
  });

  it('rolls dice that repeat from a seed', () => {
    const a = new Dice(9);
    const b = new Dice(9);
    for (let i = 0; i < 20; i++) {
      const n = a.next();
      expect(n).toBe(b.next());
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(1);
    }
    expect(Math.abs(a.spread())).toBeLessThanOrEqual(1);
  });
});

describe('a board’s surface', () => {
  it('throws where there is no 2D canvas', () => {
    expect(() => new Surface({ getContext: () => null } as unknown as HTMLCanvasElement)).toThrow();
  });

  it('keeps the canvas to its box and margin, at no more than two pixels a pixel and under the cap', () => {
    const { canvas, calls } = fakeCanvas();
    const sf = new Surface(canvas);
    expect(sf.resize(390, 560, 3, { top: 92, right: 0, bottom: 104, left: 0 })).toBe(true);
    expect(sf.dpr).toBe(2);
    expect([canvas.width, canvas.height]).toEqual([780, (560 + 92 + 104) * 2]);
    expect([sf.left, sf.top, sf.right, sf.bottom]).toEqual([0, -92, 390, 664]);
    expect([sf.fullW, sf.fullH, sf.bleeds]).toEqual([390, 756, true]);
    expect(sf.resize(390, 560, 3, { top: 92, right: 0, bottom: 104, left: 0 })).toBe(false);
    sf.resize(2560, 1440, 2);
    expect(canvas.width * canvas.height).toBeLessThanOrEqual(MAX_PIXELS * 1.01);
    expect(sf.bleeds).toBe(false);
    sf.resize(390, 560, 2, { top: 92, right: 0, bottom: 104, left: 0 });
    const ctx = sf.begin();
    expect(ctx).toBe(sf.ctx);
    expect(calls.find(([k]) => k === 'setTransform')![1]).toEqual([2, 0, 0, 2, 0, 184]);
    sf.fill('red');
    expect(calls.find(([k]) => k === 'fillRect')![1]).toEqual([0, -92, 390, 756]);
  });
});

describe('sparks, numbers and the shake', () => {
  it('throws sparks that live a while and are gone, fewer under reduced motion', () => {
    const { ctx, calls } = fakeCanvas();
    const p = new Particles(40);
    p.burst(10, 10, 'red', 12, 100, 3, { gravity: 200, square: true });
    p.burst(10, 10, 'blue', 6, 100, 3, { angle: 0, fan: 0.5 });
    p.emit(0, 0, 1, 1, 'green', 2, 100);
    expect(p.active).toBe(19);
    p.draw(ctx, 0.016);
    expect(calls.some(([k]) => k === 'fill')).toBe(true);
    for (let i = 0; i < 100; i++) p.draw(ctx, 0.016);
    expect(p.active).toBe(0);
    p.reduced = true;
    p.burst(0, 0, 'red', 12, 100, 3);
    expect(p.active).toBe(4);
    p.burst(0, 0, 'red', 500, 100, 3);
    expect(p.active).toBe(40);
    p.clear();
    expect(p.active).toBe(0);
  });

  it('joins points won close together into one number, and shows a word', () => {
    const { ctx, calls } = fakeCanvas();
    const pops = new ScorePops(3);
    pops.add(100, 100, 10, 'gold', 0);
    pops.add(110, 105, 20, 'gold', 100, true);
    pops.add(400, 100, 5, 'gold', 120);
    pops.say(200, 200, 'Super!', 'pink', 130);
    pops.draw(ctx, 200, 20, 'serif', 'white', false, 0, 500);
    const texts = calls.filter(([k]) => k === 'fillText').map(([, a]) => a[0]);
    expect(texts.sort()).toEqual(['+30', '+5', 'Super!']);
    // a fourth takes the oldest one's place
    pops.add(300, 300, 1, 'gold', 250);
    calls.length = 0;
    pops.draw(ctx, 260, 20, 'serif', 'white', true);
    expect(calls.filter(([k]) => k === 'fillText')).toHaveLength(3);
    calls.length = 0;
    pops.draw(ctx, 260 + SCORE_POP_MS * 2, 20, 'serif', 'white', false);
    pops.draw(ctx, 260 + SCORE_POP_MS * 2, 20, 'serif', 'white', false);
    expect(calls.filter(([k]) => k === 'fillText')).toHaveLength(0);
    pops.add(1, 1, 1, 'gold', 0);
    pops.clear();
    pops.draw(ctx, 1, 20, 'serif', 'white', false);
    expect(calls.filter(([k]) => k === 'fillText')).toHaveLength(0);
  });

  it('shakes a few pixels and settles; not at all under reduced motion', () => {
    const s = new Shake();
    s.kick(10);
    s.step(0.016);
    expect(Math.abs(s.x) + Math.abs(s.y)).toBeGreaterThan(0);
    for (let i = 0; i < 200; i++) s.step(0.016);
    expect([s.x, s.y]).toEqual([0, 0]);
    s.reduced = true;
    s.kick(10);
    s.step(0.016);
    expect([s.x, s.y]).toEqual([0, 0]);
    s.reduced = false;
    s.kick(10);
    s.clear();
    expect([s.x, s.y]).toEqual([0, 0]);
  });

  it('draws the flat shapes', () => {
    const { ctx, calls } = fakeCanvas();
    slab(ctx, 0, 0, 10, 5, 2, 'a', 'b', 2);
    slab(ctx, 0, 0, 10, 5, 2, 'a', 'b', 0);
    expect(calls.filter(([k]) => k === 'roundRect')).toHaveLength(3);
    disc(ctx, 0, 0, 5, 'a', 'b', 1, 'c');
    disc(ctx, 0, 0, 5, 'a', 'b', 0);
    expect(calls.filter(([k]) => k === 'arc')).toHaveLength(4);
    starPath(ctx, 0, 0, 5);
    expect(calls.filter(([k]) => k === 'lineTo')).toHaveLength(9);
    groundShadow(ctx, 0, 0, 4, 2, 'grey');
    expect(calls.some(([k]) => k === 'ellipse')).toBe(true);
  });
});
