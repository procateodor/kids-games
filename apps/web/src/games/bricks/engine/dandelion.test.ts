import { describe, expect, it } from 'vitest';
import { botMove } from './bot';
import { configForEndless, configFromLevel } from './config';
import { AFTER_SERVE, FLIGHT, GRID, MOST_BLOOMS, REACH, act, blow, bloomBall, createGame, inReach, seedAims, serve, tick } from './game';
import { FRIEND } from '../friend';
import { LEVELS } from './levels';
import type { GameConfig, GameEvent, GameState } from './types';

const FULL = 'aaaaaaaaaa';
const game = (wall: string[], over: Partial<GameConfig> = {}): GameState => {
  const s = createGame({ ...configFromLevel({ ...LEVELS[0]!, layout: wall, top: 2 }, 5), bloom: FLIGHT, ...over });
  s.step = 1000;
  return s;
};
const fly = (s: GameState, x: number, y: number, dx = 0.1, dy = -1, speed = 0.001): void => {
  const len = Math.hypot(dx, dy);
  s.balls = [{ x, y, px: x, py: y, dx: dx / len, dy: dy / len, speed, stuck: false }];
};
const steps = (s: GameState, n: number): GameEvent[] => { const all: GameEvent[] = []; for (let i = 0; i < n; i++) all.push(...tick(s)); return all; };
const of = <T extends GameEvent['type']>(ev: readonly GameEvent[], type: T) => ev.filter((e): e is Extract<GameEvent, { type: T }> => e.type === type);
/** The ball meets blocks, one after another, with no paddle between. */
const breaks = (s: GameState, n: number): GameEvent[] => {
  const all: GameEvent[] = [];
  for (let k = 0; k < n; k++) {
    const i = s.bricks.findLastIndex((b) => b && b.kind !== 'stone');
    fly(s, (i % GRID.cols) + 0.5, GRID.top + (Math.floor(i / GRID.cols) + 1) * GRID.bh + 0.25, 0.01, -1, 6);
    for (let j = 0; j < 20 && s.bricks[i]; j++) all.push(...tick(s));
  }
  return all;
};

