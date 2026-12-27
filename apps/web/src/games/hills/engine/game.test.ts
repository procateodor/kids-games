import { describe, expect, it } from 'vitest';
import { botDrive } from './bot';
import { configForEndless, configFromLevel } from './config';
import {
  BACK, CAR, CLOUD, COMBO_MS, DX, POINTS, RIDE, ROOF_MS, SAFE_MS, START_X, STEP_MS, STUCK_MS, TOP_SPEED, createGame, drive, groundAt, landEnd, lieAt, parked, powerLeft, powerOn, press, setPedal, surfaceAt, tick, upsideDown, wheelAt,
} from './game';
import { levelById } from './levels';
import { adventureStars, endlessStars, goalProgress, outcomeOf, xpFor } from './scoring';
import type { Course, GameConfig, GameState, Goal, HillsEvent, Land } from './types';

const cfg = (over: Partial<GameConfig> = {}, course: Partial<Course> = {}): GameConfig => ({
  mode: 'adventure', levelId: 'test', seed: 7, goal: { kind: 'flag', cells: 80 }, timeLimitMs: 0,
  course: { shapes: ['hill'], size: 0.8, acorns: 2, mud: 0, boost: 0, ...course },
  grow: 0, sizeMax: 2, powerUps: [], powerEvery: 70, par: { score: 0, seconds: 60 }, ...over,
});
/** Flat land, as long as a test needs. */
const flatLand = (cells = 200): Land => ({ x0: 0, ys: Array.from({ length: Math.round(cells / DX) + 1 }, () => 0), patches: [] });
/** A game on flat land with nothing on it and no finish in reach. */
function onFlat(goal: Goal | null = { kind: 'acorns', count: 999 }, over: Partial<GameConfig> = {}): GameState {
  const s = createGame(cfg({ goal, ...over }));
  s.land = flatLand(400);
  s.items = [];
  s.logs = [];
  s.spawnDone = true;
  Object.assign(s, parked(s.land, START_X));
  return s;
}
function run(s: GameState, ms: number, pedal: -1 | 0 | 1 | ((s: GameState) => -1 | 0 | 1) = 0): HillsEvent[] {
  const all: HillsEvent[] = [];
  for (let t = 0; t < ms && s.status === 'playing'; t += STEP_MS) {
    setPedal(s, typeof pedal === 'function' ? pedal(s) : pedal);
    all.push(...tick(s));
  }
  return all;
}
const acornAt = (s: GameState, x: number, y = s.y) => s.items.push({ id: s.nextId++, kind: 'acorn', x, y, bornMs: 0 });

/** A driver who holds the gas but eases off whenever the nose is up over the land's lie (D-154: the gas held down tips the car over). */
const eased = (g: GameState): -1 | 0 | 1 => (!(g.g0 || g.g1) ? 0 : g.a - lieAt(g.land, g.x) < -0.2 ? 0 : 1);

describe('a new drive', () => {
  it('parks the car on its wheels at the start, with the land laid ahead of it', () => {
    const s = createGame(cfg());
    expect(s.x).toBe(START_X);
    expect(groundAt(s.land, s.x) - s.y).toBeCloseTo(RIDE, 5);
    expect(s.g0 && s.g1).toBe(true);
    expect(s.status).toBe('playing');
    expect(landEnd(s.land)).toBeGreaterThan(START_X + 25);
    expect(s.items.some((i) => i.kind === 'acorn')).toBe(true);
  });

  it('is the same land for the same seed, and another for another', () => {
    const a = createGame(cfg());
    const b = createGame(cfg());
    const c = createGame(cfg({ seed: 8 }));
    expect(a.land.ys).toEqual(b.land.ys);
    expect(a.items).toEqual(b.items);
    expect(a.land.ys).not.toEqual(c.land.ys);
  });

  it('is the same drive for the same pedals', () => {
    const a = createGame(cfg());
    const b = createGame(cfg());
    run(a, 8000, botDrive);
    run(b, 8000, botDrive);
    expect([a.x, a.y, a.a, a.score]).toEqual([b.x, b.y, b.a, b.score]);
  });

  it('stands still with no pedal', () => {
    const s = createGame(cfg());
    run(s, 2000);
    expect(s.x).toBeCloseTo(START_X, 2);
    expect(Math.abs(s.a)).toBeLessThan(0.01);
    expect(s.score).toBe(0);
  });
});

