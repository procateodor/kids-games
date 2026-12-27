import { describe, expect, it } from 'vitest';
import { botThrust } from './bot';
import { configForEndless, configFromLevel, forTwo } from './config';
import { CALM_PACE, BOOST, GATE_LEN, COMBO_MS, NOSE_MAX, PLAYER, POWER_MS, SAFE_MS, SLOW_FACTOR, STEP_MS, applyBoosts, createGame, ease, openingAt, setThrust, tick } from './game';
import { LEVELS } from './levels';
import { adventureStars, goalProgress, outcomeOf } from './scoring';
import type { GameConfig, GameState, JetEvent } from './types';

const cfg = (over: Partial<GameConfig> = {}): GameConfig => ({ ...configFromLevel(LEVELS[0]!, 7), ...over });
/** `n` steps with the thrusters as given; every event that came out. */
function steps(s: GameState, n: number, left = false, right = false): JetEvent[] {
  const all: JetEvent[] = [];
  for (let i = 0; i < n; i++) { setThrust(s, left, right); all.push(...tick(s)); }
  return all;
}
/** A game with nothing on the road, for the driving alone. */
function empty(over: Partial<GameConfig> = {}): GameState {
  const s = createGame(cfg({ goal: null, ...over }));
  s.spawnDone = true;
  return s;
}

describe('the two thrusters', () => {
  it('the left one turns the nose to the right and the car goes that way; the right one the other way', () => {
    const a = empty();
    const y0 = a.y;
    steps(a, 20, true, false);
    expect(a.a).toBeGreaterThan(0.15);
    expect(a.y).toBeGreaterThan(y0);
    const b = empty();
    steps(b, 20, false, true);
    expect(b.a).toBeLessThan(-0.15);
    expect(b.y).toBeLessThan(y0);
  });

  it('a thruster held keeps turning the car, as far as across the road; let go, it comes back to the road\'s line (D-154)', () => {
    const s = empty({ width: 60 });
    s.y = 5;
    steps(s, 90, true, false);
    expect(s.a).toBeCloseTo(NOSE_MAX, 5);
    // pointing across the road it gets on along it far slower
    const before = s.dist;
    steps(s, 30, true, false);
    expect(s.dist - before).toBeLessThan(s.speed * 0.5 * 0.62);
    steps(s, 240);
    expect(Math.abs(s.a)).toBeLessThan(0.05);
  });

  it('the other thruster straightens it sooner than letting go does', () => {
    const a = empty({ width: 60 });
    const b = empty({ width: 60 });
    a.y = 5; b.y = 5;
    steps(a, 16, true, false);
    steps(b, 16, true, false);
    steps(a, 10, false, true);
    steps(b, 10);
    expect(a.a).toBeLessThan(b.a);
  });

  it('both together push the car on, faster, without turning it', () => {
    const plain = empty();
    const both = empty();
    steps(plain, 120);
    steps(both, 120, true, true);
    expect(both.a).toBe(0);
    expect(both.y).toBeCloseTo(plain.y, 5);
    expect(both.dist).toBeGreaterThan(plain.dist * 1.15);
    expect(both.speed).toBeLessThanOrEqual(plain.cfg.speed.max * BOOST + 0.01);
  });

  it('a kerb sends the car back, turns its nose away and is counted; the car never leaves the road', () => {
    const s = empty();
    const ev = steps(s, 150, true, false);
    expect(ev.some((e) => e.type === 'kerb')).toBe(true);
    expect(s.kerbs).toBeGreaterThan(0);
    expect(s.y).toBeLessThanOrEqual(s.cfg.width - PLAYER.wid / 2);
    expect(s.status).toBe('playing');
  });
});

