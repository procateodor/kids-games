import { describe, expect, it } from 'vitest';
import { botMove, botTarget } from './bot';
import { ENDLESS, WIDTH, configForEndless, configFromLevel } from './config';
import {
  BONUS_W, BOOST, BOOSTS, FIELD, FRESH_W, GROW, LANDING_EVERY, MAX_MULT, MIN_W, POINTS, TIMING, WIND,
  applyBoosts, createGame, drop, height, leanWith, multiplier, nextX, tick,
} from './game';
import { LEVELS } from './levels';
import { adventureStars, endlessStars, fewSlips, goalProgress, outcomeOf, skilled, xpFor } from './scoring';
import type { Floor, GameConfig, GameEvent, GameState } from './types';

/** A plain level to try the rules on: slow steady planks, as the first one, with whatever the test changes. */
const level = (over: Partial<GameConfig> = {}): GameConfig => ({ ...configFromLevel(LEVELS[0]!, 5), goal: { kind: 'floors', n: 99 }, ...over });
const plan = (kinds: string, motions = 's') => ({ kinds, motions });
const top = (s: GameState): Floor => s.floors[s.floors.length - 1]!;

/** Steps until the next plank slides (or the run ends), gathering what happened. */
function settle(s: GameState, all: GameEvent[] = []): GameEvent[] {
  for (let i = 0; i < 400 && s.status === 'playing'; i++) {
    all.push(...tick(s));
    if (s.phase === 'moving') break;
  }
  return all;
}
/** Lets the plank go with its middle at `x`, and waits for what comes of it. */
function place(s: GameState, x: number): GameEvent[] {
  s.mover.x = s.mover.px = x;
  s.mover.t = Math.max(s.mover.t, TIMING.grace);
  drop(s);
  return settle(s, [...tick(s)]);
}
const landed = (ev: GameEvent[]) => ev.find((e) => e.type === 'land') as Extract<GameEvent, { type: 'land' }> | undefined;

describe('the plank that slides', () => {
  it('comes in at the left end, crosses to the right end and comes back, at its pace', () => {
    const s = createGame(level({ speed: 3, amp: 3 }));
    expect(s.mover.x).toBeCloseTo(FIELD.mid - 3);
    expect(s.mover.from).toBe(-1);
    tick(s);
    expect(s.mover.x - s.mover.px).toBeCloseTo(3 / 60);
    let max = -Infinity;
    let min = Infinity;
    for (let i = 0; i < 60 * 5; i++) { tick(s); max = Math.max(max, s.mover.x); min = Math.min(min, s.mover.x); }
    expect(max).toBeGreaterThan(FIELD.mid + 2.9);
    expect(max).toBeLessThanOrEqual(FIELD.mid + 3);
    expect(min).toBeGreaterThanOrEqual(FIELD.mid - 3);
    expect(height(s)).toBe(0);
  });

  it('comes from the two sides in turn, or always from the left where the level says so', () => {
    const both = createGame(level({ sides: 'both' }));
    expect(both.mover.from).toBe(-1);
    place(both, FIELD.mid);
    expect(both.mover.from).toBe(1);
    expect(both.mover.x).toBeCloseTo(FIELD.mid + both.cfg.amp);
    place(both, FIELD.mid);
    expect(both.mover.from).toBe(-1);
    const left = createGame(level({ sides: 'left' }));
    place(left, FIELD.mid);
    expect(left.mover.from).toBe(-1);
  });

  it('eases: slow at the ends and quick over the middle', () => {
    const s = createGame(level({ plan: plan('p', 'e'), speed: 3 }));
    tick(s); tick(s);
    const atEnd = Math.abs(s.mover.x - s.mover.px);
    let quickest = 0;
    for (let i = 0; i < 200; i++) { tick(s); quickest = Math.max(quickest, Math.abs(s.mover.x - s.mover.px)); }
    expect(atEnd).toBeLessThan(0.01);
    expect(quickest).toBeCloseTo((3 / 60) * (Math.PI / 2), 2);
  });

  it('waits at each end where the level says so', () => {
    const s = createGame(level({ plan: plan('p', 'h'), speed: 4, amp: 3 }));
    let still = 0;
    let longest = 0;
    for (let i = 0; i < 60 * 4; i++) {
      tick(s);
      still = s.mover.x === s.mover.px ? still + 1 : 0;
      longest = Math.max(longest, still);
      if (still) expect(Math.abs(s.mover.x - FIELD.mid)).toBeCloseTo(3);
    }
    expect(longest).toBe(TIMING.hold);
  });

  it('changes its pace where the level says so, and never stops', () => {
    const s = createGame(level({ plan: plan('p', 'v'), speed: 4 }));
    let slow = Infinity;
    let fast = 0;
    for (let i = 0; i < 100; i++) { tick(s); const v = Math.abs(s.mover.x - s.mover.px); slow = Math.min(slow, v); fast = Math.max(fast, v); }
    expect(fast).toBeGreaterThan((4 / 60) * 1.3);
    expect(slow).toBeLessThan((4 / 60) * 0.7);
    expect(slow).toBeGreaterThan(0);
  });

  it('gains a little with every floor, up to the most it may', () => {
    const s = createGame(level({ speed: 3, gain: 0.5, speedMax: 4 }));
    expect(s.mover.speed).toBe(3);
    place(s, FIELD.mid);
    expect(s.mover.speed).toBe(3.5);
    place(s, FIELD.mid); place(s, FIELD.mid); place(s, FIELD.mid);
    expect(s.mover.speed).toBe(4);
  });

  it('is told a step ahead, for every motion and in the wind', () => {
    for (const motions of ['s', 'e', 'h', 'v']) {
      const s = createGame(level({ plan: plan('p', motions), speed: 5, wind: { from: 1, every: 1, push: 1 } }));
      for (let i = 0; i < 60 * 8; i++) {
        const told = nextX(s);
        tick(s);
        expect(s.mover.x).toBeCloseTo(told, 9);
      }
    }
    const s = createGame(level());
    place(s, FIELD.mid);
    s.phase = 'settle';
    expect(nextX(s)).toBe(s.mover.x);
  });
});

