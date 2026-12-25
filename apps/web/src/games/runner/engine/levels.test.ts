import { describe, expect, it } from 'vitest';
import { hashString, rand, randInt } from '../../kit/rng';
import { RUNNER_LEVEL_COUNT } from '../count';
import { botActs } from './bot';
import { ENDLESS, configForEndless, configFromLevel } from './config';
import { AIR, LANES, LANE_SPEED, OPEN_ROWS, SPAWN_AHEAD, act, createGame, speedAt, tick } from './game';
import { LEVELS, UNITS, levelById } from './levels';
import { adventureStars } from './scoring';
import type { Action, GameConfig, GameState, Obstacle } from './types';

type Player = (s: GameState, out: Action[]) => void;
const bot: Player = (s, out) => { botActs(s, out); };

/** A run with `player` deciding each step what to ask for, for at most five minutes of path. */
function run(cfg: GameConfig, player: Player = bot, seen?: (s: GameState) => void): GameState {
  const s = createGame(cfg);
  const out: Action[] = [];
  while (s.status === 'playing' && s.timeMs < 300_000) {
    out.length = 0;
    player(s, out);
    for (const a of out) act(s, a);
    tick(s);
    seen?.(s);
  }
  return s;
}

/** The next thing ahead in the runner's own lane, and the seconds until it is reached. */
function ahead(s: GameState): { o: Obstacle; t: number } | null {
  let best: Obstacle | null = null;
  for (const o of s.obstacles) {
    if (o.passed || o.z < s.dist || (o.span === 1 && o.kind !== 'hog' && o.lane !== s.lane)) continue;
    if (!best || o.z < best.z) best = o;
  }
  return best ? { o: best, t: (best.z - s.dist) / s.speed } : null;
}

/* The ways a child might try to get through without playing: each must fail on every path. */
const nothing: Player = () => {};
/** Never leaves its lane, but jumps whatever comes in it at the right moment. */
const jumper = (lane: number): Player => (s, out) => {
  if (s.lane !== lane) out.push(lane < s.lane ? 'left' : 'right');
  const a = ahead(s);
  if (a && s.y <= 0 && a.t <= AIR / 2 + 0.1) out.push('jump');
};
/** Never leaves its lane, but jumps every log and slides under every bough in it: all that is missing is a change of lane. */
const keeper = (lane: number): Player => (s, out) => {
  if (s.lane !== lane) out.push(lane < s.lane ? 'left' : 'right');
  const a = ahead(s);
  if (!a) return;
  if (a.o.kind === 'bough') { if (a.t <= 0.2) out.push('slide'); } else if (s.y <= 0 && a.t <= AIR / 2 + 0.1) out.push('jump');
};
/** Jumps again the moment it lands, in the middle lane (a held jump key). */
const hopper: Player = (s, out) => { if (s.y <= 0) out.push('jump'); };
/** Slides again the moment a slide ends, in the middle lane (a held slide key). */
const slider: Player = (s, out) => { if (s.slideUntilMs <= s.timeMs + 20) out.push('slide'); };
/** Presses something at random, three or four times a second. */
const masher = (seed: number): Player => {
  const r = { rng: seed };
  return (_s, out) => { if (rand(r) < 0.06) out.push((['left', 'right', 'jump', 'slide'] as const)[randInt(r, 4)]!); };
};

