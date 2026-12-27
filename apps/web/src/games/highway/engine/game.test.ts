import { describe, expect, it } from 'vitest';
import { configForEndless, configFromLevel, forTwo } from './config';
import { botSteer } from './bot';
import { COMBO_MS, FIRST_WAVE, LANE_SPEED, PLAYER, POINTS, POWER_MS, SAFE_MS, SLOW_FACTOR, STEP_MS, createGame, goalMet, powerLeft, powerOn, steer, tick } from './game';
import { adventureStars, endlessStars, goalProgress, outcomeOf, xpFor } from './scoring';
import type { GameConfig, GameState, HighwayEvent, Item, LevelDef, Vehicle } from './types';

const LEVEL: LevelDef = {
  id: 't-1', unit: 1, index: 1, title: { ro: 'Probă', en: 'Test' }, lanes: 3,
  goal: { kind: 'distance', cells: 60 }, speed: { start: 5, max: 5, accel: 0 },
  traffic: { gap: 10, block: [1, 1] }, carrots: 1, par: { score: 30, carrots: 3, seconds: 0 },
};
/** An empty road: nothing is made, so a test places what it needs. */
const empty = (over: Partial<GameConfig> = {}): GameState => {
  const s = createGame({ ...configFromLevel(LEVEL), ...over });
  s.spawnDone = true;
  return s;
};
const car = (s: GameState, x: number, y: number, over: Partial<Vehicle> = {}): Vehicle => {
  const v: Vehicle = { id: s.nextId++, kind: 'car', x, y, len: 1.5, paint: 0, to: -1, vy: 0, passed: false, ...over };
  s.vehicles.push(v);
  return v;
};
const item = (s: GameState, x: number, y: number, over: Partial<Item> = {}): Item => {
  const it: Item = { id: s.nextId++, kind: 'carrot', x, y, bornMs: 0, ...over };
  s.items.push(it);
  return it;
};
const run = (s: GameState, ticks: number): HighwayEvent[] => {
  const all: HighwayEvent[] = [];
  for (let i = 0; i < ticks && s.status === 'playing'; i++) all.push(...tick(s));
  return all;
};
const seconds = (n: number) => Math.round((n * 1000) / STEP_MS);

describe('the road', () => {
  it('starts in the middle lane at the level\'s speed', () => {
    const s = empty();
    expect(s.lane).toBe(1);
    expect(s.y).toBe(1);
    run(s, seconds(1));
    expect(s.dist).toBeCloseTo(5, 1);
  });

  it('speeds up by the level\'s acceleration, never past its top speed', () => {
    const s = empty({ speed: { start: 4, max: 6, accel: 1 } });
    run(s, seconds(1.5));
    expect(s.speed).toBeGreaterThan(5);
    run(s, seconds(4));
    expect(s.speed).toBeCloseTo(6, 1);
  });

  it('is the same road for the same seed, and another for another', () => {
    const a = createGame(configFromLevel(LEVEL, 7));
    const b = createGame(configFromLevel(LEVEL, 7));
    const c = createGame(configFromLevel(LEVEL, 8));
    run(a, 120); run(b, 120); run(c, 120);
    expect(a.vehicles).toEqual(b.vehicles);
    expect(a.items).toEqual(b.items);
    expect(c.vehicles).not.toEqual(a.vehicles);
  });

  it('leaves the start clear and always one lane open in a wave', () => {
    const s = createGame(configFromLevel({ ...LEVEL, lanes: 5, traffic: { gap: 9, block: [4, 4], trucks: 0.5 }, goal: { kind: 'distance', cells: 400 } }, 3));
    run(s, 1);
    expect(Math.min(...s.vehicles.map((v) => v.x))).toBeGreaterThan(FIRST_WAVE - 1);
    // waves stand a gap apart: group the vehicles by their wave and count the lanes taken
    const waves = new Map<number, Set<number>>();
    for (const v of s.vehicles) {
      const k = Math.round((v.x - FIRST_WAVE) / 9);
      waves.set(k, (waves.get(k) ?? new Set()).add(v.y));
    }
    for (const lanes of waves.values()) expect(lanes.size).toBeLessThanOrEqual(4);
  });
});

