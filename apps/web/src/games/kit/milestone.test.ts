import { describe, expect, it } from 'vitest';
import { Milestones, clothOf, drawFlag } from './milestone';

const run = (every = 100, on = true) => { const m = new Milestones(every); m.begin(on); return m; };

describe('the marks of a long run (kit/milestone.ts)', () => {
  it('tells each mark once, at the step that passes it', () => {
    const m = run();
    expect([0, 99.9, 100, 100.2, 150, 199, 200.5, 201].map((at, i) => m.pass(at, i))).toEqual([false, false, true, false, false, false, true, false]);
  });

  it('does not tell a mark again when the way so far gets shorter (a snake that lost pieces), nor two at once', () => {
    const m = run(10);
    expect([10, 8, 10, 35, 36, 40].map((at) => m.pass(at, 0))).toEqual([true, false, false, true, false, true]);
  });

  it('is for endless runs, and starts over with each run', () => {
    const level = run(100, false);
    expect(level.pass(500, 0)).toBe(false);
    expect(level.seen(0, 500)).toBe(0);
    const m = run();
    m.pass(100, 50);
    m.begin(true);
    expect(m.hop(60, false)).toBe(1);
    expect(m.pass(100, 0)).toBe(true);
  });

  it('knows which mark is in the picture', () => {
    const m = run();
    expect([m.seen(-5, 40), m.seen(80, 99), m.seen(95, 105), m.seen(290, 310), m.seen(201, 240)]).toEqual([0, 0, 1, 3, 0]);
  });

  it('makes the friend hop for a moment, and not with reduced motion', () => {
    const m = run();
    m.pass(100, 1000);
    expect(m.hop(1230, false)).toBeGreaterThan(1.1);
    expect(m.hop(1230, true)).toBe(1);
    expect(m.hop(1600, false)).toBe(1);
  });

  it('never has two flags in a row alike, in colour or in what is on them', () => {
    const drawn = (n: number) => {
      const calls: string[] = [];
      const ctx = new Proxy({} as Record<string, unknown>, {
        get: (o, k: string) => k in o ? o[k] : () => { calls.push(k); },
        set: (o, k: string, v) => { o[k] = v; return true; },
      }) as unknown as CanvasRenderingContext2D;
      drawFlag(ctx, n, 0, 0, 40, 0, true);
      return calls.join();
    };
    for (let n = 1; n < 25; n++) {
      expect(clothOf(n + 1)).not.toBe(clothOf(n));
      expect(drawn(n + 1)).not.toBe(drawn(n));
    }
  });
});