describe('a drop', () => {
  it('waits out a new plank’s first moments, so a second tap does not throw it away', () => {
    const s = createGame(level());
    drop(s);
    expect(tick(s)).toHaveLength(0);
    expect(s.phase).toBe('moving');
    expect(s.input.drop).toBe(false);
    for (let i = 0; i < TIMING.grace; i++) tick(s);
    drop(s);
    expect(tick(s)).toEqual([{ type: 'drop' }]);
    expect(s.phase).toBe('falling');
  });

  it('falls from where it is seen, lands after a moment and the next plank comes', () => {
    const s = createGame(level());
    s.mover.x = s.mover.px = 4.5;
    s.mover.t = 99;
    drop(s);
    tick(s);
    expect(s.mover.x).toBe(4.5);
    for (let i = 1; i < TIMING.fall; i++) { expect(tick(s)).toHaveLength(0); expect(height(s)).toBe(0); }
    const ev = tick(s);
    expect(ev[0]).toMatchObject({ type: 'land', floor: 1, kind: 'plain', perfect: false });
    expect(height(s)).toBe(1);
    expect(s.phase).toBe('settle');
    for (let i = 0; i < TIMING.settle; i++) tick(s);
    expect(s.phase).toBe('moving');
    expect(s.mover.t).toBe(0);
  });

  it('keeps what lies over the plank under it and saws the rest off; the next plank is as wide as what stayed', () => {
    for (const side of [1, -1]) {
      const s = createGame(level());
      const e = landed(place(s, FIELD.mid + side * 1))!;
      expect(e.cut).toBeCloseTo(1);
      expect(e.w).toBeCloseTo(WIDTH - 1);
      expect(e.x).toBeCloseTo(FIELD.mid + side * 0.5);
      expect(e.points).toBe(POINTS.floor);
      expect(top(s).w).toBeCloseTo(WIDTH - 1);
      expect(s.width).toBeCloseTo(WIDTH - 1);
      expect(s.mover.w).toBeCloseTo(WIDTH - 1);
      // the offcut, for the picture: beside the tower, on the side that hung over
      expect(s.cut).toMatchObject({ side, floor: 1 });
      expect(s.cut.w).toBeCloseTo(1);
      expect(s.cut.x).toBeCloseTo(FIELD.mid + side * (WIDTH / 2 + 0.5));
      expect(s.score).toBe(10);
      expect(s.streak).toBe(0);
    }
  });

  it('is perfect within a kind tolerance: it sits on the middle, nothing is cut, and each one in a row is worth more', () => {
    const s = createGame(level({ start: 3 }));
    const tol = s.cfg.perfect;
    const first = landed(place(s, FIELD.mid + tol * 0.9))!;
    expect(first).toMatchObject({ perfect: true, cut: 0, streak: 1, grew: false });
    expect(first.x).toBe(FIELD.mid);
    expect(first.w).toBe(3);
    expect(first.points).toBe(POINTS.floor + POINTS.perfect);
    expect(landed(place(s, FIELD.mid - tol * 0.5))!.points).toBe(POINTS.floor + POINTS.perfect * 2);
    // the third in a row grows the plank back a little, and so does each one after it, up to the foundation's width
    const third = landed(place(s, FIELD.mid))!;
    expect(third.grew).toBe(true);
    expect(third.w).toBeCloseTo(3 + GROW);
    expect(s.mover.w).toBeCloseTo(3 + GROW);
    for (let i = 0; i < 12; i++) place(s, FIELD.mid);
    expect(s.width).toBe(WIDTH);
    expect(multiplier(s)).toBe(MAX_MULT);
    expect(landed(place(s, FIELD.mid))!).toMatchObject({ grew: false, points: POINTS.floor + POINTS.perfect * MAX_MULT });
    expect(s.perfects).toBe(16);
    // just past the tolerance it is an ordinary drop, and the row is over
    const off = landed(place(s, FIELD.mid + tol + 0.05))!;
    expect(off.perfect).toBe(false);
    expect(off.cut).toBeCloseTo(tol + 0.05);
    expect(s.streak).toBe(0);
    expect(s.maxStreak).toBe(16);
    expect(multiplier(s)).toBe(1);
  });

  it('misses when nothing of it lies over the tower: a slip, and the same floor again', () => {
    const s = createGame(level({ start: 2, plan: plan('lp') }));
    s.floors[0]!.w = 2;
    const kind = s.mover.kind;
    const ev = place(s, FIELD.mid + 2.5);
    expect(ev.find((e) => e.type === 'miss')).toEqual({ type: 'miss', x: FIELD.mid + 2.5, side: 1, left: 2, spare: false });
    expect(height(s)).toBe(0);
    expect(s.slips).toBe(1);
    expect(s.lives).toBe(2);
    expect(s.missed).toMatchObject({ x: FIELD.mid + 2.5, w: 2, side: 1, caught: false });
    expect(s.phase).toBe('moving');
    expect(s.mover.kind).toBe(kind);
    expect(s.mover.w).toBe(2);
    expect(place(s, FIELD.mid - 3).find((e) => e.type === 'miss')).toMatchObject({ side: -1, left: 1 });
  });

  it('ends the run when the slips run out, once the last plank has fallen away', () => {
    const s = createGame(level({ start: 1, lives: 1 }));
    s.mover.x = s.mover.px = 0.5; s.mover.w = 1; s.mover.t = 99;
    drop(s);
    const all: GameEvent[] = [...tick(s)];
    for (let i = 0; i < TIMING.fall; i++) all.push(...tick(s));
    expect(all.some((e) => e.type === 'miss')).toBe(true);
    expect(s.status).toBe('playing');
    for (let i = 0; i < TIMING.miss - 1; i++) expect(tick(s)).toHaveLength(0);
    expect(s.status).toBe('playing');
    expect(tick(s)).toEqual([{ type: 'lost', cause: 'slips' }]);
    expect(s.status).toBe('lost');
    expect(tick(s)).toHaveLength(0);
    expect(outcomeOf(s)).toMatchObject({ won: false, stars: 0, xp: 0, cause: 'slips' });
  });

  it('brings a fresh plank when one comes out too thin: once for nothing, then for a slip', () => {
    const s = createGame(level({ start: 2 }));
    s.floors[0]!.w = 2;
    const first = landed(place(s, FIELD.mid + 2 - MIN_W * 0.5))!;
    expect(first).toMatchObject({ fresh: true, slip: false, kind: 'fresh', perfect: false });
    expect(first.w).toBe(FRESH_W);
    expect(first.x).toBe(FIELD.mid);
    expect(top(s).anchor).toBe(true);
    expect(s.rescued).toBe(true);
    expect(s.slips).toBe(0);
    expect(s.mover.w).toBe(FRESH_W);
    const second = landed(place(s, FIELD.mid + FRESH_W - 0.1))!;
    expect(second).toMatchObject({ fresh: true, slip: true, left: 2 });
    expect(s.slips).toBe(1);
    expect(height(s)).toBe(2);
    // the last slip spent on a fresh plank ends the run after the landing
    s.lives = 1;
    place(s, FIELD.mid + FRESH_W - 0.1);
    expect(s.status).toBe('lost');
  });
});

