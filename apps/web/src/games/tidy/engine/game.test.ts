import { describe, expect, it, vi } from 'vitest';
import { BOT_PACE, botMove } from './bot';
import { cleanScore, configFromLevel, levelThings, parScore } from './config';
import { LIKE, SPACING, dealRound, roundThings, ruleOf } from './deal';
import {
  HINT_AFTER, MAX_MULT, POINTS, STEP_MS, SWAP_AT, TURN_STEPS,
  accepts, act, canLift, createGame, cursorThing, dropInto, heldThing, hintBin, hover, inReach, lift, matches, moveCursor, multiplier, pickBin, pointed,
  putDown, rightBin, setCols, thingById, tick,
} from './game';
import { LEVELS, levelById } from './levels';
import { XP, adventureStars, enoughScore, fewMisses, goalProgress, outcomeOf, xpFor } from './scoring';
import type { GameConfig, GameEvent, GameState, RoundDef, Thing } from './types';

// the last tests play all 64 levels several times over: more than vitest's five seconds on a busy machine
vi.setConfig({ testTimeout: 120_000 });

const cfg = (rounds: RoundDef[], seed = 7, par = { score: 0, misses: 0 }): GameConfig =>
  ({ mode: 'adventure', levelId: 'test', seed, rounds, total: roundThings(rounds).reduce((a, b) => a + b, 0), par });
const game = (rounds: RoundDef[], seed = 7): GameState => createGame(cfg(rounds, seed));
const toy = (part: Partial<Thing> = {}): Thing => ({ id: 99, hue: 0, size: 1, shape: 0, food: -1, golden: false, slot: 0, x: 0, px: 0, laps: 0, wrongs: 0, ...part });
/** A step's events, copied (the engine reuses its list). */
const step = (s: GameState): GameEvent[] => [...tick(s)];
const types = (events: readonly GameEvent[]): string[] => events.map((e) => e.type);
const steps = (s: GameState, n: number): GameEvent[] => { const all: GameEvent[] = []; for (let i = 0; i < n; i++) all.push(...tick(s)); return all; };
/** A container that does not take a thing. */
const wrongBin = (s: GameState, t: Thing): number => s.bins.findIndex((b) => !accepts(s, t, b));
/** Puts every thing of the round where it belongs. */
function sortAll(s: GameState): void {
  while (s.things.length && s.phase === 'play') {
    const t = s.things.find((x) => inReach(s, x));
    if (!t) { tick(s); continue; }
    lift(s, t.id);
    dropInto(s, rightBin(s, t));
  }
}

const TWO: RoundDef = { by: ['hue'], bins: 2, things: 6 };

describe('the signs', () => {
  it('a thing fits a sign when it has all the sign shows', () => {
    const t = toy({ hue: 2, shape: 3, size: 0 });
    expect(matches(t, ruleOf())).toBe(true);
    expect(matches(t, ruleOf({ hue: 2 }))).toBe(true);
    expect(matches(t, ruleOf({ hue: 1 }))).toBe(false);
    expect(matches(t, ruleOf({ hue: 2, shape: 3 }))).toBe(true);
    expect(matches(t, ruleOf({ hue: 2, shape: 1 }))).toBe(false);
    expect(matches(t, ruleOf({ size: 0 }))).toBe(true);
    expect(matches(t, ruleOf({ food: 1 }))).toBe(false);
    expect(matches(toy({ hue: -1, shape: -1, food: 1 }), ruleOf({ food: 1 }))).toBe(true);
  });

  it('a counting sign takes as many as it has dots; the “not ours” basket takes what fits nowhere', () => {
    const s = game([TWO]);
    const red = toy({ hue: 0 });
    const blue = toy({ hue: 1 });
    const green = toy({ hue: 3 });
    s.bins = [{ rule: ruleOf({ hue: 0, count: 1 }), pile: [] }, { rule: ruleOf({ hue: 1 }), pile: [] }, { rule: ruleOf({ other: true }), pile: [] }];
    expect(accepts(s, red, s.bins[0]!)).toBe(true);
    expect(accepts(s, blue, s.bins[0]!)).toBe(false);
    expect(accepts(s, green, s.bins[2]!)).toBe(true);
    expect(accepts(s, red, s.bins[2]!)).toBe(false);
    expect([rightBin(s, red), rightBin(s, blue), rightBin(s, green)]).toEqual([0, 1, 2]);
    s.bins[0]!.pile.push(toy({ hue: 0 }));
    // full: it takes no more, and nothing else does either (the basket is for what no sign shows)
    expect(accepts(s, red, s.bins[0]!)).toBe(false);
    expect(rightBin(s, red)).toBe(-1);
  });
});

