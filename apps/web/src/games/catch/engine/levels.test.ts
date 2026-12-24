import { describe, expect, it } from 'vitest';
import { mulberry } from '../../kit/testChild';
import { CATCH_LEVEL_COUNT } from '../count';
import { botMove } from './bot';
import { ENDLESS, configForEndless, configFromLevel, expectedFruit, hasRotten, parScore, perfect } from './config';
import { BASKET, FIELD, RIM_Y, aimAt, createGame, mistakes, tick } from './game';
import { LEVELS, UNITS, levelById } from './levels';
import { adventureStars, rulesKept } from './scoring';
import { FRUITS, POWERS, type GameConfig, type GameState } from './types';

function play(cfg: GameConfig, maxMs = 600_000): GameState {
  const s = createGame(cfg);
  while (s.status === 'playing' && s.timeMs < maxMs) { botMove(s); tick(s); }
  return s;
}

describe('the adventure', () => {
  it('has 24 harvests in three units of eight, the eighth a boss', () => {
    expect(LEVELS).toHaveLength(24);
    expect(CATCH_LEVEL_COUNT).toBe(LEVELS.length);
    expect(UNITS.map((u) => u.unit)).toEqual([1, 2, 3]);
    LEVELS.forEach((l, i) => {
      expect(l.id).toBe(`u${Math.floor(i / 8) + 1}-${(i % 8) + 1}`);
      expect([l.unit, l.index]).toEqual([Math.floor(i / 8) + 1, (i % 8) + 1]);
      expect(!!l.boss).toBe(l.index === 8);
      expect(levelById(l.id)).toBe(l);
      // (two harvests forgive more: their own test below)
      if (l.slips < 2) expect(l.slips).toBe(l.boss ? 1 : 0);
    });
    expect(levelById('nope')).toBeUndefined();
    expect(new Set(LEVELS.map((l) => l.title.ro)).size).toBe(24);
    expect(new Set(LEVELS.map((l) => l.title.en)).size).toBe(24);
    for (const u of UNITS) for (const text of [u.title, u.about]) { expect(text.ro.length).toBeGreaterThan(3); expect(text.en.length).toBeGreaterThan(3); }
  });

  it('every harvest that brings something new says so in both languages', () => {
    const withTip = LEVELS.filter((l) => l.tip);
    expect(withTip.length).toBeGreaterThanOrEqual(20);
    for (const l of withTip) { expect(l.tip!.ro.length).toBeGreaterThan(10); expect(l.tip!.en.length).toBeGreaterThan(10); }
    for (const id of ['u1-1', 'u1-3', 'u1-4', 'u1-5', 'u2-1', 'u2-2', 'u2-3', 'u2-5', 'u2-6', 'u2-7', 'u3-1', 'u3-2', 'u3-3', 'u3-4', 'u3-5']) expect(levelById(id)!.tip, id).toBeDefined();
  });

  it('every harvest’s rules hold together', () => {
    for (const l of LEVELS) {
      const r = l.rules;
      expect(r.basket, l.id).toBeGreaterThanOrEqual(2);
      expect(r.basket * BASKET.wide).toBeLessThan(FIELD.w / 2);
      expect(r.fall).toBeGreaterThanOrEqual(2.4);
      expect(r.fall).toBeLessThanOrEqual(5);
      expect(r.kinds.length).toBeGreaterThan(0);
      for (const k of r.kinds) expect(FRUITS).toContain(k);
      for (const g of r.gifts) expect(POWERS).toContain(g);
      expect(r.patterns.length).toBeGreaterThan(0);
      expect(l.goal.n).toBeGreaterThan(0);
      if (l.goal.type === 'kind') expect(r.kinds).toContain(l.goal.kind);
      // the first unit cannot be lost; a level with rotten fruit says how many may be caught
      if (l.unit === 1) expect([r.maxSlips, r.rotten, l.clockSec]).toEqual([0, 0, 0]);
      if (r.strict) expect(r.maxSlips).toBeGreaterThan(0);
      // a harvest by the clock asks for less than what falls in it
      if (l.clockSec > 0 && l.goal.type !== 'score') expect(l.goal.n).toBeLessThanOrEqual(expectedFruit(l) * 0.85);
      if (l.goal.type === 'score') expect(l.goal.n).toBeLessThan(parScore(l));
    }
    // the things the path teaches are there, in their order
    const firstWith = (f: (l: (typeof LEVELS)[number]) => boolean) => LEVELS.findIndex(f);
    expect(firstWith((l) => l.rules.golden > 0)).toBe(3);
    expect(firstWith((l) => !!l.rules.firstGift)).toBe(4);
    expect(firstWith((l) => l.rules.kinds.length > 1)).toBe(5);
    expect(firstWith((l) => hasRotten(l.rules))).toBe(8);
    expect(firstWith((l) => l.goal.type === 'kind')).toBe(10);
    expect(firstWith((l) => l.rules.wind !== 0)).toBe(13);
    expect(firstWith((l) => l.clockSec > 0)).toBe(14);
    expect(firstWith((l) => l.rules.gusts)).toBe(16);
    expect(firstWith((l) => l.goal.type === 'score')).toBe(19);
  });

  it.each(LEVELS.map((l) => [l.id, l] as const))('%s: the bot finishes with three stars, and the par is a fair ask', (_id, def) => {
    const s = play(configFromLevel(def));
    expect(s.status).toBe('won');
    expect(adventureStars(s)).toBe(3);
    expect(mistakes(s)).toBe(0);
    // the par is well within a careful run and well over a careless one
    const par = s.cfg.par.score;
    expect(par).toBe(parScore(def));
    expect(par).toBeLessThanOrEqual(s.score * 0.75);
    expect(par).toBeGreaterThanOrEqual(perfect(Math.min(expectedFruit(def), 6)) * 0.6 - 5);
    // a harvest is a minute and a half at most
    expect(s.timeMs).toBeLessThan(90_000);
    // (the clock is the game's own time: slow time stretches it)
    // a harvest by the clock asks for seven tenths of what a careful basket gathers, at most
    if (def.clockSec > 0 && def.goal.type !== 'score') expect(def.goal.n).toBeLessThanOrEqual(s.caught * 0.7);
    if (def.clockSec > 0) { expect(Math.round(s.t / 60)).toBe(def.clockSec); expect(s.timeMs).toBeGreaterThanOrEqual(def.clockSec * 1000 - 20); }
  });

  it('the harvests of pairs and of the fast wind forgive a few fruit left on the grass and still give the third star', () => {
    // (two fall at once far apart: a child who takes one of each pair, as the harvest teaches, leaves the other)
    expect(LEVELS.filter((l) => l.slips > 1).map((l) => [l.id, l.slips])).toEqual([['u3-4', 10], ['u3-6', 2]]);
    const def = levelById('u3-4')!;
    let stars = 0;
    for (let k = 0; k < 40; k++) {
      // a child who goes under the lowest good fruit, looking up three times a second or so
      const r = mulberry(k * 17 + 3);
      const every = 12 + Math.floor(r() * 12);
      const s = createGame(configFromLevel(def));
      let goal = s.basket.x;
      for (let n = 0; s.status === 'playing'; n++) {
        if (n % every === 0) {
          const low = s.items.filter((it) => it.variant !== 'rotten' && it.y < RIM_Y).sort((a, b) => b.y - a.y)[0];
          if (low) goal = low.x + (r() - 0.5) * 0.8;
        }
        aimAt(s, s.basket.x + Math.max(-0.15, Math.min(0.15, goal - s.basket.x)));
        tick(s);
      }
      if (rulesKept(s)[0]) stars++;
    }
    expect(stars / 40).toBeGreaterThanOrEqual(0.5);
  });

  it('is the same harvest on every try', () => {
    const a = play(configFromLevel(levelById('u3-3')!));
    const b = play(configFromLevel(levelById('u3-3')!));
    expect([a.score, a.step, a.caught, a.rng]).toEqual([b.score, b.step, b.caught, b.rng]);
  });

  it('a basket that never moves wins no harvest', () => {
    for (const def of LEVELS) {
      for (const x of [2.5, 5, 7.5]) {
        const s = createGame(configFromLevel(def));
        while (s.status === 'playing' && s.timeMs < 200_000) { s.input.target = x; tick(s); }
        expect(adventureStars(s), def.id).toBeLessThan(3);
        if (def.clockSec > 0) expect([s.status, s.cause], def.id).toEqual(['lost', 'time']);
        // nothing is won by standing still, and the first unit cannot be lost either: the fruit waits for a hand (D-204)
        expect(s.status, `${def.id} at ${x}`).not.toBe('won');
        if (def.unit === 1) expect(s.status).toBe('playing');
      }
    }
  });
});

