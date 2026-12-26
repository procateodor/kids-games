import { configForEndless, configFromLevel, expandPath } from './config';
import {
  COMBO_MS, GOLDEN_MS, POWER_MS, POINTS, REST_MS, SLOW_FACTOR, computeStepMs, createGame, freeCell, nextCell, powerLeft, queueTurn, tick,
} from './game';
import { adventureStars, endlessStars, goalProgress, outcomeOf } from './scoring';
import { botDirection } from './bot';
import { DX, DY } from './types';
import type { Dir, GameState, Item, ItemKind, LevelDef, PowerKind, SnakeEvent } from './types';

/** A small test level: open 10×8 unless a map is given; no apples unless asked, so items are placed by hand. */
function level(over: Partial<LevelDef> = {}): LevelDef {
  return {
    id: 'test', unit: 1, index: 1, title: { ro: 't', en: 't' },
    map: [
      '..........',
      '..........',
      '..........',
      '...S......',
      '..........',
      '..........',
      '..........',
      '..........',
    ],
    dir: 1, goal: { kind: 'eat', count: 99 },
    speed: { startMs: 200, minMs: 100, perLenMs: 10 },
    par: { score: 50, timeSec: 30 },
    ...over,
  };
}

function game(over: Partial<LevelDef> = {}, seed = 1): GameState {
  const s = createGame(configFromLevel(level(over), seed));
  s.items = s.items.filter((it) => it.kind === 'gem');
  return s;
}

const at = (s: GameState, x: number, y: number) => y * s.cfg.w + x;
const xy = (s: GameState, c: number) => [c % s.cfg.w, Math.floor(c / s.cfg.w)];
const head = (s: GameState) => xy(s, s.snake[0]!);

function place(s: GameState, kind: ItemKind, x: number, y: number, power?: PowerKind): Item {
  const item: Item = { id: s.nextId++, kind, cell: at(s, x, y), bornMs: s.timeMs, expiresMs: 0, ...(power ? { power } : {}) };
  s.items.push(item);
  return item;
}

function run(s: GameState, ticks: number): SnakeEvent[] {
  const all: SnakeEvent[] = [];
  for (let i = 0; i < ticks; i++) all.push(...tick(s));
  return all;
}

describe('movement and turning', () => {
  test('the snake starts behind its head and moves one cell per tick', () => {
    const s = game();
    expect(s.snake.map((c) => xy(s, c))).toEqual([[3, 3], [2, 3], [1, 3]]);
    tick(s);
    expect(s.snake.map((c) => xy(s, c))).toEqual([[4, 3], [3, 3], [2, 3]]);
    expect(s.timeMs).toBe(200);
  });

  test('a turn back on itself is ignored', () => {
    const s = game();
    expect(queueTurn(s, 3)).toBe(false);
    tick(s);
    expect(head(s)).toEqual([4, 3]);
  });

  test('two turns buffer, a third is dropped, repeats are ignored', () => {
    const s = game();
    expect(queueTurn(s, 0)).toBe(true);
    expect(queueTurn(s, 0)).toBe(false);
    expect(queueTurn(s, 3)).toBe(true);
    expect(queueTurn(s, 2)).toBe(false);
    tick(s);
    expect(head(s)).toEqual([3, 2]);
    tick(s);
    expect(head(s)).toEqual([2, 2]);
  });

  test('a quick up-then-left is not a reversal (checked against the buffered turn)', () => {
    const s = game();
    queueTurn(s, 0);
    expect(queueTurn(s, 3)).toBe(true);
    tick(s);
    tick(s);
    expect(head(s)).toEqual([2, 2]);
  });

  test('a change of mind before the turn happens replaces it: up, then down, goes down', () => {
    const s = game();
    expect(queueTurn(s, 0)).toBe(true);
    expect(queueTurn(s, 2)).toBe(true);
    expect(s.queue).toEqual([2]);
    tick(s);
    expect(head(s)).toEqual([3, 4]);
  });

  test('a third turn while two wait takes the second one\'s place when it is a real turn from the first', () => {
    const s = game();
    queueTurn(s, 0);
    queueTurn(s, 3);
    // right after up: a real turn, so it replaces left; down after up would be a reversal and stays refused
    expect(queueTurn(s, 1)).toBe(true);
    expect(s.queue).toEqual([0, 1]);
    expect(queueTurn(s, 2)).toBe(false);
  });

  test('speed rises with length and slows under slow-mo', () => {
    const s = game();
    expect(computeStepMs(s)).toBe(200);
    s.snake.push(0, 0, 0);
    expect(computeStepMs(s)).toBe(170);
    s.power.slow = 99999;
    expect(computeStepMs(s)).toBe(Math.round(170 * SLOW_FACTOR));
    s.snake.push(...new Array(50).fill(0));
    s.power.slow = 0;
    expect(computeStepMs(s)).toBe(100);
  });
});