describe('a round on the table', () => {
  it('begins with the containers and the things the level asks for, all in reach', () => {
    const s = game([TWO]);
    expect(s.status).toBe('playing');
    expect(s.phase).toBe('play');
    expect(s.bins).toHaveLength(2);
    expect(s.things).toHaveLength(6);
    expect(s.slots).toBe(6);
    expect(s.shelf).toBe(0);
    expect(s.things.map((t) => t.slot)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(s.things.every((t) => inReach(s, t) && canLift(s, t.id))).toBe(true);
    expect(s.things.every((t) => rightBin(s, t) >= 0)).toBe(true);
    expect(goalProgress(s)).toEqual({ value: 0, max: 6 });
    expect(step(s)).toEqual([]);
    expect(s.step).toBe(1);
    expect(s.timeMs).toBeCloseTo(STEP_MS);
  });

  it('a thing is lifted, held over a container and put back, and none of it is a miss', () => {
    const s = game([TWO]);
    const [a, b] = s.things as [Thing, Thing];
    hover(s, 1);
    expect(s.over).toBe(-1);
    expect(lift(s, a.id)).toBe(true);
    expect(heldThing(s)).toBe(a);
    expect(lift(s, a.id)).toBe(true);
    expect(step(s)).toEqual([{ type: 'lift', id: a.id }]);
    hover(s, 1);
    expect(s.over).toBe(1);
    hover(s, 7);
    expect(s.over).toBe(-1);
    // another thing lifted: the first goes back
    expect(lift(s, b.id)).toBe(true);
    expect(step(s)).toEqual([{ type: 'down', id: a.id }, { type: 'lift', id: b.id }]);
    putDown(s);
    putDown(s);
    expect(step(s)).toEqual([{ type: 'down', id: b.id }]);
    expect(s.held).toBe(-1);
    expect(lift(s, 12345)).toBe(false);
    expect(dropInto(s, 0)).toBe(false);
    expect(s.misses).toBe(0);
    expect(s.things).toHaveLength(6);
  });

  it('a right drop stays and is worth more the longer the row, up to five times', () => {
    const s = game([{ by: ['hue'], bins: 2, things: 8 }]);
    const got: number[] = [];
    for (let i = 0; i < 7; i++) {
      const t = s.things[0]!;
      const bin = rightBin(s, t);
      lift(s, t.id);
      expect(dropInto(s, bin)).toBe(true);
      expect(s.bins[bin]!.pile.at(-1)).toBe(t);
      const e = step(s).find((x) => x.type === 'sorted');
      expect(e).toMatchObject({ id: t.id, bin, streak: i + 1, golden: false, full: false });
      got.push(e && e.type === 'sorted' ? e.points : -1);
    }
    expect(got).toEqual([10, 20, 30, 40, 50, 50, 50]);
    expect(multiplier(s)).toBe(MAX_MULT);
    expect(s.score).toBe(250);
    expect(s.sorted).toBe(7);
    expect(s.maxStreak).toBe(7);
    expect(s.things).toHaveLength(1);
    expect(goalProgress(s)).toEqual({ value: 7, max: 8 });
  });

  it('a wrong drop goes back: a miss and the row begins again, never worse; after two the right container glows', () => {
    const s = game([TWO]);
    const first = s.things[0]!;
    lift(s, first.id);
    dropInto(s, rightBin(s, first));
    const t = s.things[0]!;
    const wrong = wrongBin(s, t);
    expect(hintBin(s)).toBe(-1);
    lift(s, t.id);
    expect(dropInto(s, wrong)).toBe(false);
    expect(step(s).at(-1)).toEqual({ type: 'wrong', id: t.id, bin: wrong, full: false, hint: false });
    expect(s.things).toContain(t);
    expect(s.held).toBe(-1);
    expect([s.misses, s.roundMisses, s.streak, s.score, s.maxStreak]).toEqual([1, 1, 0, 10, 1]);
    lift(s, t.id);
    expect(hintBin(s)).toBe(-1);
    dropInto(s, wrong);
    expect(step(s).at(-1)).toMatchObject({ type: 'wrong', hint: true });
    expect(t.wrongs).toBe(HINT_AFTER);
    // it glows as the game says „look where”, with the thing back in its place, and goes on while it is in hand
    expect(hintBin(s)).toBe(rightBin(s, t));
    const other = s.things.find((o) => o !== t)!;
    lift(s, other.id);
    expect(hintBin(s)).toBe(-1);
    lift(s, t.id);
    expect(hintBin(s)).toBe(rightBin(s, t));
    expect(dropInto(s, rightBin(s, t))).toBe(true);
    // the row began again: this one is worth 10
    expect(s.score).toBe(20);
    expect(s.misses).toBe(2);
    expect(hintBin(s)).toBe(-1);
  });

  it('a golden thing is worth three times as much', () => {
    const s = game([{ by: ['food'], bins: 2, things: 6, golden: 2 }]);
    expect(s.things.filter((t) => t.golden)).toHaveLength(2);
    const t = s.things.find((x) => x.golden)!;
    lift(s, t.id);
    dropInto(s, rightBin(s, t));
    expect(step(s).at(-1)).toMatchObject({ type: 'sorted', points: POINTS.golden, golden: true });
    const u = s.things.find((x) => x.golden)!;
    lift(s, u.id);
    dropInto(s, rightBin(s, u));
    expect(s.score).toBe(POINTS.golden * 3);
    expect(s.golden).toBe(2);
  });

  it('a counting container fills up dot by dot and takes no more', () => {
    const s = game([{ by: [], bins: 2, things: 5, count: true }]);
    expect(s.bins.map((b) => b.rule.count).sort()).toEqual([2, 3]);
    const small = s.bins.findIndex((b) => b.rule.count === 2);
    const full: boolean[] = [];
    for (let i = 0; i < 2; i++) {
      lift(s, s.things[0]!.id);
      expect(dropInto(s, small)).toBe(true);
      const e = step(s).at(-1)!;
      full.push(e.type === 'sorted' && e.full);
    }
    expect(full).toEqual([false, true]);
    const t = s.things[0]!;
    lift(s, t.id);
    expect(dropInto(s, small)).toBe(false);
    expect(step(s).at(-1)).toEqual({ type: 'wrong', id: t.id, bin: small, full: true, hint: false });
    expect(rightBin(s, t)).toBe(1 - small);
  });

  it('a container that shares out takes one of each kind and says so; any order of filling them works out', () => {
    for (const by of ['hue', 'shape', 'food'] as const) {
      const s = game([{ by: [], each: by, bins: 3, things: 9 }]);
      expect(new Set(s.things.map((t) => t[by])).size).toBe(3);
      for (const b of s.bins) expect(b.rule).toMatchObject({ count: 3, each: { by, values: [...new Set(s.things.map((t) => t[by]))].sort() } });
      const [first] = s.things;
      const twin = s.things.find((t) => t !== first && t[by] === first![by])!;
      lift(s, first!.id); expect(dropInto(s, 1)).toBe(true); step(s);
      lift(s, twin.id); expect(dropInto(s, 1)).toBe(false);
      expect(step(s).at(-1)).toEqual({ type: 'wrong', id: twin.id, bin: 1, full: false, twice: true, hint: false });
      expect(rightBin(s, twin)).toBe(0);
      sortAll(s);
      expect(s.bins.map((b) => b.pile.length)).toEqual([3, 3, 3]);
    }
  });

  it('a recipe asks for the numbers the level names; signs that only count stand as steps', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const s = game([{ by: ['food'], bins: 3, things: 9, counts: [4, 3, 2] }], seed);
      expect(s.bins.map((b) => b.rule.count).sort()).toEqual([2, 3, 4]);
      for (const b of s.bins) expect(s.things.filter((t) => matches(t, b.rule))).toHaveLength(b.rule.count);
      expect(game([{ by: [], bins: 4, things: 10, counts: [1, 2, 3, 4] }], seed).bins.map((b) => b.rule.count)).toEqual([1, 2, 3, 4]);
    }
  });

  it('things can come alike together, or in turn like beads; and share what the level names', () => {
    const hues = (march: 'blocks' | 'turns', seed: number) => game([{ by: ['hue'], bins: 3, things: 9, march, as: { shape: 0 } }], seed).things.map((t) => { expect(t.shape).toBe(0); return t.hue; });
    for (let seed = 1; seed <= 10; seed++) {
      const [a, b, c] = [0, 3, 6].map((i) => hues('blocks', seed)[i]!);
      expect(new Set([a, b, c]).size).toBe(3);
      expect(hues('blocks', seed)).toEqual([a, a, a, b, b, b, c, c, c]);
      expect(hues('turns', seed)).toEqual([a, b, c, a, b, c, a, b, c]);
    }
  });

  it('signs that count the same thing twice share it out, and every thing still has a home', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const s = game([{ by: ['hue'], bins: 3, things: 9, count: true }], seed);
      expect(s.bins.reduce((n, b) => n + b.rule.count, 0)).toBe(9);
      const hues = s.bins.map((b) => b.rule.hue);
      expect(new Set(hues).size).toBe(2);
      sortAll(s);
      expect(s.things).toHaveLength(0);
      expect(s.misses).toBe(0);
      expect(s.bins.every((b) => b.pile.length === b.rule.count)).toBe(true);
    }
  });

  it('the odd ones out go to the “not ours” basket, which stands last', () => {
    for (const near of [false, true]) {
      const s = game([{ by: ['shape'], bins: 3, things: 8, other: 2, near }]);
      expect(s.bins.map((b) => b.rule.other)).toEqual([false, false, true]);
      const odd = s.things.filter((t) => rightBin(s, t) === 2);
      expect(odd).toHaveLength(2);
      // a stranger is a food among the toys; a near miss is a toy of a shape no sign shows
      expect(odd.every((t) => (near ? t.food < 0 && t.shape >= 0 : t.food >= 0))).toBe(true);
      const fits = s.things.find((t) => rightBin(s, t) !== 2)!;
      lift(s, fits.id);
      expect(dropInto(s, 2)).toBe(false);
      expect(step(s).at(-1)).toMatchObject({ type: 'wrong', bin: 2, full: false });
      lift(s, odd[0]!.id);
      expect(dropInto(s, 0)).toBe(false);
      lift(s, odd[0]!.id);
      expect(dropInto(s, 2)).toBe(true);
    }
  });

  it('a stranger is never a food a sign could be read to ask for: no red apple beside a jar for red things', () => {
    for (const by of ['hue', 'shape'] as const) for (const bins of [3, 4]) for (let seed = 1; seed <= 300; seed++) {
      const s = game([{ by: [by], bins, things: 9, other: 3 }], seed);
      const asked = s.bins.filter((b) => !b.rule.other).map((b) => b.rule[by]);
      for (const t of s.things.filter((x) => x.food >= 0)) expect(asked, `${by} ${bins} seed ${seed}: food ${t.food}`).not.toContain(LIKE[by][t.food]);
    }
  });

  it('two things on a sign: both must fit', () => {
    const s = game([{ by: ['hue', 'shape'], bins: 4, things: 8 }]);
    expect(s.bins).toHaveLength(4);
    for (const b of s.bins) expect(b.rule.hue >= 0 && b.rule.shape >= 0).toBe(true);
    for (const t of s.things) expect(s.bins.filter((b) => accepts(s, t, b))).toHaveLength(1);
    const t = s.things[0]!;
    const half = s.bins.findIndex((b) => b.rule.hue === t.hue && b.rule.shape !== t.shape);
    lift(s, t.id);
    expect(dropInto(s, half)).toBe(false);
  });

  it('sizes stand in order, small to large, and the things differ in size', () => {
    for (const seed of [1, 9, 33]) {
      const s = game([{ by: ['size'], bins: 3, things: 6 }], seed);
      expect(s.bins.map((b) => b.rule.size)).toEqual([0, 1, 2]);
      expect(s.sized).toBe(true);
      expect(s.base.shape >= 0 || s.base.food >= 0).toBe(true);
      const two = game([{ by: ['size'], bins: 2, things: 4, of: 'food' }], seed);
      expect(two.bins.map((b) => b.rule.size)).toEqual([0, 2]);
      expect(two.base.food).toBeGreaterThanOrEqual(0);
    }
  });

  it('what else differs among the things is not the rule, and the level may name the values', () => {
    const s = game([{ by: ['food'], bins: 2, things: 6, fixed: [0, 1], vary: { size: 3 } }]);
    expect(s.bins.map((b) => b.rule.food).sort()).toEqual([0, 1]);
    expect(new Set(s.things.map((t) => t.size)).size).toBe(3);
    expect(s.sized).toBe(true);
    const toys = game([{ by: ['hue'], bins: 2, things: 8, vary: { shape: 2 } }]);
    expect(new Set(toys.things.map((t) => t.shape)).size).toBe(2);
    expect(toys.base.shape).toBe(-1);
  });
});

