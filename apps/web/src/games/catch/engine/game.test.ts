import { describe, expect, it } from 'vitest';
import { botMove } from './bot';
import { configForEndless, configFromLevel, hasRotten, parScore, perfect } from './config';
import {
  BASKET, BOOSTS, FIELD, GROUND_Y, HANG_Y, MORE_SEC, POINTS, POWER_MS, POWER_STEPS, RIM_Y, SLOW, STEP_MS, aimAt, applyBoosts, basketWidth, clockLeft, createGame,
  fallSpeed, fallTime, hold, landingX, mistakes, multiplier, progress, slipsLeft, stepsToRim, tick,
} from './game';
import { LEVELS, levelById } from './levels';
import { adventureStars, cleanRun, endlessStars, enoughScore, goalProgress, outcomeOf, xpFor } from './scoring';
import type { FruitKind, GameConfig, GameEvent, GameState, Item, PowerKind, Rules, Variant } from './types';

const RULES: Rules = { basket: 2, fall: 3, gap: 1.2, hang: 0.5, kinds: ['apple'], rotten: 0, golden: 0, gifts: [], giftEvery: 10, patterns: ['single'], wind: 0, gusts: false, maxSlips: 0, strict: false };
const cfg = (over: Partial<GameConfig> = {}, rules: Partial<Rules> = {}): GameConfig => ({
  mode: 'adventure', levelId: 'test', seed: 7, goal: { type: 'fruit', n: 5 }, clockSec: 0, par: { score: 50, slips: 0 }, ...over, rules: { ...RULES, ...rules },
});
/** A game whose planner stays quiet, so a test drops what it wants where it wants. */
function quiet(over: Partial<GameConfig> = {}, rules: Partial<Rules> = {}): GameState {
  const s = createGame(cfg(over, rules));
  s.plan.nextT = Infinity;
  return s;
}
let ids = 1000;
function drop(s: GameState, x: number, o: { variant?: Variant; kind?: FruitKind; power?: PowerKind; must?: boolean; y?: number; speed?: number } = {}): Item {
  const variant = o.variant ?? 'plain';
  const it: Item = { id: ids++, kind: o.kind ?? 'apple', variant, power: o.power ?? null, must: o.must ?? (variant === 'plain' && !o.power), x, y: o.y ?? RIM_Y - 0.5, px: x, py: 0, speed: o.speed ?? 3, hang: 0, at: 0 };
  s.items.push(it);
  return it;
}
/** Steps until the field is empty (or the run ends), gathering what was reported. */
function settle(s: GameState, max = 600): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < max && s.status === 'playing' && (s.items.length > 0 || i === 0); i++) all.push(...tick(s));
  return all;
}
const of = <T extends GameEvent['type']>(all: GameEvent[], type: T) => all.filter((e): e is Extract<GameEvent, { type: T }> => e.type === type);

describe('the basket', () => {
  it('starts in the middle and goes at once to where a finger is, inside the field', () => {
    const s = quiet();
    expect(s.basket.x).toBe(FIELD.w / 2);
    aimAt(s, 2.5); tick(s);
    expect(s.basket.x).toBe(2.5);
    expect(s.basket.px).toBe(FIELD.w / 2);
    aimAt(s, -3); tick(s);
    expect(s.basket.x).toBe(s.basket.w / 2);
    aimAt(s, 99); tick(s);
    expect(s.basket.x).toBe(FIELD.w - s.basket.w / 2);
  });

  it('runs at a steady pace under a key, part of it under a stick, and a key lets go of the finger’s place', () => {
    const s = quiet();
    aimAt(s, 5);
    hold(s, 1);
    expect(s.input.target).toBeNull();
    for (let i = 0; i < 12; i++) tick(s);
    expect(s.basket.x).toBeCloseTo(5 + BASKET.speed / 5);
    hold(s, -0.5);
    for (let i = 0; i < 24; i++) tick(s);
    expect(s.basket.x).toBeCloseTo(5);
    hold(s, 0);
    tick(s);
    expect(s.basket.x).toBeCloseTo(5);
    hold(s, -7);
    expect(s.input.dir).toBe(-1);
    for (let i = 0; i < 120; i++) tick(s);
    expect(s.basket.x).toBe(s.basket.w / 2);
  });
});