describe('a dandelion closes on the paddle (D-284)', () => {
  /** The ball comes home to the paddle. */
  const home = (s: GameState): GameEvent[] => { fly(s, s.paddle.x, 10.5, 0.1, 1, 6); return steps(s, 10); };
  it('with three blocks of a flight, one a flight and two at most', () => {
    const s = game([FULL, FULL, FULL]);
    expect(of(breaks(s, FLIGHT - 1), 'bloom')).toEqual([]);
    expect(of(breaks(s, 1), 'bloom')).toEqual([{ type: 'bloom', n: 1 }]);
    // (the rest of a long flight grows none)
    expect(of(breaks(s, FLIGHT), 'bloom')).toEqual([]);
    expect(s.bloom.grown).toBe(0);
    home(s);
    expect(of(breaks(s, FLIGHT), 'bloom')).toEqual([{ type: 'bloom', n: 2 }]);
    home(s);
    expect(of(breaks(s, FLIGHT), 'bloom')).toEqual([]);
    expect(s.bloom.n).toBe(MOST_BLOOMS);
  });
  it('folds back by one step, not to nothing, when the ball comes home; and is not in a wall before its level', () => {
    const s = game([FULL, FULL]);
    breaks(s, FLIGHT - 1);
    home(s);
    expect(s.bloom.grown).toBe(FLIGHT - 2);
    expect(of(breaks(s, 2), 'bloom')).toHaveLength(1);
    home(s); home(s);
    expect(s.bloom.grown).toBe(0);
    const none = game([FULL, FULL], { bloom: undefined });
    expect(of(breaks(none, 8), 'bloom')).toEqual([]);
  });
  it('is met in the level that sends the ball behind the wall, which starts with one as the two small walls after it do, and is in all after it and in endless', () => {
    const at = LEVELS.findIndex((l) => l.id === 'u1-5');
    LEVELS.forEach((l, i) => expect(l.bloom, l.id).toBe(i < at ? undefined : FLIGHT));
    expect(LEVELS.filter((l) => l.blooms).map((l) => l.id)).toEqual(['u1-5', 'u1-6', 'u1-7']);
    expect(createGame(configFromLevel(LEVELS[at]!)).bloom.n).toBe(1);
    for (const d of ['calm', 'classic', 'turbo'] as const) expect(configForEndless(d, 1).bloom).toBe(FLIGHT);
  });
  it('a ball lost ends its flight: the next one served grows a dandelion of its own', () => {
    const s = game([FULL, FULL, FULL]);
    breaks(s, FLIGHT);
    fly(s, 0.5, 11.9, 0, 1, 9);
    expect(of(steps(s, 30), 'dropped')).toHaveLength(1);
    for (let k = 0; k < 200 && !s.balls.some((b) => b.stuck); k++) steps(s, 1);
    serve(s);
    steps(s, 1);
    expect(of(breaks(s, FLIGHT), 'bloom')).toEqual([{ type: 'bloom', n: 2 }]);
  });
  it('let go in the flight that closed it, it is not followed by another: the rest of that flight grows nothing', () => {
    const s = game([FULL, FULL, FULL, FULL]);
    breaks(s, FLIGHT);
    fly(s, 5, 4);
    blow(s);
    expect(of(steps(s, 60), 'open')).toHaveLength(1);
    expect(of(breaks(s, FLIGHT), 'bloom')).toEqual([]);
    expect([s.bloom.n, s.bloom.grown]).toEqual([0, 0]);
  });
  it('stays through a ball lost and into the next wall', () => {
    const s = game([FULL]);
    s.bloom.n = 1;
    fly(s, 0.5, 11.9, 0, 1, 9);
    expect(of(steps(s, 30), 'dropped')).toHaveLength(1);
    expect(s.bloom.n).toBe(1);
    const e = createGame(configForEndless('calm', 3));
    e.bloom.n = 2; e.left = 1;
    e.bricks.fill(null); e.bricks[25] = { kind: 'plain', hp: 1, hue: 0, hitAt: -1 };
    breaks(e, 1);
    expect([e.wave, e.bloom.n]).toEqual([2, 2]);
  });
});

