import { describe, expect, it } from 'vitest';
import { STACK_LEVEL_COUNT } from '../count';
import { botMove } from './bot';
import { ENDLESS, configForEndless, configFromLevel, parScore } from './config';
import { createGame, height, tick } from './game';
import { LEVELS, UNITS, levelById } from './levels';
import { adventureStars } from './scoring';
import type { GameConfig, GameState } from './types';

/** The bot at the plank, for at most ten minutes. */
function play(cfg: GameConfig, maxMs = 600_000): GameState {
  const s = createGame(cfg);
  while (s.status === 'playing' && s.timeMs < maxMs) { botMove(s); tick(s); }
  return s;
}

describe('the adventure', () => {
  it('has the number of towers the landing page counts', () => {
    expect(LEVELS).toHaveLength(STACK_LEVEL_COUNT);
  });

  it('is three units of eight, the last of each its boss', () => {
    expect(UNITS.map((u) => u.unit)).toEqual([1, 2, 3]);
    for (const u of UNITS) {
      const own = LEVELS.filter((l) => l.unit === u.unit);
      expect(own.map((l) => l.index)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
      expect(own.filter((l) => l.boss).map((l) => l.index)).toEqual([8]);
      expect(u.title.ro && u.title.en && u.about.ro && u.about.en).toBeTruthy();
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

  it('writes every tower in known signs, with a goal it can reach and a second star of its own', () => {
    for (const l of LEVELS) {
      expect(l.kinds, l.id).toMatch(/^[pbglm]+$/);
      expect(l.motions, l.id).toMatch(/^[sehv]+$/);
      expect(l.goal[1]).toBeGreaterThan(0);
      if (l.goal[0] === 'stars') expect(l.kinds).toContain('b');
      const cfg = configFromLevel(l);
      // a tower of floors is judged by its score; the other goals end when they are met, so they ask for a streak
      expect(cfg.par.kind, l.id).toBe(l.goal[0] === 'floors' ? 'score' : 'streak');
      if (cfg.par.kind === 'score') { expect(cfg.par.n).toBe(parScore(l)); expect(cfg.par.n % 10).toBe(0); expect(cfg.par.n).toBeGreaterThan(l.goal[1] * 10); }
      expect(cfg.par.slips).toBe(l.boss ? 1 : 0);
      expect(cfg.start).toBeLessThanOrEqual(cfg.width);
    }
  });

  it('teaches one thing at a time: plain slow planks first, logs and the balance from unit 2, wind in unit 3 only', () => {
    expect(LEVELS[0]!.kinds).toBe('p');
    expect(LEVELS[0]!.motions).toBe('s');
    expect(configFromLevel(LEVELS[0]!).sides).toBe('left');
    for (const l of LEVELS) {
      const cfg = configFromLevel(l);
      if (l.unit === 1) { expect(l.kinds, l.id).toMatch(/^[pbm]+$/); expect(l.motions, l.id).toBe('s'); expect(cfg.balance).toBe(false); }
      if (l.kinds.includes('l')) expect(cfg.balance, l.id).toBe(true);
      if (l.unit < 3) expect(cfg.wind, l.id).toBeNull();
    }
    expect(LEVELS.filter((l) => l.unit === 3 && l.wind).length).toBeGreaterThanOrEqual(4);
    // the horseshoe is met with a tip, and nowhere before
    expect(LEVELS.filter((l) => l.kinds.includes('m')).map((l) => l.id)).toEqual(['u1-7', 'u3-4', 'u3-5', 'u3-7']);
    expect(levelById('u1-7')!.tip!.ro).toContain('potcoavă');
    // the pace never jumps: each unit starts no faster than the last one ended
    const speeds = LEVELS.map((l) => l.speed);
    expect(Math.min(...speeds)).toBe(speeds[0]);
    expect(Math.max(...speeds)).toBeLessThanOrEqual(4.2);
  });

  it.each(LEVELS.map((l) => [l.id, l] as const))('%s: the bot builds it with all three stars', (_id, def) => {
    const s = play(configFromLevel(def));
    expect(s.status).toBe('won');
    expect(s.slips).toBe(0);
    expect(adventureStars(s)).toBe(3);
    // a tower is a couple of minutes at most, never a slog
    expect(s.timeMs).toBeLessThan(180_000);
  });
});

describe('endless', () => {
  it.each(['calm', 'classic', 'turbo'] as const)('%s: the bot climbs for three minutes, landing after landing, past every star', (d) => {
    for (const seed of [1, 2, 3]) {
      const s = play(configForEndless(d, seed), 180_000);
      expect(s.status).toBe('playing');
      expect(height(s)).toBeGreaterThan(40);
      expect(s.score).toBeGreaterThanOrEqual(ENDLESS[d].starsAt![2]);
      // every tenth floor is a landing, as wide as the foundation
      for (let n = 10; n < s.floors.length; n += 10) { expect(s.floors[n]!.kind).toBe('gift'); expect(s.floors[n]!.w).toBe(s.cfg.width); }
    }
  });

  it('gets faster with height and mixes the kinds and motions in by height', () => {
    const cfg = configForEndless('classic', 7);
    const s = createGame(cfg);
    const seen = new Set<string>();
    const first: Record<string, number> = {};
    let slowest = Infinity;
    let fastest = 0;
    while (height(s) < 60 && s.timeMs < 600_000) {
      if (s.phase === 'moving' && s.mover.t === 0) {
        const n = s.floors.length;
        for (const k of [s.mover.kind, s.mover.motion]) { if (!seen.has(k)) { seen.add(k); first[k] = n; } }
        if (n === 1) slowest = s.mover.speed;
        fastest = Math.max(fastest, s.mover.speed);
      }
      botMove(s); tick(s);
    }
    expect([...seen].sort()).toEqual(['bonus', 'ease', 'gift', 'log', 'magnet', 'pause', 'plain', 'steady', 'surge']);
    expect(first.log).toBeGreaterThanOrEqual(cfg.mix!.log);
    expect(first.ease).toBeGreaterThanOrEqual(cfg.mix!.ease);
    expect(first.surge).toBeGreaterThanOrEqual(cfg.mix!.surge);
    expect(fastest).toBeGreaterThan(slowest + 1);
    expect(fastest).toBeLessThanOrEqual(cfg.speedMax);
  });

  it('is the same run from the same seed, and another from another', () => {
    const a = play(configForEndless('classic', 42), 60_000);
    const b = play(configForEndless('classic', 42), 60_000);
    const c = play(configForEndless('classic', 43), 60_000);
    expect([a.score, a.built, a.stars, a.rng]).toEqual([b.score, b.built, b.stars, b.rng]);
    expect(a.rng).not.toBe(c.rng);
  });
});