describe('catching', () => {
  it('a fruit over the basket is caught: points, the count and the fruit in a row', () => {
    const s = quiet();
    drop(s, 5);
    const ev = settle(s);
    expect(of(ev, 'catch')).toEqual([{ type: 'catch', x: 5, kind: 'apple', golden: false, points: 10, combo: 1, counted: true }]);
    expect([s.caught, s.combo, s.score, progress(s)]).toEqual([1, 1, 10, 1]);
  });

  it('counts a fruit a little past the basket’s edge, and not one further out', () => {
    const s = quiet();
    drop(s, 5 + 1 + BASKET.pad - 0.02);
    settle(s);
    expect(s.caught).toBe(1);
    drop(s, 5 + 1 + BASKET.pad + 0.1);
    const ev = settle(s);
    expect(s.caught).toBe(1);
    expect(of(ev, 'miss')).toHaveLength(1);
  });

  it('a rotten fruit that falls past the basket’s edge is not caught, though a good one there would be', () => {
    const s = quiet();
    drop(s, 5 + 1 + BASKET.pad / 2, { variant: 'rotten', must: false });
    const past = settle(s);
    expect(of(past, 'rotten')).toHaveLength(0);
    expect(of(past, 'gone')).toHaveLength(1);
    expect(s.rotten).toBe(0);
    drop(s, 5 + 1 - 0.05, { variant: 'rotten', must: false });
    expect(of(settle(s), 'rotten')).toHaveLength(1);
  });

  it('every two in a row are worth one more, up to five times', () => {
    const s = quiet({ goal: { type: 'fruit', n: 99 } });
    const points: number[] = [];
    for (let i = 0; i < 10; i++) { drop(s, 5); points.push(of(settle(s), 'catch')[0]!.points); }
    expect(points).toEqual([10, 20, 20, 30, 30, 40, 40, 50, 50, 50]);
    expect(multiplier(s)).toBe(5);
    expect(s.score).toBe(perfect(10));
    expect(s.maxCombo).toBe(10);
  });

  it('a good fruit on the grass breaks the row and is a mistake for the third star; nothing ends where no limit is set', () => {
    const s = quiet();
    drop(s, 5); settle(s);
    drop(s, 5); settle(s);
    drop(s, 1);
    const ev = settle(s);
    expect(of(ev, 'miss')).toEqual([{ type: 'miss', x: 1, kind: 'apple', counted: false, spare: false, left: -1 }]);
    expect([s.combo, s.maxCombo, s.missed, mistakes(s), s.slips, slipsLeft(s)]).toEqual([0, 2, 1, 1, 0, -1]);
    expect(s.status).toBe('playing');
  });

  it('a golden fruit is worth five and its loss costs nothing', () => {
    const s = quiet();
    drop(s, 5, { variant: 'golden' });
    expect(of(settle(s), 'catch')[0]).toMatchObject({ golden: true, points: POINTS.golden, counted: true });
    expect(s.goldens).toBe(1);
    drop(s, 1, { variant: 'golden' });
    const ev = settle(s);
    expect(of(ev, 'gone')).toEqual([{ type: 'gone', x: 1, variant: 'golden', gift: false }]);
    expect([s.missed, s.combo]).toEqual([0, 1]);
  });

  it('a rotten fruit caught breaks the row and counts against the limit; left to fall it costs nothing', () => {
    const s = quiet({}, { maxSlips: 2 });
    drop(s, 5); settle(s);
    drop(s, 1, { variant: 'rotten' });
    expect(of(settle(s), 'gone')).toHaveLength(1);
    expect([s.combo, s.rotten]).toEqual([1, 0]);
    drop(s, 5, { variant: 'rotten' });
    expect(of(settle(s), 'rotten')).toEqual([{ type: 'rotten', x: 5, shielded: false, spare: false, left: 1 }]);
    expect([s.combo, s.rotten, s.slips, mistakes(s), s.score]).toEqual([0, 1, 1, 1, 10]);
    drop(s, 5, { variant: 'rotten' });
    const ev = settle(s);
    expect(of(ev, 'lost')).toEqual([{ type: 'lost', cause: 'slips' }]);
    expect([s.status, s.cause]).toEqual(['lost', 'slips']);
    expect(tick(s)).toHaveLength(0);
    expect(adventureStars(s)).toBe(0);
    expect(outcomeOf(s)).toMatchObject({ won: false, stars: 0, xp: 0, cause: 'slips' });
  });

  it('a missed fruit ends a run only where the rules are strict', () => {
    const soft = quiet({}, { maxSlips: 1 });
    drop(soft, 1); settle(soft);
    expect([soft.status, soft.slips, soft.missed]).toEqual(['playing', 0, 1]);
    const strict = quiet({}, { maxSlips: 1, strict: true });
    drop(strict, 1);
    expect(of(settle(strict), 'miss')[0]).toMatchObject({ counted: true, left: 0 });
    expect(strict.status).toBe('lost');
  });

  it('a kind the goal does not ask for is worth a little and changes nothing else', () => {
    const s = quiet({ goal: { type: 'kind', n: 2, kind: 'berry' } }, { kinds: ['apple', 'berry'] });
    drop(s, 5, { kind: 'berry' }); settle(s);
    drop(s, 5, { kind: 'apple', must: false });
    expect(of(settle(s), 'catch')[0]).toMatchObject({ kind: 'apple', points: POINTS.other, counted: false });
    expect([s.combo, s.kindCaught, progress(s), s.score]).toEqual([1, 1, 1, 15]);
    drop(s, 1, { kind: 'apple', must: false }); settle(s);
    expect([s.missed, s.combo]).toEqual([0, 1]);
    drop(s, 5, { kind: 'berry' }); settle(s);
    expect(s.status).toBe('won');
    expect(goalProgress(s)).toEqual({ value: 2, max: 2 });
  });
});

