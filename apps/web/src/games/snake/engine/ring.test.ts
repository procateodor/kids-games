import { describe, expect, test } from 'vitest';
import { botDirection } from './bot';
import { configForEndless, configFromLevel } from './config';
import { DANCE, POWER_MS, RING, createGame, crossing, inside, queueTurn, tick } from './game';
import { LEVELS } from './levels';
import type { Dir, GameState, Item, SnakeEvent } from './types';

const DIFFS = ['calm', 'classic', 'turbo'] as const;
/** A bare classic board, the snake three cells long with its head at (8, 8) and going right. */
function bare(ring: boolean): GameState {
  const s = createGame({ ...configForEndless('classic', 3), powerUps: [] });
  const { w } = s.cfg;
  s.items = []; s.snake = [8 * w + 8, 8 * w + 7, 8 * w + 6]; s.dir = s.moved = 1;
  if (ring) s.power.ring = POWER_MS.ring;
  return s;
}
const put = (s: GameState, x: number, y: number, kind: Item['kind']): Item => { const it: Item = { id: s.nextId++, kind, cell: y * s.cfg.w + x, bornMs: 0, expiresMs: 0 }; s.items.push(it); return it; };
/** Goes round a square of `side` cells to the right, and once on over the start. */
function round(s: GameState, side: number): SnakeEvent[] {
  const all: SnakeEvent[] = [];
  const go = (d: Dir, n: number) => { queueTurn(s, d); for (let i = 0; i < n; i++) all.push(...tick(s)); };
  go(1, 1); // the line begins with the first step
  go(1, side - 1); go(2, side - 1); go(3, side - 1); go(0, side - 1);
  return all;
}

describe('the magic ring (D-253)', () => {
  test('what the snake goes round is its own, however short it is, and the cells inside are worth points', () => {
    const s = bare(true);
    const apple = put(s, 10, 9, 'apple');
    const far = put(s, 2, 2, 'apple');
    const ev = round(s, 3);
    const ring = ev.find((e) => e.type === 'ring')!;
    expect(ring.type === 'ring' && ring.cells).toEqual([apple.cell]);
    expect(ring.type === 'ring' && ring.points).toBe(RING.points);
    expect(ev.filter((e) => e.type === 'eat')).toHaveLength(1);
    expect(s.items).toContain(far);
    expect(s.items).not.toContain(apple);
    expect(s.foodEaten).toBe(1);
    const dry = bare(false);
    put(dry, 10, 9, 'apple');
    expect(round(dry, 3).some((e) => e.type === 'ring' || e.type === 'eat')).toBe(false);
  });

  test('a bigger ring is worth more; the poison in it goes elsewhere and hurts nobody', () => {
    const s = bare(true);
    const bad = put(s, 11, 10, 'poison');
    const ev = round(s, 5);
    const ring = ev.find((e) => e.type === 'ring')!;
    expect(ring.type === 'ring' && ring.cells.length).toBe(9);
    expect(s.score).toBe(9 * RING.points);
    expect(s.items.some((it) => it.id === bad.id)).toBe(false);
    expect(s.items.filter((it) => it.kind === 'poison')).toHaveLength(1);
    expect(s.hurt).toBe(0);
  });

  test('a very big ring is worth its thirty cells and no more', () => {
    const s = bare(true);
    const { w } = s.cfg;
    s.snake = [w + 3, w + 2, w + 1];
    const ring = round(s, 8).find((e) => e.type === 'ring')!;
    expect(ring.type === 'ring' && ring.cells.length).toBe(36);
    expect(s.score).toBe(RING.most * RING.points);
  });

  test('its time runs out only once the snake is clear of itself', () => {
    const left = (across: boolean) => {
      const s = bare(true);
      s.snake = Array.from({ length: 12 }, (_, i) => 8 * s.cfg.w + 12 - i);
      if (across) s.snake[6] = s.snake[0]!;
      s.timeMs = s.power.ring = 1000;
      tick(s);
      return s.power.ring > 0;
    };
    expect([left(false), left(true)]).toEqual([false, true]);
  });

  test('nothing is inside a line that is not closed, and the walls are not counted', () => {
    const { cfg } = bare(true);
    const at = (x: number, y: number) => y * cfg.w + x;
    const loop = [at(0, 0), at(1, 0), at(2, 0), at(2, 1), at(2, 2), at(1, 2), at(0, 2), at(0, 1)];
    expect(inside(cfg, loop)).toEqual([at(1, 1)]);
    expect(inside(cfg, loop.slice(0, -1))).toEqual([]);
    const walls = Uint8Array.from(cfg.walls); walls[at(1, 1)] = 1;
    expect(inside({ ...cfg, walls }, loop)).toEqual([]);
  });

  test('the snake goes across itself while it lasts, and it does not end with the snake on itself', () => {
    const s = bare(true);
    const { w } = s.cfg;
    s.snake = Array.from({ length: 14 }, (_, i) => (i < 8 ? 8 * w + 8 - i : 9 * w + 1 + (i - 8)));
    expect(crossing(s)).toBe(true);
    for (const d of [2, 3] as Dir[]) { queueTurn(s, d); tick(s); }
    for (let i = 0; i < 3; i++) tick(s);
    expect(s.status).toBe('playing');
    expect(s.held).toBe(false);
    for (let seed = 1; seed <= 12; seed++) {
      const g = createGame(configForEndless('classic', seed * 31));
      while (g.status === 'playing' && g.timeMs < 60_000) {
        if (g.tick % 60 === 20) { g.power.ring = g.timeMs + 3000; g.powerFrom.ring = g.timeMs; }
        g.queue.length = 0; queueTurn(g, botDirection(g));
        for (const e of tick(g)) if (e.type === 'powerEnd' && e.power === 'ring') expect(g.trail).toEqual([]);
      }
    }
  });

  test('is taught by the first board that has it, and the autopilot draws rings with it', () => {
    const first = LEVELS.find((l) => l.powerUps?.includes('ring'))!;
    expect(first.powerUps).toEqual(['ring']);
    expect(first.tip!.ro).toContain('cercul fermecat');
    let rings = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const s = createGame(configFromLevel(first, seed));
      s.power.ring = POWER_MS.ring;
      while (s.status === 'playing' && s.timeMs < POWER_MS.ring) { s.queue.length = 0; queueTurn(s, botDirection(s)); for (const e of tick(s)) if (e.type === 'ring') rings++; }
    }
    expect(rings).toBeGreaterThanOrEqual(6);
  });
});