describe('the pedals', () => {
  it('the gas drives the car forward, up to a top speed', () => {
    const s = onFlat();
    run(s, 4000, eased);
    expect(s.x).toBeGreaterThan(START_X + 15);
    expect(s.vx).toBeGreaterThan(5.5);
    expect(s.vx).toBeLessThan(TOP_SPEED);
  });

  it('the gas held down lifts the nose until the car goes over on its back; easing off keeps it on its wheels (D-154)', () => {
    const held = onFlat();
    let over = false;
    for (let t = 0; t < 8000 && !over; t += STEP_MS) { setPedal(held, 1); tick(held); over = upsideDown(held) || held.status === 'lost'; }
    expect(over).toBe(true);
    // not at once: a child has a good two seconds to see the nose rise
    expect(held.timeMs).toBeGreaterThan(2000);
    const careful = onFlat();
    let most = 0;
    for (let t = 0; t < 8000; t += STEP_MS) { setPedal(careful, eased(careful)); tick(careful); most = Math.max(most, Math.abs(careful.a)); }
    expect(careful.status).toBe('playing');
    expect(most).toBeLessThan(0.6);
  });

  it('up on its tail the car drops back on its wheels as soon as the gas is let go, from any lean', () => {
    for (const lean of [0.9, 1.2, 1.45, 1.62]) {
      const s = onFlat();
      while (s.status === 'playing' && -s.a < lean) { setPedal(s, 1); tick(s); }
      const ev = run(s, 1500);
      expect(s.status, `let go at ${lean}`).toBe('playing');
      expect(Math.abs(s.a), `let go at ${lean}`).toBeLessThan(0.4);
      expect(s.g0 && s.g1, `let go at ${lean}`).toBe(true);
      expect(ev.some((e) => e.type === 'saved'), `let go at ${lean}`).toBe(lean > 1.15);
    }
  });

  it('held on, the gas takes it up on its tail, where there is time to let go, and then over on its back', () => {
    const s = onFlat();
    let reared = 0;
    let onTail = 0;
    while (s.status === 'playing' && s.timeMs < 8000) {
      setPedal(s, 1);
      if (tick(s).some((e) => e.type === 'rear')) reared = s.timeMs;
      if (reared && !s.roof && !upsideDown(s)) onTail += STEP_MS;
    }
    expect(reared).toBeGreaterThan(1000);
    expect(onTail).toBeGreaterThan(1200);
    // (it does not stand there like a post until the clock runs out: it goes over)
    expect(s.status).toBe('lost');
    expect(upsideDown(s)).toBe(true);
    expect(s.timeMs).toBeLessThan(5200);
  });

  it('in an endless run its nose comes down twice at one hill, and then it goes over: a run cannot rock for minutes at a hill no car gets up', () => {
    const tries = (mode: GameConfig['mode']) => {
      const s = onFlat({ kind: 'acorns', count: 999 }, { mode });
      let saved = 0;
      for (let go = 0; go < 4 && s.status === 'playing'; go++) {
        while (s.status === 'playing' && -s.a < 1.3) { setPedal(s, 1); tick(s); }
        if (run(s, 2600).some((e) => e.type === 'saved')) saved++;
        Object.assign(s, parked(s.land, START_X));
      }
      return [saved, s.status];
    };
    expect(tries('adventure')).toEqual([4, 'playing']);
    expect(tries('endless')).toEqual([2, 'lost']);
  });

  it('a car that creeps over a ramp comes down on its wheels: nothing in the hand could have saved it from its nose', () => {
    for (const size of [1.1, 1.4, 1.64]) for (const slow of [1.5, 2]) for (let seed = 1; seed <= 6; seed++) {
      const s = createGame(cfg({ seed, goal: { kind: 'flag', cells: 400 } }, { shapes: ['ramp'], size, acorns: 0 }));
      while (s.status === 'playing' && s.x < 45 && s.timeMs < 60_000) {
        const up = lieAt(s.land, s.x) - s.a;
        setPedal(s, !s.g0 && !s.g1 ? 0 : up > 0.22 ? 0 : s.vx < slow ? 1 : s.vx > slow + 0.5 ? -1 : 0);
        tick(s);
      }
      expect(s.status, `size ${size}, ${slow} cells a second, #${seed}`).toBe('playing');
    }
  });

  it('on its nose it drops back when the brake is let go', () => {
    const s = onFlat();
    Object.assign(s, { a: 1.5, y: groundAt(s.land, s.x) - 0.95, vx: 0, vy: 0, w: 0, c0: 0, c1: 0, g0: false, g1: false });
    run(s, 2500);
    expect(s.status).toBe('playing');
    expect(Math.abs(s.a)).toBeLessThan(0.2);
  });

  it('the brake stops it without tipping it over, then backs it up', () => {
    const s = onFlat();
    run(s, 3000, eased);
    const at = s.x;
    let most = 0;
    for (let t = 0; t < 1500; t += STEP_MS) { setPedal(s, -1); tick(s); most = Math.max(most, Math.abs(s.a)); }
    expect(most).toBeLessThan(0.4);
    expect(s.vx).toBeLessThan(0);
    run(s, 2000, -1);
    expect(s.x).toBeLessThan(at + 6);
  });

  it('the car cannot be backed off the start of the land, nor far behind its furthest point', () => {
    const s = onFlat();
    run(s, 6000, -1);
    expect(s.x).toBeGreaterThanOrEqual(CAR.half);
    const far = onFlat();
    run(far, 8000, eased);
    run(far, 20_000, -1);
    // it stopped at the soft edge, that far behind the furthest it got
    expect(far.x).toBeGreaterThanOrEqual(far.far - BACK - 0.01);
    expect(far.x).toBeLessThan(far.far - BACK + 0.5);
    expect(far.vx).toBeCloseTo(0, 5);
  });

  it('in the air the gas lifts the nose and the brake drops it; with neither the car keeps to the lie of the land', () => {
    const land = flatLand();
    const fall = (pedal: number) => {
      const b = parked(land, 20);
      b.y -= 6;
      b.c0 = 0; b.c1 = 0; b.g0 = false; b.g1 = false;
      for (let i = 0; i < 30; i++) drive(b, land, pedal);
      return b.a;
    };
    expect(fall(1)).toBeLessThan(-0.3);
    expect(fall(-1)).toBeGreaterThan(0.3);
    expect(Math.abs(fall(0))).toBeLessThan(0.02);
  });

  it('climbs a hill and comes down its far side', () => {
    const s = createGame(cfg({}, { shapes: ['hill'], size: 0.9 }));
    let lowest = 0;
    run(s, 9000, (g) => { lowest = Math.min(lowest, g.y); return eased(g); });
    expect(lowest).toBeLessThan(-RIDE - 0.5);
    expect(s.x).toBeGreaterThan(30);
    expect(upsideDown(s)).toBe(false);
  });
});