describe('steering', () => {
  it('moves a lane in about a ninth of a second and stays on the road', () => {
    const s = empty();
    expect(steer(s, -1)).toBe(true);
    expect(s.lane).toBe(0);
    run(s, Math.ceil(60 / LANE_SPEED) + 1);
    expect(s.y).toBe(0);
    expect(steer(s, -1)).toBe(false);
    expect(s.lane).toBe(0);
  });

  it('takes a second press before the car arrives as a lane more', () => {
    const s = empty({ lanes: 5 });
    steer(s, 1); run(s, 2); steer(s, 1);
    expect(s.lane).toBe(4);
    run(s, 20);
    expect(s.y).toBe(4);
  });

  it('does nothing once the run is over', () => {
    const s = empty();
    s.status = 'lost';
    expect(steer(s, 1)).toBe(false);
  });
});

describe('traffic', () => {
  it('ends the run on a vehicle in the car\'s lane', () => {
    const s = empty();
    const v = car(s, 3, 1);
    const ev = run(s, seconds(2));
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('traffic');
    expect(s.crashId).toBe(v.id);
    expect(ev.map((e) => e.type)).toEqual(expect.arrayContaining(['crash', 'lose']));
  });

  it('lets the car by in the next lane, and counts the vehicle as passed', () => {
    const s = empty();
    car(s, 3, 0);
    const ev = run(s, seconds(2.5));
    expect(s.status).toBe('playing');
    expect(s.passed).toBe(1);
    expect(s.score).toBe(POINTS.pass);
    expect(ev.filter((e) => e.type === 'pass')).toHaveLength(1);
  });

  it('forgives a near miss: the cars meet a little inside their drawings', () => {
    const s = empty();
    // side by side, the lanes two thirds of a lane apart: no bump
    car(s, 3, 1.7);
    run(s, seconds(2.5));
    expect(s.status).toBe('playing');
  });

  it('moves a mover across once the car is near, into the lane it indicated', () => {
    const s = empty();
    const v = car(s, 12, 0, { kind: 'mover', to: 1 });
    run(s, 10);
    expect(v.y).toBe(0);
    while (v.x - s.dist > 6.5 && s.status === 'playing') tick(s);
    expect(v.vy).toBe(1);
    steer(s, 1); // out of its way
    run(s, seconds(1));
    expect(v.y).toBe(1);
    expect(v.to).toBe(-1);
  });

  it('drops what is far behind', () => {
    const s = empty();
    car(s, 2, 0);
    item(s, 2, 2);
    run(s, seconds(6));
    expect(s.vehicles).toHaveLength(0);
    expect(s.items).toHaveLength(0);
  });
});

describe('carrots and the combo', () => {
  it('gathers a carrot in the car\'s lane, and not one in another', () => {
    const s = empty();
    item(s, 2, 1);
    item(s, 3, 0);
    const ev = run(s, seconds(1.5));
    expect(s.carrots).toBe(1);
    expect(s.score).toBe(POINTS.carrot);
    expect(ev.find((e) => e.type === 'carrot')).toMatchObject({ golden: false, points: 10, multiplier: 1 });
  });

  it('counts carrots one after another as a combo, up to five', () => {
    const s = empty();
    for (let i = 0; i < 7; i++) item(s, 2 + i * 0.8, 1);
    run(s, seconds(3));
    expect(s.carrots).toBe(7);
    expect(s.maxCombo).toBe(5);
    expect(s.score).toBe(10 * (1 + 2 + 3 + 4 + 5 + 5 + 5));
  });

  it('ends the combo when no carrot comes in time', () => {
    const s = empty();
    item(s, 2, 1);
    const ev = run(s, seconds(1) + Math.ceil(COMBO_MS / STEP_MS) + 2);
    expect(s.combo).toBe(0);
    expect(ev.some((e) => e.type === 'comboEnd')).toBe(true);
  });

  it('pays five times for a golden carrot', () => {
    const s = empty();
    item(s, 2, 1, { kind: 'golden' });
    run(s, seconds(1));
    expect(s.score).toBe(POINTS.golden);
  });
});

