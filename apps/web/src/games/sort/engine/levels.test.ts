import { describe, expect, it } from 'vitest';
import { hashString, randInt } from '../../kit/rng';
import { SORT_LEVEL_COUNT } from '../count';
import { botPress } from './bot';
import { configForEndless, configFromLevel } from './config';
import { boardOf, dealPuzzle } from './deal';
import { HINT_LIMIT, board, createGame, isDone, press, tick } from './game';
import { DEAL_AT, LEVELS, UNITS, levelById } from './levels';
import { adventureStars, endlessStars } from './scoring';
import { carried, createSearch, isSorted, moved } from './solver';
import type { GameConfig, GameState, PuzzleSpec } from './types';

/** Steps of the clock between two presses: three presses a second, a quick child. */
const GAP = 20;

/** A run played by `choose` (the basket to press, or null for none), a press every `GAP` steps, for at most `presses` presses. */
function play(cfg: GameConfig, choose: (s: GameState) => number | null, presses = 4000): GameState {
  const s = createGame(cfg);
  for (let i = 0; s.status === 'playing' && i < presses; i++) {
    const b = choose(s);
    if (b !== null) press(s, b);
    for (let k = 0; k < GAP && s.status === 'playing'; k++) tick(s);
  }
  return s;
}

/** A player who presses any basket, at random. */
const randomly = (seed: number) => {
  const r = { rng: seed };
  return (s: GameState) => randInt(r, s.baskets.length);
};

/** Of `n` players pressing at random, the share that finished, and the share that did it with two stars or more. */
function luck(def: (typeof LEVELS)[number], n = 200): { won: number; two: number } {
  let won = 0;
  let two = 0;
  for (let i = 0; i < n; i++) {
    const s = play(configFromLevel(def), randomly(1000 + i), 3000);
    if (s.status === 'won') { won++; if (adventureStars(s) >= 2) two++; }
  }
  return { won: won / n, two: two / n };
}

describe('the adventure', () => {
  it('has the number of puzzles the landing page counts', () => {
    expect(LEVELS).toHaveLength(SORT_LEVEL_COUNT);
  });

  it('is three units of eight, the last of each its boss, and each boss has a kind more than its unit had', () => {
    expect(UNITS.map((u) => u.unit)).toEqual([1, 2, 3]);
    for (const u of UNITS) {
      const own = LEVELS.filter((l) => l.unit === u.unit);
      expect(own.map((l) => l.index)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
      expect(own.filter((l) => l.boss).map((l) => l.index)).toEqual([8]);
      const boss = own[7]!;
      expect(boss.kinds).toBeGreaterThan(Math.max(...own.slice(0, 7).map((l) => l.kinds)) - 1);
      expect(boss.kinds).toBeGreaterThan(own[0]!.kinds);
    }
  });

  it('has unique ids, found by id, with a title in both languages, and a tip where a unit brings something new', () => {
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length);
    for (const l of LEVELS) {
      expect(levelById(l.id)).toBe(l);
      expect(l.title.ro.length).toBeGreaterThan(0);
      expect(l.title.en.length).toBeGreaterThan(0);
      if (l.tip) { expect(l.tip.ro.length).toBeGreaterThan(0); expect(l.tip.en.length).toBeGreaterThan(0); }
    }
    // the first spare basket taken away, the first counted moves, the first cloth and the first clock each have a tip
    const first = (p: (l: (typeof LEVELS)[number]) => boolean) => LEVELS.find(p)!;
    for (const l of [first((l) => l.spares === 1), first((l) => !!l.limited), first((l) => l.cloths > 0), first((l) => !!l.timed)]) expect(l.tip, l.id).toBeDefined();
  });

  it('each unit brings its idea: unit 1 two spare baskets and no limits; unit 2 one spare and counted moves; unit 3 cloths and a clock', () => {
    for (const l of LEVELS) {
      if (l.unit === 1) expect([l.spares, l.cloths, !!l.limited, !!l.timed], l.id).toEqual([2, 0, false, false]);
      if (l.unit === 2) expect([l.spares, l.cloths, !!l.timed], l.id).toEqual([1, 0, false]);
      if (l.unit < 3) expect(l.cloths).toBe(0);
    }
    expect(LEVELS.filter((l) => l.unit === 3 && l.cloths > 0).length).toBeGreaterThan(2);
    expect(LEVELS.filter((l) => l.unit === 3 && l.timed).length).toBeGreaterThan(2);
  });

  it('keeps every level’s deal where the dealer finds it (DEAL_AT), with its shortest solution in the level’s range', () => {
    const fresh: Record<string, number> = {};
    for (const def of LEVELS) {
      const d = dealPuzzle(def, hashString(def.id));
      fresh[def.id] = d.at;
      expect(d.solution.length, def.id).toBeGreaterThanOrEqual(def.par[0]);
      expect(d.solution.length, def.id).toBeLessThanOrEqual(def.par[1]);
    }
    // (on a change to the rules or the checks, this is the table to paste into levels.ts)
    if (LEVELS.some((l) => fresh[l.id] !== DEAL_AT[l.id])) console.log(JSON.stringify(fresh));
    expect(LEVELS.map((l) => l.dealAt)).toEqual(LEVELS.map((l) => fresh[l.id]));
    // and the stored place deals that same puzzle at once
    for (const def of LEVELS) {
      const s = createGame(configFromLevel(def));
      expect(s.deal.tries, def.id).toBe(0);
      expect(s.deal.solution.length, def.id).toBe(dealPuzzle(def, hashString(def.id)).solution.length);
    }
  }, 60_000);

  it('no level starts sorted, with a basket done, or ends by doing nothing (a clocked one is lost)', () => {
    for (const def of LEVELS) {
      const s = createGame(configFromLevel(def));
      expect(isSorted(board(s)), def.id).toBe(false);
      expect(s.baskets.some((_, i) => isDone(s, i)), def.id).toBe(false);
      for (let i = 0; i < 60 * 60 * 5 && s.status === 'playing'; i++) tick(s);
      expect(s.status, def.id).toBe(def.timed ? 'lost' : 'playing');
    }
  });

  it('no level is won by pressing one basket over and over', () => {
    for (const def of LEVELS) {
      for (let b = 0; b < def.kinds + def.spares; b++) expect(play(configFromLevel(def), () => b, 400).status, `${def.id} #${b}`).not.toBe('won');
    }
  }, 60_000);

  it('a hint can always be had from the start, well inside the boards a hint may look at', () => {
    for (const def of LEVELS) {
      const search = createSearch(board(createGame(configFromLevel(def))), HINT_LIMIT);
      let state = search.run(HINT_LIMIT + 1);
      while (state === 'more') state = search.run(HINT_LIMIT + 1);
      expect(state, def.id).toBe('found');
      expect(search.seen(), def.id).toBeLessThan(HINT_LIMIT / 4);
    }
  });

  it.each(LEVELS.map((l) => [l.id, l] as const))('%s: the bot sorts it with all three stars, on its own seed and on others', (_id, def) => {
    for (const seed of [undefined, 11, 22, 33]) {
      const s = play(configFromLevel(def, seed), botPress);
      expect(s.status, `seed ${seed}`).toBe('won');
      expect(adventureStars(s), `seed ${seed}`).toBe(3);
      // the bot sorts it in the shortest way; the third star leaves a child two moves (or a seventh) over it
      expect(s.moves).toBe(s.limits.par);
      expect(s.limits.three - s.limits.par).toBeGreaterThanOrEqual(2);
      if (s.limits.timeLimitMs) expect(s.timeMs).toBeLessThan(s.limits.timeLimitMs * 0.5);
    }
  }, 60_000);

  it('pressing at random does not get through a counted or clocked level, and seldom earns two stars anywhere', () => {
    // (measured with 200 players each: counted levels with one spare 0 to 5 in a hundred, with two 10; two stars by
    // luck 0 to 17 in a hundred. A level with no limit, unit 1's and the first cloths', is finished by luck in the end,
    // with one star: the stars are what skill earns there. A cap on the moves was measured and dropped, D-166: with two
    // spare baskets random moves sort a small deal in about twice the par, so a cap tight enough to stop them would
    // fail a child at the second star's mark)
    for (const def of LEVELS) {
      const { won, two } = luck(def);
      if (def.limited || def.timed) expect(won, def.id).toBeLessThanOrEqual(def.spares === 1 ? 0.08 : 0.15);
      expect(two, def.id).toBeLessThanOrEqual(0.2);
    }
    // (4 800 random runs: about a minute here, over two on the CI's machines, which ran out of the two minutes it had)
  }, 360_000);
});