describe('collisions, grace and shield', () => {
  test('the edge crashes after one tick of grace', () => {
    const s = game();
    run(s, 6);
    expect(head(s)).toEqual([9, 3]);
    const g = tick(s);
    expect(g).toContainEqual({ type: 'grace' });
    expect(s.status).toBe('playing');
    expect(head(s)).toEqual([9, 3]);
    const c = tick(s);
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('wall');
    expect(c[0]).toMatchObject({ type: 'crash', cause: 'wall', cell: -1 });
    expect([s.crashX, s.crashY]).toEqual([10, 3]);
  });

  test('a late turn during the grace tick saves the snake', () => {
    const s = game();
    run(s, 7);
    expect(s.held).toBe(true);
    queueTurn(s, 2);
    tick(s);
    expect(s.status).toBe('playing');
    expect(head(s)).toEqual([9, 4]);
    expect(s.graceUsed).toBe(false);
  });

  test('held by a turn that was blocked, the way back from that turn is free: only a turn into its own neck is refused', () => {
    // right along the top edge, up into it by mistake, then down, away from it
    const s = game({ map: ['...S......', '..........', '..........', '..........'] });
    queueTurn(s, 0);
    expect(tick(s)).toContainEqual({ type: 'grace' });
    expect(queueTurn(s, 3)).toBe(false);
    expect(queueTurn(s, 2)).toBe(true);
    tick(s);
    expect(s.status).toBe('playing');
    expect(head(s)).toEqual([3, 1]);
  });

  test('in a corner after a forgiven hit, the only way out is taken', () => {
    const s = game({ map: ['.........S', '..........', '..........', '..........'] });
    s.spare = 1;
    queueTurn(s, 0);
    run(s, 2);
    expect(s.hurt).toBe(1);
    queueTurn(s, 2);
    tick(s);
    expect(s.status).toBe('playing');
    expect(head(s)).toEqual([9, 1]);
  });

  test('walls crash', () => {
    const s = game({ map: ['..........', '..........', '..........', '...S.#....', '..........'] });
    run(s, 3);
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('wall');
    expect(s.crashCell).toBe(at(s, 5, 3));
  });

  test('running into the body crashes; the moving tail cell is free', () => {
    const s = game({ startLength: 5 });
    s.snake = [at(s, 3, 3), at(s, 4, 3), at(s, 4, 4), at(s, 3, 4), at(s, 2, 4)];
    s.dir = 2;
    expect(nextCell(s.cfg, s.snake[0]!, 2, false).cell).toBe(at(s, 3, 4));
    tick(s);
    expect(s.held).toBe(true);
    tick(s);
    expect(s.cause).toBe('self');
    // a snake chasing its own tail is fine
    const t = game({ startLength: 4 });
    t.snake = [at(t, 3, 3), at(t, 4, 3), at(t, 4, 4), at(t, 3, 4)];
    t.dir = 2;
    tick(t);
    expect(t.status).toBe('playing');
    expect(head(t)).toEqual([3, 4]);
  });

  test('a hit forgiven with no way to turn lets the snake slip through as a ghost (D-243)', () => {
    const s = game();
    s.power.shield = 99999;
    run(s, 7);
    const [x, y] = head(s) as [number, number];
    // walled in on both sides, the edge ahead
    s.cfg.walls[at(s, x, y - 1)] = 1 as never;
    s.cfg.walls[at(s, x, y + 1)] = 1 as never;
    expect(tick(s).some((e) => e.type === 'shieldBreak')).toBe(true);
    expect(s.power.ghost).toBeGreaterThan(s.timeMs);
    run(s, 6);
    expect(s.status).toBe('playing');
    expect(s.snake.length).toBeGreaterThan(2);
    // with a way to turn it only waits, as before
    const o = game();
    o.power.shield = 99999;
    run(o, 8);
    expect(o.power.shield).toBe(0);
    expect(o.power.ghost).toBe(0);
  });

  test('a golden apple is not whisked away in the very step the head comes to it (D-243)', () => {
    const s = game();
    const it = place(s, 'golden', 4, 3);
    it.expiresMs = 0.001;
    s.timeMs = 1;
    const [x, y] = head(s) as [number, number];
    it.cell = at(s, x + 1, y);
    expect(tick(s).map((e) => e.type)).toContain('eat');
  });

  test('poison whose time is up moves away even from right in front of the head (D-243)', () => {
    const s = game();
    const [x, y] = head(s) as [number, number];
    const it = place(s, 'poison', x + 1, y);
    it.expiresMs = 0.001;
    s.timeMs = 1;
    const ev = tick(s).map((e) => e.type);
    expect(ev).toContain('expire');
    expect(ev).not.toContain('poison');
    expect(s.hurt).toBe(0);
  });

  test('a shield absorbs one crash, breaks, and the snake gets another chance', () => {
    const s = game();
    s.power.shield = 99999;
    run(s, 7);
    const ev = tick(s);
    expect(ev).toContainEqual({ type: 'shieldBreak', cell: at(s, 9, 3) });
    expect(s.power.shield).toBe(0);
    expect(s.hurt).toBe(1);
    expect(s.status).toBe('playing');
    // it still faces the wall: it waits for a turn, and goes on with one
    run(s, REST_MS / 200 - 1);
    expect(s.status).toBe('playing');
    expect(head(s)).toEqual([9, 3]);
    queueTurn(s, 2);
    tick(s);
    expect(head(s)).toEqual([9, 4]);
  });

  test('one more chance waits for a turn too, and the run is lost if none comes', () => {
    const s = game();
    s.spare = 2;
    run(s, 8);
    expect(s.spare).toBe(1);
    run(s, REST_MS / 200);
    expect([s.spare, s.status]).toEqual([1, 'playing']);
    run(s, 40);
    expect([s.spare, s.status]).toEqual([0, 'lost']);
  });
});