describe('gifts', () => {
  it('the wide basket is half as wide again for a while', () => {
    const s = quiet();
    drop(s, 5, { power: 'wide' });
    expect(of(settle(s), 'gift')).toEqual([{ type: 'gift', x: 5, power: 'wide', points: POINTS.gift }]);
    expect(basketWidth(s)).toBe(3);
    expect([s.powerUpsUsed, s.score, s.combo]).toEqual([1, 20, 0]);
    for (let i = 0; i < POWER_STEPS.wide; i++) tick(s);
    expect(basketWidth(s)).toBe(2);
    expect(s.basket.w).toBe(2);
  });

  it('a gift on the grass is only gone', () => {
    const s = quiet();
    drop(s, 1, { power: 'magnet' });
    expect(of(settle(s), 'gone')).toEqual([{ type: 'gone', x: 1, variant: 'plain', gift: true }]);
    expect(s.missed).toBe(0);
  });

  it('the leaf umbrella takes one rotten fruit', () => {
    const s = quiet({}, { maxSlips: 1 });
    drop(s, 5, { power: 'shield' }); settle(s);
    drop(s, 5); settle(s);
    expect(s.shield).toBe(1);
    drop(s, 5, { variant: 'rotten' });
    expect(of(settle(s), 'rotten')[0]).toMatchObject({ shielded: true, left: 1 });
    expect([s.shield, s.rotten, s.combo, s.status]).toEqual([0, 0, 1, 'playing']);
  });

  it('the magnet draws good fruit to the basket and leaves the rotten where it falls', () => {
    const s = quiet();
    s.power.magnet = POWER_STEPS.magnet;
    const good = drop(s, 7.4, { y: 4 });
    const bad = drop(s, 3, { y: 4, variant: 'rotten' });
    const ev = settle(s);
    expect(of(ev, 'catch')).toHaveLength(1);
    expect(of(ev, 'gone')).toHaveLength(1);
    expect(good.x).toBeLessThan(6.3);
    expect(bad.x).toBe(3);
    // out of its reach nothing moves
    const far = drop(s, 9.4, { y: 4 });
    settle(s);
    expect(far.x).toBe(9.4);
  });

  it('slow time stretches the game’s own time: the fall, and the clock with it', () => {
    const s = quiet({ clockSec: 30 });
    const a = drop(s, 1, { y: 2 });
    tick(s);
    const fast = a.y - 2;
    s.power.slow = POWER_STEPS.slow;
    tick(s);
    expect(a.y - 2 - fast).toBeCloseTo(fast * SLOW);
    expect(s.t).toBeCloseTo(1 + SLOW);
    expect(POWER_MS.slow).toBe(Math.round(POWER_STEPS.slow * STEP_MS));
  });

  it('a boost starts a run with a power, or with one mistake forgiven', () => {
    expect(BOOSTS).toEqual(['shield', 'magnet', 'slow', 'chance']);
    const s = quiet({}, { maxSlips: 1, strict: true });
    applyBoosts(s, BOOSTS);
    expect([s.shield, s.spare, s.power.magnet, s.power.slow]).toEqual([1, 1, POWER_STEPS.magnet * 2, POWER_STEPS.slow * 2]);
    s.power.magnet = 0;
    drop(s, 1);
    expect(of(settle(s), 'miss')[0]).toMatchObject({ counted: true, spare: true, left: 1 });
    expect([s.spare, s.slips, s.status]).toEqual([0, 0, 'playing']);
    drop(s, 5, { variant: 'rotten' }); settle(s);
    expect(s.status).toBe('playing');
    drop(s, 5, { variant: 'rotten' }); settle(s);
    expect(s.status).toBe('lost');
  });
});

