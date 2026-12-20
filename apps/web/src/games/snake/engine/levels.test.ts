import { LEVELS, UNITS } from './levels';
import { SNAKE_LEVEL_COUNT } from '../count';
import { configFromLevel, spawnBody } from './config';
import { createGame, nextCell, queueTurn, tick } from './game';
import { botDirection } from './bot';
import { adventureStars } from './scoring';
import { DX, DY, type Dir, type GameConfig } from './types';

/** Cells reachable from the spawn over floor and through portals. */
function reachable(cfg: GameConfig): Uint8Array {
  const seen = new Uint8Array(cfg.w * cfg.h);
  const queue = [cfg.spawn];
  seen[cfg.spawn] = 1;
  for (let i = 0; i < queue.length; i++) {
    for (let d = 0 as Dir; d < 4; d = (d + 1) as Dir) {
      const t = nextCell(cfg, queue[i]!, d, false);
      if (t.edge || cfg.walls[t.cell] || seen[t.cell]) continue;
      seen[t.cell] = 1;
      queue.push(t.cell);
    }
  }
  return seen;
}

describe('the adventure', () => {
  it('is as long as the landing says (count.ts)', () => {
    expect(LEVELS.length).toBe(SNAKE_LEVEL_COUNT);
  });
  test('3 units of 8 levels with unique ids; level 8 is the boss', () => {
    expect(LEVELS).toHaveLength(24);
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(24);
    for (const u of UNITS) {
      const unit = LEVELS.filter((l) => l.unit === u.unit);
      expect(unit.map((l) => l.index)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
      expect(unit.filter((l) => l.boss).map((l) => l.index)).toEqual([8]);
    }
  });

  test('units introduce their mechanics in order', () => {
    const has = (unit: number, f: (l: (typeof LEVELS)[number]) => boolean) => LEVELS.some((l) => l.unit === unit && f(l));
    for (const u of [1]) {
      expect(has(u, (l) => l.map.some((r) => /[a-fA-F]/.test(r)))).toBe(false);
      expect(has(u, (l) => !!l.powerUps?.length || !!l.poison || !!l.patrollers?.length)).toBe(false);
    }
    expect(has(2, (l) => l.map.some((r) => /[a-c]/.test(r)))).toBe(true);
    expect(has(2, (l) => !!l.powerUps?.length)).toBe(true);
    expect(has(2, (l) => !!l.poison || !!l.patrollers?.length)).toBe(false);
    expect(has(3, (l) => !!l.poison)).toBe(true);
    expect(has(3, (l) => !!l.patrollers?.length)).toBe(true);
  });
});

describe.each(LEVELS.map((l) => [l.id, l] as const))('level %s', (_id, def) => {
  const cfg = configFromLevel(def);

  test('the map is a rectangle that fits the board', () => {
    expect(cfg.w).toBeGreaterThanOrEqual(10);
    expect(cfg.w).toBeLessThanOrEqual(24);
    expect(cfg.h).toBeGreaterThanOrEqual(8);
    expect(cfg.h).toBeLessThanOrEqual(16);
    expect(def.map.join('').match(/S/g)).toHaveLength(1);
  });

  test('the start is clear: the body fits and there is room ahead', () => {
    const body = spawnBody(cfg);
    for (const c of body) {
      expect(c).toBeGreaterThanOrEqual(0);
      expect(cfg.walls[c]).toBe(0);
      expect(cfg.portal[c]).toBe(-1);
    }
    const x = cfg.spawn % cfg.w;
    const y = Math.floor(cfg.spawn / cfg.w);
    expect(Math.abs((body[1]! % cfg.w) - x) + Math.abs(Math.floor(body[1]! / cfg.w) - y)).toBe(1);
    for (let k = 1; k <= 4; k++) {
      const ax = x + DX[def.dir]! * k;
      const ay = y + DY[def.dir]! * k;
      expect(ax >= 0 && ay >= 0 && ax < cfg.w && ay < cfg.h).toBe(true);
      expect(cfg.walls[ay * cfg.w + ax]).toBe(0);
    }
  });

  test('portals are paired and open on every side', () => {
    for (let c = 0; c < cfg.w * cfg.h; c++) {
      const twin = cfg.portal[c]!;
      if (twin < 0) continue;
      expect(cfg.portal[twin]).toBe(c);
      expect(twin).not.toBe(c);
      const x = c % cfg.w;
      const y = Math.floor(c / cfg.w);
      for (let d = 0; d < 4; d++) {
        const nx = x + DX[d]!;
        const ny = y + DY[d]!;
        expect(nx >= 0 && ny >= 0 && nx < cfg.w && ny < cfg.h).toBe(true);
        expect(cfg.walls[ny * cfg.w + nx]).toBe(0);
        expect(cfg.portal[ny * cfg.w + nx]).toBe(-1);
      }
    }
  });

  test('every gem and most of the floor can be reached from the start', () => {
    const seen = reachable(cfg);
    for (const g of [...cfg.gems, ...cfg.gemTrail]) expect(seen[g]).toBe(1);
    let floor = 0;
    let reached = 0;
    for (let c = 0; c < cfg.w * cfg.h; c++) if (!cfg.walls[c] && cfg.portal[c]! < 0) { floor++; if (seen[c]) reached++; }
    expect(reached / floor).toBeGreaterThan(0.95);
    if (def.goal.kind === 'length') expect(reached).toBeGreaterThan(def.goal.length * 4);
    if (def.goal.kind === 'gems') expect(cfg.gems.length + cfg.gemTrail.length).toBeGreaterThan(0);
  });

  test('patrollers walk the floor, away from the start', () => {
    const start = spawnBody(cfg);
    for (const p of cfg.patrollers) {
      expect(p.every).toBeGreaterThanOrEqual(2);
      for (const c of p.cells) {
        expect(cfg.walls[c]).toBe(0);
        expect(cfg.portal[c]).toBe(-1);
        expect(start).not.toContain(c);
        expect(cfg.gems).not.toContain(c);
        expect(cfg.gemTrail).not.toContain(c);
      }
      const p0 = p.cells[0]!;
      const dist = Math.abs((p0 % cfg.w) - (cfg.spawn % cfg.w)) + Math.abs(Math.floor(p0 / cfg.w) - Math.floor(cfg.spawn / cfg.w));
      expect(dist).toBeGreaterThan(3);
    }
  });

  test('a simple bot finishes it on most seeds, and par is within reach', () => {
    let wins = 0;
    let threeStars = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const s = createGame(configFromLevel(def, seed * 7919));
      for (let i = 0; i < 20000 && s.status === 'playing'; i++) {
        s.queue.length = 0;
        queueTurn(s, botDirection(s));
        tick(s);
      }
      if (s.status === 'won') wins++;
      if (adventureStars(s) === 3) threeStars++;
    }
    expect(wins).toBeGreaterThanOrEqual(4);
    expect(threeStars).toBeGreaterThanOrEqual(1);
  });

  test('par and limits make sense', () => {
    expect(def.par.timeSec).toBeGreaterThan(0);
    if (def.timeLimitSec) expect(def.par.timeSec).toBeLessThan(def.timeLimitSec);
    expect(def.speed.minMs).toBeLessThanOrEqual(def.speed.startMs);
    expect(def.speed.minMs).toBeGreaterThanOrEqual(70);
    expect(def.title.ro.length).toBeGreaterThan(2);
    expect(def.title.en.length).toBeGreaterThan(2);
  });
});