describe('the land', () => {
  it('reads its height between two samples, and how it lies', () => {
    const land: Land = { x0: 10, ys: [0, -DX, -2 * DX], patches: [] };
    expect(groundAt(land, 10 + DX / 2)).toBeCloseTo(-DX / 2, 6);
    expect(groundAt(land, 0)).toBe(0);
    expect(groundAt(land, 99)).toBe(-2 * DX);
    expect(lieAt(flatLand(), 20)).toBe(0);
  });

  it('mud slows the car and a strip of arrows pushes it on', () => {
    const plain = onFlat();
    run(plain, 3000, eased);
    const muddy = onFlat();
    muddy.land.patches.push({ id: 1, kind: 'mud', x0: 0, x1: 300 });
    run(muddy, 3000, eased);
    expect(surfaceAt(muddy.land, 50)).toBe('mud');
    expect(muddy.vx).toBeLessThan(plain.vx * 0.5);
    expect(muddy.vx).toBeGreaterThan(1);
    const pushed = onFlat();
    pushed.land.patches.push({ id: 1, kind: 'boost', x0: 0, x1: 300 });
    run(pushed, 1500, 0);
    expect(pushed.vx).toBeGreaterThan(3);
  });

  it('a ramp throws the car into the air, and a jump that lands on a wheel counts', () => {
    const s = createGame(cfg({ goal: { kind: 'jumps', count: 2 } }, { shapes: ['ramp'], size: 1.3 }));
    const ev = run(s, 40_000, botDrive);
    expect(s.status).toBe('won');
    expect(s.jumps).toBe(2);
    const jumps = ev.filter((e) => e.type === 'jump');
    expect(jumps).toHaveLength(2);
    expect(s.score).toBeGreaterThanOrEqual(2 * POINTS.jump);
  });

  it('logs are humps in the land, each with its log', () => {
    const s = createGame(cfg({}, { shapes: ['logs'], size: 1 }));
    expect(s.logs.length).toBeGreaterThan(0);
    const log = s.logs[0]!;
    expect(groundAt(s.land, log.x)).toBeLessThan(groundAt(s.land, log.x - log.half - 0.3) - log.tall * 0.6);
  });

  it('the wheels hang under the body, a wheelbase apart', () => {
    const b = parked(flatLand(), 20);
    const rear = { x: 0, y: 0 };
    const front = { x: 0, y: 0 };
    wheelAt(b, 0, rear);
    wheelAt(b, 1, front);
    expect(front.x - rear.x).toBeCloseTo(CAR.wheelX * 2, 5);
    expect(rear.y + CAR.wheelR).toBeCloseTo(0, 2);
  });

  it('endless drops the land far behind the car and keeps laying it ahead', () => {
    const s = createGame(configForEndless('calm', 3));
    run(s, 30_000, botDrive);
    expect(s.status).toBe('playing');
    expect(s.land.x0).toBeGreaterThan(20);
    expect(landEnd(s.land)).toBeGreaterThan(s.x + 20);
    expect(s.finish).toBeNull();
  });
});