describe('the kinds of plank', () => {
  it('a bonus plank is short and carries a star, won on or near the middle', () => {
    const s = createGame(level({ plan: plan('b') }));
    expect(s.mover.kind).toBe('bonus');
    expect(s.mover.w).toBeCloseTo(WIDTH * BONUS_W);
    // near the middle: the star, and the floor is what a whole plank would have left
    const near = landed(place(s, FIELD.mid + s.cfg.near - 0.05))!;
    expect(near).toMatchObject({ star: true, perfect: false });
    expect(near.points).toBe(POINTS.floor + POINTS.star);
    expect(near.w).toBeCloseTo(WIDTH - s.cfg.near + 0.05);
    expect(s.stars).toBe(1);
    expect(top(s).star).toBe(true);
    // right on the middle: the star and a perfect drop
    const on = landed(place(s, top(s).x))!;
    expect(on).toMatchObject({ star: true, perfect: true, cut: 0 });
    expect(on.points).toBe(POINTS.floor + POINTS.perfect + POINTS.star);
    // far from it: no star, and the tower is as narrow as the short plank
    const before = s.width;
    const far = landed(place(s, top(s).x + s.cfg.near + 0.1))!;
    expect(far.star).toBe(false);
    expect(far.w).toBeLessThanOrEqual(before * BONUS_W + 1e-9);
    expect(s.stars).toBe(2);
  });

  it('a gift opens into a platform as wide as the foundation, braced, inside the field', () => {
    const s = createGame(level({ plan: plan('pg'), start: 2 }));
    place(s, FIELD.mid + 2.2);
    expect(s.width).toBeCloseTo(1.6);
    expect(s.mover.kind).toBe('gift');
    expect(s.mover.w).toBe(WIDTH);
    const e = landed(place(s, FIELD.mid + 3))!;
    expect(e).toMatchObject({ kind: 'gift', cut: 0, fresh: false });
    expect(e.w).toBe(WIDTH);
    expect(top(s).anchor).toBe(true);
    expect(e.x - WIDTH / 2).toBeGreaterThan(0);
    expect(e.x + WIDTH / 2).toBeLessThan(FIELD.w);
    expect(s.mover.w).toBe(WIDTH);
    // a gift at the field's very edge stays inside it
    s.floors[s.floors.length - 1]!.x = 8.5;
    s.floors[s.floors.length - 1]!.w = 1;
    place(s, 8.5);
    const g = landed(place(s, 8.5))!;
    expect(g.kind).toBe('gift');
    expect(g.x + WIDTH / 2).toBeLessThan(FIELD.w);
  });

  it('a log is never sawn: it lands whole, overhang and all, where its middle lies over the plank under it', () => {
    const s = createGame(level({ plan: plan('l'), start: 4, balance: true, logPace: 0.5, speed: 4 }));
    expect(s.mover.speed).toBe(2);
    const e = landed(place(s, FIELD.mid + 1))!;
    expect(e).toMatchObject({ kind: 'log', cut: 0, perfect: false });
    expect(e.w).toBe(4);
    expect(e.x).toBe(FIELD.mid + 1);
    expect(s.width).toBe(4);
    // on the middle it is perfect
    expect(landed(place(s, top(s).x + 0.1))!).toMatchObject({ perfect: true, x: FIELD.mid + 1 });
    // with its middle past the edge it rolls off
    const ev = place(s, top(s).x - 2.1);
    expect(ev.some((x) => x.type === 'miss')).toBe(true);
    expect(height(s)).toBe(2);
  });
});

