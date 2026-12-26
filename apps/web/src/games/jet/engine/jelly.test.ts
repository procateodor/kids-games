import { describe, expect, it } from 'vitest';
import { botThrust } from './bot';
import { configForEndless, configFromLevel } from './config';
import { JELLY_AFTER, POINTS, POWER_MS, STAR_ROAD, createGame, setThrust, starLine, tick } from './game';
import { LEVELS } from './levels';
import type { GameState, JetEvent } from './types';

const DIFFS = ['calm', 'classic', 'turbo'] as const;
const go = (s: GameState): JetEvent[] => { const f = botThrust(s); setThrust(s, f.left, f.right); return tick(s); };
/** A drive some seconds old with the jelly on, and nothing else forgiven. */
function soft(d: (typeof DIFFS)[number], seed: number): GameState {
  const s = createGame(configForEndless(d, seed));
  while (s.timeMs < 4000) go(s);
  s.power.shield = 0; s.fresh = false; s.safeUntilMs = 0; s.combo = 0;
  s.power.jelly = s.timeMs + POWER_MS.jelly;
  s.powerFrom.jelly = s.timeMs;
  return s;
}

describe('the jelly (D-253)', () => {
  it('lets the car through every barrier and rock while it lasts and a moment after, whoever steers, and counts the gates', () => {
    let through = 0;
    for (const d of DIFFS) for (let seed = 1; seed <= 15; seed++) {
      const s = soft(d, seed);
      const end = s.power.jelly + JELLY_AFTER - 40;
      const { passed } = s;
      let splashes = 0; let gates = 0;
      while (s.timeMs < end) {
        // (nobody at the thrusters)
        setThrust(s, false, false);
        for (const e of tick(s)) { if (e.type === 'splash') splashes++; if (e.type === 'gate') gates++; }
        expect(s.status, `${d} ${seed}`).toBe('playing');
      }
      expect(s.hurt).toBe(0);
      expect(s.passed - passed).toBeGreaterThanOrEqual(gates);
      through += splashes;
      expect(s.gates.filter((g) => g.hole !== undefined).every((g) => g.passed)).toBe(true);
    }
    expect(through).toBeGreaterThan(45);
  });

  it('is worth more through the barrier than through the opening, and more in a combo', () => {
    const s = soft('classic', 4);
    s.items = []; s.rocks = []; s.starRoad = null;
    const at = (n: number) => ({ id: 7000 + n, x: s.dist + 1.5 + n * 3, mid: 5, open: 1, amp: 0, rate: 0, phase: 0, lo: 4.5, hi: 5.5, passed: false });
    s.gates = [at(0), at(1)];
    s.y = 1.5; s.a = s.vy = s.w = 0;
    const got: number[] = [];
    for (let i = 0; i < 80; i++) { s.items = []; for (const e of tick(s)) if (e.type === 'splash') got.push(e.points); }
    expect(got).toEqual([POINTS.splash, POINTS.splash * 2]);
    expect(POINTS.splash).toBeGreaterThan(POINTS.gate);
  });

  it('is over when it is over: a barrier later on stops the car as ever', () => {
    const s = soft('classic', 6);
    while (s.power.jelly) go(s);
    s.safeUntilMs = 0; s.spare = 0; s.power.shield = 0;
    while (s.status === 'playing' && s.timeMs < 60_000) { setThrust(s, false, false); tick(s); }
    expect(s.status).toBe('lost');
  });

  it('is taught by the first road that has it', () => {
    const first = LEVELS.find((l) => l.powerUps?.includes('jelly'))!;
    expect(first.powerUps).toEqual(['jelly']);
    expect(first.tip!.ro).toContain('jeleu');
    const s = createGame(configFromLevel(first));
    while (!s.powerUpsUsed && s.status === 'playing') go(s);
    expect(s.power.jelly).toBeGreaterThan(s.timeMs);
  });
});

describe('the star road (D-253)', () => {
  it('comes in every long drive: a winding line of stars with nothing in the way, told once, that a steady driver can follow', () => {
    for (const d of DIFFS) {
      const s = createGame(configForEndless(d, 8));
      let told = 0; let laid = 0; let stars = 0; let gone = 0; let last = 0;
      while (s.dist < 420) {
        s.power.shield = 1e9;
        const had = s.items.filter((it) => it.kind === 'star' && it.x < s.dist - 5.8).length;
        for (const e of go(s)) { if (e.type === 'starRoad') told++; if (e.type === 'star') stars++; }
        gone += Math.max(0, had - s.items.filter((it) => it.kind === 'star' && it.x < s.dist - 5.8).length);
        const r = s.starRoad;
        if (!r || r.x0 === last) continue;
        last = r.x0; laid++;
        expect(s.gates.some((g) => g.x > r.x0 - 1 && g.x < r.x1 + 5)).toBe(false);
        expect(s.rocks.some((g) => g.x > r.x0 && g.x < r.x1)).toBe(false);
        const row = s.items.filter((it) => it.x > r.x0 && it.x < r.x1);
        expect(row.filter((it) => it.kind === 'star').length).toBeGreaterThanOrEqual(15);
        expect(row.at(-1)!.kind).toBe('golden');
        for (const it of row) { expect(it.y).toBeCloseTo(starLine(r, it.x, s.cfg.width), 5); expect(it.y).toBeGreaterThan(0.6); expect(it.y).toBeLessThan(s.cfg.width - 0.6); }
      }
      expect(laid, d).toBe(2);
      expect(told).toBe(2);
      expect(stars / (stars + gone), d).toBeGreaterThan(0.75);
      expect(STAR_ROAD.first).toBeLessThan(150);
    }
    for (const l of LEVELS) expect(createGame(configFromLevel(l)).nextStarsAt).toBe(Infinity);
  });
});