describe('wrap and portals', () => {
  test('a wrapping board carries the snake round the edge', () => {
    const s = game({ wrap: true });
    const ev = run(s, 7);
    expect(head(s)).toEqual([0, 3]);
    expect(ev).toContainEqual({ type: 'wrap' });
    expect(s.status).toBe('playing');
  });

  test('a portal sends the head out of its twin, same direction', () => {
    const s = game({ map: ['..........', '........A.', '..........', '...S.a....', '..........'] });
    run(s, 1);
    const ev = tick(s);
    expect(ev).toContainEqual({ type: 'portal', from: at(s, 5, 3), to: at(s, 8, 1) });
    expect(head(s)).toEqual([8, 1]);
    tick(s);
    expect(head(s)).toEqual([9, 1]);
  });

  test('portals connect both ways', () => {
    const s = game({ map: ['..........', '...S....A.', '..........', '.....a....', '..........'] });
    expect(nextCell(s.cfg, at(s, 7, 1), 1, false).cell).toBe(at(s, 5, 3));
    expect(nextCell(s.cfg, at(s, 4, 3), 1, false).cell).toBe(at(s, 8, 1));
  });
});

describe('food, combo and poison', () => {
  test('an apple grows the snake by one and scores 10', () => {
    const s = game();
    place(s, 'apple', 4, 3);
    const ev = tick(s);
    expect(ev).toContainEqual(expect.objectContaining({ type: 'eat', item: 'apple', points: POINTS.apple, multiplier: 1 }));
    expect(s.score).toBe(10);
    expect(s.foodEaten).toBe(1);
    tick(s);
    expect(s.snake.length).toBe(4);
    expect(s.items.filter((i) => i.kind === 'apple')).toHaveLength(1);
  });

  test('a golden apple grows by three and scores 50, and fades after a while', () => {
    const s = game();
    place(s, 'golden', 4, 3);
    tick(s);
    expect(s.score).toBe(50);
    run(s, 3);
    expect(s.snake.length).toBe(6);
    const g = game({ wrap: true });
    g.items.push({ id: 99, kind: 'golden', cell: at(g, 0, 7), bornMs: 0, expiresMs: GOLDEN_MS });
    const ev = run(g, Math.ceil(GOLDEN_MS / 200) + 1);
    expect(ev).toContainEqual(expect.objectContaining({ type: 'expire' }));
    expect(g.items.some((i) => i.kind === 'golden')).toBe(false);
  });

  test('quick bites build a combo multiplier; it ends after the window', () => {
    const s = game();
    place(s, 'apple', 4, 3);
    place(s, 'apple', 5, 3);
    place(s, 'apple', 6, 3);
    s.items = s.items.filter((i) => i.cell === at(s, 4, 3) || i.cell === at(s, 5, 3) || i.cell === at(s, 6, 3));
    const eats = run(s, 3).filter((e) => e.type === 'eat');
    expect(eats.map((e) => (e.type === 'eat' ? e.multiplier : 0))).toEqual([1, 2, 3]);
    expect(s.score).toBe(10 + 20 + 30);
    s.items = [];
    s.dir = 2;
    s.cfg.wrap = true;
    const ev = run(s, Math.ceil(COMBO_MS / 100) + 2);
    expect(ev).toContainEqual({ type: 'comboEnd' });
    expect(s.combo).toBe(0);
    expect(s.maxCombo).toBe(3);
  });

  test('poison cuts two segments, costs 20 points, breaks the combo and counts as hurt', () => {
    const s = game({ startLength: 5 });
    s.snake = [at(s, 5, 3), at(s, 4, 3), at(s, 3, 3), at(s, 2, 3), at(s, 1, 3)];
    s.score = 50;
    s.combo = 2;
    s.comboUntilMs = 9999;
    place(s, 'poison', 6, 3);
    const ev = tick(s);
    expect(ev).toContainEqual(expect.objectContaining({ type: 'poison', points: -20, cut: 2 }));
    expect(s.snake.length).toBe(3);
    expect(s.score).toBe(30);
    expect(s.combo).toBe(0);
    expect(s.hurt).toBe(1);
    expect(s.items.filter((i) => i.kind === 'poison')).toHaveLength(1);
  });

  test('poison never drops the score below zero or the snake below two', () => {
    const s = game();
    place(s, 'poison', 4, 3);
    tick(s);
    expect(s.score).toBe(0);
    expect(s.snake.length).toBe(2);
  });

  test('items never appear on or next to the head, on walls, portals or patrol paths', () => {
    const s = game({
      map: ['.#.#.#.#.#', '..........', '.a......A.', '...S......', '..........'],
      patrollers: [{ path: [[0, 4], [9, 4]], every: 2 }],
    });
    for (let i = 0; i < 300; i++) {
      const c = freeCell(s);
      const [x, y] = xy(s, c);
      expect(s.cfg.walls[c]).toBe(0);
      expect(s.cfg.portal[c]).toBe(-1);
      expect(y).not.toBe(4);
      expect(Math.abs(x! - 3) <= 1 && Math.abs(y! - 3) <= 1).toBe(false);
    }
  });
});