describe('the balance', () => {
  const f = (x: number, w: number, anchor = false): Floor => ({ x, w, kind: anchor ? 'base' : 'log', hue: 0, anchor, perfect: false, star: false, at: 0 });

  it('is where the weight above a joint lies over the plank under it, the worst joint counting', () => {
    expect(leanWith([f(5, 4, true)])).toBe(0);
    expect(leanWith([f(5, 4, true), f(5, 4)])).toBe(0);
    expect(leanWith([f(5, 4, true), f(6, 4)])).toBeCloseTo(0.5);
    expect(leanWith([f(5, 4, true), f(4, 4)])).toBeCloseTo(-0.5);
    // two logs each a unit further right: the pair's weight is 1.5 from the foundation's middle
    expect(leanWith([f(5, 4, true), f(6, 4), f(7, 4)])).toBeCloseTo(0.75);
    // the joint that leans most is the tower's: here the small plank on top, a unit off a plank of three
    expect(leanWith([f(5, 4, true), f(5, 3), f(6, 1)])).toBeCloseTo(2 / 3);
    expect(leanWith([f(5, 4, true), f(5, 3), f(4, 1)])).toBeCloseTo(-2 / 3);
    // with one more plank laid on top
    expect(leanWith([f(5, 4, true), f(6, 4)], 7, 4)).toBeCloseTo(0.75);
    expect(leanWith([f(5, 4, true)], 6, 4)).toBeCloseTo(0.5);
    // a braced platform carries what stands on it, whatever is under it
    expect(leanWith([f(5, 4, true), f(7.5, 4), f(7.5, 4, true), f(7.5, 4)])).toBe(0);
  });

  it('shows on the level and is told in words as the tower starts and stops leaning', () => {
    const s = createGame(level({ plan: plan('l'), start: 4, balance: true }));
    const ev = place(s, FIELD.mid + 1.1);
    expect(s.lean).toBeCloseTo(1.1 / (WIDTH / 2));
    expect(s.joint).toBe(1);
    expect(s.tilt).toBe(1);
    expect(ev).toContainEqual({ type: 'tilt', tilt: 1 });
    // a log a little to the other side brings the weight back
    const back = place(s, FIELD.mid + 0.5);
    expect(Math.abs(s.lean)).toBeLessThan(0.35);
    expect(back).toContainEqual({ type: 'tilt', tilt: 0 });
    place(s, top(s).x - 1.9);
    expect(s.tilt).toBe(-1);
  });

  it('lets the top slide off when the weight goes past an edge: a slip, softly, and the floors under it stand', () => {
    const s = createGame(level({ plan: plan('pll'), start: 4, balance: true }));
    place(s, FIELD.mid);
    place(s, FIELD.mid + 1.6);
    expect(height(s)).toBe(2);
    expect(s.lean).toBeCloseTo(0.8);
    const ev: GameEvent[] = [];
    s.mover.x = s.mover.px = FIELD.mid + 3.2; s.mover.t = 99;
    drop(s);
    for (let i = 0; i <= TIMING.fall; i++) ev.push(...tick(s));
    expect(ev.some((e) => e.type === 'land')).toBe(true);
    expect(ev).toContainEqual({ type: 'topple', count: 2, dir: 1, left: 2, spare: false });
    expect(s.phase).toBe('topple');
    expect(height(s)).toBe(1);
    expect(s.fallen.map((x) => x.kind)).toEqual(['log', 'log']);
    expect(s.fallenDir).toBe(1);
    expect(s.slips).toBe(1);
    expect(s.streak).toBe(0);
    expect(s.lean).toBe(0);
    expect(s.width).toBe(4);
    for (let i = 0; i < TIMING.topple; i++) tick(s);
    expect(s.phase).toBe('moving');
    // the floor to build is the second again, and its plank is the plan's second
    expect(s.mover.kind).toBe('log');
    expect(s.best).toBe(3);
  });

  it('ends the run when the slide takes the last slip, after the planks have gone', () => {
    const s = createGame(level({ plan: plan('l'), start: 4, balance: true, lives: 1 }));
    place(s, FIELD.mid + 1.9);
    const ev = place(s, FIELD.mid + 3.8);
    expect(ev.some((e) => e.type === 'topple')).toBe(true);
    expect(ev[ev.length - 1]).toEqual({ type: 'lost', cause: 'lean' });
    expect(s.status).toBe('lost');
  });

  it('is won when the last floor asked for takes the last try', () => {
    // a second plank too thin costs a try, but its floor is built: the tower stands as high as was asked
    const s = createGame(level({ start: 2, lives: 1, goal: { kind: 'floors', n: 1 } }));
    s.rescued = true;
    const ev = place(s, FIELD.mid + s.floors[0]!.w / 2 + 0.8);
    expect(ev.find((e) => e.type === 'land')).toMatchObject({ fresh: true, slip: true, left: 0 });
    expect(height(s)).toBe(1);
    expect(s.status).toBe('won');
  });

  it('is not asked where the level has not taught it', () => {
    const s = createGame(level({ plan: plan('l'), start: 4, balance: false }));
    place(s, FIELD.mid + 1.9);
    const ev = place(s, FIELD.mid + 3.8);
    expect(ev.some((e) => e.type === 'topple' || e.type === 'tilt')).toBe(false);
    expect(height(s)).toBe(2);
    expect(s.lean).toBe(0);
  });

  it('the bot puts a log on the middle of a steady tower, and a little to the other side of a leaning one', () => {
    const s = createGame(level({ plan: plan('l'), start: 4, balance: true }));
    expect(botTarget(s)).toBe(FIELD.mid);
    place(s, FIELD.mid + 1.8);
    expect(s.lean).toBeGreaterThan(0.6);
    const to = botTarget(s);
    expect(to).toBeLessThan(top(s).x);
    expect(Math.abs(leanWith(s.floors, to, 4))).toBeLessThan(Math.abs(leanWith(s.floors, top(s).x, 4)));
    while (s.phase === 'moving') { botMove(s); tick(s); }
    settle(s);
    expect(height(s)).toBe(2);
    expect(Math.abs(s.lean)).toBeLessThan(0.6);
    // a plank is sawn to fit, so its mark is always the middle
    const p = createGame(level({ balance: true }));
    expect(botTarget(p)).toBe(FIELD.mid);
  });
});

