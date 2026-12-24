import { describe, expect, it } from 'vitest';
import { ROCKET_LEVEL_COUNT } from '../count';
import { botFly } from './bot';
import { ENDLESS, configForEndless, configFromLevel } from './config';
import { ROCKET_R, createGame, setThrust, tick } from './game';
import { LEVELS, UNITS, levelById } from './levels';
import { adventureStars } from './scoring';
import type { GameConfig, GameState } from './types';

/** The autopilot at the thrusters, for at most `maxMs` of flight. */
function flown(cfg: GameConfig, maxMs = 10 * 60_000): GameState {
  const s = createGame(cfg);
  while (s.status === 'playing' && s.timeMs < maxMs) {
    const fire = botFly(s);
    setThrust(s, fire.left, fire.right);
    tick(s);
  }
  return s;
}

describe('the adventure', () => {
  it('has the number of flights the landing page counts', () => {
    expect(LEVELS).toHaveLength(ROCKET_LEVEL_COUNT);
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

  it('leaves every opening well wider than the rocket, and room between two gates', () => {
    for (const l of LEVELS) {
      expect(l.course.open, l.id).toBeGreaterThanOrEqual(ROCKET_R * 2 + 2);
      expect(l.course.gap, l.id).toBeGreaterThanOrEqual(8);
      expect(l.course.shapes.length).toBeGreaterThan(0);
    }
  });

  it('starts gently: the first flights have no burrs, no wind and nothing from above', () => {
    for (const l of LEVELS.filter((x) => x.unit === 1 && x.index <= 5)) {
      expect(l.course.burrs ?? 0).toBe(0);
      expect(l.course.wind ?? 0).toBe(0);
      expect(l.course.shapes).not.toContain('both');
    }
  });

  it.each(LEVELS.map((l) => [l.id, l] as const))('%s: the autopilot finishes it with all three stars', (_id, def) => {
    const s = flown(configFromLevel(def));
    expect(s.status).toBe('won');
    expect(s.bumps).toBe(0);
    expect(s.hurt).toBe(0);
    expect(adventureStars(s)).toBe(3);
    // where gathering is the goal, the second star is a time instead, with room for a miss now and then (D-205: it repeated the goal, a star for nothing)
    const time = def.goal.kind === 'fireflies' || def.goal.kind === 'score'; // (points are made of what is gathered: nobody who reached them ever missed the count)
    if (time) { expect(def.par.fireflies).toBe(0); expect(s.timeMs).toBeLessThanOrEqual((def.par.seconds * 1000) / 1.25); }
    if (time && def.timeLimitSec) expect(def.par.seconds).toBeLessThanOrEqual(def.timeLimitSec * 0.9);
    // the second star does not ask for every firefly: a child may miss a third of them
    if (!time) expect(s.fireflies).toBeGreaterThanOrEqual(Math.ceil(def.par.fireflies * 1.4));
    if (def.goal.kind === 'pad') expect(s.softLanding).toBe(true);
    // a flight is a minute or so, never a slog
    // a flight is a minute or so, never a slog (a unit's last flight is its longest; the careful pilot of D-154 takes longer)
    expect(s.timeMs).toBeLessThan(def.boss ? 110_000 : 90_000);
    if (def.timeLimitSec) expect(s.timeMs).toBeLessThan(def.timeLimitSec * 1000 * 0.7);
  });
});

describe('endless', () => {
  it.each(['calm', 'classic', 'turbo'] as const)('%s: even at its tightest the openings are wider than the rocket', (d) => {
    expect(ENDLESS[d].openMin).toBeGreaterThanOrEqual(ROCKET_R * 2 + 2);
    expect(ENDLESS[d].openMin).toBeLessThan(ENDLESS[d].course.open);
  });

  it.each(['calm', 'classic', 'turbo'] as const)('%s: the autopilot flies two minutes cleanly and is past the first star after one', (d) => {
    for (const seed of [1, 2, 3]) {
      const minute = flown(configForEndless(d, seed), 60_000);
      expect(minute.status).toBe('playing');
      expect(minute.score).toBeGreaterThanOrEqual(minute.cfg.starsAt![0]);
      const two = flown(configForEndless(d, seed), 120_000);
      expect(two.status).toBe('playing');
      expect(two.bumps).toBe(0);
    }
  });
});