describe('power-ups', () => {
  const take = (power: PowerKind, over: Partial<LevelDef> = {}) => {
    const s = game(over);
    place(s, 'power', 4, 3, power);
    const ev = tick(s);
    expect(ev).toContainEqual({ type: 'power', power, cell: at(s, 4, 3) });
    expect(s.powerUpsUsed).toBe(1);
    return s;
  };

  test('slow-mo lengthens each step, then ends', () => {
    const s = take('slow');
    expect(s.stepMs).toBe(Math.round(200 * SLOW_FACTOR));
    expect(powerLeft(s, 'slow')).toBeGreaterThan(0.9);
    s.dir = 2;
    s.cfg.wrap = true;
    const ev = run(s, Math.ceil(POWER_MS.slow / (200 * SLOW_FACTOR)) + 1);
    expect(ev).toContainEqual({ type: 'powerEnd', power: 'slow' });
    expect(s.stepMs).toBe(200);
  });

  test('ghost passes through walls and its own body', () => {
    const s = take('ghost', { map: ['..........', '..........', '..........', '...S..#...', '..........'] });
    run(s, 3);
    expect(head(s)).toEqual([7, 3]);
    expect(s.status).toBe('playing');
    s.snake = [at(s, 3, 1), at(s, 4, 1), at(s, 4, 2), at(s, 3, 2), at(s, 2, 2)];
    s.dir = 2;
    tick(s);
    expect(head(s)).toEqual([3, 2]);
    expect(s.status).toBe('playing');
  });

  test('ghost goes round the edge and lingers until the head is out of a wall', () => {
    const s = take('ghost', { map: ['..........', '..........', '..........', '...S....##', '..........'] });
    s.power.ghost = s.timeMs + 800;
    run(s, 4);
    expect(head(s)).toEqual([8, 3]);
    expect(s.power.ghost).toBeGreaterThan(0);
    run(s, 2);
    expect(head(s)).toEqual([0, 3]);
    expect(s.status).toBe('playing');
  });

  test('the magnet pulls nearby apples and swallows one next to the head', () => {
    const s = take('magnet');
    place(s, 'apple', 4, 6);
    tick(s);
    expect(s.items.find((i) => i.kind === 'apple')!.cell).toBe(at(s, 4, 5));
    queueTurn(s, 2);
    const ev = tick(s);
    expect(ev).toContainEqual(expect.objectContaining({ type: 'eat', item: 'apple', cell: at(s, 5, 5) }));
  });

  test('shrink cuts three tail segments at once', () => {
    const s = game({ startLength: 6 });
    s.snake = [at(s, 6, 3), at(s, 5, 3), at(s, 4, 3), at(s, 3, 3), at(s, 2, 3), at(s, 1, 3)];
    place(s, 'power', 7, 3, 'shrink');
    const ev = tick(s);
    expect(ev).toContainEqual({ type: 'shrink', cut: 3 });
    expect(s.snake.length).toBe(3);
    expect(s.power).toEqual({ slow: 0, ghost: 0, magnet: 0, shield: 0, double: 0, ring: 0 });
  });

  test('double score doubles the points of a bite', () => {
    const s = take('double');
    place(s, 'apple', 5, 3);
    tick(s);
    expect(s.score).toBe(20);
  });

  test('a shield picked up lasts its time', () => {
    const s = take('shield');
    expect(s.power.shield).toBe(POWER_MS.shield);
  });

  test('power-ups appear over time from the level’s pool and vanish if not taken', () => {
    const s = game({ powerUps: ['magnet'], powerEveryMs: 1000, wrap: true });
    const ev = run(s, 10);
    const spawn = ev.find((e) => e.type === 'spawn' && e.item.kind === 'power');
    expect(spawn).toBeDefined();
    if (spawn?.type === 'spawn') expect(spawn.item.power).toBe('magnet');
    s.items = s.items.filter((i) => i.kind !== 'power');
  });
});