describe('the dealer', () => {
  it('never hands out a board with no way out, nor one already sorted (many seeds, every size)', () => {
    const specs: PuzzleSpec[] = [];
    for (let kinds = 3; kinds <= 7; kinds++) {
      for (const spares of [1, 2]) specs.push({ kinds, spares, cloths: kinds > 3 ? 2 : 0, par: [1, 99], luck: 1 });
    }
    for (const spec of specs) {
      for (let seed = 1; seed <= 12; seed++) {
        const d = dealPuzzle(spec, seed);
        let b = boardOf(d.baskets, d.hidden);
        expect(isSorted(b)).toBe(false);
        expect(d.solution.length).toBeGreaterThan(0);
        for (const m of d.solution) {
          const k = carried(b, m.from, m.to);
          expect(k).toBeGreaterThan(0);
          b = moved(b, m.from, m.to, k);
        }
        expect(isSorted(b), `${spec.kinds}/${spec.spares} #${seed}`).toBe(true);
      }
    }
  }, 60_000);
});

describe('endless', () => {
  it.each(['calm', 'classic', 'turbo'] as const)('%s: the bot sorts puzzle after puzzle, and passes the stars as it goes', (d) => {
    for (const seed of [1, 2]) {
      const s = createGame(configForEndless(d, seed));
      for (let i = 0; i < 4000 && s.status === 'playing' && s.solved < 9; i++) {
        const b = botPress(s);
        if (b !== null) press(s, b);
        for (let k = 0; k < GAP && s.status === 'playing'; k++) tick(s);
      }
      expect(s.status, `${d} #${seed}`).toBe('playing');
      expect(s.solved).toBe(9);
      expect(endlessStars(s)).toBe(3);
    }
  }, 60_000);

  it('a run nobody plays ends on the clock (classic, turbo); random presses end it on the moves or the clock', () => {
    for (const d of ['classic', 'turbo'] as const) {
      const s = createGame(configForEndless(d, 5));
      for (let i = 0; i < 60 * 60 * 5 && s.status === 'playing'; i++) tick(s);
      expect(s.cause).toBe('time');
    }
    for (const d of ['calm', 'classic', 'turbo'] as const) {
      const s = play(configForEndless(d, 7), randomly(77), 6000);
      expect(s.status, d).toBe('lost');
      expect(s.solved, d).toBeLessThan(3);
    }
  });
});
