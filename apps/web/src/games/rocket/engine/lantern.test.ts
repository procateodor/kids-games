import { describe, expect, it } from 'vitest';
import { botFly } from './bot';
import { configForEndless, configFromLevel } from './config';
import { LANTERN, POINTS, POWER_MS, STARFALL, WORLD_H, burrY, createGame, guideY, setThrust, tick } from './game';
import { LEVELS } from './levels';
import type { GameState, RocketEvent } from './types';

const DIFFS = ['calm', 'classic', 'turbo'] as const;
const go = (s: GameState): RocketEvent[] => { const f = botFly(s); setThrust(s, f.left, f.right); return tick(s); };
/** A flight some seconds old that has just taken a lantern. */
function lit(d: (typeof DIFFS)[number], seed: number): GameState {
  const s = createGame(configForEndless(d, seed));
  while (s.timeMs < 5000) go(s);
  s.power.shield = s.power.magnet = 0;
  s.items.push({ id: 9999, kind: 'power', power: 'lantern', x: s.x, y: s.y, bornMs: 0 });
  go(s);
  return s;
}

describe('the lantern (D-253)', () => {
  it('brings buds up beside the way ahead, in open air, some only for who leans over to them', () => {
    for (const d of DIFFS) for (let seed = 1; seed <= 12; seed++) {
      const s = lit(d, seed);
      expect(s.blooms.length, `${d} ${seed}`).toBeGreaterThanOrEqual(4);
      let far = 0;
      for (const b of s.blooms) {
        expect(b.openMs).toBe(0);
        expect(b.y).toBeGreaterThan(0.7);
        expect(b.y).toBeLessThan(WORLD_H - 0.7);
        const off = Math.abs(b.y - guideY(s, b.x));
        expect(off).toBeLessThan(LANTERN.reach + 1);
        if (off > LANTERN.reach) far++;
        for (const r of s.rocks) expect(b.x > r.x0 && b.x < r.x1 && b.y > r.y0 && b.y < r.y1).toBe(false);
      }
      expect(far).toBeGreaterThan(0);
      expect(far).toBeLessThan(s.blooms.length);
    }
  });

  it('opens every burr in its light before it can sting, for points, and the bud left closed goes with it at no cost', () => {
    const s = lit('turbo', 3);
    s.blooms = []; s.combo = 0;
    s.burrs = [{ id: 5000, x: s.x + 1.2, cy: s.y, amp: 0, phase: 0, rate: 0 }];
    s.blooms.push({ id: 5001, x: s.x + 9, y: 1, bornMs: s.timeMs, openMs: 0 });
    const before = s.score;
    const ev = tick(s);
    const bloom = ev.find((e) => e.type === 'bloom');
    expect(bloom && bloom.type === 'bloom' && bloom.points).toBe(POINTS.bloom);
    expect(s.score - before).toBeGreaterThanOrEqual(POINTS.bloom);
    expect(s.burrs.some((b) => b.id === 5000)).toBe(false);
    expect(s.hurt).toBe(0);
    const { score } = s;
    s.power.lantern = s.timeMs;
    s.items = [];
    tick(s);
    expect(s.power.lantern).toBe(0);
    expect(s.blooms.every((b) => b.openMs > 0)).toBe(true);
    expect(s.score - score).toBeLessThanOrEqual(1);
  });

  it('no burr can end a flight while it burns, wherever the rocket flies', () => {
    for (const d of DIFFS) for (let seed = 1; seed <= 10; seed++) {
      const s = lit(d, seed);
      while (s.timeMs < s.power.lantern - 20) {
        // straight at the nearest burr there is
        const near = s.burrs.find((b) => b.x > s.x);
        if (near && near.x - s.x < 6) { s.x += 0.05; s.y += Math.sign(burrY(near, s.timeMs) - s.y) * 0.05; }
        go(s);
        expect(s.status, `${d} ${seed}`).toBe('playing');
      }
      expect(s.hurt).toBe(0);
    }
  });

  it('keeps a shield whole while it burns', () => {
    const s = lit('classic', 5);
    s.power.shield = s.timeMs + 4000; s.powerFrom.shield = s.timeMs;
    while (s.power.lantern) { s.items = s.items.filter((it) => it.power !== 'shield'); go(s); }
    expect(s.power.shield - s.timeMs).toBeGreaterThan(3950);
    const left = s.power.shield - s.timeMs;
    for (let i = 0; i < 60; i++) go(s);
    expect(s.power.shield - s.timeMs).toBeLessThan(left - 900);
  });

  it('is taught by the first flight that has it, where burrs are many', () => {
    const first = LEVELS.find((l) => l.powerUps?.includes('lantern'))!;
    expect(first.powerUps).toEqual(['lantern']);
    expect(first.tip!.ro).toContain('felinarului');
    expect(first.course.burrs!).toBeGreaterThan(1);
    const s = createGame(configFromLevel(first));
    let blooms = 0;
    while (s.status === 'playing') for (const e of go(s)) if (e.type === 'bloom') blooms++;
    expect(blooms).toBeGreaterThanOrEqual(3);
    expect(POWER_MS.lantern).toBeGreaterThan(8000);
  });
});

describe('the falling stars (D-253)', () => {
  it('come in every long flight, one after another, change nothing of the course, and one not caught costs nothing', () => {
    for (const d of DIFFS) {
      const run = (stars: boolean) => {
        const s = createGame(configForEndless(d, 11));
        if (!stars) s.nextStarsAt = Infinity;
        let falls = 0; let most = 0; const fell = new Set<number>();
        while (s.metres < STARFALL.first + 45 && s.timeMs < 120_000) {
          for (const e of go(s)) if (e.type === 'starfall') falls++;
          // (nobody goes after them here)
          for (const it of s.items) if (it.kind === 'star') { fell.add(it.id); most = Math.max(most, it.id); expect(Math.hypot(it.x - s.x, 0)).toBeLessThan(12); }
          s.items = s.items.filter((it) => it.kind !== 'star' || Math.hypot(it.x - s.x, it.y - s.y) > 1.2);
        }
        return { s, falls, most, fell: fell.size };
      };
      const a = run(true); const b = run(false);
      expect(a.falls, d).toBe(1);
      expect(a.most).toBeGreaterThan(0);
      expect(a.fell, d).toBe(STARFALL.stars);
      expect(b.falls).toBe(0);
      expect(a.s.score).toBe(b.s.score);
      expect(a.s.rocks.map((r) => [r.x0, r.y0])).toEqual(b.s.rocks.map((r) => [r.x0, r.y0]));
    }
    for (const l of LEVELS) expect(createGame(configFromLevel(l)).nextStarsAt).toBe(Infinity);
  });

  it('a star caught is worth points in the combo', () => {
    const s = createGame(configForEndless('calm', 2));
    s.items = [{ id: 7000, kind: 'star', x: s.x, y: s.y, bornMs: 0 }];
    const e = tick(s).find((x) => x.type === 'star');
    expect(e && e.type === 'star' && e.points).toBe(POINTS.star);
    expect(s.score).toBe(POINTS.star);
    expect(s.fireflies).toBe(0);
  });
});