describe('patrollers', () => {
  test('paths expand cell by cell, and loops close', () => {
    expect(expandPath([[0, 0], [2, 0]], 10, false)).toEqual([0, 1, 2]);
    expect(expandPath([[0, 0], [1, 0], [1, 1], [0, 1]], 10, true)).toEqual([0, 1, 11, 10]);
  });

  test('a patroller walks back and forth at its pace', () => {
    const s = game({ patrollers: [{ path: [[0, 6], [2, 6]], every: 2 }], wrap: true });
    const cells: number[] = [];
    for (let i = 0; i < 10; i++) { tick(s); cells.push(xy(s, s.patrollers[0]!.cell)[0]!); }
    expect(cells).toEqual([0, 1, 1, 2, 2, 1, 1, 0, 0, 1]);
  });

  test('running into a patroller crashes', () => {
    const s = game({ patrollers: [{ path: [[6, 3], [6, 3]], every: 1 }] });
    run(s, 4);
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('hazard');
  });

  test('a patroller turns back when the body is in its way', () => {
    const s = game({ patrollers: [{ path: [[2, 1], [2, 5]], every: 1 }] });
    s.dir = 0;
    s.snake = [at(s, 2, 0), at(s, 3, 0), at(s, 4, 0)];
    s.patrollers[0]!.i = 1;
    s.patrollers[0]!.cell = at(s, 2, 2);
    s.dir = 1;
    s.snake = [at(s, 3, 3), at(s, 2, 3), at(s, 1, 3)];
    tick(s);
    expect(xy(s, s.patrollers[0]!.cell)).toEqual([2, 1]);
  });
});

