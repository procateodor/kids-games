import { describe, expect, it } from 'vitest';
import { configForEndless, configFromLevel, forTwo } from './config';
import { botPuff } from './bot';
import { CALM_PACE, COMBO_MS, GRASS_BOUNCE, NORI_R, POWER_MS, PUFF, SINK_MAX, SKY, SLOW_FACTOR, STEP_MS, applyBoosts, createGame, ease, openingAt, puff, tick } from './game';
import { LEVELS } from './levels';
import { adventureStars, goalProgress, outcomeOf } from './scoring';
import type { CloudEvent, GameConfig, GameState } from './types';

const cfg = (over: Partial<GameConfig> = {}): GameConfig => ({ ...configFromLevel(LEVELS[0]!, 7), ...over });
/** `n` steps, with a puff at each step `puffAt` names; every event that came out. */
function steps(s: GameState, n: number, puffAt: (i: number) => boolean = () => false): CloudEvent[] {
  const all: CloudEvent[] = [];
  for (let i = 0; i < n; i++) { if (puffAt(i)) puff(s); all.push(...tick(s)); }
  return all;
}
/** A game with nothing in the sky, for the flying alone. */
function empty(over: Partial<GameConfig> = {}): GameState {
  const s = createGame(cfg({ goal: null, ...over }));
  s.spawnDone = true;
  return s;
}

describe('sinking and puffing', () => {
  it('he sinks by himself, faster and faster, up to a top speed', () => {
    const s = empty();
    const y0 = s.y;
    steps(s, 10);
    expect(s.y).toBeGreaterThan(y0);
    steps(s, 40);
    expect(s.vy).toBeLessThanOrEqual(SINK_MAX);
  });

  it('he touches the grass with his belly and never sinks into it', () => {
    const s = empty();
    let low = 0;
    let bumps = 0;
    for (let i = 0; i < 400; i++) {
      bumps += tick(s).filter((e) => e.type === 'grass').length;
      low = Math.max(low, s.y);
    }
    expect(bumps).toBeGreaterThan(1);
    expect(low).toBeCloseTo(SKY - NORI_R, 5);
  });

  it('a puff lifts him about a cell, and is counted', () => {
    const s = empty();
    const y0 = s.y;
    let top = y0;
    const ev = steps(s, 30, (i) => i === 0);
    for (const _ of ev) void _;
    const t = empty();
    puff(t);
    for (let i = 0; i < 30; i++) { tick(t); top = Math.min(top, t.y); }
    expect(y0 - top).toBeGreaterThan(0.7);
    expect(y0 - top).toBeLessThan(1.4);
    expect(t.puffs).toBe(1);
    expect(ev.some((e) => e.type === 'puff')).toBe(true);
    expect(PUFF).toBeGreaterThan(0);
  });

  it('puffs one after another climb to the top of the sky, which only stops him', () => {
    const s = empty();
    steps(s, 200, (i) => i % 6 === 0);
    expect(s.y).toBeCloseTo(NORI_R, 1);
    expect(s.status).toBe('playing');
  });

  it('the grass is a soft bounce, counted, not an end', () => {
    const s = empty();
    const ev = steps(s, 120);
    expect(ev.some((e) => e.type === 'grass')).toBe(true);
    expect(s.bumps).toBeGreaterThan(0);
    expect(s.y).toBeLessThanOrEqual(SKY - NORI_R);
    expect(s.status).toBe('playing');
    expect(GRASS_BOUNCE).toBeGreaterThan(0);
  });
});

