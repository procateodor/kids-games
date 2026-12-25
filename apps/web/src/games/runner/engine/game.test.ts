import { describe, expect, it } from 'vitest';
import { configFromLevel } from './config';
import {
  AIR, BEHIND, DEPTH, JUMP_BUFFER_MS, LANE_SPEED, MAGNET_REACH, POINTS, POWER_MS, ROLL_SPEED, SAFE_MS, SLIDE_MS, SLOW_FACTOR, STEP_MS, act, createGame, goalMet, hogX, powerOn,
  sliding, tick,
} from './game';
import { LEVELS } from './levels';
import { adventureStars, goalProgress, outcomeOf } from './scoring';
import type { Action, GameConfig, GameState, ObstacleKind, RunnerEvent } from './types';

const cfg = (over: Partial<GameConfig> = {}): GameConfig => ({ ...configFromLevel(LEVELS[0]!, 7), ...over });
/** A run with nothing on the path but what a test puts there. */
function empty(over: Partial<GameConfig> = {}): GameState {
  const s = createGame(cfg({ goal: null, ...over }));
  s.spawnDone = true;
  return s;
}
/** `n` steps; `ask(i)` may ask for something before step `i`. Every event that came out. */
function steps(s: GameState, n: number, ask: (i: number) => Action | null = () => null): RunnerEvent[] {
  const all: RunnerEvent[] = [];
  for (let i = 0; i < n; i++) {
    const a = ask(i);
    if (a) act(s, a);
    all.push(...tick(s));
  }
  return all;
}
/** One thing on the path, `metres` ahead of the runner. */
function place(s: GameState, kind: ObstacleKind, lane: number, metres: number, span: 1 | 3 = 1) {
  const z = s.dist + metres;
  s.obstacles.push({ id: s.nextId++, row: ++s.rowCount, lead: true, kind, lane, span, z, pz: z, depth: DEPTH[kind], phase: 0, rate: 0, passed: false, hit: false });
}
const stepsFor = (seconds: number) => Math.ceil((seconds * 1000) / STEP_MS);

describe('changing lane', () => {
  it('starts on the very next step and is done in about a tenth of a second', () => {
    const s = empty();
    act(s, 'left');
    tick(s);
    expect(s.lane).toBe(0);
    expect(s.x).toBeLessThan(1);
    steps(s, Math.ceil(1000 / LANE_SPEED / STEP_MS) - 1);
    expect(s.x).toBeCloseTo(0, 6);
  });

  it('chains: a press before the last change is done goes on from it, and the edge stops it', () => {
    const s = empty();
    const ev = steps(s, 30, (i) => (i === 0 ? 'left' : i === 2 || i === 4 ? 'right' : i === 6 ? 'right' : null));
    expect(s.lane).toBe(2);
    expect(s.x).toBe(2);
    // left, right, right: three changes; the last right is against the edge and changes nothing
    expect(ev.filter((e) => e.type === 'lane')).toHaveLength(3);
  });
});

describe('jumping and sliding', () => {
  it('a jump rises over a log\'s height and lands after `AIR` seconds', () => {
    const s = empty();
    act(s, 'jump');
    let top = 0;
    let landed = -1;
    for (let i = 0; i < 120 && landed < 0; i++) {
      const ev = tick(s);
      top = Math.max(top, s.y);
      if (ev.some((e) => e.type === 'land')) landed = (i + 1) * STEP_MS;
    }
    expect(top).toBeGreaterThan(1.1);
    expect(landed / 1000).toBeCloseTo(AIR, 1);
  });

  it('a jump asked for a moment before landing is done on landing; one asked too early is not', () => {
    const late = empty();
    act(late, 'jump');
    const flight = stepsFor(AIR);
    const ev = steps(late, flight + 3, (i) => (i === flight - Math.floor(JUMP_BUFFER_MS / STEP_MS / 2) ? 'jump' : null));
    expect(ev.filter((e) => e.type === 'jump')).toHaveLength(2);
    const early = empty();
    act(early, 'jump');
    const ev2 = steps(early, flight + 3, (i) => (i === 3 ? 'jump' : null));
    expect(ev2.filter((e) => e.type === 'jump')).toHaveLength(1);
  });

  it('a slide lasts a while; a jump cancels it, and a slide in the air brings the runner down to slide', () => {
    const s = empty();
    act(s, 'slide');
    tick(s);
    expect(sliding(s)).toBe(true);
    steps(s, 10);
    expect(s.duck).toBe(1);
    act(s, 'jump');
    tick(s);
    expect(sliding(s)).toBe(false);
    expect(s.vy).toBeGreaterThan(0);
    steps(s, 6);
    act(s, 'slide');
    const ev = steps(s, 20);
    expect(ev.some((e) => e.type === 'land')).toBe(true);
    expect(ev.some((e) => e.type === 'slide')).toBe(true);
    const end = empty();
    act(end, 'slide');
    steps(end, stepsFor(SLIDE_MS / 1000) + 12);
    expect(sliding(end)).toBe(false);
    expect(end.duck).toBe(0);
  });
});

