import { describe, expect, it } from 'vitest';
import { MOLES_LEVEL_COUNT } from '../count';
import { SHARP, SMALL, botMove, type Skill } from './bot';
import { CARROTS, ENDLESS, OOPS, configForEndless, configFromLevel, hasFriends, parScore } from './config';
import { createGame, goalReached, isGift, tick } from './game';
import { LEVELS, UNITS, levelById } from './levels';
import { adventureStars, endlessStars } from './scoring';
import { POINTS, scriptWorth } from './script';
import type { GameConfig, GameState, Kind } from './types';

/** A bot at the burrows, for at most `maxSec` seconds. */
function play(cfg: GameConfig, skill: Skill = SHARP, maxSec = 600): GameState {
  const s = createGame(cfg);
  while (s.status === 'playing' && s.step < maxSec * 60) { botMove(s, skill); tick(s); }
  return s;
}
const kindsOf = (id: string): Set<Kind> => new Set(createGame(configFromLevel(levelById(id)!)).script.map((sp) => sp.kind));

describe('the adventure', () => {
  it('has the number of rounds the landing page counts', () => {
    expect(LEVELS).toHaveLength(MOLES_LEVEL_COUNT);
  });

  it('is three units of eight, the last of each its boss', () => {
    expect(UNITS.map((u) => u.unit)).toEqual([1, 2, 3]);
    for (const u of UNITS) {
      const own = LEVELS.filter((l) => l.unit === u.unit);
      expect(own.map((l) => l.index)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
      expect(own.map((l) => l.id)).toEqual(own.map((l) => `u${u.unit}-${l.index}`));
      expect(own.filter((l) => l.boss).map((l) => l.index)).toEqual([8]);
      expect(u.title.ro.length * u.title.en.length * u.about.ro.length * u.about.en.length).toBeGreaterThan(0);
    }
  });

  it('has unique ids, found by id, with a title in both languages and a tip where something new comes', () => {
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length);
    expect(new Set(LEVELS.map((l) => l.title.en)).size).toBe(LEVELS.length);
    expect(levelById('nope')).toBeUndefined();
    for (const l of LEVELS) {
      expect(levelById(l.id)).toBe(l);
      expect(l.title.ro.length).toBeGreaterThan(0);
      expect(l.title.en.length).toBeGreaterThan(0);
      if (l.tip) { expect(l.tip.ro.length).toBeGreaterThan(20); expect(l.tip.en.length).toBeGreaterThan(20); }
      if (l.index === 1 || l.boss) expect(l.tip, l.id).toBeDefined();
    }
  });

  it('grows the garden: 2 by 2, then 3 by 2, then 3 by 3, then 4 by 3', () => {
    const grid = (id: string) => levelById(id)!.grid.join('x');
    expect(['u1-1', 'u1-2', 'u1-3'].map(grid)).toEqual(['2x2', '2x2', '2x2']);
    for (const l of LEVELS) {
      if (l.unit === 1 && l.index > 3) expect(grid(l.id), l.id).toBe('3x2');
      if (l.unit === 2) expect(grid(l.id), l.id).toBe('3x3');
      if (l.unit === 3) expect(grid(l.id), l.id).toBe('4x3');
    }
  });

  it('teaches one thing at a time', () => {
    // the first rounds are plain moles and nothing else
    for (const id of ['u1-1', 'u1-2', 'u1-3', 'u1-4']) expect([...kindsOf(id)], id).toEqual(['mole']);
    expect(kindsOf('u1-5').has('quick')).toBe(true);
    expect(kindsOf('u1-6').has('gold')).toBe(true);
    expect(kindsOf('u1-7').has('slow')).toBe(true);
    // friends wait for unit 2, and are in every round from then on; sleepy moles and the scarecrow wait for unit 3
    for (const l of LEVELS) {
      const kinds = kindsOf(l.id);
      expect(kinds.has('friend'), l.id).toBe(l.unit > 1);
      expect(hasFriends(l.plan), l.id).toBe(l.unit > 1);
      if (l.unit === 1) expect(kinds.has('helmet') || kinds.has('sun'), l.id).toBe(false);
      if (l.unit < 3) expect(kinds.has('sleepy') || kinds.has('scare'), l.id).toBe(false);
      if (l.unit < 3) expect(l.plan.rows, l.id).toBe(0);
    }
    expect(kindsOf('u2-2').has('helmet')).toBe(true);
    expect(kindsOf('u2-4').has('sun')).toBe(true);
    // the big feather is met among the pots and the friends, with a tip, and nowhere before
    expect(LEVELS.filter((l) => kindsOf(l.id).has('feather')).map((l) => l.id)).toEqual(['u2-6', 'u3-5', 'u3-7']);
    expect(levelById('u2-6')!.tip!.ro).toContain('pana');
    expect(kindsOf('u3-2').has('sleepy')).toBe(true);
    expect(kindsOf('u3-3').has('scare')).toBe(true);
    expect(levelById('u3-5')!.plan.rows).toBeGreaterThan(0);
    // the bosses bring together what their unit taught
    expect([...kindsOf('u1-8')].sort()).toEqual(['gold', 'mole', 'quick', 'slow']);
    expect([...kindsOf('u2-8')].sort()).toEqual(['friend', 'gold', 'helmet', 'mole', 'quick', 'slow', 'sun']);
    expect([...kindsOf('u3-8')].sort()).toEqual(['friend', 'gold', 'helmet', 'mole', 'quick', 'scare', 'sleepy', 'slow', 'sun']);
  });

  it('gives every round a clock of 40 to 70 seconds, a pace that only quickens, and a goal its moles can meet', () => {
    for (const l of LEVELS) {
      const cfg = configFromLevel(l);
      const s = createGame(cfg);
      const { worth, moles, golds } = scriptWorth(s.script);
      expect(l.plan.sec, l.id).toBeGreaterThanOrEqual(40);
      expect(l.plan.sec, l.id).toBeLessThanOrEqual(70);
      expect(l.plan.gap[1], l.id).toBeLessThanOrEqual(l.plan.gap[0]);
      expect(l.plan.stay[1], l.id).toBeLessThanOrEqual(l.plan.stay[0]);
      // the crumbs wiggle long enough to be seen, and a mole stays out longer than they do
      expect(l.plan.tell, l.id).toBeGreaterThanOrEqual(0.4);
      expect(l.plan.stay[1], l.id).toBeGreaterThan(l.plan.tell * 2);
      expect(cfg.carrots).toBe(CARROTS);
      expect(cfg.oops).toBe(OOPS);
      expect(cfg.grid).toEqual({ cols: l.grid[0], rows: l.grid[1] });
      expect(cfg.par.score, l.id).toBe(parScore(l));
      expect(cfg.par.score % 10).toBe(0);
      expect(cfg.par.mistakes, l.id).toBeGreaterThanOrEqual(1);
      expect(s.script.filter((sp) => isGift(sp.kind)).length, l.id).toBe(l.plan.gifts.length);
      switch (l.goal.kind) {
        // room to miss: no round asks for more than two moles in three
        case 'count': expect(l.goal.n / moles, l.id).toBeLessThanOrEqual(0.65); break;
        case 'gold': expect(l.goal.n / golds, l.id).toBeLessThanOrEqual(0.5); break;
        // a score needs a little of the combo, never much, and is always under the second star's
        case 'score': expect(l.goal.n / worth, l.id).toBeLessThanOrEqual(1.4); expect(l.goal.n, l.id).toBeLessThan(cfg.par.score); break;
        case 'carrots': expect(l.goal.n, l.id).toBeLessThan(CARROTS - l.mistakes); break;
      }
    }
  });

  it('deals the same round every time, from the level’s own seed', () => {
    const def = levelById('u3-6')!;
    const a = play(configFromLevel(def));
    const b = play(configFromLevel(def));
    expect(b.score).toBe(a.score);
    expect(b.script).toEqual(a.script);
    expect(createGame(configFromLevel(def, 99)).script).not.toEqual(a.script);
  });

  it.each(LEVELS.map((l) => [l.id, l] as const))('%s: the bot finishes it with all three stars', (_id, def) => {
    const s = play(configFromLevel(def));
    expect(s.status).toBe('won');
    expect(goalReached(s)).toBe(true);
    expect(s.mistakes).toBe(0);
    expect(adventureStars(s)).toBe(3);
    // the second star leaves room: half of what a flawless run makes is enough
    expect(s.cfg.par.score).toBeLessThanOrEqual(s.score * 0.5);
    // a round is exactly its clock, never a slog
    expect(s.step).toBe(def.plan.sec * 60);
  });

  it('is no easier in the first unit than it was: no garden eases there, and the bot’s own play is unchanged', () => {
    for (const def of LEVELS.filter((l) => l.unit === 1)) expect(def.plan.ease, def.id).toBe(0);
    expect(LEVELS.filter((l) => l.unit === 1).map((l) => `${l.goal.kind} ${l.goal.n} in ${l.plan.sec}`)).toEqual([
      'count 6 in 40', 'count 8 in 45', 'score 150 in 45', 'carrots 3 in 45', 'count 12 in 50', 'score 300 in 50', 'count 14 in 50', 'count 20 in 60',
    ]);
  });

  it('is lost, gently and quickly, by a player who taps nothing', () => {
    for (const def of LEVELS) {
      const s = createGame(configFromLevel(def));
      while (s.status === 'playing') tick(s);
      expect(s.status, def.id).toBe('lost');
      expect(s.cause, def.id).toBe('carrots');
    }
  });
});