describe('the adventure', () => {
  it('has the number of paths the landing page counts', () => {
    expect(LEVELS).toHaveLength(RUNNER_LEVEL_COUNT);
  });

  it('is three units of eight, the last of each its boss', () => {
    expect(UNITS.map((u) => u.unit)).toEqual([1, 2, 3]);
    for (const u of UNITS) {
      const own = LEVELS.filter((l) => l.unit === u.unit);
      expect(own.map((l) => l.index)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
      expect(own.filter((l) => l.boss).map((l) => l.index)).toEqual([8]);
    }
  });

  it('has unique ids, found by id, with a title in both languages', () => {
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length);
    for (const l of LEVELS) {
      expect(levelById(l.id)).toBe(l);
      expect(l.title.ro.length).toBeGreaterThan(0);
      expect(l.title.en.length).toBeGreaterThan(0);
      if (l.tip) { expect(l.tip.ro.length).toBeGreaterThan(0); expect(l.tip.en.length).toBeGreaterThan(0); }
    }
  });

  it('teaches one thing at a time: no slides or puddles in the first unit, nothing that moves before the third', () => {
    for (const l of LEVELS) {
      const has = (k: keyof typeof l.course.rows) => (l.course.rows[k] ?? 0) > 0;
      if (l.unit === 1) expect(has('bough') || has('duck') || has('pick') || has('puddles'), l.id).toBe(false);
      if (l.unit < 3) expect(has('roller') || has('hog'), l.id).toBe(false);
    }
    // the first path of all asks for lane changes only
    expect(Object.keys(LEVELS[0]!.course.rows)).toEqual(['side']);
    // each unit's boss has everything its unit taught
    expect(Object.keys(LEVELS[15]!.course.rows)).toEqual(expect.arrayContaining(['logs', 'bough', 'pick', 'puddles']));
    expect(Object.keys(LEVELS[23]!.course.rows)).toEqual(expect.arrayContaining(['logs', 'bough', 'roller', 'hog']));
  });

  it('no path can be finished by doing nothing', () => {
    for (const def of LEVELS) expect(run(configFromLevel(def), nothing).status, def.id).toBe('lost');
  });

  it('no path can be finished from one lane, even by jumping and sliding at the right moments', () => {
    for (const def of LEVELS) {
      for (let lane = 0; lane < LANES; lane++) {
        expect(run(configFromLevel(def), jumper(lane)).status, `${def.id}, jumping in lane ${lane}`).toBe('lost');
        expect(run(configFromLevel(def), keeper(lane)).status, `${def.id}, jumping and sliding in lane ${lane}`).toBe('lost');
      }
    }
  });

  it('no path can be finished by only jumping, only sliding, nor by pressing at random', () => {
    for (const def of LEVELS) {
      expect(run(configFromLevel(def), hopper).status, def.id).toBe('lost');
      expect(run(configFromLevel(def), slider).status, def.id).toBe('lost');
      for (const seed of [1, 2, 3, 4, 5]) expect(run(configFromLevel(def), masher(seed)).status, `${def.id}, mashing #${seed}`).toBe('lost');
    }
  });

  it.each(LEVELS.map((l) => [l.id, l] as const))('%s: the bot finishes it with all three stars, on its own seed and on others', (_id, def) => {
    const s = run(configFromLevel(def));
    expect(s.status).toBe('won');
    expect(s.stumbles).toBe(0);
    expect(adventureStars(s)).toBe(3);
    // the stars leave a child room: they ask for about seven tenths of what the bot gathers and scores
    if (def.goal.kind !== 'items') expect(s.fruits).toBeGreaterThanOrEqual(Math.ceil(def.par.items * 1.3));
    else expect(s.timeMs * (def.timeLimitSec ? 1.15 : 1.3)).toBeLessThanOrEqual(def.par.seconds * 1000);
    // (against a clock the star's time lies well inside it, or the clock would give the star to all who finish)
    if (def.timeLimitSec) expect(def.par.seconds).toBeLessThanOrEqual(def.timeLimitSec * 0.9);
    // (the second star is never given by the first: a path to gather asks for a time, any other for things gathered)
    expect(def.goal.kind === 'items' ? def.par.seconds : def.par.items).toBeGreaterThan(0);
    expect(s.score).toBeGreaterThanOrEqual(def.par.score * 1.3);
    // a path is a minute or so, never a slog, and has enough rows to be a path
    expect(s.timeMs).toBeGreaterThan(25_000);
    expect(s.timeMs).toBeLessThan(80_000);
    expect(s.rowCount).toBeGreaterThanOrEqual(12);
    if (def.timeLimitSec) expect(s.timeMs).toBeLessThan(def.timeLimitSec * 1000 * 0.85);
    for (const seed of [11, 22, 33]) {
      const other = run(configFromLevel(def, seed));
      expect(other.status, `seed ${seed}`).toBe('won');
      expect(adventureStars(other), `seed ${seed}`).toBe(3);
    }
  });

  /** A small child: up to 0.18 s late, and about every four seconds half a second of looking elsewhere. */
  const small = (child: number): Player => {
    const r = { rng: child * 7919 };
    let away = 0; let wait = -1; let due: Action[] = [];
    return (s, out) => {
      if (wait >= 0 && --wait < 0) { out.push(...due); due = []; return; }
      if (away > 0) { away--; return; }
      if (rand(r) < 1 / 240) { away = Math.round(18 + rand(r) * 36); return; }
      if (wait >= 0) return;
      due = botActs({ ...s, dist: s.dist + s.speed * 0.09 }, []);
      if (due.length) wait = Math.floor(rand(r) * 11);
    };
  };

  it('a path with no stumbling is no wall: its shield takes a small child\'s one slip, and most of them come through at the first try', () => {
    for (const def of LEVELS.filter((l) => l.goal.kind === 'clean')) {
      let won = 0;
      for (let child = 1; child <= 40; child++) if (run(configFromLevel(def), small(child)).status === 'won') won++;
      expect(won / 40, def.id).toBeGreaterThanOrEqual(def.unit === 1 ? 0.85 : 0.6);
    }
  });

  it('u2-4, where a jump and a slide are first asked for side by side, is won by most small children at the first try (D-234)', () => {
    let won = 0;
    for (let child = 1; child <= 40; child++) if (run(configFromLevel(levelById('u2-4')!), small(child)).status === 'won') won++;
    expect(won / 40).toBeGreaterThanOrEqual(0.8);
  });

  it('a timed path is lost by a runner who keeps stumbling into its puddles', () => {
    for (const def of LEVELS.filter((l) => l.timeLimitSec)) {
      // (the time allows the bot's run and a little more, not a run at puddle pace)
      const pace = run(configFromLevel(def)).timeMs / 1000;
      expect(def.timeLimitSec!, def.id).toBeLessThan(pace * 1.35);
    }
  });

  it('a clock is only where it can run out: on a path to gather, for a runner who leaves half of it', () => {
    // (the runner's pace is the path's own: puddles and stumbles never cost a run to the finish more than three seconds)
    const timed = LEVELS.filter((l) => l.timeLimitSec);
    expect(timed.length).toBeGreaterThan(0);
    for (const def of timed) {
      expect(def.goal.kind, def.id).toBe('items');
      const s = createGame(configFromLevel(def));
      const out: Action[] = [];
      while (s.status === 'playing') {
        out.length = 0;
        for (const a of botActs(s, out)) act(s, a);
        s.items = s.items.filter((it) => it.kind === 'power' || it.id % 2 === 0);
        tick(s);
      }
      expect(s.cause, def.id).toBe('time');
    }
  });
});