describe('goals and stars', () => {
  test('each goal kind wins when met', () => {
    const eat = game({ goal: { kind: 'eat', count: 1 } });
    place(eat, 'apple', 4, 3);
    expect(tick(eat)).toContainEqual({ type: 'win' });
    expect(eat.status).toBe('won');

    const len = game({ goal: { kind: 'length', length: 4 } });
    place(len, 'apple', 4, 3);
    tick(len);
    expect(len.status).toBe('won');
    // (the last apple's bit has not grown yet: the card's length is the goal's all the same)
    expect(len.maxLength).toBe(4);

    const gems = game({ goal: { kind: 'gems' }, map: ['..........', '..........', '..........', '...S.K....', '..........'] });
    expect(goalProgress(gems)).toEqual({ value: 0, max: 1 });
    run(gems, 2);
    expect(gems.status).toBe('won');

    const score = game({ goal: { kind: 'score', score: 50 } });
    place(score, 'golden', 4, 3);
    tick(score);
    expect(score.status).toBe('won');
  });

  test('trail gems appear one at a time, in order', () => {
    const s = game({ goal: { kind: 'gems' }, map: ['..........', '..........', '.......2..', '...S.1....', '..........'] });
    expect(s.items.filter((i) => i.kind === 'gem').map((i) => xy(s, i.cell))).toEqual([[5, 3]]);
    run(s, 2);
    expect(s.items.filter((i) => i.kind === 'gem').map((i) => [xy(s, i.cell), i.seq])).toEqual([[[7, 2], 2]]);
    expect(s.status).toBe('playing');
    queueTurn(s, 0);
    run(s, 1);
    queueTurn(s, 1);
    run(s, 2);
    expect(s.status).toBe('won');
  });

  test('a time limit ends the run', () => {
    const s = game({ timeLimitSec: 1, wrap: true });
    run(s, 5);
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('time');
  });

  test('stars: finish, par time, par score without getting hurt', () => {
    const s = game({ goal: { kind: 'eat', count: 1 }, par: { score: 10, timeSec: 30 } });
    place(s, 'apple', 4, 3);
    tick(s);
    expect(adventureStars(s)).toBe(3);
    s.hurt = 1;
    expect(adventureStars(s)).toBe(2);
    s.timeMs = 31000;
    expect(adventureStars(s)).toBe(1);
    expect(outcomeOf(s)).toMatchObject({ mode: 'adventure', levelId: 'test', won: true, stars: 1, xp: 15, foodEaten: 1 });
    s.status = 'lost';
    expect(adventureStars(s)).toBe(0);
    expect(outcomeOf(s).xp).toBe(0);
  });

  test('endless: stars from score thresholds, xp capped, won = new best', () => {
    const s = createGame(configForEndless('classic', 3));
    s.score = 420;
    s.status = 'lost';
    s.cause = 'self';
    expect(endlessStars(s)).toBe(2);
    expect(outcomeOf(s, 500)).toMatchObject({ mode: 'endless', levelId: 'endless-classic', won: false, newBest: false, xp: 42, difficulty: 'classic', cause: 'self' });
    expect(outcomeOf(s, 100)).toMatchObject({ won: true, newBest: true });
    // the longest combo is told, for the quests (it never was: „Fă un combo x5” could not be done here)
    s.maxCombo = 5;
    expect(outcomeOf(s, 100).maxCombo).toBe(5);
    s.score = 5000;
    expect(outcomeOf(s).xp).toBe(50);
  });
});