describe('power-ups', () => {
  it('breaks the shield on a bump, clears the vehicle and keeps the car safe for a moment', () => {
    const s = empty();
    item(s, 1.5, 1, { kind: 'power', power: 'shield' });
    car(s, 5, 1);
    car(s, 6.2, 1);
    const ev = run(s, seconds(2.2));
    expect(s.status).toBe('playing');
    expect(s.hurt).toBe(1);
    expect(s.powerUpsUsed).toBe(1);
    expect(powerOn(s, 'shield')).toBe(false);
    expect(ev.some((e) => e.type === 'shieldBreak')).toBe(true);
    expect(s.vehicles).toHaveLength(1);
    expect(SAFE_MS).toBeGreaterThan(1000);
  });

  it('pulls carrots across with the magnet', () => {
    const s = empty();
    item(s, 1, 1, { kind: 'power', power: 'magnet' });
    item(s, 5, 2);
    run(s, seconds(1.6));
    expect(s.carrots).toBe(1);
  });

  it('brakes the road with slow-motion and lets go when it ends', () => {
    const s = empty();
    item(s, 1, 1, { kind: 'power', power: 'slow' });
    run(s, seconds(2));
    expect(s.speed).toBeCloseTo(3, 1);
    expect(powerLeft(s, 'slow')).toBeGreaterThan(0);
    run(s, Math.ceil(POWER_MS.slow / STEP_MS));
    expect(s.speed).toBeCloseTo(5, 1);
    expect(powerLeft(s, 'slow')).toBe(0);
  });

  it('doubles the points with ×2', () => {
    const s = empty();
    item(s, 1, 1, { kind: 'power', power: 'double' });
    item(s, 3, 1);
    car(s, 4, 0);
    run(s, seconds(2.5));
    expect(s.score).toBe(POINTS.carrot * 2 + POINTS.pass * 2);
  });
});

describe('goals, stars and the report', () => {
  it('wins at the distance, and stops making waves before the line', () => {
    const s = createGame(configFromLevel({ ...LEVEL, goal: { kind: 'distance', cells: 40 } }));
    run(s, seconds(1));
    expect(s.spawnDone).toBe(true);
    s.vehicles.length = 0;
    const ev = run(s, seconds(10));
    expect(s.status).toBe('won');
    expect(ev.at(-1)).toEqual({ type: 'win' });
    expect(goalProgress(s)).toEqual({ value: 40, max: 40 });
  });

  it('wins on carrots, on passes and on score', () => {
    const a = empty({ goal: { kind: 'carrots', count: 2 } });
    item(a, 2, 1); item(a, 3, 1);
    run(a, seconds(1));
    expect(a.status).toBe('won');
    const b = empty({ goal: { kind: 'pass', count: 1 } });
    car(b, 2, 0);
    run(b, seconds(2));
    expect(b.status).toBe('won');
    const c = empty({ goal: { kind: 'score', score: 50 } });
    item(c, 2, 1, { kind: 'golden' });
    run(c, seconds(1));
    expect(goalMet(c)).toBe(true);
  });

  it('counts the last car passed when a bump comes in the same step, whichever car came first (D-243)', () => {
    for (const bumpFirst of [false, true]) {
      const s = empty({ goal: { kind: 'pass', count: 1 } });
      run(s, 30);
      // one a hair from being passed in the next lane, one a hair from the bumper in the car's own
      const past = () => car(s, s.dist - (PLAYER.len + 1.5) / 2 + 0.001, 0);
      const ahead = () => car(s, s.dist + 1.3, 1);
      if (bumpFirst) { ahead(); past(); } else { past(); ahead(); }
      const ev = tick(s).map((e) => e.type);
      expect([bumpFirst, s.status, s.passed, ev.includes('crash')]).toEqual([bumpFirst, 'won', 1, false]);
    }
  });

  it('loses when the time runs out', () => {
    const s = empty({ goal: { kind: 'carrots', count: 5 }, timeLimitMs: 1000 });
    run(s, seconds(1.1));
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('time');
  });

  it('gives a star for finishing, one for the carrots and one for a clean score', () => {
    const s = empty({ goal: { kind: 'distance', cells: 12 } });
    for (let i = 0; i < 3; i++) item(s, 2 + i, 1);
    run(s, seconds(4));
    expect(s.status).toBe('won');
    expect(adventureStars(s)).toBe(3);
    s.hurt = 1;
    expect(adventureStars(s)).toBe(2);
    s.carrots = 0;
    expect(adventureStars(s)).toBe(1);
    expect(xpFor(s, 1)).toBe(15);
  });

  it('reports the run in the platform\'s terms', () => {
    const s = empty({ goal: { kind: 'carrots', count: 1 } });
    item(s, 2, 1);
    run(s, seconds(1));
    expect(outcomeOf(s)).toMatchObject({ mode: 'adventure', levelId: 't-1', won: true, stars: 1, score: 10, foodEaten: 1, maxLength: 0, maxCombo: 1, xp: 15 });
    const lost = empty();
    car(lost, 2, 1);
    run(lost, seconds(1));
    expect(outcomeOf(lost)).toMatchObject({ won: false, stars: 0, xp: 0, cause: 'traffic' });
  });

  it('in endless has no goal, counts stars by score and wins on a new best', () => {
    const s = createGame(configForEndless('calm', 5));
    expect(goalProgress(s)).toBeNull();
    s.score = 1200;
    expect(endlessStars(s)).toBe(2);
    s.status = 'lost';
    expect(outcomeOf(s, 1000)).toMatchObject({ mode: 'endless', won: true, newBest: true, difficulty: 'calm', xp: 50 });
    expect(outcomeOf(s, 2000).won).toBe(false);
  });

  it('keeps the car\'s size in step with its lane: two cars never fit side by side in one', () => {
    expect(PLAYER.wid).toBeLessThan(1);
    expect(PLAYER.wid * 2).toBeGreaterThan(1);
  });
});

