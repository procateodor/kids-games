import { describe, expect, it } from 'vitest';
import { botFly } from './bot';
import { configForEndless, configFromLevel } from './config';
import { BACK, BUMP_SPEED, CLEAR, COMBO_MS, PAD, POINTS, POWER_MS, RING_R, ROCKET_R, SAFE_MS, START_X, STEP_MS, WORLD_H, burrY, createGame, fly, goalMet, guideY, powerOn, setThrust, tick, windAt, SPIN } from './game';
import { levelById } from './levels';
import { adventureStars, cleanFlight, endlessStars, goalProgress, outcomeOf, xpFor } from './scoring';
import type { Course, GameConfig, GameState, Goal, Point, RocketEvent } from './types';

const COURSE: Course = { gap: 9, open: 5, shapes: ['floor'], fireflies: 2 };

/** A flight's config with only what a test names. */
function cfgOf(over: Partial<GameConfig> = {}): GameConfig {
  return {
    mode: 'adventure', levelId: 'test', seed: 7, goal: { kind: 'score', score: 1e9 }, timeLimitMs: 0,
    course: { rings: 0, burrs: 0, movers: 0, wind: 0, ...COURSE }, tighten: 0, openMin: COURSE.open, thicken: 0,
    powerUps: [], powerEvery: 60, par: { fireflies: 0, seconds: 0 }, ...over,
  };
}
/** A flight with an empty sky: no rocks, burrs, fireflies, rings or wind, the rocket in mid-air. */
function emptySky(over: Partial<GameConfig> = {}): GameState {
  const s = createGame(cfgOf(over));
  s.rocks = []; s.burrs = []; s.items = []; s.rings = []; s.winds = [];
  s.x = 10; s.far = 10; s.y = 5; s.grounded = false;
  return s;
}
function run(s: GameState, steps: number, left = s.left, right = s.right): RocketEvent[] {
  const all: RocketEvent[] = [];
  setThrust(s, left, right);
  for (let i = 0; i < steps && s.status === 'playing'; i++) all.push(...tick(s));
  return all;
}
const types = (ev: RocketEvent[]) => ev.map((e) => e.type);
/** How near a point comes to the clear way. */
function toGuide(guide: readonly Point[], x: number, y: number): number {
  let best = Infinity;
  for (let i = 1; i < guide.length; i++) {
    const a = guide[i - 1]!; const b = guide[i]!;
    const dx = b.x - a.x; const dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(x - (a.x + dx * t), y - (a.y + dy * t)));
  }
  return best;
}