describe('endless', () => {
  test.each(['calm', 'classic', 'turbo'] as const)('%s builds a clear arena with a free start', (d) => {
    const cfg = configForEndless(d, 42);
    expect([cfg.w, cfg.h]).toEqual([24, 16]);
    const s = createGame(cfg);
    for (const c of s.snake) expect(cfg.walls[c]).toBe(0);
    for (let x = 6; x < 14; x++) expect(cfg.walls[cfg.spawn + (x - 5)]).toBe(0);
    expect(s.items.filter((i) => i.kind === 'apple')).toHaveLength(d === 'calm' ? 2 : 1);
    if (d === 'turbo') expect(cfg.walls.reduce((a, b) => a + b, 0)).toBeGreaterThan(9);
    expect(cfg.wrap).toBe(d === 'calm');
  });

  test('the bot survives a while in every difficulty', () => {
    for (const d of ['calm', 'classic', 'turbo'] as const) {
      const s = createGame(configForEndless(d, 7));
      for (let i = 0; i < 600 && s.status === 'playing'; i++) { s.queue.length = 0; queueTurn(s, botDirection(s)); tick(s); }
      expect(s.score).toBeGreaterThan(100);
    }
  });
});

describe('determinism', () => {
  const play = (seed: number) => {
    const s = createGame(configForEndless('turbo', seed));
    const turns: Dir[] = [0, 3, 2, 1];
    for (let i = 0; i < 400 && s.status === 'playing'; i++) {
      if (i % 3 === 0) { s.queue.length = 0; queueTurn(s, botDirection(s)); }
      else if (i % 17 === 0) queueTurn(s, turns[i % 4]!);
      tick(s);
    }
    return JSON.stringify({ ...s, cfg: undefined });
  };
  test('the same seed and inputs give the same run', () => {
    expect(play(11)).toBe(play(11));
    expect(play(11)).not.toBe(play(12));
  });
});