describe('gates and rocks', () => {
  it('a rock does nothing to a racer still safe after a bump, and hits him once that is over', () => {
    const s = empty({ width: 6 });
    s.safeUntilMs = s.timeMs + SAFE_MS;
    const n = Math.floor(SAFE_MS / STEP_MS) - 1;
    for (let i = 0; i < n; i++) {
      s.rocks = [{ id: 1, x: s.dist, y: s.y, r: 0.4, passed: false }];
      expect(steps(s, 1)).toEqual([]);
    }
    expect(s.status).toBe('playing');
    s.rocks = [{ id: 1, x: s.dist + 1.5, y: s.y, r: 0.4, passed: false }];
    steps(s, 60);
    expect(s.status).toBe('lost');
  });

  it('every opening is between the least and the widest its run asks for, however far it has come', () => {
    for (const d of ['calm', 'classic', 'turbo'] as const) {
      const s = createGame(configForEndless(d, 11));
      const { openMin, course } = s.cfg;
      const seen = new Map<number, number>();
      for (let i = 0; i < 4000; i++) {
        s.status = 'playing'; s.safeUntilMs = Infinity;
        tick(s);
        for (const g of s.gates) seen.set(g.id, g.hi - g.lo);
      }
      expect(seen.size).toBeGreaterThan(8);
      for (const w of seen.values()) { expect(w).toBeGreaterThanOrEqual(openMin - 1e-6); expect(w).toBeLessThanOrEqual(course.open[1] + 1e-6); }
    }
  });

  it('while time runs slow the combo waits as much longer as the next strawberry is on its way', () => {
    const s = empty();
    s.power.slow = s.timeMs + 60_000;
    steps(s, 60);
    s.combo = 3;
    s.comboUntilMs = s.timeMs + 1000;
    const from = s.timeMs;
    for (let i = 0; i < 400 && s.combo; i++) tick(s);
    expect((s.timeMs - from) / (1000 / SLOW_FACTOR)).toBeGreaterThan(0.95);
    expect((s.timeMs - from) / (1000 / SLOW_FACTOR)).toBeLessThan(1.05);
  });

  /** A game with one gate ahead, open between `lo` and `hi`. */
  const gated = (lo: number, hi: number): GameState => {
    const s = empty();
    s.gates.push({ id: 1, x: 6, mid: (lo + hi) / 2, open: hi - lo, amp: 0, rate: 0, phase: 0, lo, hi, passed: false });
    return s;
  };

  it('through the opening: the gate is passed and scored', () => {
    const s = gated(1.6, 3.4);
    const ev = steps(s, 200);
    expect(s.status).toBe('playing');
    expect(s.passed).toBe(1);
    expect(ev.some((e) => e.type === 'gate')).toBe(true);
  });

  it('into the barrier: the run is lost, with its cause', () => {
    const s = gated(3.6, 4.9);
    const ev = steps(s, 200);
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('obstacle');
    expect(ev.map((e) => e.type)).toEqual(expect.arrayContaining(['crash', 'lose']));
  });

  it('a shield takes one bump, then nothing can hit for a moment', () => {
    const s = gated(3.6, 4.9);
    s.power.shield = POWER_MS.shield;
    const ev = steps(s, 200);
    expect(s.status).toBe('playing');
    expect(s.hurt).toBe(1);
    expect(ev.some((e) => e.type === 'shieldBreak')).toBe(true);
    expect(s.power.shield).toBe(0);
    expect(SAFE_MS).toBeGreaterThan(500);
  });

  it('in endless, at the classic and the turbo pace, the first bump does not count when it comes in the first seconds: one, and never on a level or at the calm pace', () => {
    const bump = (over: Partial<GameConfig>, at = 0, spare = 0) => {
      const s = empty(over);
      s.timeMs = at; s.spare = spare;
      const met: JetEvent[] = [];
      for (let k = 0; k < 2 && s.status === 'playing'; k++) { s.rocks.push({ id: k + 1, x: s.dist + 4, y: s.y, r: 0.4, passed: false }); met.push(...steps(s, 200)); }
      return { s, let: met.filter((e) => e.type === 'shieldBreak' && e.first).length, hurt: s.hurt };
    };
    for (const d of ['classic', 'turbo'] as const) {
      const run = configForEndless(d, 5);
      expect(bump(run)).toMatchObject({ let: 1, hurt: 1, s: { status: 'lost' } });
      // the child's own chance is kept for the next one
      expect(bump(run, 0, 1)).toMatchObject({ let: 1, hurt: 2, s: { status: 'playing', spare: 0 } });
      // later on a bump is a bump
      expect(bump(run, run.freshMs)).toMatchObject({ let: 0, hurt: 0, s: { status: 'lost' } });
    }
    for (const run of [configForEndless('calm', 5), cfg()]) expect(bump(run)).toMatchObject({ let: 0, hurt: 0, s: { status: 'lost' } });
  });

  it('a rock in the way ends the run; a rock beside the car does not', () => {
    const hit = empty();
    hit.rocks.push({ id: 1, x: 5, y: hit.y, r: 0.4, passed: false });
    steps(hit, 200);
    expect(hit.status).toBe('lost');
    const miss = empty();
    miss.rocks.push({ id: 1, x: 5, y: miss.y + 1.4, r: 0.4, passed: false });
    steps(miss, 200);
    expect(miss.status).toBe('playing');
  });

  it('the car is met as it is seen, turned: its flank and its nose hit a barrier, a corner of the air beside it does not', () => {
    /** One step with the car beside the end of a barrier (the road is free from `lo` on), leaning by `a`. */
    const beside = (a: number, room: number, ahead: number) => {
      const s = gated(2, 5.4);
      s.a = a; s.y = 2 + room; s.gates[0]!.x = s.dist + ahead;
      tick(s);
      return s.status;
    };
    // straight, it goes by with its side a hand's breadth clear; leaning a third of a turn, its tail is in the barrier
    expect(beside(0, 0.4, 0)).toBe('playing');
    expect(beside(1, 0.4, 0)).toBe('lost');
    expect(beside(-1, 0.4, 0)).toBe('lost');
    // its nose comes to the barrier turned away from it: only the box it would fill standing straight reaches it
    expect(beside(0, 0.2, 0.8)).toBe('lost');
    expect(beside(0.6, 0.2, 0.8)).toBe('playing');
  });

  it('a rock is round: the car leaning into it is hit, a corner that only nears it is not', () => {
    const by = (a: number, dx: number, dy: number) => {
      const s = empty();
      s.a = a; s.y = 3;
      s.rocks.push({ id: 1, x: s.dist + dx, y: 3 + dy, r: 0.4, passed: false });
      tick(s);
      return s.status;
    };
    expect(by(0, 0, 0.9)).toBe('playing');
    expect(by(1, 0, 0.9)).toBe('lost');
    expect(by(0, 0.95, 0)).toBe('lost');
    expect(by(0, 0.95, 0.6)).toBe('playing');
  });

  it('a sliding opening moves, stays its own width and keeps clear of the kerbs', () => {
    const g = { id: 1, x: 10, mid: 3, open: 2, amp: 0.8, rate: 1.4, phase: 0, lo: 2, hi: 4, passed: false };
    const seen = new Set<string>();
    for (let t = 0; t < 6000; t += 250) {
      const o = openingAt(g, t, 6);
      expect(o.hi - o.lo).toBeCloseTo(2, 5);
      expect(o.lo).toBeGreaterThanOrEqual(0.1 - 1e-9);
      expect(o.hi).toBeLessThanOrEqual(5.9 + 1e-9);
      seen.add(o.lo.toFixed(1));
    }
    expect(seen.size).toBeGreaterThan(4);
    expect(GATE_LEN).toBeGreaterThan(0);
  });
});