describe('acorns and power-ups', () => {
  it('an acorn within reach is gathered: 10 points, and more for each one in a row', () => {
    const s = onFlat();
    acornAt(s, s.x + 0.3);
    const first = run(s, STEP_MS);
    expect(first).toContainEqual(expect.objectContaining({ type: 'acorn', points: POINTS.acorn, multiplier: 1 }));
    acornAt(s, s.x);
    const second = run(s, STEP_MS);
    expect(second).toContainEqual(expect.objectContaining({ type: 'acorn', points: POINTS.acorn * 2, multiplier: 2 }));
    expect(s.acorns).toBe(2);
    expect(s.maxCombo).toBe(2);
    const later = run(s, COMBO_MS + 100);
    expect(later).toContainEqual({ type: 'comboEnd' });
    acornAt(s, s.x);
    expect(run(s, STEP_MS)).toContainEqual(expect.objectContaining({ type: 'acorn', multiplier: 1 }));
  });

  it('an acorn out of reach stays where it is', () => {
    const s = onFlat();
    acornAt(s, s.x + 3);
    run(s, 500);
    expect(s.acorns).toBe(0);
    expect(s.items).toHaveLength(1);
  });

  it('double points doubles an acorn, the magnet brings one in, and both run out', () => {
    const s = onFlat();
    s.items.push({ id: 90, kind: 'power', power: 'double', x: s.x, y: s.y, bornMs: 0 }, { id: 91, kind: 'power', power: 'magnet', x: s.x, y: s.y, bornMs: 0 });
    const got = run(s, STEP_MS);
    expect(got.filter((e) => e.type === 'power')).toHaveLength(2);
    expect(s.powerUpsUsed).toBe(2);
    expect(powerOn(s, 'double')).toBe(true);
    expect(powerLeft(s, 'magnet')).toBeGreaterThan(0.95);
    acornAt(s, s.x + 2.5, s.y - 0.5);
    const ev = run(s, 1500);
    expect(ev).toContainEqual(expect.objectContaining({ type: 'acorn', points: POINTS.acorn * 2 }));
    const end = run(s, 10_000);
    expect(end.filter((e) => e.type === 'powerEnd')).toHaveLength(2);
    expect(powerOn(s, 'double')).toBe(false);
  });
});