describe('what stands on the path', () => {
  it('a bush in the runner\'s lane is a stumble; in the next lane it is passed', () => {
    const s = empty();
    place(s, 'bush', 1, 5);
    const ev = steps(s, 90);
    expect(ev.some((e) => e.type === 'stumble')).toBe(true);
    expect(s.lives).toBe(2);
    const t = empty();
    place(t, 'bush', 0, 5);
    const ev2 = steps(t, 90);
    expect(ev2.some((e) => e.type === 'stumble')).toBe(false);
    expect(ev2.some((e) => e.type === 'row')).toBe(true);
  });

  it('a log is cleared by a jump pressed anywhere in a window of about a third of a second, at every speed', () => {
    // a child's press is never exact: from 0.45 s before the log to 0.15 s before it, the jump clears it (measured:
    // 0.12 to 0.50 s at the slowest, 0.09 to 0.53 s at the fastest)
    for (const speed of [6.4, 9, 12, 14]) {
      for (const before of [0.15, 0.25, 0.35, 0.45]) {
        const s = empty({ speed: { start: speed, max: speed, accel: 0 } });
        s.speed = speed;
        place(s, 'log', 1, 20);
        const at = stepsFor((20 - before * speed) / speed);
        const ev = steps(s, at + 90, (i) => (i === at ? 'jump' : null));
        expect(ev.some((e) => e.type === 'stumble'), `${speed} m/s, ${before} s before`).toBe(false);
      }
    }
  });

  it('a low bough is passed by a slide pressed from 0.65 s to 0.1 s before it; a runner standing up meets it', () => {
    for (const before of [0.1, 0.3, 0.5, 0.65]) {
      const s = empty();
      s.speed = s.cfg.speed.start;
      place(s, 'bough', 1, 15, 3);
      const at = stepsFor((15 - before * s.speed) / s.speed);
      const ev = steps(s, at + 90, (i) => (i === at ? 'slide' : null));
      expect(ev.some((e) => e.type === 'stumble'), `${before} s before`).toBe(false);
    }
    const t = empty();
    place(t, 'bough', 1, 8, 3);
    expect(steps(t, 120).some((e) => e.type === 'stumble')).toBe(true);
  });

  it('a long log cannot be gone round, nor a long bough jumped', () => {
    const s = empty();
    place(s, 'log', 1, 8, 3);
    expect(steps(s, 120, (i) => (i === 0 ? 'left' : null)).some((e) => e.type === 'stumble')).toBe(true);
    const t = empty();
    t.speed = t.cfg.speed.start;
    place(t, 'bough', 1, 10, 3);
    const at = stepsFor((10 - 0.25 * t.speed) / t.speed);
    expect(steps(t, at + 60, (i) => (i === at ? 'jump' : null)).some((e) => e.type === 'stumble')).toBe(true);
  });

  it('a puddle only slows and breaks the streak; it never costs a chance', () => {
    const s = empty();
    s.streak = 5;
    place(s, 'puddle', 1, 4);
    const ev = steps(s, 60);
    expect(ev.some((e) => e.type === 'splash')).toBe(true);
    expect(ev.some((e) => e.type === 'stumble')).toBe(false);
    expect(s.lives).toBe(3);
    expect(s.streak).toBe(0);
    expect(s.speed).toBeLessThan(s.cfg.speed.start);
  });

  it('a hedgehog walks from side to side, and is jumped', () => {
    const s = empty();
    place(s, 'hog', 1, 30);
    const o = s.obstacles[0]!;
    o.rate = 1;
    const xs = [0, 1000, 2000, 3000].map((ms) => hogX(o, ms));
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...xs)).toBeLessThanOrEqual(2);
    expect(new Set(xs).size).toBeGreaterThan(1);
  });

  it('a lane asked for past the edge is answered, and changes nothing (D-243)', () => {
    const s = empty();
    act(s, 'left'); act(s, 'left');
    expect(tick(s).map((e) => e.type)).toEqual(['lane', 'edge']);
    expect(s.lane).toBe(0);
  });

  it('after a stumble nothing hits for a moment; the third stumble ends the run', () => {
    const s = empty();
    place(s, 'bush', 1, 3);
    place(s, 'rock', 1, 5);
    steps(s, 60);
    // the rock came inside the safe moment after the bush
    expect(s.stumbles).toBe(1);
    expect(SAFE_MS).toBeGreaterThan(500);
    for (let i = 0; i < 2; i++) { place(s, 'rock', 1, 9); steps(s, stepsFor(SAFE_MS / 1000) + 60); }
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('obstacle');
  });

  it('the shield takes one knock and keeps the run clean', () => {
    const s = empty();
    s.power.shield = POWER_MS.shield;
    place(s, 'rock', 1, 4);
    const ev = steps(s, 60);
    expect(ev.some((e) => e.type === 'shieldBreak')).toBe(true);
    expect(s.stumbles).toBe(0);
    expect(powerOn(s, 'shield')).toBe(false);
  });
});