/**
 * Every row of every path, as the seed lays it: the path is the same whoever runs it, so a run that stumbles through
 * to the end (with stumbles to spare) sees them all.
 */
function rowsOf(cfg: GameConfig, metres: number): { rows: Map<number, Obstacle[]>; at: Map<number, number> } {
  const rows = new Map<number, Obstacle[]>();
  const at = new Map<number, number>();
  const s = createGame({ ...cfg, lives: 1e9, goal: { kind: 'distance', metres }, timeLimitMs: 0 });
  const seen = new Set<number>();
  const look = () => {
    for (const o of s.obstacles) {
      if (seen.has(o.id)) continue;
      seen.add(o.id);
      rows.set(o.row, [...(rows.get(o.row) ?? []), { ...o }]);
    }
  };
  let last = s.nextRowZ;
  while (s.status === 'playing') {
    const before = s.rowCount;
    tick(s);
    // (rows are made one at a time while the runner moves at most a few centimetres a step)
    if (s.rowCount > before) { at.set(s.rowCount, last); }
    last = s.nextRowZ;
    look();
  }
  return { rows, at };
}

describe('every row can be passed', () => {
  const paths: Array<[string, GameConfig, number]> = [
    ...LEVELS.flatMap((def) => [undefined, 11, 22].map((seed): [string, GameConfig, number] => [`${def.id}${seed ? ` #${seed}` : ''}`, configFromLevel(def, seed), def.goal.kind === 'items' ? 900 : def.goal.metres])),
    ...(['calm', 'classic', 'turbo'] as const).flatMap((d) => [1, 2, 3].map((seed): [string, GameConfig, number] => [`${d} #${seed}`, configForEndless(d, seed), 3000])),
  ];

  it('no row fills all three lanes, and no lane stays unfilled for long', () => {
    for (const [name, cfg, metres] of paths) {
      const { rows } = rowsOf(cfg, metres);
      expect(rows.size, name).toBeGreaterThan(10);
      const open = [0, 0, 0];
      for (const [, row] of [...rows].sort((a, b) => a[0] - b[0])) {
        const filled = new Set(row.filter((o) => o.kind === 'bush' || o.kind === 'rock').map((o) => o.lane));
        expect(filled.size, name).toBeLessThan(LANES);
        // a long log or bough leaves every lane passable by a jump or a slide; nothing else lies across them
        if (row.some((o) => o.span === 3)) expect(row, name).toHaveLength(1);
        for (let l = 0; l < LANES; l++) open[l] = filled.has(l) ? 0 : open[l]! + 1;
        expect(Math.max(...open), name).toBeLessThanOrEqual(OPEN_ROWS);
      }
    }
  });

  it('rows lie further apart than a jump and two lane changes take, at the speed the path has there', () => {
    // what a row asks can be begun after the row before is passed: land from its jump, cross the whole path
    const least = AIR + (LANES - 1) / LANE_SPEED;
    for (const [name, cfg, metres] of paths) {
      expect(cfg.everyMin, name).toBeGreaterThanOrEqual(least + 0.1);
      const { at } = rowsOf(cfg, metres);
      const zs = [...at].sort((a, b) => a[0] - b[0]).map(([, z]) => z);
      for (let i = 1; i < zs.length; i++) {
        const seconds = (zs[i]! - zs[i - 1]!) / speedAt(cfg, zs[i - 1]!);
        expect(seconds, `${name}, row ${i + 1}`).toBeGreaterThanOrEqual(cfg.everyMin - 1e-6);
      }
    }
  });

  it('a row is in sight for seconds before it is reached, even at the fastest', () => {
    for (const d of ['calm', 'classic', 'turbo'] as const) expect(SPAWN_AHEAD / ENDLESS[d].speed.max).toBeGreaterThan(5);
    for (const def of LEVELS) expect(SPAWN_AHEAD / def.speed.max, def.id).toBeGreaterThan(5);
  });

  it('the path is the same whatever the runner does', () => {
    const def = LEVELS[23]!;
    const a = rowsOf(configFromLevel(def), 700).rows;
    const b = new Map<number, Obstacle[]>();
    const seen = new Set<number>();
    run({ ...configFromLevel(def), lives: 1e9 }, bot, (s) => {
      for (const o of s.obstacles) if (!seen.has(o.id)) { seen.add(o.id); b.set(o.row, [...(b.get(o.row) ?? []), { ...o }]); }
    });
    expect(b.size).toBe(a.size);
    for (const [row, list] of a) expect(b.get(row)!.map((o) => [o.kind, o.lane, o.span]), `row ${row}`).toEqual(list.map((o) => [o.kind, o.lane, o.span]));
    expect(hashString(def.id)).toBe(configFromLevel(def).seed);
  });
});

describe('endless', () => {
  it.each(['calm', 'classic', 'turbo'] as const)('%s: the bot runs two minutes without a stumble and passes the second star', (d) => {
    for (const seed of [1, 2, 3]) {
      const s = createGame(configForEndless(d, seed));
      const out: Action[] = [];
      while (s.status === 'playing' && s.timeMs < 120_000) { out.length = 0; for (const a of botActs(s, out)) act(s, a); tick(s); }
      expect(s.status, `${d} #${seed}`).toBe('playing');
      expect(s.stumbles, `${d} #${seed}`).toBe(0);
      expect(s.score).toBeGreaterThanOrEqual(s.cfg.starsAt![1]);
    }
  }, 30_000);

  it('gets faster and closer the further it goes, and each difficulty more than the one before', () => {
    const [calm, classic, turbo] = [ENDLESS.calm, ENDLESS.classic, ENDLESS.turbo];
    expect(calm.speed.max).toBeLessThan(classic.speed.max);
    expect(classic.speed.max).toBeLessThan(turbo.speed.max);
    expect(calm.everyMin).toBeGreaterThan(classic.everyMin);
    expect(classic.everyMin).toBeGreaterThan(turbo.everyMin);
    for (const d of [calm, classic, turbo]) { expect(d.speed.accel).toBeGreaterThan(0); expect(d.tighten).toBeGreaterThan(0); }
  });

  it('ends a run nobody runs', () => {
    for (const d of ['calm', 'classic', 'turbo'] as const) {
      expect(run(configForEndless(d, 5), nothing).status).toBe('lost');
      expect(run(configForEndless(d, 5), hopper).status).toBe('lost');
      expect(run(configForEndless(d, 5), slider).status).toBe('lost');
    }
  });
});