describe('the flight', () => {
  it('starts standing on the grass at the launch slab, with the course already laid ahead', () => {
    const s = createGame(configFromLevel(levelById('u1-1')!));
    expect(s.x).toBe(START_X);
    expect(s.y).toBeCloseTo(WORLD_H - ROCKET_R);
    expect(s.grounded).toBe(true);
    expect(s.rocks.length).toBeGreaterThan(0);
    expect(s.items.length).toBeGreaterThan(0);
    expect(run(s, 30)).toEqual([]);
    expect(s.y).toBeCloseTo(WORLD_H - ROCKET_R);
  });

  it('both thrusters climb straight up; none falls back to the grass, which is always safe', () => {
    const s = emptySky();
    run(s, 60, true, true);
    expect(s.y).toBeLessThan(2.5);
    expect(Math.abs(s.x - 10)).toBeLessThan(0.01);
    expect(Math.abs(s.tilt)).toBeLessThan(0.001);
    const ev = run(s, 240, false, false);
    expect(s.y).toBeCloseTo(WORLD_H - ROCKET_R);
    expect(s.grounded).toBe(true);
    expect(s.vy).toBe(0);
    expect(s.bumps).toBe(0);
    expect(types(ev)).not.toContain('bump');
    expect(s.status).toBe('playing');
  });

  it('the left thruster alone turns the rocket to the right and pushes it right; the right one the other way', () => {
    const a = emptySky();
    run(a, 18, true, false);
    expect(a.tilt).toBeGreaterThan(0.15);
    expect(a.w).toBeGreaterThan(0);
    expect(a.vx).toBeGreaterThan(0);
    const b = emptySky();
    run(b, 18, false, true);
    expect(b.tilt).toBeLessThan(-0.15);
    expect(b.vx).toBeLessThan(0);
  });

  it('one thruster held turns the rocket right over: it cannot be flown on one (D-154)', () => {
    const s = emptySky();
    let most = 0;
    for (let i = 0; i < 120; i++) { run(s, 1, true, false); most = Math.max(most, Math.abs(s.tilt)); }
    expect(most).toBeGreaterThan(Math.PI / 2);
    // both together never turn it: it climbs straight
    const up = emptySky();
    run(up, 60, true, true);
    expect(up.tilt).toBe(0);
    expect(up.y).toBeLessThan(5);
    expect(SPIN).toBeGreaterThan(0);
  });

  it('rights itself when the thrusters are let go, and a rocket kept upright never outruns the air', () => {
    const s = emptySky();
    run(s, 14, true, false);
    expect(Math.abs(s.tilt)).toBeGreaterThan(0.1);
    run(s, 200, false, false);
    expect(Math.abs(s.tilt)).toBeLessThan(0.03);
    expect(Math.abs(s.w)).toBeLessThan(0.05);
    const t = emptySky();
    t.y = 9;
    let fastest = 0;
    for (let i = 0; i < 600; i++) { run(t, 1, true, true); fastest = Math.max(fastest, Math.hypot(t.vx, t.vy)); }
    expect(fastest).toBeLessThan(7);
  });

  it('cannot fly far back from where it has been, nor out of the top of the sky', () => {
    const s = emptySky();
    // a careful flight to the left: a touch of the right thruster to lean, both to push along the lean
    for (let i = 0; i < 900; i++) run(s, 1, s.tilt <= -0.35, true);
    expect(s.x).toBeCloseTo(10 - BACK);
    run(s, 200, true, true);
    expect(s.y).toBeCloseTo(ROCKET_R);
    expect(s.status).toBe('playing');
  });

  it('is the same flight for the same seed and the same thrusters', () => {
    const fly2 = () => {
      const s = createGame(configForEndless('classic', 99));
      for (let i = 0; i < 900; i++) { setThrust(s, i % 50 < 34, i % 70 < 30); tick(s); }
      return s;
    };
    expect(JSON.stringify(fly2())).toBe(JSON.stringify(fly2()));
  });

  it('a current of air pushes the rocket up or down while it is in it', () => {
    const s = emptySky();
    s.winds = [{ id: 1, x0: 8, x1: 14, ay: -12 }];
    expect(windAt(s, 10)).toBe(-12);
    expect(windAt(s, 20)).toBe(0);
    run(s, 30, false, false);
    expect(s.y).toBeLessThan(5);
  });

  it('the bare flight model is what the simulation steps (the autopilot looks ahead with it)', () => {
    const s = emptySky();
    const b = { x: s.x, y: s.y, vx: 0, vy: 0, tilt: 0, w: 0 };
    for (let i = 0; i < 20; i++) fly(b, true, false, 0);
    run(s, 20, true, false);
    expect(s.x).toBeCloseTo(b.x, 10);
    expect(s.y).toBeCloseTo(b.y, 10);
  });
});