describe('how a drive ends', () => {
  /** Lays the car on its roof, still. */
  const flipped = (s: GameState) => { s.a = Math.PI; s.y = groundAt(s.land, s.x) - 0.7; s.vx = 0; s.vy = 0; s.w = 0; s.c0 = 0; s.c1 = 0; };

  it('a car on its roof ends the drive, a moment after it lands there', () => {
    const s = onFlat();
    flipped(s);
    const soon = run(s, 300);
    expect(s.status).toBe('playing');
    expect(soon.some((e) => e.type === 'crash')).toBe(false);
    const ev = run(s, ROOF_MS + 600);
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('flip');
    expect(ev).toContainEqual(expect.objectContaining({ type: 'crash', cause: 'flip' }));
    expect(ev).toContainEqual({ type: 'lose', cause: 'flip' });
    expect(tick(s)).toEqual([]);
  });

  it('the pedals cannot turn a car that lies on its roof', () => {
    const s = onFlat();
    flipped(s);
    run(s, ROOF_MS + 900, 1);
    expect(s.status).toBe('lost');
  });

  it('a car standing still on its tail ends the drive too', () => {
    const s = onFlat();
    s.a = -Math.PI / 2;
    s.vx = 0; s.vy = 0; s.w = 0;
    // held there: each step it is put back on its tail, as a car wedged against a bank would be
    for (let t = 0; t < STUCK_MS + 200 && s.status === 'playing'; t += STEP_MS) { tick(s); s.a = -Math.PI / 2; s.vx = 0; s.vy = 0; s.w = 0; }
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('flip');
  });

  it('the shield puts the car back on its wheels once, and it cannot be lost for a moment after', () => {
    const s = onFlat();
    s.power.shield = 60_000;
    flipped(s);
    const ev = run(s, ROOF_MS + 800);
    expect(s.status).toBe('playing');
    expect(ev).toContainEqual(expect.objectContaining({ type: 'shieldBreak' }));
    expect(ev).toContainEqual({ type: 'powerEnd', power: 'shield' });
    expect(s.hurt).toBe(1);
    expect(powerOn(s, 'shield')).toBe(false);
    expect(upsideDown(s)).toBe(false);
    expect(s.safeUntilMs).toBeGreaterThan(s.timeMs - 1 + SAFE_MS - ROOF_MS - 800);
    run(s, 2000);
    expect(s.g0 && s.g1).toBe(true);
    flipped(s);
    run(s, SAFE_MS + ROOF_MS + 800);
    expect(s.status).toBe('lost');
  });

  it('crossing the finish line wins, with the finish’s points; a point for every metre on the way', () => {
    const s = createGame(cfg({ goal: { kind: 'flag', cells: 70 } }));
    const ev = run(s, 60_000, botDrive);
    expect(s.status).toBe('won');
    expect(s.finish).toEqual({ x: 70, y: groundAt(s.land, 70) });
    expect(ev).toContainEqual(expect.objectContaining({ type: 'win', points: POINTS.finish }));
    expect(s.metres).toBe(70 - START_X);
    expect(s.score).toBe(s.metres * POINTS.metre + POINTS.finish + ev.reduce((n, e) => n + (e.type === 'acorn' || e.type === 'jump' ? e.points : 0), 0));
    expect(goalProgress(s)).toEqual({ value: 66, max: 66 });
  });

  it('the land before the finish is flat, and runs on past it', () => {
    const s = createGame(cfg({ goal: { kind: 'flag', cells: 70 } }));
    run(s, 60_000, botDrive);
    expect(groundAt(s.land, 66)).toBeCloseTo(groundAt(s.land, 70), 6);
    expect(landEnd(s.land)).toBeGreaterThan(80);
  });

  it('a count is won the step it is reached: acorns, points', () => {
    const acorns = onFlat({ kind: 'acorns', count: 2 });
    acornAt(acorns, acorns.x);
    acornAt(acorns, acorns.x);
    expect(run(acorns, STEP_MS)).toContainEqual(expect.objectContaining({ type: 'win' }));
    expect(acorns.status).toBe('won');
    const points = onFlat({ kind: 'score', score: 5 });
    run(points, 5000, 1);
    expect(points.status).toBe('won');
    expect(points.score).toBeGreaterThanOrEqual(5);
  });

  it('the clock ends a timed drive', () => {
    const s = onFlat({ kind: 'acorns', count: 9 }, { timeLimitMs: 1000 });
    const ev = run(s, 1500);
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('time');
    expect(ev).toContainEqual({ type: 'lose', cause: 'time' });
  });

  it('a hard landing is told as a knock', () => {
    const s = onFlat();
    s.y -= 4;
    s.c0 = 0; s.c1 = 0; s.g0 = false; s.g1 = false;
    const ev = run(s, 1500);
    expect(ev.some((e) => e.type === 'thud' && e.speed > 3)).toBe(true);
    expect(s.status).toBe('playing');
  });
});