describe('the wind', () => {
  it('a steady wind carries what falls, and the landing place says where to stand', () => {
    const s = quiet({}, { wind: 0.8 });
    expect(s.wind).toBe(0.8);
    const it1 = drop(s, 3, { y: 2 });
    const land = landingX(s, it1);
    expect(land).toBeCloseTo(3 + (0.8 * (RIM_Y - 2)) / 3);
    expect(stepsToRim(it1)).toBeCloseTo(((RIM_Y - 2) / 3) * 60);
    aimAt(s, land);
    settle(s);
    expect(s.caught).toBe(1);
    // the landing never leaves the field
    expect(landingX(s, drop(s, 9.4, { y: 2 }))).toBe(FIELD.w - 0.5);
  });

  it('gusts turn every few seconds, come round slowly and never blow harder than the level says', () => {
    const s = createGame(cfg({ goal: { type: 'fruit', n: 999 } }, { wind: 0.9, gusts: true }));
    expect(s.wind).toBe(0);
    const dirs: number[] = [];
    let most = 0;
    let jump = 0;
    for (let i = 0; i < 60 * 60; i++) {
      const before = s.wind;
      for (const e of tick(s)) if (e.type === 'gust') dirs.push(e.dir);
      most = Math.max(most, Math.abs(s.wind));
      jump = Math.max(jump, Math.abs(s.wind - before));
    }
    expect(dirs.length).toBeGreaterThanOrEqual(8);
    expect(dirs.length).toBeLessThanOrEqual(15);
    expect(new Set(dirs).has(1) && new Set(dirs).has(-1)).toBe(true);
    expect(most).toBeLessThanOrEqual(0.9 + 1e-9);
    expect(most).toBeGreaterThan(0.8);
    expect(jump).toBeLessThan(0.03);
  });
});

