import { describe, expect, it } from 'vitest';
import { rand, randInt } from '../../kit/rng';
import { botActs } from './bot';
import { ENDLESS, configForEndless, configFromLevel } from './config';
import { FEAST, KITE, POWER_MS, act, createGame, safe, tick } from './game';
import { LEVELS } from './levels';
import type { Action, GameState, RunnerEvent } from './types';

const DIFFS = ['calm', 'classic', 'turbo'] as const;
const step = (s: GameState, out: Action[]): RunnerEvent[] => { out.length = 0; botActs(s, out); for (const a of out) act(s, a); return tick(s); };
/** A run under way with a kite in front of the runner. */
function kiteAhead(d: (typeof DIFFS)[number], seed: number): GameState {
  const s = createGame(configForEndless(d, seed));
  const out: Action[] = [];
  while (s.timeMs < 9000 && s.status === 'playing') step(s, out);
  s.items.push({ id: 9999, kind: 'power', power: 'kite', x: s.x, y: 0.75, z: s.dist + 0.8, px: s.x, py: 0.75 });
  return s;
}

describe('the kite (D-253)', () => {
  it('carries the runner over everything, whatever is pressed, and lets it down without a stumble', () => {
    for (const d of DIFFS) for (let seed = 1; seed <= 25; seed++) {
      const s = kiteAhead(d, seed);
      const dice = { rng: seed * 77 };
      const lives = s.lives;
      let high = 0;
      for (let i = 0; i < 60 * 9 && s.status === 'playing'; i++) {
        if (s.power.kite && rand(dice) < 0.08) act(s, (['left', 'right', 'jump', 'slide'] as const)[randInt(dice, 4)]!);
        tick(s);
        high = Math.max(high, s.y);
        if (s.power.kite > 0 || safe(s)) expect(s.lives, `${d} ${seed}`).toBe(lives);
        // (back on its feet)
        if (!s.power.kite && high > 1 && s.y <= 0) break;
      }
      expect(high).toBeGreaterThan(KITE.high - 0.1);
      expect(high).toBeLessThanOrEqual(KITE.high);
      expect(s.safeUntilMs - s.timeMs).toBeGreaterThan(300);
    }
  });

  it('has a winding line of fruit in the air, all in reach of one who steers after it', () => {
    for (const d of DIFFS) for (let seed = 1; seed <= 6; seed++) {
      const s = kiteAhead(d, seed);
      const out: Action[] = [];
      while (!s.power.kite) tick(s);
      const sky = s.items.filter((i) => i.y > 3);
      expect(sky.length).toBeGreaterThan(14);
      expect(sky.at(-1)!.kind).toBe('golden');
      expect(new Set(sky.map((i) => i.x)).size).toBe(3);
      const before = s.fruits;
      while (s.power.kite) step(s, out);
      expect((s.fruits - before) / sky.length, `${d} ${seed}`).toBeGreaterThan(0.85);
    }
  });

  it('leaves the path below as it was: what lies in the air is not the run’s dice', () => {
    const rows = (kite: boolean) => {
      const s = createGame(configForEndless('classic', 9));
      if (kite) s.items.push({ id: 9999, kind: 'power', power: 'kite', x: 1, y: 0.75, z: 1, px: 1, py: 0.75 });
      const seen = new Map<number, string>();
      while (s.dist < 60) { s.lives = 9; tick(s); for (const o of s.obstacles) if (o.kind !== 'roller') seen.set(o.row * 10 + o.lane, `${o.kind} ${o.z}`); }
      expect(s.powerUpsUsed).toBe(kite ? 1 : 0);
      return [...seen];
    };
    expect(rows(true)).toEqual(rows(false));
  });

  it('is taught by the first path that has it', () => {
    const first = LEVELS.find((l) => l.powerUps?.includes('kite'))!;
    expect(first.powerUps).toEqual(['kite']);
    expect(first.tip!.ro).toContain('Zmeul');
    const s = createGame(configFromLevel(first));
    const out: Action[] = [];
    while (!s.powerUpsUsed && s.status === 'playing') step(s, out);
    expect(s.power.kite - s.timeMs).toBeCloseTo(POWER_MS.kite);
  });
});

describe('a feast on the path (D-253)', () => {
  it('comes again and again in a long run: nothing in the way, fruit enough, told of once as it begins', () => {
    for (const d of DIFFS) {
      const s = createGame(configForEndless(d, 4));
      const out: Action[] = [];
      const at: number[] = [];
      while (s.dist < 1100 && s.status === 'playing') {
        for (const e of step(s, out)) if (e.type === 'feast') {
          at.push(s.dist);
          const { from, to } = s.feast!;
          expect(s.obstacles.filter((o) => !o.passed && o.kind !== 'roller' && o.z > from && o.z < to)).toEqual([]);
          const fruit = s.items.filter((i) => i.z > from && i.z < to && i.kind !== 'power');
          expect(fruit.length).toBeGreaterThanOrEqual(23);
          expect(fruit.filter((i) => i.kind === 'golden').length).toBeGreaterThanOrEqual(3);
        }
      }
      const every = ENDLESS[d].feastEvery!;
      expect(at.length, d).toBeGreaterThanOrEqual(2);
      expect(at[0]).toBeLessThan(every * FEAST.first + 40);
      for (let i = 1; i < at.length; i++) expect(at[i]! - at[i - 1]!).toBeGreaterThan(every - 1);
    }
    for (const l of LEVELS) expect(configFromLevel(l).feastEvery).toBeUndefined();
  });
});