describe('stars, XP and the report', () => {
  const won = (over: Partial<GameState>): GameState => ({ ...onFlat(), status: 'won', timeMs: 30_000, acorns: 5, ...over });

  it('gives a star for finishing, one for the points (or for never turning over) and one for the time', () => {
    const asked = (score: number, over: Partial<GameState>) => { const s = won(over); return { ...s, cfg: { ...s.cfg, par: { score, seconds: 60 } } }; };
    expect(adventureStars(asked(400, { score: 400 }))).toBe(3);
    expect(adventureStars(asked(400, { score: 390 }))).toBe(2);
    expect(adventureStars(won({}))).toBe(3);
    expect(adventureStars(won({ hurt: 1 }))).toBe(2);
    expect(adventureStars(won({ timeMs: 60_001 }))).toBe(2);
    expect(adventureStars(won({ hurt: 1, timeMs: 99_000 }))).toBe(1);
    expect(adventureStars({ ...won({}), status: 'lost' })).toBe(0);
  });

  it('reports a won level, and a lost one with its cause', () => {
    const s = won({ score: 420, maxCombo: 4, powerUpsUsed: 1 });
    expect(outcomeOf(s)).toMatchObject({ mode: 'adventure', levelId: 'test', won: true, stars: 3, score: 420, foodEaten: 5, maxCombo: 4, powerUpsUsed: 1, durationMs: 30_000, xp: 25 });
    expect(xpFor(s, 1)).toBe(15);
    const lost = { ...s, status: 'lost' as const, cause: 'flip' as const };
    expect(outcomeOf(lost)).toMatchObject({ won: false, stars: 0, xp: 0, cause: 'flip' });
  });

  it('endless: a star per score threshold, XP from the score, and a win is a new best', () => {
    const s = createGame(configForEndless('classic', 1));
    s.status = 'lost'; s.cause = 'flip'; s.score = 7200;
    expect(endlessStars(s)).toBe(2);
    expect(goalProgress(s)).toBeNull();
    expect(outcomeOf(s, 7000)).toMatchObject({ mode: 'endless', difficulty: 'classic', won: true, newBest: true, stars: 2, xp: 50, cause: 'flip' });
    expect(outcomeOf(s, 9000)).toMatchObject({ won: false, newBest: false });
  });

  it('the goal’s progress follows what the goal counts', () => {
    const def = levelById('u2-3')!;
    const s = createGame(configFromLevel(def));
    expect(goalProgress(s)).toEqual({ value: 0, max: 6 });
    s.jumps = 9;
    expect(goalProgress(s)).toEqual({ value: 6, max: 6 });
  });
});

describe('the power-ups of a run', () => {
  it('each kind comes once before any comes again', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const kinds: string[] = [];
      const seen = new Set<number>();
      const s = createGame(cfg({ seed, goal: { kind: 'acorns', count: 1e9 }, powerUps: ['shield', 'magnet', 'double'], powerEvery: 12 }));
      while (kinds.length < 6 && s.tick < 5000) { Object.assign(s, parked(s.land, s.far + 0.5)); tick(s); for (const it of s.items) if (it.kind === 'power' && !seen.has(it.id)) { seen.add(it.id); kinds.push(it.power!); } }
      expect(kinds.length).toBeGreaterThanOrEqual(6);
      for (let i = 0; i + 3 <= 6; i += 3) expect(new Set(kinds.slice(i, i + 3)).size, `seed ${seed}: ${kinds.join(' ')}`).toBe(3);
    }
  });
});