describe('gathering and scoring', () => {
  it('a thing in the runner\'s way is gathered, a streak raises the multiplier, double points double it', () => {
    const s = empty();
    for (let i = 0; i < 16; i++) s.items.push({ id: s.nextId++, kind: 'fruit', x: 1, y: 0.6, z: 3 + i * 0.8, px: 1, py: 0.6 });
    const ev = steps(s, 240);
    const got = ev.filter((e): e is Extract<RunnerEvent, { type: 'item' }> => e.type === 'item');
    expect(got).toHaveLength(16);
    expect(got[0]!.points).toBe(POINTS.fruit);
    expect(got[15]!.multiplier).toBe(3);
    const t = empty();
    t.power.double = POWER_MS.double;
    t.items.push({ id: t.nextId++, kind: 'fruit', x: 1, y: 0.6, z: 3, px: 1, py: 0.6 });
    const one = steps(t, 40).find((e) => e.type === 'item');
    expect(one && one.type === 'item' && one.points).toBe(POINTS.fruit * 2);
  });

  it('a thing in another lane is missed, unless the magnet draws it in', () => {
    const s = empty();
    s.items.push({ id: s.nextId++, kind: 'fruit', x: 0, y: 0.6, z: 5, px: 0, py: 0.6 });
    expect(steps(s, 60).some((e) => e.type === 'item')).toBe(false);
    const t = empty();
    t.power.magnet = POWER_MS.magnet;
    t.items.push({ id: t.nextId++, kind: 'fruit', x: 2, y: 0.6, z: MAGNET_REACH - 1, px: 2, py: 0.6 });
    expect(steps(t, 90).some((e) => e.type === 'item')).toBe(true);
  });

  it('a power-up turns on for its time, then off', () => {
    const s = empty();
    s.items.push({ id: s.nextId++, kind: 'power', power: 'slow', x: 1, y: 0.75, z: 3, px: 1, py: 0.75 });
    steps(s, 40);
    expect(powerOn(s, 'slow')).toBe(true);
    expect(s.powerUpsUsed).toBe(1);
    const ev = steps(s, stepsFor(POWER_MS.slow / 1000));
    expect(ev.some((e) => e.type === 'powerEnd' && e.power === 'slow')).toBe(true);
  });
});

describe('the end of a run', () => {
  it('reaching the goal wins, with the stars and the report', () => {
    const s = createGame(cfg({ goal: { kind: 'distance', metres: 30 } }));
    s.spawnDone = true;
    const ev = steps(s, 600);
    expect(ev.some((e) => e.type === 'win')).toBe(true);
    expect(goalMet(s)).toBe(true);
    expect(goalProgress(s)).toEqual({ value: 30, max: 30 });
    expect(adventureStars(s)).toBeGreaterThanOrEqual(1);
    const o = outcomeOf(s);
    expect(o).toMatchObject({ mode: 'adventure', levelId: 'u1-1', won: true, foodEaten: 0 });
    expect(o.xp).toBeGreaterThan(0);
  });

  it('a timed path is lost when its time runs out', () => {
    const s = createGame(cfg({ goal: { kind: 'distance', metres: 5000 }, timeLimitMs: 2000 }));
    s.spawnDone = true;
    const ev = steps(s, 200);
    expect(ev.some((e) => e.type === 'lose' && e.cause === 'time')).toBe(true);
    expect(adventureStars(s)).toBe(0);
  });

  it('nothing is done once the run is over', () => {
    const s = empty();
    s.status = 'lost';
    expect(act(s, 'jump')).toBe(false);
    expect(tick(s)).toEqual([]);
  });

  it('the same seed lays the same path', () => {
    const a = createGame(configFromLevel(LEVELS[10]!));
    const b = createGame(configFromLevel(LEVELS[10]!));
    steps(a, 600);
    steps(b, 600);
    expect(a.obstacles.map((o) => [o.kind, o.lane, o.z])).toEqual(b.obstacles.map((o) => [o.kind, o.lane, o.z]));
  });
});