describe('what falls', () => {
  it('shows in a crown, hangs a moment, then falls to the rim on its planned place and time', () => {
    const s = createGame(cfg());
    const all: GameEvent[] = [];
    while (s.items.length === 0) all.push(...tick(s));
    expect(of(all, 'spawn')).toHaveLength(1);
    const first = s.items[0]!;
    expect(first.y).toBe(HANG_Y);
    expect(first.hang).toBeGreaterThan(0);
    const x = first.x;
    const due = stepsToRim(first);
    let steps = 0;
    while (first.y < RIM_Y - 0.15) { tick(s); steps++; }
    expect(Math.abs(steps - due)).toBeLessThan(4);
    expect(first.x).toBe(x);
    expect(first.y).toBeLessThan(GROUND_Y);
  });

  it('gathers speed as it leaves the branch, then falls evenly, and lands on time in slow time too', () => {
    for (const rate of [1, SLOW]) {
      const s = createGame(cfg());
      while (s.items.length === 0) tick(s);
      const it = s.items[0]!;
      s.queue = []; s.plan.nextT = Infinity;
      it.hang = 0; it.speed = 4;
      if (rate < 1) s.power.slow = 1e9;
      const due = stepsToRim(it) / rate;
      const moves: number[] = [];
      while (it.y < RIM_Y - 0.2) { const y = it.y; tick(s); moves.push((it.y - y) * 60); }
      const full = 4 * rate;
      // let go from rest: a tenth of its speed at most in the first step, half of it no sooner than a fifth of a second on
      expect(moves[0]!).toBeLessThan(full * 0.1);
      expect(moves[11]!).toBeLessThan(full * 0.5);
      for (let i = 1; i < moves.length; i++) expect(moves[i]!).toBeGreaterThanOrEqual(moves[i - 1]! - 1e-6);
      expect(moves.at(-1)!).toBeCloseTo(full, 5);
      expect(Math.abs(moves.length + (0.2 / full) * 60 - due)).toBeLessThan(1.5);
    }
  });

  it('every landing can be reached from the one before at an easy pace, between the field’s sides', () => {
    for (const def of LEVELS) {
      const s = createGame(configFromLevel(def));
      const lands: Array<{ t: number; x: number }> = [];
      const seen = new Set<number>();
      for (let i = 0; i < 60 * 40 && s.status === 'playing'; i++) {
        tick(s);
        for (const q of s.queue) {
          if (seen.has(q.id) || !q.must) continue;
          seen.add(q.id);
          const fall = fallTime(HANG_Y, q.speed) * 60;
          const wind = def.rules.gusts ? 0 : def.rules.wind;
          lands.push({ t: q.at + q.hang + fall, x: q.x + (wind * fall) / 60 });
        }
      }
      lands.sort((a, b) => a.t - b.t);
      expect(lands.length).toBeGreaterThan(3);
      for (let i = 1; i < lands.length; i++) {
        const dt = (lands[i]!.t - lands[i - 1]!.t) / 60;
        const dx = Math.abs(lands[i]!.x - lands[i - 1]!.x);
        // the basket need not move its whole width: half of it already covers the next fruit
        if (dx - def.rules.basket / 2 > BASKET.speed * 0.75 * dt + 0.01) throw new Error(`${def.id}: ${dx.toFixed(2)} units in ${dt.toFixed(2)} s`);
        expect(lands[i]!.x).toBeGreaterThanOrEqual(0.5);
        expect(lands[i]!.x).toBeLessThanOrEqual(FIELD.w - 0.5);
      }
    }
  });

  it('a rotten fruit never lands where the basket must stand for a good one that lands with it', () => {
    let rotten = 0;
    for (const def of LEVELS.filter((l) => hasRotten(l.rules))) {
      const s = createGame(configFromLevel(def));
      const seen = new Map<number, { t: number; x: number; rotten: boolean; must: boolean }>();
      for (let i = 0; i < 60 * 40 && s.status === 'playing'; i++) {
        // (someone is playing: a basket left standing is dealt no rotten fruit)
        s.movedAt = s.step;
        tick(s);
        for (const q of s.queue) {
          if (seen.has(q.id) || q.power) continue;
          const fall = fallTime(HANG_Y, q.speed) * 60;
          const wind = def.rules.gusts ? 0 : def.rules.wind;
          seen.set(q.id, { t: q.at + q.hang + fall, x: q.x + (wind * fall) / 60, rotten: q.variant === 'rotten', must: q.must });
        }
      }
      const all = [...seen.values()];
      rotten += all.filter((a) => a.rotten).length;
      for (const bad of all.filter((a) => a.rotten)) {
        for (const good of all.filter((a) => a.must && Math.abs(a.t - bad.t) < 12)) {
          // (by the field's side the basket's middle cannot stand right under the fruit)
          const mid = Math.max(def.rules.basket / 2, Math.min(FIELD.w - def.rules.basket / 2, good.x));
          expect(Math.abs(bad.x - mid)).toBeGreaterThan(def.rules.basket / 2 + BASKET.pad + 0.3);
        }
      }
    }
    expect(rotten).toBeGreaterThan(40);
  });

  it('a level with a first gift drops it before anything else', () => {
    const s = createGame(configFromLevel(levelById('u1-5')!));
    while (s.items.length === 0) tick(s);
    expect(s.items[0]!.power).toBe('wide');
  });
});