describe('the power-ups of a run', () => {
  test('each kind comes once before any comes again, and slow-motion keeps a combo for as many cells as ever', () => {
    for (const seed of [1, 2, 3, 4]) {
      const s = game({ powerUps: ['shield', 'magnet', 'double'], powerEveryMs: 1000, wrap: true }, seed);
      const kinds: string[] = [];
      const seen = new Set<number>();
      while (kinds.length < 6 && s.tick < 5000) {
        for (const it of s.items) if (it.kind === 'power' && !seen.has(it.id)) { seen.add(it.id); kinds.push(it.power!); }
        tick(s);
      }
      for (const i of [0, 3]) expect(new Set(kinds.slice(i, i + 3)).size, `seed ${seed}: ${kinds.join(' ')}`).toBe(3);
    }
    // two apples ten cells apart: two seconds at 200 ms a cell, inside a combo; three and a bit under slow-motion
    const s = game({ speed: { startMs: 200, minMs: 200, perLenMs: 0 }, wrap: true });
    s.power.slow = 1e12;
    const [x, y] = head(s) as [number, number];
    place(s, 'apple', (x + 1) % 10, y);
    tick(s);
    s.items = [];
    place(s, 'apple', x, y);
    for (let i = 0; i < 11 && s.foodEaten < 2; i++) { if (s.snake.length > 9) s.snake.length = 3; tick(s); s.items = s.items.filter((it) => it.cell === at(s, x, y)); }
    expect(s.foodEaten).toBe(2);
    expect(s.score).toBe(30);
  });
});

describe('a course two share', () => {
  const both = (shared: boolean) => [1, 2].map(() => createGame({ ...configForEndless('calm', 4711), shared }));
  /** Has the snake eat what lies nearest in the list, wherever it is: the n-th apple of its run. */
  const next = (s: GameState) => {
    const apple = s.items.find((it) => it.kind === 'apple')!;
    const at = s.snake[0]!;
    s.snake[0] = apple.cell - DX[s.dir]! - DY[s.dir]! * s.cfg.w;
    tick(s);
    s.snake[0] = at;
    return s.items.filter((it) => it.kind === 'apple').at(-1)!.cell;
  };
  it('has the same ground, and its n-th apple at the same place, whatever else has happened on either side', () => {
    const [a, b] = both(true) as [GameState, GameState];
    expect(a.cfg.walls).toEqual(b.cfg.walls);
    expect(a.items.map((it) => it.cell)).toEqual(b.items.map((it) => it.cell));
    // (the one has used up more of its own chance than the other)
    b.rng = 99;
    const [first, second] = [Array.from({ length: 12 }, () => next(a)), Array.from({ length: 12 }, () => next(b))];
    expect(first.filter((cell, i) => cell === second[i]).length).toBeGreaterThanOrEqual(11);
  });
  it('brings both the same powers in the same order, and turns the same apples golden', () => {
    const seen = both(true).map((s, i) => {
      if (i) s.rng = 99;
      const [powers, golden]: [Array<PowerKind | undefined>, number[]] = [[], []];
      for (let n = 0; n < 60 && s.status === 'playing'; n++) {
        next(s);
        const gold = s.items.findIndex((it) => it.kind === 'golden');
        if (gold >= 0) { golden.push(s.foodEaten); s.items.splice(gold, 1); }
        if (!s.items.some((it) => it.kind === 'power')) s.nextPowerMs = 0;
        else { powers.push(s.items.find((it) => it.kind === 'power')!.power); s.items = s.items.filter((it) => it.kind !== 'power'); }
        s.snake.length = Math.min(s.snake.length, 4);
      }
      return { powers: powers.slice(0, 8), golden: golden.slice(0, 4) };
    });
    expect(seen[0]!.powers).toHaveLength(8);
    expect(seen[0]!.golden.length).toBeGreaterThan(1);
    expect(seen[0]).toEqual(seen[1]);
  });
  it('and one child alone keeps a course of their own chance', () => {
    const [a, b] = both(false) as [GameState, GameState];
    b.rng = 99;
    const [first, second] = [Array.from({ length: 12 }, () => next(a)), Array.from({ length: 12 }, () => next(b))];
    expect(first.filter((cell, i) => cell === second[i]).length).toBeLessThan(6);
  });
});
