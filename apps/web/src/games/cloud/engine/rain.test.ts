import { describe, expect, it } from 'vitest';
import { botPuff } from './bot';
import { configForEndless, configFromLevel } from './config';
import { FLOCK, FLOWER, POWER_MS, SKY, createGame, flockLine, puff, tick } from './game';
import { LEVELS } from './levels';
import type { CloudEvent, GameState } from './types';

const DIFFS = ['calm', 'classic', 'turbo'] as const;
const go = (s: GameState): CloudEvent[] => { if (botPuff(s)) puff(s); return tick(s); };
/** An open sky with the rain on, or without it. */
function open(rain: boolean): GameState {
  const s = createGame(configForEndless('calm', 1));
  s.nextGateX = 1e9;
  if (rain) { s.power.rain = POWER_MS.rain; for (let i = 0; i < 60; i++) { s.y = 2; s.vy = 0; tick(s); } s.flowers = []; }
  s.y = 2; s.vy = 0;
  return s;
}

describe('the rain (D-253)', () => {
  it('makes him lighter: he sinks slower, and a puff still lifts him about a cell', () => {
    const [dry, wet] = [false, true].map((rain) => { const s = open(rain); for (let i = 0; i < 30; i++) tick(s); return s.y - 2; }) as [number, number];
    expect(wet).toBeLessThan(dry * 0.8);
    const lift = (rain: boolean) => { const s = open(rain); s.y = 6; puff(s); let top = 6; for (let i = 0; i < 60; i++) { tick(s); top = Math.min(top, s.y); } return 6 - top; };
    expect(Math.abs(lift(true) / lift(false) - 1)).toBeLessThan(0.15);
    expect(lift(true)).toBeGreaterThan(0.8);
  });

  it('grows a flower every so many cells under him, bigger and worth more the lower he flies, twice as much with the double', () => {
    const worth = (y: number, double = false) => {
      const s = open(true);
      if (double) s.power.double = 1e12;
      const got: number[] = [];
      const from = s.dist;
      for (let i = 0; i < 180; i++) { s.y = y; s.vy = 0; for (const e of tick(s)) if (e.type === 'flower') got.push(e.points); }
      expect(got.length).toBeGreaterThanOrEqual(Math.floor((s.dist - from) / FLOWER.every));
      expect(new Set(got).size).toBe(1);
      return got[0]!;
    };
    expect([1.5, 5, 7.5].map((y) => worth(y))).toEqual([...FLOWER.points]);
    expect(worth(7.5, true)).toBe(FLOWER.points[2] * 2);
    const s = open(false);
    for (let i = 0; i < 180; i++) { s.y = SKY - 1; tick(s); }
    expect(s.flowers).toEqual([]);
  });

  it('is no harder to fly: the trees draw back, and the bot that never fell without it does not fall with it', () => {
    let wider = 0; let met = 0;
    for (const d of DIFFS) for (let seed = 1; seed <= 10; seed++) {
      const s = createGame(configForEndless(d, seed * 101));
      while (s.status === 'playing' && s.timeMs < 60_000) {
        if (!s.power.rain && s.timeMs > 5000) s.power.rain = s.timeMs + POWER_MS.rain;
        go(s);
        for (const g of s.gates) if (g.drank && g.wide && !g.passed && g.x < s.dist + 4) { met++; if (g.open > g.built! * 1.05) wider++; expect(g.open).toBeGreaterThanOrEqual(g.built!); }
      }
      expect(s.hurt, `${d} ${seed}`).toBe(0);
    }
    expect(wider / met).toBeGreaterThan(0.6);
  }, 30_000);

  it('is taught by the first sky that has it', () => {
    const first = LEVELS.find((l) => l.powerUps?.includes('rain'))!;
    expect(first.powerUps).toEqual(['rain']);
    expect(first.tip!.ro).toContain('flori');
    const s = createGame(configFromLevel(first));
    while (!s.flowers.length && s.status === 'playing') go(s);
    expect(s.flowers.length).toBe(1);
  });
});

describe('the swallows (D-253)', () => {
  it('come by in every long run: open sky with their line of drops, golden at the end, told once, and nothing lost by one who misses it', () => {
    for (const d of DIFFS) {
      const s = createGame(configForEndless(d, 7));
      let met = 0; let laid = 0; let last = 0;
      while (s.status === 'playing' && s.dist < 330) {
        for (const e of go(s)) if (e.type === 'flock') met++;
        const f = s.flock;
        if (!f || f.x0 === last) continue;
        last = f.x0; laid++;
        const row = s.items.filter((it) => it.x > f.x0 && it.x <= f.x1);
        expect(row.length).toBeGreaterThanOrEqual(12);
        expect(row.at(-1)!.kind).toBe('golden');
        expect(s.gates.some((g) => g.x > f.x0 - 1 && g.x < f.x1 + 5)).toBe(false);
        expect(s.storms.some((g) => g.x > f.x0 && g.x < f.x1)).toBe(false);
        for (const it of row) { expect(it.y).toBeCloseTo(flockLine(f, it.x), 5); expect(it.y).toBeGreaterThan(1.5); expect(it.y).toBeLessThan(SKY - 1.5); }
      }
      expect(s.status, d).toBe('playing');
      expect(laid, d).toBe(2);
      expect(met).toBeGreaterThanOrEqual(1);
      expect(met).toBeLessThanOrEqual(laid);
      expect(FLOCK.first).toBeLessThan(100);
    }
    for (const l of LEVELS) expect(createGame(configFromLevel(l)).nextFlockAt).toBe(Infinity);
  });
});