describe('the springs (D-285)', () => {
  /** On flat land with the springs, dropped level from `up` cells over it (or aslant by `a`). */
  const dropped = (up: number, a = 0, over: Partial<GameConfig> = {}) => {
    const s = onFlat(undefined, { springs: true, ...over });
    s.y -= up; s.a = a; s.vx = 4; s.g0 = s.g1 = false;
    return s;
  };
  const kinds = (ev: HillsEvent[]) => ev.map((e) => e.type).filter((k) => k === 'wind' || k === 'leap');

  it('a jump that comes down on both wheels winds them a turn, two at most; a small hop, one far aslant, and a drive without springs do not', () => {
    const s = dropped(1.2);
    expect(kinds(run(s, 1500))).toEqual(['wind']);
    expect(s.wound).toBe(1);
    for (let i = 0; i < 3; i++) { s.y -= 1.2; s.g0 = s.g1 = false; run(s, 1500); }
    expect(s.wound).toBe(2);
    expect(kinds(run(dropped(0.12), 1500))).toEqual([]);
    expect(kinds(run(dropped(1.2, 2.2), 1500))).toEqual([]);
    expect(kinds(run(dropped(1.2, 0, { springs: undefined }), 1500))).toEqual([]);
  });

  it('they wait for as long as the child likes, and let go when asked: up and on, higher from two turns', () => {
    const top = (turns: number) => {
      const s = dropped(0);
      run(s, 600); s.wound = turns;
      run(s, 60_000);
      expect(s.wound).toBe(turns);
      expect(press(s)).toBe(true);
      let high = 0; const y = s.y; const x = s.x;
      const ev = run(s, 2500, () => { high = Math.max(high, y - s.y); return 0; });
      expect(kinds(ev)).toEqual(['leap']);
      expect(s.wound).toBe(0);
      expect(s.x - x).toBeGreaterThan(4);
      return high;
    };
    const one = top(1);
    expect(one).toBeGreaterThan(1.4);
    expect(top(2)).toBeGreaterThan(one + 0.8);
  });

  it('not wound, the key does nothing; pressed in the air it waits for the land', () => {
    const s = dropped(0);
    run(s, 600);
    expect(press(s)).toBe(false);
    expect(s.wish).toBe(false);
    const f = dropped(1.5); f.wound = 1;
    expect(press(f)).toBe(true);
    expect(kinds(run(f, 200))).toEqual([]);
    expect(f.leap).toBeFalsy();
    expect(kinds(run(f, 1200))).toContain('leap');
  });

  it('a leap lands itself on its wheels, whichever pedal is held through it', () => {
    for (const pedal of [1, 0, -1] as const) for (const a of [-0.6, 0, 0.6]) {
      const s = dropped(0);
      run(s, 600); s.wound = 2; s.a = a; s.g0 = true; press(s);
      let down = false;
      run(s, 2600, () => { if (!down && s.airMs === 0 && !s.leap && s.steadyUntilMs > s.timeMs) { down = true; expect(Math.abs(s.a)).toBeLessThan(0.35); } return pedal; });
      expect(down).toBe(true);
      expect(s.status).toBe('playing');
    }
  });

  it('the acorns up high are more than the drive needs: none where the acorns are counted or a magnet would fetch them, and the land stays as it was', () => {
    const high = (over: Partial<GameConfig>) => createGame(cfg({ goal: { kind: 'flag', cells: 180 }, springs: true, ...over })).items.filter((i) => i.high).length;
    expect(high({})).toBeGreaterThan(0);
    expect(high({ springs: undefined })).toBe(0);
    expect(high({ goal: { kind: 'acorns', count: 20 } })).toBe(0);
    expect(high({ powerUps: ['magnet'] })).toBe(0);
    const [a, b] = [true as const, undefined].map((springs) => createGame(cfg({ goal: { kind: 'flag', cells: 180 }, springs })));
    expect(a!.land.ys).toEqual(b!.land.ys);
    expect(a!.items.filter((i) => !i.high).map((i) => [i.x, i.y])).toEqual(b!.items.map((i) => [i.x, i.y]));
  });

  it('a cloud holds five more, the middle one golden: a leap of two turns gets some, one turn none, nor does a magnet', () => {
    const taken = (turns: number, before: number, magnet = false, speed = 6) => {
      const s = onFlat(undefined, { springs: true });
      run(s, 600);
      const x = s.x + before;
      const y = groundAt(s.land, x) - CLOUD.up;
      s.items = Array.from({ length: CLOUD.n }, (_, i) => ({ id: 900 + i, kind: 'acorn' as const, x: x + (i - 2) * 0.8, y: y + 0.07 * (i - 2) ** 2, bornMs: 0, high: 2 as const, ...(i === 2 ? { golden: true as const } : {}) }));
      s.vx = speed; s.wound = turns; if (turns) press(s);
      if (magnet) s.power.magnet = s.timeMs + 9000;
      const got = run(s, 1700, () => 1).filter((e) => e.type === 'acorn');
      return { n: got.length, gold: got.find((e) => e.golden)?.points, plain: got.find((e) => !e.golden && e.multiplier === 1)?.points };
    };
    for (const before of [4, 5, 6]) {
      expect(taken(1, before).n, `one turn, ${before} before`).toBe(0);
      expect(taken(2, before).n, `two turns, ${before} before`).toBeGreaterThanOrEqual(3);
    }
    // where the arrows stand a leap reaches it at any ordinary speed, and pressed a little late too; right under it, it does not
    for (const speed of [4, 5, 6, 7, 8]) for (const late of [0, 1]) expect(taken(2, CLOUD.from - late, false, speed).n, `${speed} cells a second, ${late} late`).toBeGreaterThanOrEqual(2);
    expect(taken(2, 0.5).n).toBe(0);
    expect(taken(0, 5, true).n).toBe(0);
    expect(taken(2, 5).gold).toBeGreaterThanOrEqual(50);
  });

  it('clouds hang in endless and in the mountain where there are ramps enough, one now and then; no other drive promises one', () => {
    const passed = (id: string) => {
      const s = createGame({ ...configFromLevel(levelById(id)!), goal: { kind: 'flag', cells: 190 }, timeLimitMs: 0 });
      const seen = new Set<number>();
      for (let i = 0; i < 400 && s.status === 'playing'; i++) { for (const c of s.clouds) seen.add(c.x); Object.assign(s, parked(s.land, s.far + 0.5)); tick(s); }
      return seen.size;
    };
    expect(['u2-3', 'u2-5', 'u3-1', 'u3-2', 'u3-5', 'u3-6', 'u3-8'].map(passed)).toEqual([0, 0, 0, 0, 0, 0, 0]);
    expect(passed('u3-3')).toBeGreaterThan(0);
    expect(createGame(configForEndless('calm', 1)).cfg.course.shapes).toContain('ramp');
  });

  it('balloons taken in mid-leap end the leap: it does not go on gathering from afar while they carry the car', () => {
    const s = onFlat(undefined, { springs: true });
    run(s, 600); s.wound = 2; press(s);
    run(s, 300);
    expect(s.leap).toBe(true);
    s.items = [{ id: 901, kind: 'power', power: 'balloon', x: s.x, y: s.y, bornMs: 0 }];
    tick(s);
    expect(powerOn(s, 'balloon')).toBe(true);
    expect(s.leap).toBe(false);
  });

  it('a leap that comes down on a climb rolls on up it: the blow does not leave the car standing before the hill', () => {
    const s = onFlat(undefined, { springs: true });
    run(s, 600);
    const from = s.x + 5;
    const n = s.land.ys.length;
    s.land.ys = Array.from({ length: n }, (_, i) => -Math.max(0, Math.min(1, (i * DX - from) / 6)) * 3);
    s.vx = 5.5; s.wound = 1; press(s);
    let slow = Infinity; let down = false;
    run(s, 1500, () => { if (s.steadyUntilMs > s.timeMs && !s.leap) { down = true; if (s.rollUntilMs > s.timeMs) slow = Math.min(slow, s.vx); } return 1; });
    expect(down).toBe(true);
    expect(slow).toBeGreaterThan(4);
  });

  it('they come with the third drive of the forest, and in endless', () => {
    expect(['u1-8', 'u2-2', 'u2-3', 'u3-8'].map((id) => !!configFromLevel(levelById(id)!).springs)).toEqual([false, false, true, true]);
    expect(configForEndless('calm', 1).springs).toBe(true);
  });
});