describe('the course', () => {
  it('keeps every burr clear of the way through, a mover at both ends of its bob', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const s = createGame(cfgOf({ seed, course: { ...COURSE, shapes: ['floor', 'both', 'float'], open: 3.4, gap: 8, burrs: 2, movers: 0.6, rings: 0, wind: 0 } }));
      expect(s.burrs.length).toBeGreaterThan(0);
      for (const b of s.burrs) for (const y of [b.cy - b.amp, b.cy, b.cy + b.amp]) {
        expect(toGuide(s.guide, b.x, y), `seed ${seed} burr at ${b.x.toFixed(1)}`).toBeGreaterThan(CLEAR - 0.15);
        expect(y).toBeGreaterThan(0.4);
        expect(y).toBeLessThan(WORLD_H - 0.4);
      }
    }
  });

  it('leaves the way through every gate at least as tall as the course says, clear of its rocks', () => {
    for (const seed of [1, 2, 3]) {
      const s = createGame(cfgOf({ seed, course: { ...COURSE, shapes: ['floor', 'both', 'float'], open: 3.2, gap: 8, rings: 0, burrs: 0, movers: 0, wind: 0 } }));
      for (const r of s.rocks) {
        const mid = (r.x0 + r.x1) / 2;
        const way = guideY(s, mid);
        // the rock ends at least half an opening from the way's middle, above it or below it
        expect(Math.min(Math.abs(r.y0 - way), Math.abs(r.y1 - way))).toBeGreaterThanOrEqual(1.6 - 1e-9);
        expect(way < r.y0 || way > r.y1).toBe(true);
      }
    }
  });

  it('puts fireflies on the way, and never burrs in a current of air or on the way down to the pad', () => {
    const s = createGame(cfgOf({ goal: { kind: 'pad', cells: 28 }, course: { ...COURSE, burrs: 2, movers: 0, rings: 0, wind: 0.5 } }));
    for (const it of s.items) expect(toGuide(s.guide, it.x, it.y)).toBeLessThan(0.01);
    for (const b of s.burrs) expect(windAt(s, b.x)).toBe(0);
    expect(s.pad).toEqual({ x: 28, top: WORLD_H - PAD.height, half: PAD.half });
    const lastGate = Math.max(...s.rocks.map((r) => r.x1));
    expect(s.burrs.every((b) => b.x < lastGate)).toBe(true);
    expect(28 - lastGate).toBeGreaterThan(6);
  });

  it('endless narrows its openings and thickens its burrs with the distance, down to its floor', () => {
    const s = createGame(configForEndless('turbo', 3));
    for (let far = START_X; far < 900; far += 6) { s.far = far; s.x = far; s.y = guideY(s, far); s.vx = 0; s.vy = 0; s.burrs = []; tick(s); }
    const two = s.rocks.filter((r) => r.rooted !== 'none');
    const roofs = two.filter((r) => r.rooted === 'roof');
    for (const roof of roofs) {
      const floor = two.find((r) => r.rooted === 'floor' && r.x0 === roof.x0)!;
      expect(floor.y0 - roof.y1).toBeCloseTo(s.cfg.openMin, 5);
    }
    expect(roofs.length).toBeGreaterThan(0);
  });
});

