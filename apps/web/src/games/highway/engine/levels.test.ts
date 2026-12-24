import { describe, expect, it } from 'vitest';
import { HIGHWAY_LEVEL_COUNT } from '../count';
import { botSteer } from './bot';
import { ENDLESS, configForEndless, configFromLevel } from './config';
import { JITTER, LANE_SPEED, LENGTH, PLAYER, createGame, steer, tick } from './game';
import { LEVELS, UNITS, levelById } from './levels';
import { adventureStars } from './scoring';
import type { GameConfig, GameState } from './types';

/** The bot at the wheel, for at most ten minutes of road; with `looks` false it minds the cars alone and never a carrot. */
function drive(cfg: GameConfig, looks = true): GameState {
  const s = createGame(cfg);
  while (s.status === 'playing' && s.tick < 60 * 60 * 10) {
    const d = botSteer(looks ? s : { ...s, items: [] });
    if (d) steer(s, d);
    tick(s);
  }
  return s;
}

/** The open lane can move by at least one between two waves at the road's top speed (else the road is a straight line). */
const canWeave = (cfg: Pick<GameConfig, 'speed' | 'ratio'>, gap: number) =>
  gap - LENGTH.truck - PLAYER.len - JITTER * 2 - 0.5 >= (cfg.speed.max * (1 - cfg.ratio)) / LANE_SPEED;

describe('the adventure', () => {
  it('has the number of roads the landing page counts', () => {
    expect(LEVELS).toHaveLength(HIGHWAY_LEVEL_COUNT);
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

  it('never fills every lane, and leaves room to weave at top speed', () => {
    for (const l of LEVELS) {
      expect(l.traffic.block[0]).toBeGreaterThanOrEqual(1);
      expect(l.traffic.block[1]).toBeLessThan(l.lanes);
      expect(l.traffic.block[0]).toBeLessThanOrEqual(l.traffic.block[1]);
      expect(canWeave(configFromLevel(l), l.traffic.gap), l.id).toBe(true);
    }
  });

  it.each(LEVELS.map((l) => [l.id, l] as const))('%s: the bot finishes it with all three stars', (_id, def) => {
    const s = drive(configFromLevel(def));
    expect(s.status).toBe('won');
    expect(s.hurt).toBe(0);
    expect(adventureStars(s)).toBe(3);
    // where gathering is the goal, the second star is a time instead, with room for a miss now and then (D-205: it repeated the goal, a star for nothing)
    const time = def.goal.kind === 'carrots' || def.goal.kind === 'score'; // (points are made of what is gathered: nobody who reached them ever missed the count)
    if (time) { expect(def.par.carrots).toBe(0); expect(s.timeMs).toBeLessThanOrEqual((def.par.seconds * 1000) / 1.25); }
    // the counts leave room for a miss now and then too, less of it after the first unit
    if (!time) expect(s.carrots).toBeGreaterThanOrEqual(def.par.carrots * (def.unit === 1 ? 1.3 : 1.1));
    if (def.goal.kind !== 'score') expect(s.score).toBeGreaterThanOrEqual(def.par.score * (def.unit === 1 ? 1.4 : 1.25));
    if (time && def.timeLimitSec) expect(def.par.seconds).toBeLessThanOrEqual(def.timeLimitSec * 0.9);
    // a road is a minute or so, never a slog
    expect(s.timeMs).toBeLessThan(90_000);
    if (def.timeLimitSec) expect(s.timeMs).toBeLessThan(def.timeLimitSec * 1000 * 0.7);
  });
});

describe('the stars', () => {
  it('are for looking about: a driver who minds the cars alone leaves some behind in every unit (the carrots mark the clear lane, so half of them come by themselves)', () => {
    const roads = LEVELS.filter((l) => l.goal.kind === 'distance' || l.goal.kind === 'pass');
    const short = (unit: number) => roads.filter((l) => l.unit === unit).map((l) => drive(configFromLevel(l), false)).filter((s) => s.status === 'won' && adventureStars(s) < 3).length;
    for (const unit of [1, 2, 3]) expect(short(unit), `unit ${unit}`).toBeGreaterThanOrEqual(unit === 2 ? 2 : 3);
  });
});

describe('the clock', () => {
  it('is only where it can run out: the pace is not the child\'s to set, so a clock belongs to gathering and points', () => {
    const timed = LEVELS.filter((l) => l.timeLimitSec);
    expect(timed.length).toBeGreaterThan(0);
    for (const def of timed) {
      const s = createGame(configFromLevel(def));
      while (s.status === 'playing') { const d = botSteer(s); if (d) steer(s, d); s.items = s.items.filter((it) => it.id % 3 === 0); tick(s); }
      expect(s.cause, def.id).toBe('time');
    }
  });
});

describe('endless', () => {
  it.each(['calm', 'classic', 'turbo'] as const)('%s: leaves room to weave even at its tightest', (d) => {
    const cfg = configForEndless(d, 1);
    expect(canWeave(cfg, cfg.gapMin)).toBe(true);
    expect(ENDLESS[d].traffic.block[1]).toBeLessThan(cfg.lanes);
  });

  it.each(['calm', 'classic'] as const)('%s: the bot drives a minute and reaches the first star', (d) => {
    for (const seed of [1, 2, 3]) {
      const s = createGame(configForEndless(d, seed));
      while (s.status === 'playing' && s.timeMs < 60_000) { const k = botSteer(s); if (k) steer(s, k); tick(s); }
      expect(s.status).toBe('playing');
      expect(s.score).toBeGreaterThanOrEqual(s.cfg.starsAt![0]);
    }
  });
});