describe('small hands: a player who needs a second to see a mole and taps about once a second', () => {
  const slow = LEVELS.map((def) => ({ def, s: play(configFromLevel(def), SMALL) }));

  it.each(slow.map(({ def, s }) => [def.id, def, s] as const))('%s: wins the round, with a star at least', (_id, def, s) => {
    expect(s.status).toBe('won');
    expect(adventureStars(s)).toBeGreaterThanOrEqual(1);
    // not by a hair: at least a carrot to spare over what the round asks, and well past a goal that counts
    expect(s.carrots).toBeGreaterThanOrEqual(def.goal.kind === 'carrots' ? def.goal.n + 1 : 2);
    if (def.goal.kind === 'count') expect(s.tickled).toBeGreaterThanOrEqual(def.goal.n * 1.3);
    if (def.goal.kind === 'gold') expect(s.golds).toBeGreaterThanOrEqual(def.goal.n * 1.3);
    if (def.goal.kind === 'score') expect(s.score - POINTS.carrot * s.carrots).toBeGreaterThanOrEqual(def.goal.n * 1.5);
  });

  it('wins every round however its moles are dealt (ten other seeds each)', () => {
    for (const def of LEVELS) {
      for (let seed = 1; seed <= 10; seed++) {
        const s = play(configFromLevel(def, seed * 7919), SMALL);
        expect(s.status, `${def.id} seed ${seed}`).toBe('won');
      }
    }
  });

  it('gets all three stars in at least 7 of the first unit’s 8 rounds', () => {
    const three = slow.filter(({ def, s }) => def.unit === 1 && adventureStars(s) === 3);
    expect(three.length).toBeGreaterThanOrEqual(7);
  });

  it('is left something to grow into: three stars in at most half of unit 2 and in none of unit 3', () => {
    const three = (unit: number) => slow.filter(({ def, s }) => def.unit === unit && adventureStars(s) === 3).map(({ def }) => def.id);
    expect(three(2).length).toBeLessThanOrEqual(4);
    expect(three(3)).toEqual([]);
    // what holds it back is the third star: it loses more than one carrot wherever the garden had to ease for it
    for (const { def, s } of slow) if (s.stolen > 1) expect(adventureStars(s), def.id).toBeLessThan(3);
  });

  it.each([1, 2, 3])('lasts five minutes of calm endless (seed %i)', (seed) => {
    const s = play(configForEndless('calm', seed), SMALL, 300);
    expect(s.status).toBe('playing');
    expect(s.step).toBe(300 * 60);
    expect(endlessStars(s)).toBeGreaterThanOrEqual(2);
  });
});