describe('how a run ends', () => {
  it('a level with no clock is won as its goal is met', () => {
    const s = quiet({ goal: { type: 'fruit', n: 2 } });
    expect(clockLeft(s)).toBeNull();
    drop(s, 5); settle(s);
    expect(s.status).toBe('playing');
    drop(s, 5);
    expect(of(settle(s), 'won')).toHaveLength(1);
    expect(s.status).toBe('won');
  });

  it('a harvest by the clock runs to the clock’s end: won if the goal was met by then, lost if not', () => {
    const won = quiet({ goal: { type: 'score', n: 20 }, clockSec: 3 });
    expect(clockLeft(won)).toBe(3);
    drop(won, 5); settle(won);
    drop(won, 5);
    const ev = settle(won);
    expect(of(ev, 'goal')).toHaveLength(1);
    expect([won.status, won.goalMet, progress(won)]).toEqual(['playing', true, 30]);
    const end: GameEvent[] = [];
    while (won.status === 'playing') end.push(...tick(won));
    expect(of(end, 'won')).toHaveLength(1);
    expect(of(end, 'goal')).toHaveLength(0);
    expect(won.step).toBe(180);
    expect(clockLeft(won)).toBe(0);

    const lost = quiet({ clockSec: 2 });
    while (lost.status === 'playing') tick(lost);
    expect([lost.status, lost.cause]).toEqual(['lost', 'time']);
    expect(outcomeOf(lost)).toMatchObject({ won: false, stars: 0, cause: 'time' });
  });

  it('a chance buys more time when the clock runs out before the goal, and fruit falls in it', () => {
    const s = createGame(cfg({ goal: { type: 'fruit', n: 30 }, clockSec: 5 }));
    applyBoosts(s, ['chance']);
    const ev: GameEvent[] = [];
    while (s.step < 5 * 60) ev.push(...tick(s));
    expect(of(ev, 'more')).toHaveLength(1);
    expect([s.status, s.spare, clockLeft(s)]).toEqual(['playing', 0, MORE_SEC]);
    while (s.status === 'playing') ev.push(...tick(s));
    expect(of(ev, 'spawn').length).toBeGreaterThan(5);
    expect([s.status, s.cause, s.step]).toEqual(['lost', 'time', (5 + MORE_SEC) * 60]);
  });

  it('a harvest whose goal is met is brought in even when mistakes stop it before the clock', () => {
    const s = quiet({ goal: { type: 'fruit', n: 1 }, clockSec: 30 }, { maxSlips: 2 });
    drop(s, 5); settle(s);
    expect(s.goalMet).toBe(true);
    drop(s, 5, { variant: 'rotten' }); settle(s);
    drop(s, 5, { variant: 'rotten' });
    expect(of(settle(s), 'won')).toHaveLength(1);
    expect([s.status, adventureStars(s)]).toEqual(['won', 1]);
  });

  it('a gift never shortens what the shop gave', () => {
    const s = quiet();
    applyBoosts(s, ['magnet', 'slow']);
    const before = { ...s.power };
    drop(s, 5, { power: 'magnet', y: RIM_Y }); drop(s, 5, { power: 'slow', y: RIM_Y });
    tick(s);
    expect(s.powerUpsUsed).toBe(2);
    expect(s.power).toEqual({ wide: 0, magnet: before.magnet - 1, slow: before.slow - 1, bounce: 0 });
  });

  it('nothing is left in the air when a clock ends', () => {
    const s = createGame(configFromLevel(levelById('u2-7')!));
    while (s.status === 'playing') tick(s);
    expect(s.items.filter((i) => i.hang <= 0 && i.y < RIM_Y - 0.5)).toHaveLength(0);
    expect(s.queue).toHaveLength(0);
  });
});

