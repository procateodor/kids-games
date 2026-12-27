import { describe, expect, it } from 'vitest';
import { rand } from '../../kit/rng';
import { MATCH_LEVEL_COUNT } from '../count';
import { EVERY, bestMove, canSwap, copyBoard, findGroups, findMoves, hasMove, helperAt, lonely, resolve, shotOf, shotsFor, swapCells } from './board';
import { botMove } from './bot';
import { ENDLESS, configForEndless, configFromLevel } from './config';
import { ENDLESS_SHAPES, atRest, createGame, swap, tick, wantOf } from './game';
import { LEVELS, UNITS, levelById } from './levels';
import { adventureStars, endlessStars } from './scoring';
import { BEE, COL, CRATE, GOLD, HIVE, HOLE, JAR, ROW, type GameConfig, type GameState } from './types';

/** The bot at the crate, for at most `maxMs` of the run's own time. */
function play(cfg: GameConfig, maxMs = 900_000): GameState {
  const s = createGame(cfg);
  while (s.status === 'playing' && s.timeMs < maxMs) { botMove(s); tick(s); }
  return s;
}
/** A player who makes any legal move at all, picked by a dice of its own. */
function playAnyMove(cfg: GameConfig, dice: { rng: number }): GameState {
  const s = createGame(cfg);
  for (let n = 0; n < 60 * 900 && s.status === 'playing'; n++) {
    if (atRest(s)) {
      const m = findMoves(s);
      const pick = Math.floor(rand(dice) * (m.length / 2)) * 2;
      swap(s, m[pick]!, m[pick + 1]!);
    }
    tick(s);
  }
  return s;
}