describe('the wind', () => {
  it('warns, then pushes the plank for a while, then lets go; from the floor the level says', () => {
    const s = createGame(level({ wind: { from: 2, every: 2, push: 1 }, speed: 0.0001 }));
    for (let i = 0; i < 60 * 6; i++) expect(tick(s).some((e) => e.type === 'gust')).toBe(false);
    place(s, FIELD.mid);
    const at = s.mover.x;
    const seen: GameEvent[] = [];
    let far = 0;
    for (let i = 0; i < 60 * 12 && seen.length < 2; i++) {
      for (const e of tick(s)) if (e.type === 'gust') seen.push(e);
      far = Math.max(far, Math.abs(s.mover.x - at));
    }
    const [warn, blow] = seen as Array<Extract<GameEvent, { type: 'gust' }>>;
    expect(warn!.blowing).toBe(false);
    expect(blow!).toEqual({ type: 'gust', dir: warn!.dir, blowing: true });
    expect(far).toBeLessThan(0.08);
    for (let i = 0; i < WIND.blow; i++) { tick(s); far = Math.max(far, (s.mover.x - at) * warn!.dir); }
    expect(far).toBeGreaterThan(0.9);
    expect(far).toBeLessThanOrEqual(1.01);
    expect(s.wind.blow).toBe(0);
    for (let i = 0; i < 100; i++) tick(s);
    expect(Math.abs(s.mover.x - at)).toBeLessThan(0.05);
  });
});

