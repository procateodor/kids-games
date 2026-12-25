import { describe, expect, it } from 'vitest';
import { CLOUD_LEVEL_COUNT } from '../count';
import { botPuff } from './bot';
import { ENDLESS, configForEndless, configFromLevel } from './config';
import { NORI_R, SKY, createGame, ease, puff, reachBetween, tick } from './game';
import { LEVELS, UNITS, levelById } from './levels';
import { adventureStars } from './scoring';
import type { GameConfig, GameState } from './types';

/** A flight with `wants` deciding each step whether to puff, for at most ten minutes of sky. */
function fly(cfg: GameConfig, wants: (s: GameState) => boolean = botPuff): GameState {
  const s = createGame(cfg);
  while (s.status === 'playing' && s.tick < 60 * 60 * 10) {
    if (wants(s)) puff(s);
    tick(s);
  }
  return s;
}

describe('the adventure', () => {
  it('has the number of skies the landing page counts', () => {
    expect(LEVELS).toHaveLength(CLOUD_LEVEL_COUNT);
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

  it('starts gently: no storm clouds in the first unit, no sliding openings before the third', () => {
    for (const l of LEVELS) {
      if (l.unit === 1) expect(l.course.storms ?? 0, l.id).toBe(0);
      if (l.unit < 3) expect(l.course.sliders ?? 0, l.id).toBe(0);
    }
  });

  it('every opening is at least three clouds tall, and can be reached from the last one', () => {
    for (const l of LEVELS) {
      expect(l.course.open[0], l.id).toBeGreaterThanOrEqual(NORI_R * 2 * 3);
      expect(l.course.open[0]).toBeLessThanOrEqual(l.course.open[1]);
      expect(l.course.open[1], l.id).toBeLessThan(SKY - 2);
      // between two gates Nori can climb more than his own height, at the fastest the sky gets
      expect(reachBetween(configFromLevel(l), l.course.gap), l.id).toBeGreaterThan(NORI_R * 2);
    }
  });

  // (D-234: these two were won by an older child at the first try in 64 and 65 of a hundred flights, those beside them in 75 to 93)
  it.each(['u3-4', 'u3-6'])('%s: a sky with everything in it leaves more room in its openings than the one before it', (id) => {
    const at = LEVELS.findIndex((l) => l.id === id);
    expect(LEVELS[at]!.course.open[0]).toBeGreaterThan(LEVELS[at - 1]!.course.open[0]);
    expect(LEVELS[at]!.course.storms!).toBeLessThanOrEqual(0.2);
  });

  it('no sky can be flown by doing nothing, nor by tapping without looking', () => {
    for (const def of LEVELS) {
      expect(fly(configFromLevel(def), () => false).status, def.id).toBe('lost');
      expect(fly(configFromLevel(def), (s) => s.tick % 8 === 0).status, def.id).toBe('lost');
    }
  });

  it.each(LEVELS.map((l) => [l.id, l] as const))('%s: the bot finishes it with all three stars, on its own seed and on others', (_id, def) => {
    const s = fly(configFromLevel(def));
    expect(s.status).toBe('won');
    expect(s.hurt).toBe(0);
    expect(adventureStars(s)).toBe(3);
    // where gathering is the goal, the second star is a time instead, with room for a miss now and then (D-205: it repeated the goal, a star for nothing)
    const time = def.goal.kind === 'drops' || def.goal.kind === 'score'; // (points are made of what is gathered: nobody who reached them ever missed the count)
    if (time) { expect(def.par.drops).toBe(0); expect(s.timeMs).toBeLessThanOrEqual((def.par.seconds * 1000) / 1.25); }
    if (time && def.timeLimitSec) expect(def.par.seconds).toBeLessThanOrEqual(def.timeLimitSec * 0.9);
    // the stars leave a child room: the second asks for seven tenths of what the bot gathers, the third for six tenths of its score
    if (!time) expect(s.drops).toBeGreaterThanOrEqual(Math.ceil(def.par.drops * 1.3));
    if (def.goal.kind !== 'score') expect(s.score).toBeGreaterThanOrEqual(def.par.score * 1.5);
    // a sky is a minute or so, never a slog
    expect(s.timeMs).toBeLessThan(90_000);
    if (def.timeLimitSec) expect(s.timeMs).toBeLessThan(def.timeLimitSec * 1000 * 0.8);
    for (const seed of [11, 22, 33]) expect(fly(configFromLevel(def, seed)).status, `seed ${seed}`).toBe('won');
  });
});

describe('the clock', () => {
  it('is only where it can run out: the pace is not the child\'s to set, so a clock belongs to gathering and points', () => {
    const timed = LEVELS.filter((l) => l.timeLimitSec);
    expect(timed.length).toBeGreaterThan(0);
    for (const def of timed) {
      const s = createGame(configFromLevel(def));
      while (s.status === 'playing') { if (botPuff(s)) puff(s); s.items = s.items.filter((it) => it.id % 3 === 0); tick(s); }
      expect(s.cause, def.id).toBe('time');
    }
  });
});

describe('endless', () => {
  it.each(['calm', 'classic', 'turbo'] as const)('%s: its tightest gates can still be reached and passed', (d) => {
    const cfg = configForEndless(d, 1);
    expect(cfg.openMin).toBeGreaterThanOrEqual(NORI_R * 2 * 2.8);
    expect(reachBetween(cfg, cfg.gapMin)).toBeGreaterThan(NORI_R * 2);
    expect(ENDLESS[d].course.open[1]).toBeLessThan(SKY - 2);
  });

  it.each(['calm', 'classic'] as const)('%s: the bot flies two minutes and passes the first star', (d) => {
    for (const seed of [1, 2, 3]) {
      const s = createGame(configForEndless(d, seed));
      while (s.status === 'playing' && s.timeMs < 120_000) { if (botPuff(s)) puff(s); tick(s); }
      expect(s.status, `${d} #${seed}`).toBe('playing');
      expect(s.score).toBeGreaterThanOrEqual(s.cfg.starsAt![0]);
    }
  }, 30_000);

  it('ends a flight nobody flies on every level, with the help of a level lost before too (D-239)', () => {
    for (const l of LEVELS) for (const help of [1, 2, 3]) {
      const s = createGame(configFromLevel(l));
      s.spare = 2 + help;
      ease(s, help);
      while (s.status === 'playing' && s.timeMs < 180_000) tick(s);
      expect(s.status, `${l.id} help ${help}`).toBe('lost');
    }
  });

  it('ends a flight nobody flies', () => {
    for (const d of ['calm', 'classic', 'turbo'] as const) expect(fly(configForEndless(d, 5), () => false).status).toBe('lost');
  });
});