describe('endless', () => {
  it('has three difficulties, each harder: a bigger garden, fewer carrots, a quicker pace, higher stars', () => {
    const [calm, classic, turbo] = [ENDLESS.calm, ENDLESS.classic, ENDLESS.turbo];
    for (const [easy, hard] of [[calm, classic], [classic, turbo]] as const) {
      expect(hard.grid[0] * hard.grid[1]).toBeGreaterThan(easy.grid[0] * easy.grid[1]);
      expect(hard.carrots).toBeLessThan(easy.carrots);
      expect(hard.oops).toBeLessThan(easy.oops);
      expect(hard.pace.gap[0]).toBeLessThan(easy.pace.gap[0]);
      expect(hard.pace.stay[1]).toBeLessThan(easy.pace.stay[1]);
      expect(hard.pace.regrow).toBeGreaterThan(easy.pace.regrow);
      for (let i = 0; i < 3; i++) expect(hard.starsAt[i]).toBeGreaterThan(easy.starsAt[i]!);
    }
    for (const d of [calm, classic, turbo]) {
      expect(d.starsAt[0]).toBeLessThan(d.starsAt[1]);
      expect(d.starsAt[1]).toBeLessThan(d.starsAt[2]);
      expect(d.pace.restSec).toBeGreaterThanOrEqual(2);
    }
    const cfg = configForEndless('turbo', 4);
    expect(cfg).toMatchObject({ mode: 'endless', difficulty: 'turbo', seed: 4, goal: null, plan: null, friends: true, grid: { cols: 4, rows: 3 } });
  });

  it.each(['calm', 'classic', 'turbo'] as const)('%s: the bot lasts five minutes without losing a carrot, past the third star', (difficulty) => {
    for (const seed of [1, 2, 3]) {
      const s = play(configForEndless(difficulty, seed), SHARP, 300);
      expect(s.status).toBe('playing');
      expect(s.stolen).toBe(0);
      expect(s.oops).toBe(0);
      expect(s.wave).toBeGreaterThan(10);
      expect(endlessStars(s)).toBe(3);
    }
  });

  it.each(['calm', 'classic', 'turbo'] as const)('%s: small hands reach the first star before the garden outruns them', (difficulty) => {
    for (const seed of [1, 2]) {
      const s = play(configForEndless(difficulty, seed), SMALL, 1200);
      expect(endlessStars(s)).toBeGreaterThanOrEqual(1);
      // the first minute is always theirs
      expect(s.step).toBeGreaterThan(60 * 60);
      if (difficulty !== 'calm') expect(s.status).toBe('lost');
    }
  });

  it('plays the same run from the same seed, and another from another', () => {
    const a = play(configForEndless('classic', 42), SHARP, 120);
    const b = play(configForEndless('classic', 42), SHARP, 120);
    const c = play(configForEndless('classic', 43), SHARP, 120);
    expect(b.score).toBe(a.score);
    expect(b.holes).toEqual(a.holes);
    expect(c.score === a.score && c.tickled === a.tickled).toBe(false);
  });
});