describe('the goals', () => {
  it('floors: the tower is done a moment after its last plank lands', () => {
    const s = createGame(level({ goal: { kind: 'floors', n: 2 } }));
    expect(goalProgress(s)).toEqual({ value: 0, max: 2 });
    place(s, FIELD.mid);
    expect(s.status).toBe('playing');
    const ev = place(s, FIELD.mid + 1);
    expect(ev[ev.length - 1]).toEqual({ type: 'won' });
    expect(s.status).toBe('won');
    expect(goalProgress(s)).toEqual({ value: 2, max: 2 });
  });

  it('perfect drops, stars and a score each end the tower when they are reached', () => {
    const p = createGame(level({ goal: { kind: 'perfects', n: 2 } }));
    place(p, FIELD.mid + 1);
    place(p, top(p).x);
    expect(goalProgress(p)).toEqual({ value: 1, max: 2 });
    place(p, top(p).x);
    expect(p.status).toBe('won');
    const st = createGame(level({ goal: { kind: 'stars', n: 1 }, plan: plan('pb') }));
    place(st, FIELD.mid);
    expect(st.status).toBe('playing');
    place(st, FIELD.mid);
    expect(st.status).toBe('won');
    const sc = createGame(level({ goal: { kind: 'score', n: 50 } }));
    place(sc, FIELD.mid);
    expect(goalProgress(sc)).toEqual({ value: 20, max: 50 });
    place(sc, FIELD.mid);
    expect(sc.status).toBe('won');
    expect(goalProgress(sc)).toEqual({ value: 50, max: 50 });
  });

  it('gives three stars, each on its own: finishing, the skill the level names, and few slips', () => {
    const s = createGame(level({ goal: { kind: 'floors', n: 3 }, par: { kind: 'score', n: 60, slips: 0 }, start: 1.5 }));
    s.floors[0]!.w = 1.5;
    place(s, FIELD.mid);
    place(s, FIELD.mid + 2);
    expect(s.slips).toBe(1);
    expect(adventureStars(s)).toBe(0);
    place(s, FIELD.mid);
    place(s, FIELD.mid + 0.5);
    expect(s.status).toBe('won');
    expect(s.score).toBe(20 + 20 + 10);
    expect([skilled(s), fewSlips(s)]).toEqual([false, false]);
    expect(adventureStars(s)).toBe(1);
    s.score = 60;
    expect(adventureStars(s)).toBe(2);
    s.cfg = { ...s.cfg, par: { kind: 'streak', n: 3, slips: 1 } };
    expect([skilled(s), fewSlips(s)]).toEqual([false, true]);
    s.maxStreak = 3;
    expect(adventureStars(s)).toBe(3);
    expect(xpFor(s, 3)).toBe(25);
    expect(outcomeOf(s)).toMatchObject({ mode: 'adventure', won: true, stars: 3, score: 60, xp: 25, foodEaten: 3, maxLength: 0, maxCombo: 3 });
    expect(outcomeOf(s).cause).toBeUndefined();
  });
});

