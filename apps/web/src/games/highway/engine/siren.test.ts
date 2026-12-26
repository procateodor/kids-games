import { describe, expect, it } from 'vitest';
import { rand } from '../../kit/rng';
import { botSteer } from './bot';
import { configForEndless, configFromLevel } from './config';
import { LENGTH, POINTS, VISIT, WAY_AT, createGame, steer, tick } from './game';
import { LEVELS } from './levels';
import type { GameState, HighwayEvent, Vehicle } from './types';

/** An empty road of four lanes with the siren on, and these vehicles on it: [lane, cells ahead]. */
function road(cars: ReadonlyArray<readonly [number, number, Vehicle['kind']?]>, siren = true): GameState {
  const s = createGame({ ...configForEndless('classic', 1), visitEvery: undefined });
  s.spawnDone = true;
  s.vehicles = cars.map(([lane, ahead, kind = 'car'], i) => ({ id: i + 1, kind, x: ahead, y: lane, len: LENGTH[kind], paint: 0, to: -1, vy: 0, passed: false }));
  if (siren) s.power.siren = 1e9;
  return s;
}
const run = (s: GameState, ticks: number, each?: (s: GameState) => void): HighwayEvent[] => {
  const ev: HighwayEvent[] = [];
  for (let i = 0; i < ticks && s.status === 'playing'; i++) { each?.(s); ev.push(...tick(s)); }
  return ev;
};

describe('the siren (D-253)', () => {
  it('sends the car ahead into the free lane beside it, and passing it is worth more; without the siren it is run into', () => {
    const s = road([[1, 12], [2, 12]]);
    expect(s.lane).toBe(1);
    const ev = run(s, 400);
    expect(s.status).toBe('playing');
    expect(ev.filter((e) => e.type === 'way')).toHaveLength(1);
    expect(ev.flatMap((e) => (e.type === 'pass' ? [e.points] : [])).sort((a, b) => a - b)).toEqual([POINTS.pass, POINTS.gave]);
    const off = road([[1, 12]], false);
    run(off, 400);
    expect(off.status).toBe('lost');
  });

  it('those beside move up for it; with every lane taken the last one pulls over on the grass', () => {
    const s = road([[1, 10], [2, 10.2, 'truck'], [0, 10]]);
    run(s, 20);
    expect(s.vehicles[0]!.x - s.dist).toBeGreaterThan(WAY_AT);
    expect(s.vehicles.every((v) => v.aside === undefined)).toBe(true);
    run(s, 60);
    // (3 was free: the car goes to 2 and the truck to 3)
    expect(s.vehicles.map((v) => v.y)).toEqual([2, 3, 0]);
    const full = road([[0, 8], [1, 8], [2, 8], [3, 8]]);
    run(full, 60);
    const at = full.vehicles.map((v) => v.y);
    expect(at).not.toContain(1);
    expect(at.some((y) => y < 0 || y > 3)).toBe(true);
    expect(new Set(at).size).toBe(4);
  });

  it('whoever steers at random with it on runs into nothing, at any pace', () => {
    for (const d of ['calm', 'classic', 'turbo'] as const) for (let seed = 1; seed <= 25; seed++) {
      const s = createGame(configForEndless(d, seed));
      run(s, 600, (g) => { const k = botSteer(g); if (k) steer(g, k); });
      if (s.status !== 'playing') continue;
      s.power.siren = s.timeMs + 7000;
      const dice = { rng: seed * 31 };
      run(s, 415, (g) => { if (g.tick % 15 === 0) steer(g, rand(dice) < 0.5 ? -1 : 1); });
      expect(s.status, `${d} ${seed}`).toBe('playing');
    }
  });

  it('is taught by the first level that has it', () => {
    const first = LEVELS.find((l) => l.powerUps?.includes('siren'))!;
    expect(first.powerUps).toEqual(['siren']);
    expect(first.tip!.ro).toContain('girofarul');
    const s = createGame(configFromLevel(first));
    run(s, 60 * 60, (g) => { const k = botSteer(g); if (k) steer(g, k); });
    expect(s.powerUpsUsed).toBeGreaterThan(0);
  });
});

describe('the carrot truck (D-253)', () => {
  it('comes by in a long run once the road is empty, drops its carrots a lane at a time, the last one golden, and comes again', () => {
    for (const d of ['calm', 'classic', 'turbo'] as const) {
      const s = createGame(configForEndless(d, 7));
      let fallen = 0; let lane = -1; const kinds: string[] = []; const seen = new Set<number>();
      const ev = run(s, 60 * 200, (g) => {
        g.power.shield = 1e9; // (a bump ends nothing here)
        const v = g.visit;
        for (const it of g.items) {
          if (!v || v.phase === 'soon' || v.ahead > 7 || seen.has(it.id) || g.timeMs - it.bornMs > 20 || it.kind === 'power') continue;
          if (Math.abs(it.x - g.dist - v.ahead) > 2) continue;
          seen.add(it.id); fallen++; kinds.push(it.kind);
          if (lane >= 0 && fallen % VISIT.carrots !== 1) expect(Math.abs(it.y - lane)).toBeLessThanOrEqual(1);
          lane = it.y;
        }
        if (v?.phase === 'here') expect(g.vehicles.some((c) => !c.passed && c.x - g.dist > 1.2 && c.x - g.dist < v.ahead)).toBe(false);
        const k = botSteer(g); if (k) steer(g, k);
      });
      expect(ev.filter((e) => e.type === 'visit').length, d).toBeGreaterThan(1);
      // the golden one closes the row, and there is one in each
      expect(kinds.length).toBeGreaterThanOrEqual(VISIT.carrots);
      kinds.forEach((k, i) => expect(k, `${d} ${i}`).toBe(i % VISIT.carrots === VISIT.carrots - 1 ? 'golden' : 'carrot'));
    }
  });

  it('is not for a level, and not following it costs nothing: the road goes on as before', () => {
    for (const l of LEVELS) expect(configFromLevel(l).visitEvery).toBeUndefined();
    const s = createGame(configForEndless('calm', 3));
    const ev = run(s, 60 * 90, (g) => { const k = botSteer({ ...g, items: [] }); if (k) steer(g, k); });
    expect(ev.some((e) => e.type === 'visit')).toBe(true);
    expect(s.status).toBe('playing');
    expect(s.vehicles.some((v) => !v.passed)).toBe(true);
  });
});