describe('what the rocket meets', () => {
  it('bounces off a rock: a knock that ends the clean flight and the combo, not the flight', () => {
    const s = emptySky();
    s.rocks = [{ id: 1, rooted: 'floor', x0: 12, x1: 13.5, y0: 2, y1: WORLD_H }];
    s.combo = 3; s.comboUntilMs = 1e9;
    s.vx = 4;
    const ev = run(s, 40, true, false);
    expect(types(ev)).toContain('bump');
    expect(types(ev)).toContain('comboEnd');
    expect(s.bumps).toBe(1);
    expect(s.status).toBe('playing');
    expect(s.x).toBeLessThan(12 - ROCKET_R + 0.01);
    expect(cleanFlight(s)).toBe(false);
  });

  it('only brushes a rock when it meets it slowly: no knock, and it can rest on top', () => {
    const s = emptySky();
    s.rocks = [{ id: 1, rooted: 'floor', x0: 9, x1: 11, y0: 6, y1: WORLD_H }];
    s.y = 6 - ROCKET_R - 0.05;
    const ev = run(s, 120, false, false);
    expect(s.bumps).toBe(0);
    expect(types(ev)).not.toContain('bump');
    expect(s.y).toBeCloseTo(6 - ROCKET_R, 2);
    expect(BUMP_SPEED).toBeGreaterThan(1);
  });

  it('a burr ends the flight', () => {
    const s = emptySky();
    s.burrs = [{ id: 5, x: 10.3, cy: 5, amp: 0, phase: 0, rate: 0 }];
    const ev = run(s, 2);
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('burr');
    expect(s.crashId).toBe(5);
    expect(types(ev)).toEqual(['crash', 'lose']);
    expect(tick(s)).toEqual([]);
  });

  it('a shield takes one burr: it breaks, the burr goes, and nothing can hurt for a moment', () => {
    const s = emptySky();
    s.burrs = [{ id: 5, x: 10.3, cy: 5, amp: 0, phase: 0, rate: 0 }, { id: 6, x: 10.4, cy: 5.1, amp: 0, phase: 0, rate: 0 }];
    s.power.shield = 1e9;
    const ev = run(s, 1);
    expect(types(ev)).toEqual(['shieldBreak', 'powerEnd']);
    expect(s.status).toBe('playing');
    expect(s.hurt).toBe(1);
    expect(powerOn(s, 'shield')).toBe(false);
    expect(s.burrs).toHaveLength(1);
    expect(s.safeUntilMs).toBeCloseTo(s.timeMs + SAFE_MS);
    run(s, 5);
    expect(s.status).toBe('playing');
  });

  it('a bobbing burr is where its bob says', () => {
    const b = { id: 1, x: 0, cy: 4, amp: 1, phase: 0, rate: Math.PI };
    expect(burrY(b, 0)).toBeCloseTo(4);
    expect(burrY(b, 500)).toBeCloseTo(5);
    expect(burrY({ ...b, amp: 0 }, 500)).toBe(4);
  });

  it('catches fireflies: ten points, more for each one caught soon after the last', () => {
    const s = emptySky();
    s.items = [{ id: 1, kind: 'firefly', x: 10, y: 5, bornMs: 0 }];
    const first = run(s, 1, true, true).find((e) => e.type === 'firefly');
    expect(first).toMatchObject({ points: POINTS.firefly, multiplier: 1 });
    s.items = [{ id: 2, kind: 'firefly', x: s.x, y: s.y, bornMs: 0 }];
    const second = run(s, 1).find((e) => e.type === 'firefly');
    expect(second).toMatchObject({ points: POINTS.firefly * 2, multiplier: 2 });
    expect(s.fireflies).toBe(2);
    expect(s.maxCombo).toBe(2);
    // the combo runs out
    s.y = 3;
    const later = run(s, Math.ceil(COMBO_MS / STEP_MS) + 2, true, false);
    expect(types(later)).toContain('comboEnd');
    expect(s.combo).toBe(0);
  });

  it('takes a power-up: the magnet pulls fireflies in, double points doubles them', () => {
    const s = emptySky();
    s.items = [{ id: 1, kind: 'power', power: 'magnet', x: 10, y: 5, bornMs: 0 }, { id: 2, kind: 'firefly', x: 12, y: 5, bornMs: 0 }];
    const ev = run(s, 1, true, true);
    expect(types(ev)).toContain('power');
    expect(s.powerUpsUsed).toBe(1);
    expect(s.power.magnet).toBeCloseTo(s.timeMs + POWER_MS.magnet);
    run(s, 40, true, true);
    expect(s.fireflies).toBe(1);
    const d = emptySky();
    d.power.double = 1e9;
    d.items = [{ id: 1, kind: 'firefly', x: 10, y: 5, bornMs: 0 }];
    expect(run(d, 1).find((e) => e.type === 'firefly')).toMatchObject({ points: POINTS.firefly * 2 });
  });

  it('counts a ring flown through, and lets a ring flown past go', () => {
    const s = emptySky();
    s.rings = [{ id: 1, x: 10.5, y: 5, state: 0 }, { id: 2, x: 13, y: 5 - RING_R - 1.5, state: 0 }];
    const ev = run(s, 200, true, false);
    expect(s.rings.map((r) => r.state)).toEqual([1, -1]);
    expect(s.ringsDone).toBe(1);
    expect(ev.find((e) => e.type === 'ring')).toMatchObject({ points: POINTS.ring });
    expect(types(ev)).toContain('ringMiss');
  });

  it('scores a point for every metre flown', () => {
    const s = emptySky();
    s.metres = 7; // it is at 10, three ahead of the start
    run(s, 180, true, false);
    expect(s.score).toBe(Math.floor(s.far - START_X) - 7);
    expect(s.score).toBeGreaterThan(2);
  });
});