describe('stars and the report', () => {
  it('a star for the finish, one for the score, one for a clean run', () => {
    const s = quiet({ goal: { type: 'fruit', n: 3 }, par: { score: 40, slips: 0 } });
    drop(s, 1); settle(s);
    for (let i = 0; i < 3; i++) { drop(s, 5); settle(s); }
    expect(s.status).toBe('won');
    expect([enoughScore(s), cleanRun(s), adventureStars(s)]).toEqual([true, false, 2]);
    s.cfg.par.slips = 1;
    expect(adventureStars(s)).toBe(3);
    s.cfg.par.score = 500;
    expect(adventureStars(s)).toBe(2);
    expect(xpFor(s, 2)).toBe(20);
    expect(outcomeOf(s)).toMatchObject({ mode: 'adventure', levelId: 'test', won: true, stars: 2, score: 50, foodEaten: 3, maxCombo: 3, xp: 20 });
  });

  it('endless counts its stars by the score, and a new best is a win', () => {
    const s = createGame(configForEndless('classic', 3));
    expect(goalProgress(s)).toBeNull();
    expect(progress(s)).toBe(0);
    expect(endlessStars(s)).toBe(0);
    s.score = 2600;
    expect(endlessStars(s)).toBe(2);
    expect(outcomeOf(s, 1000)).toMatchObject({ mode: 'endless', difficulty: 'classic', won: true, newBest: true, stars: 2, xp: 50 });
    expect(outcomeOf(s, 9000)).toMatchObject({ won: false, newBest: false });
    s.score = 120;
    expect(xpFor(s, 0)).toBe(12);
    expect(endlessStars(quiet())).toBe(0);
  });

  it('endless comes in waves, each faster than the last, with a calm moment between', () => {
    const s = createGame(configForEndless('classic', 5));
    const start = fallSpeed(s);
    const waves: number[] = [];
    for (let i = 0; i < 60 * 90; i++) {
      aimAt(s, null);
      s.slips = 0;
      for (const e of tick(s)) if (e.type === 'wave') waves.push(e.wave);
    }
    expect(waves.slice(0, 3)).toEqual([2, 3, 4]);
    expect(s.wave).toBe(waves.length + 1);
    expect(fallSpeed(s)).toBeGreaterThan(start);
    expect(fallSpeed(s)).toBeLessThanOrEqual(s.cfg.grow!.fallMax);
  });

  it('the par of a level is a share of its fruit caught in a row', () => {
    expect(perfect(4)).toBe(10 + 20 + 20 + 30);
    expect(parScore({ goal: { type: 'fruit', n: 10 }, clockSec: 0, rules: RULES })).toBe(Math.round((perfect(10) * 0.6) / 10) * 10);
  });
});

describe('a harvest two share', () => {
  /** What the planner lets fall in a minute and a half, played one way or another: each thing, where, and when it lets go of its branch. */
  const fallen = (pace: 'calm' | 'classic' | 'turbo', shared: boolean, play: (s: GameState, i: number) => void) => {
    const s = createGame({ ...configForEndless(pace, 4711), shared });
    const seen: string[] = [];
    let known = 0;
    for (let i = 0; i < 60 * 90; i++) {
      play(s, i);
      s.spare = 9;
      tick(s);
      for (const it of [...s.items, ...s.queue].filter((x) => x.id >= known && x.melonX === undefined).sort((a, b) => a.id - b.id)) {
        known = it.id + 1;
        seen.push([it.kind, it.variant, it.power, it.x.toFixed(6), it.at.toFixed(4)].join(' '));
      }
    }
    return seen;
  };
  /** One hand that plays well, and one that lies still and has slow time on top. */
  const good = (s: GameState) => { if (s.power.slow === 0) botMove(s); };
  const still = (s: GameState, i: number) => { if (i % 1200 === 0) s.power.slow = 300; };
  it.each(['calm', 'classic', 'turbo'] as const)('lets the same things fall at the same places in the same order for both, whatever either does: %s', (pace) => {
    const [a, b] = [fallen(pace, true, good), fallen(pace, true, still)];
    expect(b.length).toBeGreaterThan(30);
    expect(a.slice(0, b.length)).toEqual(b);
  });
  it('and one child alone keeps a harvest of their own chance', () => {
    const [a, b] = [fallen('classic', false, good), fallen('classic', false, still)];
    expect(a.slice(0, b.length)).not.toEqual(b);
  });
  it('turns the wind the same way for both, and sends the same stork', () => {
    const air = (used: number) => {
      const s = createGame({ ...configForEndless('turbo', 99), shared: true });
      const seen: string[] = [];
      for (let i = 0; i < 60 * 100; i++) {
        s.rng ^= used;
        s.spare = 9;
        for (const e of tick(s)) { if (e.type === 'gust') seen.push(`gust ${e.dir} ${i}`); if (e.type === 'stork') seen.push(`stork ${s.stork!.dir} ${s.stork!.drop}`); }
      }
      return seen;
    };
    expect(air(0).length).toBeGreaterThan(8);
    expect(air(12345)).toEqual(air(0));
  });
});