describe('endless', () => {
  it('marks every fifth floor and makes a landing of every tenth, once each', () => {
    const s = createGame(configForEndless('classic', 3));
    expect(goalProgress(s)).toBeNull();
    const all: GameEvent[] = [];
    for (let n = 1; n <= 2 * LANDING_EVERY; n++) {
      if (n % LANDING_EVERY === 0) expect(s.mover.kind).toBe('gift');
      all.push(...place(s, top(s).x));
    }
    expect(all.filter((e) => e.type === 'marker').map((e) => (e as { floor: number }).floor)).toEqual([5, 10, 15, 20]);
    expect(all.filter((e) => e.type === 'milestone')).toEqual([{ type: 'milestone', floor: 10, bonus: POINTS.landing }, { type: 'milestone', floor: 20, bonus: POINTS.landing }]);
    expect(s.floors[10]!).toMatchObject({ kind: 'gift', anchor: true, w: s.cfg.width });
    expect(s.status).toBe('playing');
  });

  it('counts its stars by the score, its XP too, and a new best as a win', () => {
    const s = createGame(configForEndless('calm', 1));
    const at = ENDLESS.calm.starsAt!;
    expect(endlessStars(s)).toBe(0);
    s.score = at[0];
    expect(endlessStars(s)).toBe(1);
    s.score = at[2] + 5;
    expect(endlessStars(s)).toBe(3);
    expect(xpFor(s, 3)).toBe(50);
    s.score = 120;
    expect(xpFor(s, 0)).toBe(12);
    expect(outcomeOf(s, 100)).toMatchObject({ mode: 'endless', won: true, newBest: true, difficulty: 'calm', levelId: 'endless-calm' });
    expect(outcomeOf(s, 500)).toMatchObject({ won: false, newBest: false });
    expect(s.lives).toBe(5);
    expect(createGame(configForEndless('turbo', 1)).lives).toBe(3);
  });

  it('starts with the boosts from the shop: gentle planks, one more try, double points, a rope', () => {
    expect(BOOSTS).toEqual(['slow', 'chance', 'double', 'shield']);
    const plain = createGame(configForEndless('classic', 9));
    const s = createGame(configForEndless('classic', 9));
    s.floors[0]!.w = 2; s.width = 2; s.mover.w = 2;
    applyBoosts(s, BOOSTS);
    expect(s.mover.speed).toBeCloseTo(plain.mover.speed * BOOST.slow);
    expect([s.spare, s.shield, s.slowLeft, s.doubleLeft]).toEqual([1, 1, BOOST.slowFloors, BOOST.doubleFloors]);
    // the rope catches the first plank that would miss: the same floor again, and no slip
    const caught = place(s, FIELD.mid + 3);
    expect(caught).toContainEqual({ type: 'caught', x: FIELD.mid + 3 });
    expect([s.shield, s.slips, s.lives, height(s)]).toEqual([0, 0, 3, 0]);
    expect(s.missed.caught).toBe(true);
    // the next miss is a slip, taken by the spare
    expect(place(s, FIELD.mid + 3)).toContainEqual({ type: 'miss', x: FIELD.mid + 3, side: 1, left: 3, spare: true });
    expect([s.spare, s.slips, s.lives]).toEqual([0, 1, 3]);
    expect(s.powerUpsUsed).toBe(2);
    // double points while they last, slower planks while they last
    expect(landed(place(s, FIELD.mid))!.points).toBe((POINTS.floor + POINTS.perfect) * 2);
    expect([s.slowLeft, s.doubleLeft]).toEqual([BOOST.slowFloors - 1, BOOST.doubleFloors - 1]);
    s.slowLeft = 1; s.doubleLeft = 1;
    place(s, FIELD.mid);
    expect([s.slowLeft, s.doubleLeft]).toEqual([0, 0]);
    expect(landed(place(s, FIELD.mid))!.points).toBe(POINTS.floor + POINTS.perfect * 3);
    expect(s.mover.speed).toBeGreaterThan(plain.mover.speed);
  });
});

describe('two towers at once', () => {
  /** The planks of the floors as they come, and the ways the gusts go; `used`: how much of its own chance the run has used up. */
  const planks = (shared: boolean, used: number) => {
    const s = createGame({ ...configForEndless('turbo', 4711), shared });
    const by: string[] = [];
    const gusts: number[] = [];
    while (s.floors.length < 45) {
      s.rng ^= used;
      s.spare = 2;
      by[s.floors.length] = `${s.spec.kind} ${s.spec.motion}`;
      botMove(s);
      for (const e of tick(s)) if (e.type === 'gust' && !e.blowing) gusts.push(e.dir);
    }
    return { by, gusts };
  };
  it('bring the same plank for the same floor, and the gusts the same way, whatever either has done', () => {
    const [a, b] = [planks(true, 0), planks(true, 12345)];
    expect(new Set(a.by).size).toBeGreaterThan(6);
    expect(b.by).toEqual(a.by);
    expect(a.gusts.length).toBeGreaterThan(2);
    expect(b.gusts.slice(0, 3)).toEqual(a.gusts.slice(0, 3));
  });
  it('and one child alone has a tower of their own chance', () => {
    expect(planks(false, 12345).by).not.toEqual(planks(false, 0).by);
  });
});