describe('the adventure', () => {
  it('has the number of crates the landing page counts', () => {
    expect(LEVELS).toHaveLength(MATCH_LEVEL_COUNT);
  });

  it('is three units of eight, the last of each its boss', () => {
    expect(UNITS.map((u) => u.unit)).toEqual([1, 2, 3]);
    for (const u of UNITS) {
      const own = LEVELS.filter((l) => l.unit === u.unit);
      expect(own.map((l) => l.index)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
      expect(own.map((l) => l.id)).toEqual(own.map((l) => `u${u.unit}-${l.index}`));
      expect(own.filter((l) => l.boss).map((l) => l.index)).toEqual([8]);
      expect(u.title.ro.length).toBeGreaterThan(0);
      expect(u.about.en.length).toBeGreaterThan(0);
    }
  });

  it('has unique ids, found by id, with a title in both languages', () => {
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length);
    expect(levelById('nope')).toBeUndefined();
    for (const l of LEVELS) {
      expect(levelById(l.id)).toBe(l);
      expect(l.title.ro.length).toBeGreaterThan(0);
      expect(l.title.en.length).toBeGreaterThan(0);
      if (l.tip) { expect(l.tip.ro.length).toBeGreaterThan(0); expect(l.tip.en.length).toBeGreaterThan(0); }
    }
  });

  it('gives a tip wherever something new comes in', () => {
    // the first of each unit, and the first crate with each new thing: a helper, a kind, a hole, a leaf, a little crate
    for (const id of ['u1-1', 'u1-2', 'u1-3', 'u1-5', 'u1-6', 'u1-7', 'u2-1', 'u2-2', 'u2-3', 'u2-4', 'u2-5', 'u2-6', 'u2-7', 'u3-1', 'u3-3', 'u3-4']) {
      expect(levelById(id)!.tip, id).toBeDefined();
    }
  });

  it('teaches one thing at a time: kinds, specials, holes, leaves and little crates come in order', () => {
    const unit = (n: number) => LEVELS.filter((l) => l.unit === n);
    expect(unit(1).every((l) => l.shape.length === 6 && l.shape[0]!.length === 6)).toBe(true);
    expect(unit(1).slice(0, 5).every((l) => l.kinds === 4)).toBe(true);
    // no helper before its lesson: none in the first two crates, then one kind more with each lesson, to the hive
    expect(unit(1).map((l) => l.specials)).toEqual([0, 0, 1, 1, 1, 1, 2, 2]);
    expect(unit(2).map((l) => l.specials)).toEqual([3, 3, 4, 4, 4, 4, 4, 4]);
    expect(unit(3).map((l) => l.specials)).toEqual([4, 4, 4, EVERY, EVERY, EVERY, EVERY, EVERY]);
    expect(LEVELS.filter((l) => l.together).map((l) => l.id)).toEqual(['u2-4']);
    expect(LEVELS.filter((l) => l.lesson).map((l) => [l.id, l.lesson])).toEqual([['u1-3', ROW], ['u1-7', BEE], ['u2-1', COL], ['u2-3', JAR], ['u3-4', HIVE]]);
    const has = (l: (typeof LEVELS)[number], sign: RegExp) => l.shape.some((row) => sign.test(row));
    expect(LEVELS.filter((l) => l.unit < 3).some((l) => has(l, /[~XA-F]/))).toBe(false);
    expect(unit(1).some((l) => has(l, /#/))).toBe(false);
    expect(unit(2).some((l) => has(l, /#/))).toBe(true);
    expect(unit(3).some((l) => has(l, /~/))).toBe(true);
    expect(unit(3).some((l) => has(l, /X/))).toBe(true);
    expect(LEVELS.filter((l) => l.stamps?.some((st) => st[2] === HIVE)).map((l) => l.id)).toEqual(['u3-4']);
    // the golden fruit is met in u2-7, where the hint shows it first
    expect(LEVELS.filter((l) => l.stamps?.some((st) => st[2] === GOLD)).map((l) => l.id)).toEqual(['u2-7', 'u3-2', 'u3-6', 'u3-8']);
    for (const l of LEVELS) {
      expect(l.kinds).toBeGreaterThanOrEqual(4);
      expect(l.kinds).toBeLessThanOrEqual(6);
      expect(l.shape[0]!.length).toBeLessThanOrEqual(7);
      expect(l.shape.length).toBeLessThanOrEqual(8);
      expect(new Set(l.shape.map((row) => row.length)).size).toBe(1);
      expect(l.goals.length).toBeGreaterThan(0);
      expect(l.moves).toBeGreaterThan(l.par.moves);
    }
  });

  it('asks only for what the crate holds', () => {
    for (const l of LEVELS) {
      const s = createGame(configFromLevel(l));
      for (const g of l.goals) {
        // (a kind that does not drop in is there from the start, as many as are asked for)
        if (g.type === 'pick' && g.kind >= l.kinds) expect(s.kind.filter((k) => k === g.kind).length, l.id).toBeGreaterThanOrEqual(g.n);
        if (g.type === 'leaves') expect(s.leavesTotal, l.id).toBeGreaterThan(0);
        if (g.type === 'crates') expect(s.kind.filter((k) => k === CRATE).length, l.id).toBeGreaterThanOrEqual(g.n);
        if (g.type === 'score') expect(l.par.score, l.id).toBeGreaterThan(g.n);
      }
    }
  });

  it('starts every crate with no match standing and a move to make, the same each time', () => {
    for (const l of LEVELS) {
      const s = createGame(configFromLevel(l));
      expect(findGroups(s), l.id).toEqual([]);
      expect(hasMove(s), l.id).toBe(true);
      expect(s.moves).toBe(l.moves);
      expect(createGame(configFromLevel(l)).kind, l.id).toEqual(s.kind);
      expect(createGame(configFromLevel(l, 99)).kind, l.id).not.toEqual(s.kind);
    }
  });

  it('keeps little crates on the floor: nothing playable lies under one', () => {
    const shapes = [...LEVELS.map((l) => l.shape), ...ENDLESS_SHAPES];
    for (const shape of shapes) {
      shape.forEach((row, y) => row.split('').forEach((sign, x) => {
        if (sign !== 'X') return;
        for (let below = y + 1; below < shape.length; below++) expect(shape[below]![x], shape.join('/')).toBe('#');
      }));
    }
  });

  it('shows the first move at once on the first crate', () => {
    const s = createGame(configFromLevel(levelById('u1-1')!));
    let hinted = -1;
    for (let n = 0; n < 60 * 3 && hinted < 0; n++) if (tick(s).some((e) => e.type === 'hint')) hinted = n;
    expect(hinted).toBeGreaterThan(0);
    expect(hinted).toBeLessThan(60 * 2);
    // the move the crate is drawn with: three apples in the middle row, as the tip says
    expect([s.hintA, s.hintB]).toEqual([2 * 6 + 3, 2 * 6 + 4]);
    expect(canSwap(s, s.hintA, s.hintB)).toBe(true);
  });

  it('teaches each helper where it cannot be missed: the hint shows the swap the crate is drawn with, and it calls that helper', () => {
    for (const [id, a, b, helper] of [['u1-3', 14, 20, ROW], ['u1-7', 19, 25, BEE], ['u2-1', 23, 24, COL], ['u2-3', 17, 18, JAR]] as const) {
      const s = createGame(configFromLevel(levelById(id)!));
      const m = bestMove(s, s.cfg.specials, wantOf(s))!;
      expect([m.a, m.b].sort((p, q) => p - q), id).toEqual([a, b]);
      swapCells(s, a, b);
      expect(resolve(s, findGroups(s), s.cfg.specials, a, b).spawns.map((x) => x.special || x.kind), id).toContain(helper);
      swapCells(s, a, b);
      // and nothing falls into a chain after it: the newcomer is all there is to look at
      swap(s, a, b);
      let chain = 0;
      for (let n = 0; n < 900 && (n === 0 || !atRest(s)); n++) { tick(s); chain = Math.max(chain, s.cascade); }
      expect(chain, id).toBe(1);
    }
  });

  it('teaches the hive with nothing else going on: the apple it is swapped with makes no match, nobody new comes, and most of the apples go', () => {
    const s = createGame(configFromLevel(levelById('u3-4')!));
    const m = bestMove(s, s.cfg.specials, wantOf(s))!;
    expect([m.a, m.b]).toContain(24);
    expect(s.kind[m.a === 24 ? m.b : m.a]).toBe(0);
    swap(s, m.a, m.b);
    const seen: string[] = [];
    let chain = 0;
    for (let n = 0; n < 900 && (n === 0 || !atRest(s)); n++) { for (const e of tick(s)) seen.push(e.type); chain = Math.max(chain, s.cascade); }
    expect(chain).toBe(1);
    expect(seen).not.toContain('made');
    expect(seen.filter((t) => t === 'blast')).toHaveLength(1);
    expect(s.picked[0]).toBeGreaterThanOrEqual(8);
  });

  it('lets the child join both pairs of „Together”: the first by the hint, and the second still stands there after it, unprompted', () => {
    const s = createGame(configFromLevel(levelById('u2-4')!));
    const m = bestMove(s, s.cfg.specials, wantOf(s))!;
    expect([m.a, m.b].sort((p, q) => p - q)).toEqual([21, 22]);
    const events: string[] = [];
    const settle = () => { for (let n = 0; n < 900 && (n === 0 || !atRest(s)); n++) for (const e of tick(s)) events.push(e.type); };
    swap(s, m.a, m.b);
    settle();
    expect(s.maxCascade).toBe(1);
    expect([helperAt(s, 39), helperAt(s, 40)]).toEqual([ROW, COL]);
    // the hint, which came after three seconds the first time, now leaves it to the child for six
    for (let n = 0; n < 60 * 5; n++) for (const e of tick(s)) events.push(e.type);
    expect(events).not.toContain('hint');
    swap(s, 39, 40);
    settle();
    expect(events.filter((t) => t === 'pair')).toHaveLength(2);
  });

  it('has crates where two helpers together are the clever way, by what they get to', () => {
    // u2-6: carrots alone in the corners, where no match gets; the bee gets three, the jar no more (it reaches the bee), the two together all four
    const holes = createGame(configFromLevel(levelById('u2-6')!));
    const carrots = holes.kind.flatMap((k, i) => (k === 5 ? [i] : []));
    expect(carrots).toEqual([0, 6, 42, 48]);
    expect(carrots.every((i) => lonely(holes, i))).toBe(true);
    const alone = (i: number) => resolve(holes, [], EVERY, -1, -1, [shotOf(helperAt(holes, i), i)], wantOf(holes)).picked[5];
    expect([alone(23), alone(24)]).toEqual([3, 3]);
    expect(bestMove(holes, holes.cfg.specials, wantOf(holes))).toEqual({ a: 23, b: 24 });
    const shots = shotsFor(holes, 23, 24);
    swapCells(holes, 23, 24);
    expect(resolve(holes, [], EVERY, 23, 24, shots, wantOf(holes)).picked[5]).toBe(4);
    // u3-5: the giant hedgehog clears both rows of leaves at once, when it has come down to them
    const tall = createGame(configFromLevel(levelById('u3-5')!));
    const giant = (row: number) => {
      const b = copyBoard(tall);
      swapCells(b, 10, row * 7 + 3); swapCells(b, 11, row * 7 + 4);
      const go = shotsFor(b, row * 7 + 3, row * 7 + 4);
      return resolve(b, [], EVERY, -1, -1, go, wantOf(tall)).leaves;
    };
    expect([1, 2, 3, 4].map(giant)).toEqual([0, 7, 14, 14]);
    // u3-6: the two outer crates stand in corners no match gets beside
    const boxes = createGame(configFromLevel(levelById('u3-6')!));
    expect([42, 43, 47, 48].map((i) => lonely(boxes, i))).toEqual([true, false, false, true]);
  });

  it('can be finished with three stars, every crate, by the bot', () => {
    for (const l of LEVELS) {
      const s = play(configFromLevel(l));
      expect(s.status, l.id).toBe('won');
      expect(adventureStars(s), `${l.id}: score ${s.score} of ${l.par.score}, ${s.left} moves left of ${l.par.moves}`).toBe(3);
      // with room to spare for a child: the bot is well past both pars
      expect(s.score, l.id).toBeGreaterThanOrEqual(l.par.score * 1.1);
      expect(s.left, l.id).toBeGreaterThanOrEqual(l.par.moves + 2);
    }
  });

  it('lets a child who makes any legal move at all finish the first unit', () => {
    for (const l of LEVELS.filter((x) => x.unit === 1)) {
      for (let p = 0; p < 12; p++) {
        const s = playAnyMove(configFromLevel(l), { rng: 500 + p * 31 });
        expect(s.status, `${l.id} player ${p}`).toBe('won');
      }
    }
  });

  it('is never over in one swap: the best a child can see takes two or more in every crate of unit 1', () => {
    // (the first crate was done by its own chains after a single swap, before a child had learnt one)
    for (const l of LEVELS.filter((x) => x.unit === 1)) {
      expect(play(configFromLevel(l)).movesMade, l.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('is within reach of any-move play later on too: most such runs of unit 2 are won', () => {
    let won = 0;
    let runs = 0;
    for (const l of LEVELS.filter((x) => x.unit === 2)) {
      for (let p = 0; p < 6; p++) { runs++; if (playAnyMove(configFromLevel(l), { rng: 900 + p * 17 }).status === 'won') won++; }
    }
    expect(won / runs).toBeGreaterThan(0.75);
  });

  it('asks something of the third star where helpers come of themselves: any-move play is short of the moves to spare about every other time', () => {
    for (const id of ['u3-2', 'u3-3', 'u3-5', 'u3-6', 'u3-8']) {
      const cfg = configFromLevel(levelById(id)!);
      let third = 0;
      for (let p = 0; p < 24; p++) { const s = playAnyMove(cfg, { rng: 900 + p * 17 }); if (s.status === 'won' && s.left >= cfg.par.moves) third++; }
      expect(third, id).toBeGreaterThanOrEqual(5);
      expect(third, id).toBeLessThanOrEqual(17);
    }
  });

  it('has no crate that is a matter of luck: any-move play wins every one of unit 3 at least every other time', () => {
    for (const l of LEVELS.filter((x) => x.unit === 3)) {
      let won = 0;
      for (let p = 0; p < 20; p++) if (playAnyMove(configFromLevel(l), { rng: 900 + p * 17 }).status === 'won') won++;
      expect(won, l.id).toBeGreaterThanOrEqual(10);
    }
  });
});

describe('endless', () => {
  it('has three difficulties: calm the roomiest basket, turbo the smallest, with stars at rising scores', () => {
    expect(ENDLESS.calm.moves).toBeGreaterThan(ENDLESS.classic.moves);
    expect(ENDLESS.classic.moves).toBeGreaterThan(ENDLESS.turbo.moves);
    for (const d of ['calm', 'classic', 'turbo'] as const) {
      const cfg = configForEndless(d, 5);
      expect(cfg).toMatchObject({ mode: 'endless', difficulty: d, seed: 5, goals: [], specials: EVERY });
      const [a, b, c] = cfg.starsAt!;
      expect(a).toBeLessThan(b);
      expect(b).toBeLessThan(c);
    }
  });

  it('draws its crate from the seed, among shapes with no little crates', () => {
    const widths = new Set<string>();
    for (let seed = 1; seed <= 24; seed++) {
      const s = createGame(configForEndless('classic', seed));
      expect(findGroups(s)).toEqual([]);
      expect(hasMove(s)).toBe(true);
      expect(s.kind.includes(CRATE)).toBe(false);
      widths.add(s.kind.map((k) => (k === HOLE ? '#' : '.')).join(''));
    }
    expect(widths.size).toBe(ENDLESS_SHAPES.length);
  });

  it('keeps the bot going for a good while at each difficulty, and always ends', () => {
    for (const d of ['calm', 'classic', 'turbo'] as const) {
      let seconds = 0;
      let stars = 0;
      const seeds = [1, 2, 3, 4, 5, 222];
      for (const seed of seeds) {
        const s = play(configForEndless(d, seed), 30 * 60_000);
        expect(s.status, `${d} ${seed}`).toBe('lost');
        expect(s.cause).toBe('moves');
        expect(s.movesMade, `${d} ${seed}`).toBeGreaterThan(30);
        seconds += s.timeMs / 1000;
        stars += endlessStars(s);
      }
      // a couple of minutes a run on average (the bot thinks for a second a move), and stars are within reach
      expect(seconds / seeds.length, d).toBeGreaterThan(100);
      expect(stars / seeds.length, d).toBeGreaterThanOrEqual(2);
    }
  });
});