describe('how a flight ends', () => {
  const padSky = () => {
    const s = emptySky({ goal: { kind: 'pad', cells: 40 } });
    s.pad = { x: 12, top: WORLD_H - PAD.height, half: PAD.half };
    s.x = 12; s.far = 12;
    return s;
  };

  it('a gentle landing on the pad wins, with points for the landing and for its gentleness', () => {
    const s = padSky();
    s.y = s.pad!.top - ROCKET_R - 0.3;
    const ev = run(s, 60, false, false);
    expect(s.status).toBe('won');
    expect(s.softLanding).toBe(true);
    expect(ev.find((e) => e.type === 'land')).toMatchObject({ soft: true, points: POINTS.land + POINTS.soft });
    expect(types(ev).slice(-2)).toEqual(['land', 'win']);
    expect(s.bumps).toBe(0);
    expect(adventureStars(s)).toBe(3);
  });

  it('a hard landing still wins, but it is a knock: no clean flight', () => {
    const s = padSky();
    s.y = 1;
    const ev = run(s, 400, false, false);
    expect(s.status).toBe('won');
    expect(s.softLanding).toBe(false);
    expect(ev.find((e) => e.type === 'land')).toMatchObject({ soft: false, points: POINTS.land });
    expect(s.bumps).toBe(1);
    expect(adventureStars(s)).toBe(2);
  });

  it('the pad’s side is a rock: the rocket has to come down onto its top', () => {
    const s = padSky();
    s.x = 12 - PAD.half - 1.5; s.far = s.x; s.y = WORLD_H - ROCKET_R;
    run(s, 120, true, false);
    expect(s.status).toBe('playing');
    expect(s.x).toBeLessThan(12 - PAD.half);
  });

  it.each<[Goal, (s: GameState) => void]>([
    [{ kind: 'fireflies', count: 3 }, (s) => { s.fireflies = 3; }],
    [{ kind: 'rings', count: 2 }, (s) => { s.ringsDone = 2; }],
    [{ kind: 'score', score: 50 }, (s) => { s.score = 50; }],
  ])('a count goal is won the step it is met: %o', (goal, meet) => {
    const s = emptySky({ goal });
    expect(goalMet(s)).toBe(false);
    meet(s);
    expect(types(run(s, 1))).toEqual(['win']);
    expect(s.status).toBe('won');
  });

  it('the clock ends a timed flight', () => {
    const s = emptySky({ timeLimitMs: 1000 });
    const ev = run(s, 70, true, true);
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('time');
    expect(types(ev).at(-1)).toBe('lose');
    expect(adventureStars(s)).toBe(0);
    expect(xpFor(s, 0)).toBe(0);
  });
});