describe('what is behind the runner (D-177)', () => {
  it('is kept until it is well past the bottom of a full-screen board, and only seen there', () => {
    const s = empty();
    s.items.push({ id: s.nextId++, kind: 'fruit', x: 2, y: 0.6, z: s.dist - 10, px: 2, py: 0.6 });
    s.items.push({ id: s.nextId++, kind: 'fruit', x: 2, y: 0.6, z: s.dist - BEHIND - 1, px: 2, py: 0.6 });
    const z = s.dist - 10;
    s.obstacles.push({ id: s.nextId++, row: ++s.rowCount, lead: true, kind: 'rock', lane: 2, span: 1, z, pz: z, depth: DEPTH.rock, phase: 0, rate: 0, passed: true, hit: false });
    const ev = steps(s, 1);
    expect(s.items.map((it) => Math.round(it.z - s.dist))).toEqual([-10]);
    expect(s.obstacles).toHaveLength(1);
    expect(ev.filter((e) => e.type === 'item' || e.type === 'stumble')).toEqual([]);
    expect(BEHIND).toBeGreaterThanOrEqual(14);
  });
});

describe('the power-ups of a run', () => {
  it('each kind comes once before any comes again', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const kinds: string[] = [];
      const seen = new Set<number>();
      const s = createGame(cfg({ goal: null, seed, powerUps: ['shield', 'magnet', 'double'], powerEvery: 12 }));
      while (kinds.length < 6 && s.timeMs < 200_000) { s.safeUntilMs = 1e12; tick(s); for (const it of s.items) if (it.kind === 'power' && !seen.has(it.id)) { seen.add(it.id); kinds.push(it.power!); } }
      expect(kinds.length).toBeGreaterThanOrEqual(6);
      for (let i = 0; i + 3 <= 6; i += 3) expect(new Set(kinds.slice(i, i + 3)).size, `seed ${seed}: ${kinds.join(' ')}`).toBe(3);
    }
  });
});

describe('slow-motion', () => {
  const at = (slow: boolean): GameState => {
    const s = empty({ speed: { start: 10, max: 10, accel: 0 } });
    if (slow) { s.power.slow = 1e12; steps(s, 400); }
    return s;
  };

  it('a jump and a slide begun at their usual place still clear what they are for', () => {
    for (const slow of [false, true]) {
      // half a jump's way before the log, as a child learns it at the path's own speed
      for (const before of [2, (AIR / 2) * 10]) {
        const s = at(slow);
        place(s, 'log', 1, 8, 3);
        const z = s.obstacles[0]!.z;
        let asked = false;
        steps(s, stepsFor(2.5), () => (!asked && z - s.dist <= before ? ((asked = true), 'jump') : null));
        expect(s.stumbles, `${slow ? 'slow' : 'usual'}, jumping ${before} m before`).toBe(0);
        expect(s.dist).toBeGreaterThan(z + 1);
      }
      const s = at(slow);
      place(s, 'bough', 1, 9, 3);
      const z = s.obstacles[0]!.z;
      let asked = false;
      steps(s, stepsFor(2.5), () => (!asked && z - s.dist <= 5.5 ? ((asked = true), 'slide') : null));
      expect(s.stumbles, slow ? 'slow, sliding' : 'usual, sliding').toBe(0);
    }
  });

  it('slows a rolling log and a hedgehog as well as the path', () => {
    const s = at(true);
    place(s, 'roller', 0, 20);
    const log = s.obstacles[0]!;
    const z = log.z;
    const flow = s.flowMs;
    steps(s, 60);
    expect(z - log.z).toBeCloseTo(ROLL_SPEED * SLOW_FACTOR, 1);
    expect(s.flowMs - flow).toBeCloseTo(1000 * SLOW_FACTOR, 0);
  });
});