describe('the power-ups of a run', () => {
  it('each kind comes once before any comes again', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const kinds: string[] = [];
      const seen = new Set<number>();
      const s = createGame({ ...configFromLevel(LEVEL, seed), goal: null, speed: { start: 5, max: 5, accel: 0 }, powerUps: ['shield', 'magnet', 'double'], powerEvery: 12 });
      while (kinds.length < 6 && s.timeMs < 200_000) { s.safeUntilMs = 1e12; tick(s); for (const it of s.items) if (it.kind === 'power' && !seen.has(it.id)) { seen.add(it.id); kinds.push(it.power!); } }
      expect(kinds.length).toBeGreaterThanOrEqual(6);
      for (let i = 0; i + 3 <= 6; i += 3) expect(new Set(kinds.slice(i, i + 3)).size, `seed ${seed}: ${kinds.join(' ')}`).toBe(3);
    }
  });
});

describe('slow-motion', () => {
  it('slows a car that changes lane as well as the road, and keeps a combo as many cells as ever', () => {
    const across = (slow: boolean) => {
      const s = empty();
      if (slow) { s.power.slow = 1e12; run(s, seconds(4)); }
      const v = car(s, s.dist + 6, 0, { kind: 'mover', to: 1 });
      run(s, 12);
      return v.y;
    };
    expect(across(true) / across(false)).toBeCloseTo(SLOW_FACTOR, 1);

    const s = empty();
    s.power.slow = 1e12;
    run(s, seconds(4));
    // (what lies on the road drifts on at half the car's speed)
    const apart = (5 * 0.5 * COMBO_MS * 0.8) / 1000;
    for (const d of [2, 2 + apart]) item(s, s.dist + d, 1);
    run(s, seconds(6));
    expect(s.carrots).toBe(2);
    expect(s.maxCombo).toBe(2);
  });
});

describe('a road two share (screens/Duo/both)', () => {
  /** A round of forty seconds: how far the car was after each step, and all that came along the road, in its order. */
  const drive = (s: GameState, turns: (s: GameState, i: number) => number | null) => {
    const [far, road, seen]: [number[], unknown[], Set<number>] = [[], [], new Set()];
    for (let i = 0; i < 2400; i++) {
      s.spare = 1;
      const d = turns(s, i);
      if (d) steer(s, d as -1 | 1);
      tick(s);
      far.push(s.dist);
      for (const x of [...s.vehicles, ...s.items].sort((a, b) => a.id - b.id)) if (!seen.has(x.id)) { seen.add(x.id); road.push('len' in x ? [x.kind, x.x, x.y, x.to, x.paint] : [x.kind, x.power, x.x, x.y]); }
    }
    return { far, road, hurt: s.hurt };
  };
  it.each(['calm', 'classic', 'turbo'] as const)('%s: one who drives well and one who never steers are side by side the whole round, on the same road', (pace) => {
    for (const seed of [3, 4711]) {
      const [well, badly] = [drive(createGame(forTwo(configForEndless(pace, seed))), botSteer), drive(createGame(forTwo(configForEndless(pace, seed))), () => null)];
      expect(well.road.length).toBeGreaterThan(30);
      expect(badly.hurt).toBeGreaterThan(well.hurt);
      expect(badly.far).toEqual(well.far);
      expect(badly.road).toEqual(well.road);
    }
  });
});