describe('endless', () => {
  it.each(['calm', 'classic', 'turbo'] as const)('%s: the bot plays three minutes, wave after wave, past the last star', (d) => {
    for (const seed of [1, 2, 3]) {
      const s = play(configForEndless(d, seed), 180_000);
      expect(s.status).toBe('playing');
      expect(s.wave).toBeGreaterThan(5);
      expect(s.slips).toBeLessThan(s.cfg.rules.maxSlips);
      expect(s.score).toBeGreaterThanOrEqual(ENDLESS[d].starsAt[2]);
    }
  });

  it('asks more of each difficulty', () => {
    const { calm, classic, turbo } = ENDLESS;
    expect(calm.rules.maxSlips).toBeGreaterThan(classic.rules.maxSlips);
    expect(calm.rules.fall).toBeLessThan(classic.rules.fall);
    expect(classic.rules.fall).toBeLessThan(turbo.rules.fall);
    expect(calm.rules.basket).toBeGreaterThan(turbo.rules.basket);
    for (const d of [calm, classic, turbo]) {
      expect(d.rules.strict).toBe(true);
      expect(d.starsAt[0]).toBeLessThan(d.starsAt[1]);
      expect(d.starsAt[1]).toBeLessThan(d.starsAt[2]);
    }
  });

  it('a run nobody plays ends on its mistakes, gently: no sooner than a few fruit in', () => {
    for (const d of ['calm', 'classic', 'turbo'] as const) {
      const s = createGame(configForEndless(d, 9));
      s.basket.x = 0;
      while (s.status === 'playing' && s.timeMs < 120_000) { s.input.target = 0.1; tick(s); }
      expect(s.status).toBe('lost');
      expect(s.cause).toBe('slips');
      expect(s.timeMs).toBeGreaterThan(5000);
    }
  });

  it('is the same run from the same seed, and another from another', () => {
    const a = play(configForEndless('classic', 42), 60_000);
    const b = play(configForEndless('classic', 42), 60_000);
    const c = play(configForEndless('classic', 43), 60_000);
    expect([a.score, a.wave, a.caught, a.rng]).toEqual([b.score, b.wave, b.caught, b.rng]);
    expect([c.score, c.caught, c.rng]).not.toEqual([a.score, a.caught, a.rng]);
  });
});