describe('strawberries, the goal and the report', () => {
  it('a strawberry on the way is gathered; one after another raise the combo', () => {
    const s = empty();
    for (const x of [3, 5, 7]) s.items.push({ id: x, kind: 'berry', x, y: s.y, bornMs: 0 });
    const ev = steps(s, 150).filter((e) => e.type === 'berry');
    expect(s.berries).toBe(3);
    expect(ev.map((e) => (e.type === 'berry' ? e.multiplier : 0))).toEqual([1, 2, 3]);
    expect(s.score).toBe(10 + 20 + 30);
  });

  it('a distance goal is won at the line, with progress along the way', () => {
    const s = createGame(cfg({ goal: { kind: 'distance', cells: 20 } }));
    s.spawnDone = true;
    steps(s, 60);
    expect(goalProgress(s)!.value).toBeGreaterThan(0);
    steps(s, 600);
    expect(s.status).toBe('won');
    expect(adventureStars(s)).toBeGreaterThanOrEqual(1);
    const o = outcomeOf(s);
    expect(o).toMatchObject({ mode: 'adventure', won: true, levelId: 'u1-1' });
    expect(o.xp).toBeGreaterThan(0);
  });

  it('a time limit ends the run', () => {
    const s = createGame(cfg({ goal: { kind: 'distance', cells: 9999 }, timeLimitMs: 1000 }));
    s.spawnDone = true;
    steps(s, 90);
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('time');
  });

  it('is the same run for the same seed and the same hands', () => {
    const run = () => {
      const s = createGame(configFromLevel(LEVELS[9]!, 42));
      for (let i = 0; i < 900 && s.status === 'playing'; i++) { setThrust(s, i % 50 < 14, i % 70 > 55); tick(s); }
      return [s.dist, s.y, s.score, s.status, s.gates.length, s.timeMs / STEP_MS];
    };
    expect(run()).toEqual(run());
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

describe('a road two share (screens/Duo/both)', () => {
  type Hands = (s: GameState, i: number) => { left: boolean; right: boolean };
  /** A round of forty seconds: where the car was after each step, and all that stood on the road. */
  const drive = (s: GameState, hands: Hands) => {
    const [far, road, seen]: [number[], unknown[], Set<number>] = [[], [], new Set()];
    for (let i = 0; i < 2400; i++) {
      s.spare = 1;
      const h = hands(s, i);
      setThrust(s, h.left, h.right);
      tick(s);
      far.push(s.dist);
      for (const x of [...s.gates, ...s.rocks, ...s.items].sort((a, b) => a.id - b.id)) if (!seen.has(x.id)) { seen.add(x.id); road.push('open' in x ? ['gate', x.x, x.mid, x.open, x.amp, x.phase] : 'r' in x ? ['rock', x.x, x.y, x.r] : [x.kind, x.power, x.x, x.y]); }
    }
    return { far, road, hurt: s.hurt };
  };
  const both: Hands = () => ({ left: true, right: true });
  const weaving: Hands = (_, i) => ({ left: i % 70 < 35, right: i % 70 >= 35 });
  it.each(['calm', 'classic', 'turbo'] as const)('%s: one road, and the two always in each other’s sight, whoever pushes on, weaves or does nothing', (pace) => {
    for (const seed of [3, 4711]) {
      const runs = [botThrust, both, weaving, () => ({ left: false, right: false })].map((h) => drive(createGame(forTwo(configForEndless(pace, seed))), h));
      const long = Math.min(...runs.map((r) => r.road.length)) - 6;
      expect(long).toBeGreaterThan(20);
      expect(runs[2]!.hurt).toBeGreaterThan(runs[0]!.hurt);
      for (const r of runs) {
        expect(r.road.slice(0, long)).toEqual(runs[0]!.road.slice(0, long));
        // (the board shows 2.7 cells behind the car, and the other's is drawn 0.6 behind its place)
        expect(Math.max(...r.far.map((x, i) => Math.max(...runs.map((o) => o.far[i]!)) - x))).toBeLessThan(2.4);
      }
      // both thrusters are still felt: a length ahead
      expect(runs[1]!.far.at(-1)! - runs[3]!.far.at(-1)!).toBeGreaterThan(1);
    }
  });
  it('has no slow-motion, and a run of one’s own is as it was', () => {
    expect(forTwo(configForEndless('turbo', 1)).powerUps).not.toContain('slow');
    const s = createGame(configForEndless('classic', 5));
    for (let i = 0; i < 300; i++) { s.spare = 1; setThrust(s, true, true); tick(s); }
    expect(s.par).toBe(0);
    expect(s.speed).toBeGreaterThan(5.5 * 1.25);
  });
});

describe('slow-motion', () => {
  /** An empty road with slow-motion on and settled. */
  const slowed = (over: Partial<GameConfig> = {}): GameState => {
    const s = empty({ width: 60, speed: { start: 5, max: 5, accel: 0 }, ...over });
    s.y = 20;
    s.power.slow = 1e12;
    steps(s, 300);
    return s;
  };
  const plain = (): GameState => { const s = empty({ width: 60, speed: { start: 5, max: 5, accel: 0 } }); s.y = 20; return s; };

  it('slows a sliding gate as well as the road', () => {
    const slide = (s: GameState) => {
      s.gates.push({ id: 1, x: s.dist + 60, mid: 20, open: 2, amp: 0.7, rate: 1, phase: 0, lo: 19, hi: 21, passed: false });
      tick(s);
      const from = s.gates[0]!.lo;
      steps(s, 12);
      return Math.abs(s.gates[0]!.lo - from);
    };
    const usual = plain();
    const slow = slowed();
    // (both watched from the middle of a swing, where the gate slides at its fastest)
    usual.timeMs = 0; slow.gates.length = 0;
    const a = slide(usual);
    const b = slide(Object.assign(slow, { flowMs: 0, timeMs: 0 }));
    expect(b / a).toBeCloseTo(SLOW_FACTOR, 1);
  });

  it('a tap turns the car as far to the metre as ever: slow-motion is no harder to steer', () => {
    /** How far across a tap that lasts `cells` of road takes the car over the next eight cells. */
    const tapOver = (s: GameState, cells: number) => {
      const x0 = s.dist;
      const y0 = s.y;
      while (s.dist < x0 + 8) { setThrust(s, s.dist < x0 + cells, false); tick(s); }
      return s.y - y0;
    };
    const usual = tapOver(plain(), 1);
    expect(usual).toBeGreaterThan(0.5);
    expect(tapOver(slowed(), 1) / usual).toBeCloseTo(1, 1);
  });

  it('keeps a combo for as many cells of road as ever', () => {
    // two strawberries a little nearer than a combo lasts at the road's own speed
    const apart = (5 * COMBO_MS * 0.8) / 1000;
    const s = slowed();
    for (const d of [2, 2 + apart]) s.items.push({ id: s.nextId++, kind: 'berry', x: s.dist + d, y: s.y, bornMs: 0 });
    steps(s, 400);
    expect(s.berries).toBe(2);
    expect(s.maxCombo).toBe(2);
  });
});

describe('the help of a level lost before (D-239)', () => {
  /** A run whose first gate stands in the way, with what the app forgives and `help` steps of help; held level until the bump is over. */
  const bumped = (help: number, over: Partial<GameConfig> = {}) => {
    const s = createGame(cfg({ goal: null, ...over }));
    applyBoosts(s, ['chance', 'chance', 'chance']);
    ease(s, help);
    const ev = [];
    while (!s.hurt) {
      for (const g of s.gates) if (!g.passed && g.x - s.dist < 2 && g.open > 1.5) { g.amp = 0; g.mid = 1.2; g.lo = 0.2; g.hi = 2.2; g.open = 2; s.y = s.cfg.width - 1; }
      s.vy = 0; s.a = 0; s.w = 0; ev.push(...tick(s));
    }
    return { s, ev };
  };
  const later = (s: GameState, sec: number) => { for (let i = 0; i < sec * 60 && s.status === 'playing'; i++) { s.safeUntilMs = s.timeMs + 1000; tick(s); } };

  it('a bump makes the rest calmer: the world runs slower and every opening ahead is wider, inside the edges', () => {
    const help = bumped(1);
    const none = bumped(0);
    expect(help.ev.some((e) => e.type === 'shieldBreak' && e.calmer)).toBe(true);
    expect(none.ev.some((e) => e.type === 'shieldBreak' && e.calmer)).toBe(false);
    later(help.s, 2);
    later(none.s, 2);
    expect(none.s.pace).toBeCloseTo(1, 2);
    expect(help.s.pace).toBeCloseTo(CALM_PACE[1]!, 2);
    const wide = new Map(none.s.gates.filter((g) => !g.passed).map((g) => [g.id, g.open]));
    const both = help.s.gates.filter((g) => !g.passed && wide.has(g.id));
    expect(both.length).toBeGreaterThan(0);
    expect(both.some((g) => g.open > wide.get(g.id)! + 0.05)).toBe(true);
    for (const g of both) {
      expect(g.open).toBeGreaterThanOrEqual(wide.get(g.id)! - 1e-9);
      expect(g.lo).toBeGreaterThan(0);
      expect(g.hi).toBeLessThan(help.s.cfg.width);
    }
  });

  it('more losses calm it more at once, and never past the last step', () => {
    const s = bumped(3).s;
    expect(s.calm).toBe(3);
    ease(s, 9);
    expect(s.ease).toBe(CALM_PACE.length - 1);
  });

  it('until a bump the run is the same, step for step, so the star that asks for none is no easier after a loss', () => {
    const a = createGame(cfg({ goal: null }));
    const b = createGame(cfg({ goal: null }));
    ease(b, 3);
    for (let i = 0; i < 240 && !a.hurt && a.status === 'playing'; i++) { tick(a); tick(b); }
    expect({ ...b, ease: 0 }).toEqual(a);
  });

  it('the time a calm run takes longer is lent: the clock does not run out on it', () => {
    const { s } = bumped(3, { timeLimitMs: 60_000 });
    const lent0 = s.lentMs;
    later(s, 10);
    expect(s.lentMs - lent0).toBeCloseTo(10_000 * (1 - CALM_PACE[3]!), -1);
    s.timeMs = 60_000 + s.lentMs - 100;
    expect(tick(s).some((e) => e.type === 'lose')).toBe(false);
    s.timeMs += 200;
    expect(tick(s).some((e) => e.type === 'lose' && e.cause === 'time')).toBe(true);
  });
});