describe('the score sheet', () => {
  it('gives a star for finishing, one for the fireflies, one for a clean flight', () => {
    const s = emptySky({ par: { fireflies: 5, seconds: 0 } });
    s.status = 'won';
    expect(adventureStars(s)).toBe(2);
    s.fireflies = 5;
    expect(adventureStars(s)).toBe(3);
    s.hurt = 1;
    expect(adventureStars(s)).toBe(2);
    s.bumps = 1; s.fireflies = 0;
    expect(adventureStars(s)).toBe(1);
  });

  it('reports a flight in the platform’s terms', () => {
    const s = emptySky({ par: { fireflies: 2, seconds: 0 } });
    Object.assign(s, { status: 'won', score: 340, fireflies: 12, maxCombo: 4, powerUpsUsed: 2, timeMs: 31000 });
    expect(outcomeOf(s)).toEqual({ mode: 'adventure', levelId: 'test', won: true, stars: 3, score: 340, foodEaten: 12, maxLength: 0, maxCombo: 4, durationMs: 31000, powerUpsUsed: 2, xp: 25, kept: [true, true] });
    const lost = emptySky();
    Object.assign(lost, { status: 'lost', cause: 'burr', score: 80 });
    expect(outcomeOf(lost)).toMatchObject({ won: false, stars: 0, xp: 0, cause: 'burr' });
  });

  it('in endless counts stars by score, and a win is a new best', () => {
    const s = createGame(configForEndless('calm', 1));
    Object.assign(s, { status: 'lost', cause: 'burr', score: 1600 });
    expect(endlessStars(s)).toBe(2);
    expect(outcomeOf(s, 1000)).toMatchObject({ mode: 'endless', won: true, newBest: true, stars: 2, xp: 50, difficulty: 'calm', levelId: 'endless-calm' });
    expect(outcomeOf(s, 2000)).toMatchObject({ won: false, newBest: false });
    expect(goalProgress(s)).toBeNull();
  });

  it('says how far along the goal a flight is', () => {
    const pad = emptySky({ goal: { kind: 'pad', cells: 42 } });
    pad.far = 20.7;
    expect(goalProgress(pad)).toEqual({ value: 17, max: 39 });
    const flies = emptySky({ goal: { kind: 'fireflies', count: 14 } });
    flies.fireflies = 20;
    expect(goalProgress(flies)).toEqual({ value: 14, max: 14 });
  });
});

describe('the power-ups of a run', () => {
  it('each kind comes once before any comes again', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const kinds: string[] = [];
      const seen = new Set<number>();
      const s = createGame(cfgOf({ seed, powerUps: ['shield', 'magnet', 'double'], powerEvery: 12 }));
      while (kinds.length < 6 && s.tick < 5000) { s.rocks = []; s.burrs = []; s.x += 0.3; s.y = 5; tick(s); for (const it of s.items) if (it.kind === 'power' && !seen.has(it.id)) { seen.add(it.id); kinds.push(it.power!); } }
      expect(kinds.length).toBeGreaterThanOrEqual(6);
      for (let i = 0; i + 3 <= 6; i += 3) expect(new Set(kinds.slice(i, i + 3)).size, `seed ${seed}: ${kinds.join(' ')}`).toBe(3);
    }
  });
});

describe('a course two share (screens/Duo/both)', () => {
  type Hands = (s: GameState, i: number) => { left: boolean; right: boolean };
  /** A round of forty seconds: how far it went, and all that stood on the course, in its order. */
  const flown = (s: GameState, hands: Hands) => {
    const course: unknown[] = [];
    const seen = new Set<string>();
    const note = (key: string, what: unknown[]) => { if (!seen.has(key)) { seen.add(key); course.push([key, ...what]); } };
    for (let i = 0; i < 2400; i++) {
      s.spare = 1;
      const h = hands(s, i);
      setThrust(s, h.left, h.right);
      for (const r of s.rocks) note(`rock ${r.x0.toFixed(3)} ${r.rooted}`, [r.x1, r.y0, r.y1]);
      for (const b of s.burrs) note(`burr ${b.x.toFixed(3)}`, [b.cy, b.amp, b.phase, b.rate]);
      for (const r of s.rings) note(`ring ${r.x.toFixed(3)}`, [r.y]);
      tick(s);
    }
    return { course, far: s.far, status: s.status };
  };
  it.each(['calm', 'classic', 'turbo'] as const)('%s: the same for one who flies well and one who keeps letting go, and neither is ever out', (pace) => {
    for (const seed of [3, 4711]) {
      const cfg = configForEndless(pace, seed);
      const [well, rests] = [flown(createGame(cfg), botFly), flown(createGame(cfg), (s, i) => (i % 240 < 215 ? botFly(s) : { left: false, right: false }))];
      expect([well.status, rests.status]).toEqual(['playing', 'playing']);
      expect(rests.course.length).toBeGreaterThan(9);
      expect(well.far - rests.far).toBeGreaterThan(5);
      expect(well.course.slice(0, rests.course.length)).toEqual(rests.course);
    }
  });
});
