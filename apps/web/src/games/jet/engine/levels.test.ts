import { describe, expect, it } from 'vitest';
import { JET_LEVEL_COUNT } from '../count';
import { botThrust } from './bot';
import { ENDLESS, configForEndless, configFromLevel } from './config';
import { PLAYER, createGame, ease, reachAcross, setThrust, tick } from './game';
import { LEVELS, UNITS, levelById } from './levels';
import { adventureStars } from './scoring';
import type { GameConfig, GameState } from './types';

type Fire = { left: boolean; right: boolean };
/** A run with `fire` deciding the thrusters each step, for at most ten minutes of road. */
function drive(cfg: GameConfig, fire: (s: GameState) => Fire = botThrust): GameState {
  const s = createGame(cfg);
  while (s.status === 'playing' && s.tick < 60 * 60 * 10) {
    const f = fire(s);
    setThrust(s, f.left, f.right);
    tick(s);
  }
  return s;
}
const NONE: Fire = { left: false, right: false };

describe('the adventure', () => {
  it('has the number of roads the landing page counts', () => {
    expect(LEVELS).toHaveLength(JET_LEVEL_COUNT);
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

  it('starts gently: no rocks and no sliding gates in the first unit, no sliding gates before the third', () => {
    for (const l of LEVELS) {
      if (l.unit === 1) expect(l.course.rocks ?? 0, l.id).toBe(0);
      if (l.unit < 3) expect(l.course.sliders ?? 0, l.id).toBe(0);
    }
  });

  // (D-234: an older child won these two at the first try in 72 of a hundred drives, those beside them in 79 to 91)
  it('the third unit\'s levels with everything in them leave room: wide gates where they swing most, few rocks where berries are gathered', () => {
    const at = (id: string) => LEVELS.find((l) => l.id === id)!.course;
    expect(at('u3-4').open[0]).toBeGreaterThan(at('u3-1').open[0]);
    expect(at('u3-6').rocks!).toBeLessThan(at('u3-3').rocks!);
  });

  it('every opening is wider than the car with room to spare, and can be reached from the last one', () => {
    for (const l of LEVELS) {
      expect(l.course.open[0], l.id).toBeGreaterThanOrEqual(PLAYER.wid * 2.4);
      expect(l.course.open[0]).toBeLessThanOrEqual(l.course.open[1]);
      expect(l.course.open[1], l.id).toBeLessThan(l.width - 1);
      // between two gates the car can get more than its own width across, at the fastest the road gets
      expect(reachAcross(configFromLevel(l), l.course.gap), l.id).toBeGreaterThan(PLAYER.wid);
    }
  });

  it('no road can be finished without touching the thrusters (D-153)', () => {
    for (const def of LEVELS) expect(drive(configFromLevel(def), () => NONE).status, def.id).toBe('lost');
  });

  it.each(LEVELS.map((l) => [l.id, l] as const))('%s: the bot finishes it with all three stars, on its own seed and on others', (_id, def) => {
    const s = drive(configFromLevel(def));
    expect(s.status).toBe('won');
    expect(s.hurt).toBe(0);
    expect(adventureStars(s)).toBe(3);
    // where gathering is the goal, the second star is a time instead, with room for a miss now and then (D-205: it repeated the goal, a star for nothing)
    const time = def.goal.kind === 'berries' || def.goal.kind === 'score'; // (points are made of what is gathered: nobody who reached them ever missed the count)
    if (time) { expect(def.par.berries).toBe(0); expect(s.timeMs).toBeLessThanOrEqual((def.par.seconds * 1000) / 1.25); }
    if (time && def.timeLimitSec) expect(def.par.seconds).toBeLessThanOrEqual(def.timeLimitSec * 0.9);
    // the stars leave a child room: the second asks for seven tenths of what the bot gathers, the third for six tenths of its score
    if (!time) expect(s.berries).toBeGreaterThanOrEqual(Math.ceil(def.par.berries * 1.3));
    if (def.goal.kind !== 'score') expect(s.score).toBeGreaterThanOrEqual(def.par.score * 1.5);
    // a road is a minute or so, never a slog
    expect(s.timeMs).toBeLessThan(90_000);
    if (def.timeLimitSec) expect(s.timeMs).toBeLessThan(def.timeLimitSec * 1000 * 0.8);
    for (const seed of [11, 22, 33]) expect(drive(configFromLevel(def, seed)).status, `seed ${seed}`).toBe('won');
  });
});

describe('endless', () => {
  it.each(['calm', 'classic', 'turbo'] as const)('%s: its tightest gates can still be reached and passed', (d) => {
    const cfg = configForEndless(d, 1);
    expect(cfg.openMin).toBeGreaterThanOrEqual(PLAYER.wid * 2);
    // even then an opening can stand half a car to one side of the last: the road is never a straight line
    expect(reachAcross(cfg, cfg.gapMin)).toBeGreaterThan(PLAYER.wid / 2);
    expect(ENDLESS[d].course.open[1]).toBeLessThan(cfg.width - 1);
  });

  it.each(['calm', 'classic', 'turbo'] as const)('%s: the bot drives two minutes (turbo: as far as it gets) and passes the first star', (d) => {
    for (const seed of [1, 2, 3]) {
      const s = createGame(configForEndless(d, seed));
      while (s.status === 'playing' && s.timeMs < 120_000) { const f = botThrust(s); setThrust(s, f.left, f.right); tick(s); }
      // turbo is meant to end even a careful run, sooner or later
      if (d !== 'turbo') expect(s.status, `${d} #${seed}`).toBe('playing');
      expect(s.score, `${d} #${seed}`).toBeGreaterThanOrEqual(s.cfg.starsAt![0]);
    }
  }, 30_000);

  it('ends a drive nobody steers, on every level and at the calm pace, with the two bumps they forgive', () => {
    const roads = [...LEVELS.map((l) => configFromLevel(l)), ...Array.from({ length: 20 }, (_, seed) => configForEndless('calm', seed))];
    for (const cfg of roads) {
      const s = createGame(cfg);
      s.spare = 2;
      while (s.status === 'playing' && s.timeMs < 120_000) tick(s);
      expect(s.status, `${cfg.levelId} #${cfg.seed}`).toBe('lost');
    }
  }, 30_000);

  it('ends a drive nobody steers with the help of a level lost before too: no opening parts into the middle of the road (D-239)', () => {
    for (const l of LEVELS) for (const help of [1, 2, 3]) {
      const s = createGame(configFromLevel(l));
      s.spare = 2 + help;
      ease(s, help);
      while (s.status === 'playing' && s.timeMs < 180_000) tick(s);
      // (the first road is a minute with few barriers: four bumps forgiven were always enough for it)
      if (l.id !== 'u1-1') expect(s.status, `${l.id} help ${help}`).toBe('lost');
    }
  });

  it('ends a run nobody steers', () => {
    for (const d of ['calm', 'classic', 'turbo'] as const) expect(drive(configForEndless(d, 5), () => NONE).status).toBe('lost');
  });
});