describe('the apples\' dance (D-253)', () => {
  test('comes in every long run: six apples go round a square, nobody grows by them, and what is left goes by itself', () => {
    for (const d of DIFFS) {
      const s = createGame(configForEndless(d, 9));
      s.foodEaten = DANCE.first;
      let began: SnakeEvent | undefined;
      for (let i = 0; i < 400 && !began; i++) { s.queue.length = 0; queueTurn(s, botDirection(s)); began = tick(s).find((e) => e.type === 'dance'); }
      expect(began, d).toBeDefined();
      const cells = s.dance!.cells;
      expect(new Set(cells).size).toBe(12);
      const all = s.items.filter((it) => it.dance);
      expect(all).toHaveLength(DANCE.apples);
      const from = all.map((it) => it.cell);
      expect(crossing(s)).toBe(true);
      // far from them the snake turns in a square of its own, and they go round
      s.snake = [cells[0]! > (s.cfg.w * s.cfg.h) / 2 ? 2 * s.cfg.w + 2 : (s.cfg.h - 5) * s.cfg.w + 2];
      s.dir = s.moved = 1; s.pendingGrowth = 0; s.items = all;
      for (let i = 0; i < DANCE.step * 2; i++) { s.queue.length = 0; queueTurn(s, ((s.moved + 1) % 4) as Dir); tick(s); }
      expect(all.map((it) => it.cell)).not.toEqual(from);
      expect(all.every((it) => cells.includes(it.cell))).toBe(true);
      expect(new Set(all.map((it) => it.cell)).size).toBe(DANCE.apples);
      const { pendingGrowth, foodEaten } = s;
      const one = all[0]!;
      s.snake = [one.cell - 1]; s.dir = s.moved = 1; s.queue = [];
      one.cell = s.snake[0]! + 1; s.tick = 1;
      tick(s);
      expect(s.foodEaten).toBe(foodEaten + 1);
      expect(s.pendingGrowth).toBe(pendingGrowth);
      const score = s.score;
      s.timeMs = s.dance!.until; s.snake = [2 * s.cfg.w + 2]; s.items = s.items.filter((it) => it.dance);
      tick(s); tick(s);
      expect(s.dance).toBeNull();
      expect(s.items.some((it) => it.dance)).toBe(false);
      expect(s.score).toBe(score);
      expect(s.hurt).toBe(0);
    }
    for (const l of LEVELS) expect(createGame(configFromLevel(l)).nextDance).toBe(Number.MAX_SAFE_INTEGER);
  });

  test('the snake takes its time while they dance', () => {
    const s = bare(false);
    tick(s);
    const pace = s.stepMs;
    put(s, 2, 2, 'apple').dance = true;
    s.dance = { cells: [2 * s.cfg.w + 2], until: 1e9 };
    tick(s);
    expect(s.stepMs / pace).toBeCloseTo(DANCE.slow, 1);
  });

  test('an apple the magnet draws out of the round never jumps back to a corner of it', () => {
    for (const seed of [1, 2, 3, 4]) {
      const s = createGame(configForEndless('calm', seed));
      const { w } = s.cfg;
      let was = new Map<number, number>();
      for (let i = 0; i < 1500 && s.status === 'playing'; i++) {
        s.queue.length = 0; queueTurn(s, botDirection(s)); tick(s);
        // (its own step along the square, and a step the magnet draws it)
        for (const it of s.items) {
          const from = it.dance ? was.get(it.id) : undefined;
          if (from !== undefined) expect(Math.abs((from % w) - (it.cell % w)) + Math.abs(Math.floor(from / w) - Math.floor(it.cell / w)), `seed ${seed}, step ${i}`).toBeLessThanOrEqual(2);
        }
        was = new Map(s.items.map((it) => [it.id, it.cell]));
      }
    }
  });

  test('a snake across itself when the dance is over is let out first', () => {
    const s = bare(false);
    const { w } = s.cfg;
    s.snake = Array.from({ length: 12 }, (_, i) => 8 * w + 12 - i);
    s.snake[6] = s.snake[0]!;
    s.freeUntilMs = s.timeMs + 1;
    tick(s);
    expect(crossing(s)).toBe(true);
  });
});