describe('a dandelion let go', () => {
  it('opens at the ball: a seed for each of the nearest blocks in reach, one hit each, the ball flying on', () => {
    const s = game([FULL, FULL, FULL]);
    s.bloom.n = 1;
    fly(s, 5, 4);
    const out = new Int16Array(16);
    const n = seedAims(s, out);
    expect(n).toBe(inReach(s));
    expect(n).toBeGreaterThan(3);
    const meant = [...out.slice(0, n)].sort((a, b) => a - b);
    blow(s);
    const ev = steps(s, 60);
    expect(of(ev, 'blow')).toEqual([{ type: 'blow', big: false }]);
    const open = of(ev, 'open')[0]!;
    expect(open.x).toBeCloseTo(5, 1);
    for (const q of open.seeds) expect(Math.hypot(q.x - open.x, q.y - open.y)).toBeLessThanOrEqual(REACH + 0.01);
    const hit = of(ev, 'brick');
    expect(hit).toHaveLength(n);
    expect(hit.every((e) => e.seed && e.broke)).toBe(true);
    for (const i of meant) expect(s.bricks[i]).toBeNull();
    expect([s.bloom.n, s.bloom.seeds.length, s.balls.length, s.left]).toEqual([0, 0, 1, 30 - n]);
    // within reach no block is nearer than one that was hit
    expect(Math.max(...open.seeds.map((q) => q.to))).toBeLessThan(36);
  });
  it('takes one layer off a tough block, comet or not, leaves stones, frees gifts and coins, and grows no new one', () => {
    const s = game(['...ST*....', '....W.....']);
    s.bloom.n = 1; s.power.comet = 600;
    fly(s, 4.5, 4.2);
    const combo = s.combo;
    blow(s);
    const hit = of(steps(s, 40), 'brick');
    expect(hit.map((e) => [e.kind, e.broke]).sort()).toEqual([['gift', true], ['gold', true], ['tough', false]]);
    expect(s.bricks[2 * GRID.cols + 3]?.kind).toBe('stone');
    expect(s.bricks[2 * GRID.cols + 4]?.hp).toBe(1);
    expect(s.drops.map((d) => d.kind).sort()).toEqual(['coin', 'wide']);
    expect([s.combo, s.bloom.n]).toEqual([combo, 0]);
  });
  it('two go together: each seed sends one more on to a block beside its own', () => {
    const s = game([FULL, FULL, FULL, FULL]);
    s.bloom.n = 2;
    fly(s, 5, 4.4);
    const n = inReach(s);
    blow(s);
    const ev = steps(s, 60);
    const open = of(ev, 'open')[0]!;
    expect([open.big, open.seeds.length]).toEqual([true, n * 2]);
    expect(new Set(open.seeds.map((q) => `${q.x} ${q.y}`)).size).toBe(n * 2);
    expect(open.seeds.slice(n).every((q) => q.from > 0 && q.to > q.from)).toBe(true);
    expect(of(ev, 'brick')).toHaveLength(n * 2);
    expect(s.bloom.n).toBe(0);
  });
  it('remembers a tap with the ball far off: it leans, and goes by itself when the ball is next by the wall', () => {
    const s = game([FULL, FULL]);
    s.bloom.n = 1;
    fly(s, 5, 9, 0.02, -1, 6);
    expect(inReach(s)).toBe(0);
    blow(s);
    expect(steps(s, 1)).toEqual([{ type: 'lean', on: true }]);
    expect([s.bloom.n, s.bloom.armed]).toEqual([1, true]);
    // (not at the first block in reach, but when a handful is)
    for (let k = 0; k < 90 && s.bloom.n; k++) steps(s, 1);
    expect(seedAims(s, new Int16Array(16))).toBeGreaterThan(2);
    expect(of(steps(s, 30), 'open')).toHaveLength(1);
    expect([s.bloom.n, s.bloom.armed]).toEqual([0, false]);
  });
  it('a second tap before that puts it back; through a ball lost and served again it stays told', () => {
    const s = game([FULL]);
    s.bloom.n = 1;
    fly(s, 5, 9);
    blow(s); steps(s, 1); blow(s);
    expect(steps(s, 1)).toEqual([{ type: 'lean', on: false }]);
    fly(s, 5, 3.6);
    expect(of(steps(s, 40), 'blow')).toEqual([]);
    expect(s.bloom.n).toBe(1);
    fly(s, 5, 9);
    blow(s); steps(s, 1);
    fly(s, 0.5, 11.9, 0, 1, 9);
    steps(s, 30);
    expect([s.bloom.n, s.bloom.armed]).toEqual([1, true]);
    // by the wall a tap sends it at once, told or not
    fly(s, 5, 4.2);
    blow(s);
    expect(of(steps(s, 1), 'blow')).toHaveLength(1);
  });
  it('makes the ball a little quicker with each block a seed breaks', () => {
    const s = game([FULL, FULL]);
    s.bloom.n = 1;
    fly(s, 5, 4, 0.1, -1, 0.001);
    blow(s);
    const n = of(steps(s, 60), 'brick').length;
    expect(s.balls[0]!.speed).toBeCloseTo(0.001 + n * s.cfg.speed.gain * 0.5, 5);
  });
  it('never goes with the press that serves, nor with one right after a serve', () => {
    const s = game([...Array<string>(14).fill('..........'), FULL]);
    s.bloom.n = 1;
    act(s);
    expect(s.input.blow).toBe(false);
    expect(of(steps(s, 1), 'serve')).toHaveLength(1);
    // the wall hangs so low that the ball is by it at once
    fly(s, 5, 9.6);
    act(s);
    expect(of(steps(s, AFTER_SERVE - 4), 'blow')).toEqual([]);
    expect([s.bloom.n, s.bloom.armed]).toEqual([1, false]);
    fly(s, 5, 9.6);
    steps(s, 4);
    act(s);
    expect(of(steps(s, 1), 'blow')).toHaveLength(1);
    // (to serve is only to serve)
    const t = game([FULL]);
    t.bloom.n = 1; fly(t, 5, 3.4);
    serve(t);
    expect(of(steps(t, 5), 'blow')).toEqual([]);
  });
  it('of three balls it opens at the highest that has blocks in reach', () => {
    const s = game(['aa........']);
    s.bloom.n = 1;
    const b = (x: number, y: number) => ({ x, y, px: x, py: y, dx: 0, dy: -1, speed: 0.001, stuck: false });
    s.balls = [b(9, 1), b(1, 5), b(1, 3.5), b(1, 9)];
    expect(bloomBall(s)).toBe(s.balls[2]);
    s.balls = [b(5, 8), b(9, 6)];
    expect(bloomBall(s)).toBe(s.balls[1]);
  });
  it('reaches as far as its marks, and no farther', () => {
    const s = game([FULL]);
    const low = GRID.top + 2.5 * GRID.bh;
    s.bloom.n = 1;
    fly(s, 4.5, low + REACH - 0.05);
    expect(inReach(s)).toBe(1);
    fly(s, 4.5, low + REACH + 0.05);
    expect(inReach(s)).toBe(0);
  });
  it('its seeds go up with a wall that a chance lifts', () => {
    const s = createGame({ ...configFromLevel({ ...LEVELS[0]!, layout: ['a.........'], top: 15 }, 5), bloom: FLIGHT, sinkSec: 5 });
    s.step = 1000; s.spare = 1; s.serveIn = 1e9; s.sinkIn = 1;
    const before = s.bricks.findIndex((b) => b);
    s.bloom.seeds.push({ i: before, at: 1e9 });
    const ev = steps(s, 1);
    expect(of(ev, 'lifted')).toHaveLength(1);
    const after = s.bricks.findIndex((b) => b);
    expect(after).toBeLessThan(before);
    expect(s.bloom.seeds[0]!.i).toBe(after);
  });
  it('its seeds follow a wall that comes down while they fly, and none lands in the next wall', () => {
    const s = game([FULL, FULL], { sinkSec: 5 });
    s.bloom.n = 1; fly(s, 5, 3.4);
    blow(s);
    const open = of(steps(s, 7), 'open')[0]!;
    expect(open).toBeDefined();
    const meant = s.bloom.seeds.map((q) => q.i);
    s.sinkIn = 1;
    steps(s, 1);
    expect(s.bloom.seeds.map((q) => q.i)).toEqual(meant.map((i) => i + GRID.cols));
    const e = createGame(configForEndless('calm', 3));
    e.step = 1000; e.bloom.n = 1;
    e.bricks.fill(null); e.left = 1; e.bricks[25] = { kind: 'plain', hp: 1, hue: 0, hitAt: -1 };
    e.bloom.seeds.push({ i: 25, at: e.step + 1 }, { i: 26, at: e.step + 9 });
    fly(e, 5, 8);
    steps(e, 1);
    expect([e.wave, e.bloom.seeds.length]).toEqual([2, 0]);
  });
  it('the bot lets it go, and a film’s friend may keep it', () => {
    const s = game([FULL, FULL, FULL]);
    s.bloom.n = 1; fly(s, 5, 4);
    botMove(s, false);
    expect(s.input.blow).toBe(false);
    botMove(s);
    expect(s.input.blow).toBe(true);
  });
  it('is kept by the friend who shows, in the film of a lost level, only where the paddle had to be', () => {
    const s = game([FULL, FULL, FULL]);
    s.bloom.n = 1; fly(s, 5, 4);
    const step = FRIEND.film!.player()(s);
    expect(step).toBeDefined();
    expect(s.bloom.n).toBe(1);
  });
});