describe('from round to round', () => {
  it('a round without a miss is a clean one; the signs turn over in the pause and new things come', () => {
    const s = game([TWO, { by: ['food'], bins: 3, things: 6 }]);
    const before = s.bins;
    sortAll(s);
    const done = step(s);
    expect(done.at(-1)).toEqual({ type: 'round', round: 0, clean: true, bonus: POINTS.clean, last: false });
    expect(s.phase).toBe('turn');
    expect(s.score).toBe(10 + 20 + 30 + 40 + 50 + 50 + POINTS.clean);
    // nothing can be lifted or dropped in the pause, and the keys do nothing
    expect(lift(s, 1)).toBe(false);
    moveCursor(s, 1, 0);
    act(s);
    pickBin(s, 0);
    botMove(s);
    expect(s.held).toBe(-1);
    expect(s.keys).toBe(false);
    expect(steps(s, TURN_STEPS - SWAP_AT - 1)).toEqual([]);
    expect(s.bins).toBe(before);
    expect(step(s)).toEqual([{ type: 'signs', round: 1, fresh: true }]);
    expect(s.round).toBe(1);
    expect(s.bins).toHaveLength(3);
    expect(s.things).toHaveLength(0);
    expect(s.coming).toHaveLength(6);
    expect(steps(s, SWAP_AT - 1)).toEqual([]);
    expect(step(s)).toEqual([{ type: 'deal', round: 1, shelf: false }]);
    expect(s.phase).toBe('play');
    expect(s.things).toHaveLength(6);
    expect(s.coming).toHaveLength(0);
    // the row carries on into the new round
    const t = s.things[0]!;
    lift(s, t.id);
    dropInto(s, rightBin(s, t));
    expect(step(s).at(-1)).toMatchObject({ type: 'sorted', streak: 7, points: 50 });
  });

  it('a round with a miss has no bonus, and the next begins clean', () => {
    const s = game([TWO, TWO]);
    const t = s.things[0]!;
    lift(s, t.id);
    dropInto(s, wrongBin(s, t));
    sortAll(s);
    expect(step(s).at(-1)).toEqual({ type: 'round', round: 0, clean: false, bonus: 0, last: false });
    steps(s, TURN_STEPS);
    expect(s.phase).toBe('play');
    expect(s.roundMisses).toBe(0);
    expect(s.misses).toBe(1);
    sortAll(s);
    expect(types(step(s)).slice(-3)).toEqual(['sorted', 'round', 'won']);
  });

  it('the same things come back for another rule', () => {
    const s = game([{ by: ['hue'], bins: 2, things: 8, vary: { shape: 2 } }, { by: ['shape'], bins: 2, things: 8, same: true }]);
    expect(roundThings(s.cfg.rounds)).toEqual([8, 8]);
    expect(s.cfg.total).toBe(16);
    const ids = s.things.map((t) => t.id).sort((a, b) => a - b);
    const t = s.things[0]!;
    lift(s, t.id);
    dropInto(s, wrongBin(s, t));
    sortAll(s);
    steps(s, TURN_STEPS + 1);
    expect(s.things.map((x) => x.id).sort((a, b) => a - b)).toEqual(ids);
    expect(s.bins).toHaveLength(2);
    expect(s.bins.every((b) => b.rule.shape >= 0 && b.rule.hue < 0)).toBe(true);
    expect(s.things.every((x) => x.wrongs === 0 && rightBin(s, x) >= 0)).toBe(true);
    expect(s.things.map((x) => x.slot)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });

  it('the last round done is the level done: it is won, with its stars, and nothing moves after', () => {
    const s = createGame(cfg([TWO], 7, { score: 150, misses: 1 }));
    sortAll(s);
    expect(types(step(s)).slice(-3)).toEqual(['sorted', 'round', 'won']);
    expect(s.status).toBe('won');
    expect(s.score).toBe(200 + POINTS.clean);
    expect(step(s)).toEqual([]);
    const at = s.step;
    expect(lift(s, 1)).toBe(false);
    tick(s);
    expect(s.step).toBe(at);
    expect([enoughScore(s), fewMisses(s), adventureStars(s)]).toEqual([true, true, 3]);
    expect(outcomeOf(s)).toEqual({
      mode: 'adventure', levelId: 'test', won: true, stars: 3, score: 250, foodEaten: 6, maxLength: 0, maxCombo: 6,
      durationMs: Math.round(s.timeMs), powerUpsUsed: 0, xp: XP.base + 3 * XP.perStar, kept: [true, true],
    });
  });

  it('the stars: one for finishing, one for the score, one for few misses; a level is never lost', () => {
    const s = createGame(cfg([TWO], 7, { score: 240, misses: 1 }));
    expect(adventureStars(s)).toBe(0);
    expect(xpFor(s, 0)).toBe(0);
    expect(outcomeOf(s).won).toBe(false);
    // a child who tries every container for every thing still finishes
    while (s.status === 'playing') {
      const t = s.things[0];
      if (t) { lift(s, t.id); dropInto(s, wrongBin(s, t)); lift(s, t.id); dropInto(s, rightBin(s, t)); }
      tick(s);
    }
    expect(s.status).toBe('won');
    expect(s.misses).toBe(6);
    expect(s.score).toBe(60);
    expect([enoughScore(s), fewMisses(s), adventureStars(s)]).toEqual([false, false, 1]);
    expect(outcomeOf(s)).toMatchObject({ won: true, stars: 1, xp: XP.base + XP.perStar });
  });
});

describe('the moving shelf', () => {
  const SHELF: RoundDef = { by: ['hue'], bins: 2, things: 4, shelf: 4 };

  it('things ride in one behind another; only those in view can be lifted', () => {
    const s = game([SHELF]);
    expect(s.shelf).toBe(4);
    expect(s.things.every((t) => !inReach(s, t) && !canLift(s, t.id))).toBe(true);
    expect(s.things[0]!.x - s.things[1]!.x).toBeCloseTo(SPACING);
    botMove(s);
    expect(s.held).toBe(-1);
    steps(s, 30);
    const first = s.things[0]!;
    expect(first.x).toBeCloseTo(-0.06 + 30 / 240);
    expect(first.px).toBeCloseTo(first.x - 1 / 240);
    expect(inReach(s, first)).toBe(true);
    expect(inReach(s, s.things[1]!)).toBe(false);
    expect(lift(s, s.things[1]!.id)).toBe(false);
    // in hand it stays where it was taken from while the others ride on
    expect(lift(s, first.id)).toBe(true);
    const x = first.x;
    steps(s, 120);
    expect(first.x).toBe(x);
    expect(s.things[1]!.x).toBeGreaterThan(x);
    expect(dropInto(s, rightBin(s, first))).toBe(true);
  });

  it('a thing not picked comes round again behind the others: a miss for the stars, and the row goes on', () => {
    const s = game([SHELF]);
    steps(s, 30);
    const a = s.things[0]!;
    lift(s, a.id);
    dropInto(s, rightBin(s, a));
    expect(s.streak).toBe(1);
    const b = s.things[0]!;
    const events = steps(s, 330);
    expect(events.filter((e) => e.type === 'lap')).toEqual([{ type: 'lap', id: b.id }]);
    expect(b.laps).toBe(1);
    expect(b.x).toBeLessThan(Math.min(...s.things.filter((t) => t !== b).map((t) => t.x)) - SPACING + 1e-9);
    expect([s.misses, s.roundMisses, s.streak, s.status]).toEqual([1, 1, 1, 'playing']);
    // left alone for minutes, the level is still there to finish
    steps(s, 60 * 60);
    expect(s.status).toBe('playing');
    expect(s.things).toHaveLength(3);
    const misses = s.misses;
    expect(misses).toBeGreaterThan(5);
    sortAll(s);
    expect(types(step(s)).slice(-3)).toEqual(['sorted', 'round', 'won']);
    expect(s.misses).toBe(misses);
    expect(step(s)).toEqual([]);
  });

  it('a new round says whether its things come along the shelf', () => {
    const s = game([TWO, SHELF]);
    sortAll(s);
    const events = steps(s, TURN_STEPS + 1);
    expect(events.at(-1)).toEqual({ type: 'deal', round: 1, shelf: true });
    expect(s.shelf).toBe(4);
  });
});

describe('the keys and the gamepad', () => {
  it('the ring begins on the first thing and moves along the rows and up and down the columns', () => {
    const s = game([{ by: ['hue'], bins: 2, things: 6 }]);
    setCols(s, 3);
    expect(s.keys).toBe(false);
    expect(cursorThing(s)!.slot).toBe(0);
    moveCursor(s, 1, 0);
    expect(s.keys).toBe(true);
    expect(cursorThing(s)!.slot).toBe(0);
    moveCursor(s, 1, 0);
    expect(cursorThing(s)!.slot).toBe(1);
    moveCursor(s, 0, 1);
    expect(cursorThing(s)!.slot).toBe(4);
    moveCursor(s, 0, 1);
    expect(cursorThing(s)!.slot).toBe(4);
    moveCursor(s, 1, 0);
    expect(cursorThing(s)!.slot).toBe(5);
    // past the last it comes round to the first, and back
    moveCursor(s, 1, 0);
    expect(cursorThing(s)!.slot).toBe(0);
    moveCursor(s, -1, 0);
    expect(cursorThing(s)!.slot).toBe(5);
    moveCursor(s, 0, -1);
    expect(cursorThing(s)!.slot).toBe(2);
    setCols(s, 0);
    expect(s.cols).toBe(1);
    pointed(s);
    expect(s.keys).toBe(false);
  });

  it('Space lifts the ringed thing; left and right choose the container; Space lets go', () => {
    const s = game([{ by: ['hue'], bins: 3, things: 6 }]);
    const t = cursorThing(s)!;
    act(s);
    expect(s.held).toBe(t.id);
    expect(s.over).toBe(0);
    moveCursor(s, 0, 1);
    expect(s.over).toBe(0);
    moveCursor(s, 1, 0);
    expect(s.over).toBe(1);
    moveCursor(s, 1, 0);
    moveCursor(s, 1, 0);
    expect(s.over).toBe(0);
    moveCursor(s, -1, 0);
    expect(s.over).toBe(2);
    const right = rightBin(s, t);
    while (s.over !== right) moveCursor(s, 1, 0);
    act(s);
    expect(s.held).toBe(-1);
    expect(s.sorted).toBe(1);
    // the ring goes on to the next thing, and the next one lifted hangs over the container chosen last
    const next = cursorThing(s)!;
    expect(next.slot).toBe(1);
    act(s);
    expect(s.held).toBe(next.id);
    expect(s.over).toBe(right);
    putDown(s);
    expect(s.held).toBe(-1);
    // a thing lifted by a finger and then the arrows: the container chosen last
    lift(s, next.id);
    expect(s.over).toBe(-1);
    moveCursor(s, 1, 0);
    expect(s.over).toBe(right);
    // Space with no container chosen yet drops into the one aimed at
    hover(s, -1);
    act(s);
    expect(s.held).toBe(-1);
    expect(s.sorted + s.misses).toBe(2);
  });

  it('a number key puts the thing in hand, or the ringed one, straight into that container', () => {
    const s = game([{ by: ['hue'], bins: 2, things: 4 }]);
    const t = cursorThing(s)!;
    pickBin(s, rightBin(s, t));
    expect(s.sorted).toBe(1);
    expect(types(step(s))).toEqual(['lift', 'sorted']);
    const u = cursorThing(s)!;
    lift(s, u.id);
    pickBin(s, wrongBin(s, u));
    expect(s.misses).toBe(1);
    pickBin(s, 4);
    pickBin(s, -1);
    expect(s.held).toBe(-1);
    expect(s.things).toHaveLength(3);
  });

  it('on the shelf the ring begins on the thing furthest along and steps to the one behind', () => {
    const s = game([{ by: ['hue'], bins: 2, things: 4, shelf: 4 }]);
    expect(cursorThing(s)).toBeNull();
    act(s);
    pickBin(s, 0);
    expect(s.held).toBe(-1);
    steps(s, 140);
    const seen = s.things.filter((t) => inReach(s, t));
    expect(seen.length).toBeGreaterThanOrEqual(2);
    expect(cursorThing(s)).toBe(seen[0]);
    moveCursor(s, -1, 0);
    expect(cursorThing(s)).toBe(seen[0]);
    moveCursor(s, -1, 0);
    expect(cursorThing(s)).toBe(seen[1]);
    moveCursor(s, 0, 1);
    expect(cursorThing(s)).toBe(seen[0]);
    // the ringed thing rode off: the ring is on the one furthest along that is still in view
    steps(s, 200);
    expect(inReach(s, cursorThing(s)!)).toBe(true);
  });
});

describe('a shelf that runs backwards', () => {
  it('the arrows still go where they look: right is towards where things come in', () => {
    const s = game([{ by: ['hue'], bins: 2, things: 6, shelf: 10, back: true }]);
    expect(s.back).toBe(true);
    steps(s, 60 * 7);
    const near = s.things.filter((t) => inReach(s, t)).sort((a, b) => b.x - a.x);
    expect(near.length).toBeGreaterThan(1);
    s.cursor = near[0]!.id;
    moveCursor(s, 1, 0);
    expect(s.cursor).toBe(near[1]!.id);
    moveCursor(s, -1, 0);
    expect(s.cursor).toBe(near[0]!.id);
  });
});

describe('a level’s run', () => {
  it('is the level’s rounds, its things counted and the stars’ bars worked out from them', () => {
    const def = levelById('u1-1')!;
    const c = configFromLevel(def);
    expect(c).toMatchObject({ mode: 'adventure', levelId: 'u1-1', rounds: def.rounds, total: levelThings(def) });
    expect(c.par).toEqual({ score: parScore(def), misses: def.misses });
    expect(configFromLevel(def).seed).toBe(c.seed);
    expect(configFromLevel(def, 5).seed).toBe(5);
    // six things in one round: 10 + 20 + 30 + 40 + 50 + 50 and the clean round
    const six = { ...def, rounds: [TWO] };
    expect(cleanScore(six)).toBe(250);
    expect(parScore(six)).toBe(150);
    for (const l of LEVELS) {
      expect(parScore(l) % 10).toBe(0);
      expect(parScore(l)).toBeLessThan(cleanScore(l));
    }
  });

  it('a new seed deals other colours, shapes and places for the same lesson', () => {
    const def = levelById('u1-2')!;
    const look = (seed: number): string => {
      const s = createGame(configFromLevel(def, seed));
      return JSON.stringify([s.bins.map((b) => b.rule), s.things.map((t) => [t.hue, t.shape, t.food, t.size])]);
    };
    expect(look(3)).toBe(look(3));
    expect(new Set([1, 2, 3, 4, 5, 6].map(look)).size).toBeGreaterThan(3);
    const s = createGame(configFromLevel(def, 3));
    const fresh = dealRound(s, def.rounds[0]!);
    expect(fresh).toHaveLength(def.rounds[0]!.things);
  });

  it('the bot moves a quarter of a second apart, through the same hands a child has', () => {
    const s = game([TWO]);
    botMove(s);
    expect(s.held).toBe(s.things[0]!.id);
    botMove(s);
    expect(s.over).toBe(rightBin(s, s.things[0]!));
    s.step = 1;
    botMove(s);
    expect(s.sorted).toBe(0);
    s.step = BOT_PACE;
    botMove(s);
    expect(s.sorted).toBe(1);
    s.status = 'won';
    botMove(s);
    expect(s.held).toBe(-1);
  });
});

/**
 * A three-year-old's hands, for the tests: slow (a move every second or so, sometimes none), it often lets go beside
 * the container (the thing goes back), now and then it tries a wrong container, and on the shelf it takes whatever
 * is in front of it rather than what is about to leave. It uses the hint when one glows.
 */
function smallHands(s: GameState, rnd: () => number): void {
  if (s.status !== 'playing' || s.phase !== 'play' || s.step % 50 !== 0 || rnd() < 0.25) return;
  const held = heldThing(s);
  if (held) {
    const roll = rnd();
    if (roll < 0.25) { putDown(s); return; }
    const right = hintBin(s) >= 0 ? hintBin(s) : rightBin(s, held);
    dropInto(s, roll < 0.45 ? Math.floor(rnd() * s.bins.length) : right);
    return;
  }
  const seen = s.things.filter((t) => inReach(s, t));
  if (seen.length) lift(s, seen[Math.floor(rnd() * seen.length)]!.id);
}
const dice = (seed: number) => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };

describe('small hands', () => {
  it('a slow, imprecise player who tries wrong containers now and then still finishes every level', () => {
    for (const def of LEVELS) {
      const s = createGame(configFromLevel(def, 11));
      const rnd = dice(def.unit * 100 + def.index);
      let n = 0;
      while (s.status === 'playing' && n++ < 400_000) { smallHands(s, rnd); tick(s); }
      expect(s.status, def.id).toBe('won');
      expect(s.sorted, def.id).toBe(s.cfg.total);
      expect(adventureStars(s), def.id).toBeGreaterThanOrEqual(1);
      expect(s.score, def.id).toBeGreaterThan(0);
      expect(outcomeOf(s).won, def.id).toBe(true);
    }
  });

  it('a child who only ever taps the first container gets there too, with the hint’s help or without', () => {
    for (const id of ['u1-1', 'u2-3', 'u2-5', 'u3-4', 'u4-4', 'u6-8', 'u8-8']) {
      const s = createGame(configFromLevel(levelById(id)!, 5));
      let n = 0;
      let turn = 0;
      while (s.status === 'playing' && n++ < 600_000) {
        if (s.phase === 'play' && s.step % 30 === 0) {
          const held = heldThing(s);
          // it goes along the containers one by one, as a child who does not read the signs would
          if (held) dropInto(s, turn++ % s.bins.length);
          else { const t = s.things.find((x) => inReach(s, x)); if (t) lift(s, t.id); }
        }
        tick(s);
      }
      expect(s.status, id).toBe('won');
    }
  });

  it('a thing is never lost: every one dealt is on the table, in hand or in a container', () => {
    const s = createGame(configFromLevel(levelById('u4-8')!, 3));
    const rnd = dice(42);
    let n = 0;
    while (s.status === 'playing' && n++ < 400_000) {
      smallHands(s, rnd);
      tick(s);
      if (n % 97 === 0 && s.phase === 'play') {
        const piled = s.bins.reduce((sum, b) => sum + b.pile.length, 0);
        expect(piled + s.things.length).toBe(s.slots);
        if (s.held >= 0) expect(thingById(s, s.held)).not.toBeNull();
      }
    }
    expect(s.status).toBe('won');
  });
});