describe('gates and storm clouds', () => {
  /** A game with one gate ahead, open between `lo` and `hi`; Nori is held level at `y` by the test. */
  const gated = (lo: number, hi: number): GameState => {
    const s = empty();
    s.gates.push({ id: 1, x: 5, mid: (lo + hi) / 2, open: hi - lo, amp: 0, rate: 0, phase: 0, lo, hi, passed: false });
    return s;
  };
  /** Flies level at `y` (the test holds him there) until the gate is behind or the run ends. */
  const level = (s: GameState, y: number): CloudEvent[] => {
    const all: CloudEvent[] = [];
    for (let i = 0; i < 260 && s.status === 'playing'; i++) { s.y = y; s.vy = 0; all.push(...tick(s)); }
    return all;
  };

  it('through the opening: the gate is passed and scored', () => {
    const s = gated(3, 6);
    const ev = level(s, 4.5);
    expect(s.status).toBe('playing');
    expect(s.passed).toBe(1);
    expect(ev.some((e) => e.type === 'gate')).toBe(true);
  });

  it('into the bough above or the tree below: the run is lost, with its cause', () => {
    for (const y of [2, 7]) {
      const s = gated(3, 6);
      const ev = level(s, y);
      expect(s.status, `at ${y}`).toBe('lost');
      expect(s.cause).toBe('obstacle');
      expect(ev.map((e) => e.type)).toEqual(expect.arrayContaining(['crash', 'lose']));
    }
  });

  it('a shield takes one bump', () => {
    const s = gated(3, 6);
    s.power.shield = POWER_MS.shield;
    const ev = level(s, 7);
    expect(s.status).toBe('playing');
    expect(s.hurt).toBe(1);
    expect(ev.some((e) => e.type === 'shieldBreak')).toBe(true);
    expect(s.power.shield).toBe(0);
  });

  it('in endless, at the classic and the turbo pace, the first bump does not count when it comes in the first seconds: one, and never on a level or at the calm pace', () => {
    const bump = (over: Partial<GameConfig>, at = 0, spare = 0) => {
      const s = empty(over);
      s.timeMs = at; s.spare = spare;
      const met: CloudEvent[] = [];
      for (let k = 0; k < 2 && s.status === 'playing'; k++) { s.storms.push({ id: k + 1, x: s.dist + 5, y: 4.5, r: 0.5, passed: false }); met.push(...level(s, 4.5)); }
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

  it('a storm cloud in the way ends the run; one well above does not', () => {
    const hit = empty();
    hit.storms.push({ id: 1, x: 4, y: 4.5, r: 0.5, passed: false });
    level(hit, 4.5);
    expect(hit.status).toBe('lost');
    const miss = empty();
    miss.storms.push({ id: 1, x: 4, y: 2.5, r: 0.5, passed: false });
    level(miss, 4.5);
    expect(miss.status).toBe('playing');
  });

  it('a sliding opening moves, stays its own height and keeps clear of the top and the grass', () => {
    const g = { id: 1, x: 10, mid: 4.5, open: 3, amp: 0.5, rate: 1, phase: 0, lo: 3, hi: 6, passed: false };
    const seen = new Set<string>();
    for (let t = 0; t < 8000; t += 250) {
      const o = openingAt(g, t);
      expect(o.hi - o.lo).toBeCloseTo(3, 5);
      expect(o.lo).toBeGreaterThanOrEqual(0.3 - 1e-9);
      expect(o.hi).toBeLessThanOrEqual(SKY - 0.3 + 1e-9);
      seen.add(o.lo.toFixed(1));
    }
    expect(seen.size).toBeGreaterThan(4);
  });
});

describe('raindrops, the goal and the report', () => {
  it('raindrops on the way are gathered; one after another raise the combo', () => {
    const s = empty();
    for (const x of [2, 3.5, 5]) s.items.push({ id: x * 10, kind: 'drop', x, y: 4.5, bornMs: 0 });
    const all: CloudEvent[] = [];
    for (let i = 0; i < 200; i++) { s.y = 4.5; s.vy = 0; all.push(...tick(s)); }
    expect(s.drops).toBe(3);
    expect(all.filter((e) => e.type === 'drop').map((e) => (e.type === 'drop' ? e.multiplier : 0))).toEqual([1, 2, 3]);
    expect(s.score).toBe(60);
  });

  it('a distance goal is won at the line, with progress along the way', () => {
    const s = createGame(cfg({ goal: { kind: 'distance', cells: 12 } }));
    s.spawnDone = true;
    for (let i = 0; i < 60; i++) { s.y = 4.5; s.vy = 0; tick(s); }
    expect(goalProgress(s)!.value).toBeGreaterThan(0);
    for (let i = 0; i < 600 && s.status === 'playing'; i++) { s.y = 4.5; s.vy = 0; tick(s); }
    expect(s.status).toBe('won');
    expect(adventureStars(s)).toBeGreaterThanOrEqual(1);
    expect(outcomeOf(s)).toMatchObject({ mode: 'adventure', won: true, levelId: 'u1-1' });
  });

  it('a time limit ends the run', () => {
    const s = createGame(cfg({ goal: { kind: 'distance', cells: 9999 }, timeLimitMs: 1000 }));
    s.spawnDone = true;
    steps(s, 90, (i) => i % 20 === 0);
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('time');
  });

  it('is the same flight for the same seed and the same taps', () => {
    const run = () => {
      const s = createGame(configFromLevel(LEVELS[9]!, 42));
      for (let i = 0; i < 900 && s.status === 'playing'; i++) { if (i % 23 === 0) puff(s); tick(s); }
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
      while (kinds.length < 6 && s.timeMs < 200_000) { s.safeUntilMs = 1e12; if (s.tick % 40 === 0) puff(s); tick(s); for (const it of s.items) if (it.kind === 'power' && !seen.has(it.id)) { seen.add(it.id); kinds.push(it.power!); } }
      expect(kinds.length).toBeGreaterThanOrEqual(6);
      for (let i = 0; i + 3 <= 6; i += 3) expect(new Set(kinds.slice(i, i + 3)).size, `seed ${seed}: ${kinds.join(' ')}`).toBe(3);
    }
  });
});

describe('slow-motion', () => {
  const level = (): GameState => empty({ speed: { start: 4, max: 4, accel: 0 } });
  const slowed = (): GameState => { const s = level(); s.power.slow = 1e12; steps(s, 300, (i) => i % 60 === 0); s.y = SKY / 2; s.vy = 0; return s; };

  it('slows a swaying tree as well as the way ahead', () => {
    const sway = (s: GameState) => {
      s.flowMs = 0;
      s.gates.push({ id: 1, x: s.dist + 60, mid: SKY / 2, open: 3, amp: 0.5, rate: 1, phase: 0, lo: 3, hi: 6, passed: false });
      tick(s);
      const from = s.gates[0]!.lo;
      steps(s, 12);
      return Math.abs(s.gates[0]!.lo - from);
    };
    expect(sway(slowed()) / sway(level())).toBeCloseTo(SLOW_FACTOR, 1);
  });

  it('a flight begun as it ends keeps its shape: he is as high as ever at each cell of the way', () => {
    /** His height where the way has gone `cells` on, after one puff now. */
    const flight = (s: GameState, cells: number) => {
      s.y = SKY / 2; s.vy = 0;
      const x0 = s.dist;
      puff(s);
      while (s.dist < x0 + cells) tick(s);
      return s.y;
    };
    for (const cells of [1.5, 2.5, 3.5]) {
      const ending = slowed();
      ending.power.slow = ending.timeMs + 1;
      expect(Math.abs(flight(ending, cells) - flight(level(), cells)), `${cells} cells on`).toBeLessThan(0.15);
    }
  });

  it('keeps a combo for as many cells of sky as ever', () => {
    const apart = (4 * COMBO_MS * 0.8) / 1000;
    const s = slowed();
    for (const d of [2, 2 + apart]) s.items.push({ id: s.nextId++, kind: 'drop', x: s.dist + d, y: SKY / 2, bornMs: 0 });
    for (let i = 0; i < 300; i++) { s.y = SKY / 2; s.vy = 0; tick(s); }
    expect(s.drops).toBe(2);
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
      for (const g of s.gates) if (!g.passed && g.x - s.dist < 2 && g.open > 1.5) { g.amp = 0; g.mid = 1.2; g.lo = 0.2; g.hi = 2.2; g.open = 2; s.y = SKY - 1; }
      s.vy = 0; ev.push(...tick(s));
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
      expect(g.hi).toBeLessThan(SKY);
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

describe('a sky two share (screens/Duo/both)', () => {
  /** A round of forty seconds: how far he was after each step, and all that the sky held, in the order it came. */
  const fly = (s: GameState, puffs: (s: GameState, i: number) => boolean) => {
    const [far, sky, seen]: [number[], unknown[], Set<number>] = [[], [], new Set()];
    for (let i = 0; i < 2400; i++) {
      s.spare = 1;
      if (puffs(s, i)) puff(s);
      tick(s);
      far.push(s.dist);
      for (const x of [...s.gates, ...s.storms, ...s.items].sort((a, b) => a.id - b.id)) if (!seen.has(x.id)) { seen.add(x.id); sky.push('mid' in x ? ['gate', x.x, x.mid, x.amp, x.phase] : 'kind' in x ? [x.kind, x.power] : ['storm', x.x, x.y]); }
    }
    return { far, sky };
  };
  it.each(['calm', 'classic', 'turbo'] as const)('%s: one who flies well and one who never puffs are side by side the whole round, under the same sky', (pace) => {
    for (const seed of [3, 4711]) {
      const [well, badly] = [fly(createGame(forTwo(configForEndless(pace, seed))), botPuff), fly(createGame(forTwo(configForEndless(pace, seed))), () => false)];
      expect(well.sky.length).toBeGreaterThan(12);
      expect(badly).toEqual(well);
    }
  });
  it('one child alone keeps every power of the run', () => {
    expect(configForEndless('turbo', 1).powerUps).toContain('slow');
    expect(forTwo(configForEndless('turbo', 1)).powerUps).toEqual(['shield', 'magnet', 'double', 'rain']);
  });
});
