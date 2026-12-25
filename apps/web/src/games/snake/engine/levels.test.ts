import { hashString, rand } from '../../kit/rng';
import { LEVELS, UNITS } from './levels';
import { SNAKE_LEVEL_COUNT } from '../count';
import { configFromLevel, fitsBetterTransposed, spawnBody, transposeConfig } from './config';
import { createGame, nextCell, queueTurn, tick } from './game';
import { botDirection } from './bot';
import { adventureStars, fastEnough } from './scoring';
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

  test('all three stars can be had on every one of the first tries, golden apple or none', () => {
    const dice = { rng: 11 };
    for (const n of [0, 1, 2, 3, 4, 5]) {
      let most = 0;
      // (as the game seeds a try; now and then a turn comes a step late, which is another way round)
      for (let go = 0; go < 6 && most < def.par.score; go++) {
        const s = createGame(configFromLevel(def, hashString(def.id) + n * 7919));
        for (let i = 0; i < 3000 && s.status === 'playing'; i++) {
          if (go < 1 || rand(dice) > 0.08) { s.queue.length = 0; queueTurn(s, botDirection(s)); }
          tick(s);
        }
        if (s.status === 'won') most = Math.max(most, s.score);
      }
      expect(most, `try ${n + 1}`).toBeGreaterThanOrEqual(def.par.score);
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

describe('corridors', () => {
  // (D-234: with three walls right across but for the ends, half of the children who won the levels beside it lost here)
  test('u2-7: every wall has a wide gate in the middle, so the way to the next corridor is never the whole board long', () => {
    const map = LEVELS.find((l) => l.id === 'u2-7')!.map;
    const walls = map.filter((row) => row.includes('#####'));
    expect(walls).toHaveLength(3);
    for (const row of walls) expect(row.slice(7, 13)).toBe('......');
  });
});

describe('the star of time', () => {
  /** How often a child who misses one turn in four when nothing is in the way keeps it, of the levels they finish. */
  const kept = (unit: number) => {
    const dice = { rng: unit };
    let won = 0;
    let fast = 0;
    for (const def of LEVELS.filter((l) => l.unit === unit)) for (let n = 0; n < 10; n++) {
      const cfg = configFromLevel(def, hashString(def.id) + (n % 6) * 7919);
      const s = createGame(cfg);
      s.spare = 1;
      for (let i = 0; i < 3000 && s.status === 'playing'; i++) {
        const on = nextCell(cfg, s.snake[0]!, s.dir, false);
        const shut = on.edge || cfg.walls[on.cell] || s.snake.includes(on.cell) || s.patrollers.some((p) => p.cell === on.cell);
        if (shut || rand(dice) > 0.25) { s.queue.length = 0; queueTurn(s, botDirection(s)); }
        tick(s);
      }
      if (s.status === 'won') { won++; if (fastEnough(s)) fast++; }
    }
    return fast / won;
  };
  // (a test for each unit, each played once: together, and twice over, they ran out of time on a slow machine)
  test('comes by itself in the first unit', () => { expect(kept(1)).toBeGreaterThan(0.95); });
  test.each([2, 3])('is to be earned in unit %i', (unit) => {
    const share = kept(unit);
    expect(share).toBeGreaterThan(0.5);
    expect(share).toBeLessThan(0.9);
  });
});

describe('a board turned on its side (D-153)', () => {
  test.each(LEVELS.map((l) => [l.id, l] as const))('%s: turning it twice gives it back, and the turned board is the same level', (_id, def) => {
    const cfg = configFromLevel(def, 7);
    const turned = transposeConfig(cfg);
    expect(turned.w).toBe(cfg.h);
    expect(turned.h).toBe(cfg.w);
    expect(transposeConfig(turned)).toEqual(cfg);
    // as many walls, portals in pairs that still point at each other, and every floor cell still within reach
    expect(turned.walls.reduce((a, b) => a + b, 0)).toBe(cfg.walls.reduce((a, b) => a + b, 0));
    turned.portal.forEach((to, c) => { if (to >= 0) expect(turned.portal[to]).toBe(c); });
    expect(reachable(turned).reduce((a, b) => a + b, 0)).toBe(reachable(cfg).reduce((a, b) => a + b, 0));
    // the snake starts with room ahead, as on the drawn board
    expect(() => spawnBody(turned)).not.toThrow();
  });

  test('the bot finishes turned levels too', () => {
    let wins = 0;
    const some = LEVELS.filter((l) => l.index % 3 === 1);
    for (const def of some) {
      const s = createGame(transposeConfig(configFromLevel(def, 15838)));
      for (let i = 0; i < 20000 && s.status === 'playing'; i++) { s.queue.length = 0; queueTurn(s, botDirection(s)); tick(s); }
      if (s.status === 'won') wins++;
    }
    expect(wins).toBeGreaterThanOrEqual(some.length - 2);
  });

  test('a board is turned only where its cells gain a tenth or more', () => {
    // 14 × 10 cells: a tall phone under its keys gains, a wide screen and a near-square box do not
    expect(fitsBetterTransposed(14, 10, 375, 472)).toBe(true);
    expect(fitsBetterTransposed(14, 10, 1200, 700)).toBe(false);
    expect(fitsBetterTransposed(14, 10, 320, 280)).toBe(false);
    expect(fitsBetterTransposed(14, 10, 0, 0)).toBe(false);
  });
});
