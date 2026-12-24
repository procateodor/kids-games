import { describe, expect, it } from 'vitest';
import { randInt } from '../../kit/rng';
import { PAIRS_LEVEL_COUNT } from '../count';
import { BOT_EVERY, botTurn } from './bot';
import { ENDLESS, configForEndless, configFromLevel } from './config';
import { MAX_PAIRS, createGame, tick, turn } from './game';
import { SHAPES, cellOf, cutsLong, halfOf } from './layout';
import { LEVELS, UNITS, levelById } from './levels';
import { adventureStars, endlessStars } from './scoring';
import { FRIENDS, type GameConfig, type GameState, type LevelDef } from './types';

type Player = (s: GameState) => number | null;

/** A run with `player` deciding at each step which card to press (or none), for at most ten minutes. */
function play(cfg: GameConfig, player: Player = botTurn, maxMs = 600_000): GameState {
  const s = createGame(cfg);
  while (s.status === 'playing' && s.timeMs < maxMs) {
    const id = player(s);
    if (id !== null) turn(s, id);
    tick(s);
  }
  return s;
}

/** A player with no memory: at the bot's pace, any card that lies face down. */
function blind(seed: number): Player {
  const r = { rng: seed };
  return (s) => {
    if (s.stage !== 'play' || s.tick % BOT_EVERY !== 0) return null;
    const down = s.cards.filter((c) => !c.matched && !c.up);
    return down.length ? down[randInt(r, down.length)]!.id : null;
  };
}

const SEEDS = [1, 2, 3, 5, 8, 13, 21, 34];

describe('the adventure', () => {
  it('has the number of boards the landing page counts', () => {
    expect(LEVELS).toHaveLength(PAIRS_LEVEL_COUNT);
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

  it('every board has a shape, enough faces, and stars that ask more for the third than for the second', () => {
    for (const l of LEVELS) {
      expect(SHAPES[l.board.pairs], l.id).toBeDefined();
      expect(l.board.pairs).toBeLessThanOrEqual(l.board.kind === 'belong' ? FRIENDS.length : MAX_PAIRS);
      expect(l.par.three, l.id).toBeGreaterThanOrEqual(1);
      expect(l.par.two, l.id).toBeGreaterThan(l.par.three);
      // looser than perfect, and still a matter of memory: at most a mistake for every two pairs
      expect(l.par.three, l.id).toBeLessThanOrEqual(Math.ceil(l.board.pairs / 2));
    }
  });

  it('each unit keeps to its idea: a peek in the first, a count of tries in the second, friends with their things in the third', () => {
    for (const l of LEVELS) {
      if (l.unit === 1) { expect(l.board.peekMs, l.id).toBeGreaterThan(0); expect(l.board.kind).toBe('same'); expect(l.turnLimit ?? 0).toBe(0); expect(l.board.pairs).toBeLessThanOrEqual(7); }
      if (l.unit === 2) { expect(l.board.peekMs, l.id).toBe(0); expect(l.turnLimit ?? 0, l.id).toBeGreaterThanOrEqual(2 * l.board.pairs + 1); }
      if (l.unit < 3) { expect(l.timeLimitSec ?? 0, l.id).toBe(0); expect(l.swapEverySec ?? 0, l.id).toBe(0); expect(l.board.kind).toBe('same'); }
      // a child has ten seconds and more for every pair where a clock runs
      if (l.timeLimitSec) expect(l.timeLimitSec / l.board.pairs, l.id).toBeGreaterThanOrEqual(10);
    }
    const third = LEVELS.filter((l) => l.unit === 3);
    expect(third.filter((l) => l.board.kind === 'belong').length).toBeGreaterThanOrEqual(5);
    expect(third.at(-1)).toMatchObject({ boss: true, board: { kind: 'belong' } });
    expect(third.at(-1)!.timeLimitSec).toBeGreaterThan(0);
    expect(third.at(-1)!.swapEverySec).toBeGreaterThan(0);
  });

  it('no board is just one of the two before it with a pair or two more: where the partners lie, the peek, the clock, the trades or what makes a pair is another', () => {
    const asks = (l: LevelDef): string => [l.board.kind, l.board.lay, l.board.wave ? 'wave' : l.board.peekMs > 0, !!l.turnLimit, !!l.timeLimitSec, !!l.swapEverySec, l.board.pairs > FRIENDS.length].join();
    LEVELS.forEach((l, i) => {
      if (l.board.lay || l.board.wave) expect(l.tip, l.id).toBeDefined();
      // (the first four boards teach the game itself, a pair more at a time; the second unit's second says what the count of tries is)
      if (i < 4 || l.id === 'u2-2') return;
      expect([asks(LEVELS[i - 1]!), asks(LEVELS[i - 2]!)], l.id).not.toContain(asks(l));
    });
    expect(LEVELS.filter((l) => l.board.lay || l.board.wave)).toHaveLength(10);
  });

  it.each(LEVELS.filter((l) => l.board.lay).map((l) => [l.id, l.board.lay!, l] as const))('%s: the partners lie as its tip says (%s), on every deal', (_id, lay, def) => {
    const { pairs } = def.board;
    const grid = { across: true, cols: SHAPES[pairs]![0], rows: SHAPES[pairs]![1] };
    const places = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const { cards } = createGame(configFromLevel(def, seed));
      expect(cards.map((c) => c.slot).sort((a, b) => a - b)).toEqual(cards.map((_, i) => i));
      places.add(cards.map((c) => c.slot).join());
      for (let i = 0; i < cards.length; i += 2) {
        const [a, b] = [cards[i]!, cards[i + 1]!];
        const [p, q] = [cellOf(a.slot, pairs, grid), cellOf(b.slot, pairs, grid)];
        if (lay === 'near') { expect(Math.abs(p.col - q.col) + Math.abs(p.row - q.row)).toBe(1); continue; }
        const of = halfOf(a.slot, pairs);
        expect(of.half).toBe(0);
        expect(halfOf(b.slot, pairs).half).toBe(1);
        if (lay !== 'halves') expect(b.slot).toBe(of[lay]);
        // a mirror keeps a row (or a column) and turns the other round; a copy moves the whole half over
        const [d, e] = cutsLong(pairs) ? [p.col + q.col, q.col - p.col] : [p.row + q.row, q.row - p.row];
        const side = cutsLong(pairs) ? grid.cols : grid.rows;
        if (lay === 'mirror') expect(d).toBe(side - 1);
        if (lay === 'copy') expect(e).toBe(side / 2);
        if (lay !== 'halves') expect(cutsLong(pairs) ? p.row : p.col).toBe(cutsLong(pairs) ? q.row : q.col);
      }
    }
    expect(places.size).toBeGreaterThan(50);
  });

  it.each(LEVELS.filter((l) => l.board.wave).map((l) => [l.id, l] as const))('%s: the peek shows every line of the table once, one at a time, long enough to look', (_id, def) => {
    const s = createGame(configFromLevel(def, 3));
    const lines = SHAPES[def.board.pairs]![0];
    const shown: number[][] = [s.cards.filter((c) => c.up).map((c) => c.id)];
    while (s.stage === 'peek') for (const e of tick(s)) if (e.type === 'peekLine') { expect(e.line).toBe(shown.length); shown.push(s.cards.filter((c) => c.up).map((c) => c.id)); }
    expect(shown).toHaveLength(lines);
    expect(shown.flat().sort((a, b) => a - b)).toEqual(s.cards.map((c) => c.id));
    expect(s.cards.every((c) => c.seen && !c.up)).toBe(true);
    expect(def.board.peekMs / lines).toBeGreaterThanOrEqual(1200);
    // a press ends it as it does any peek, and only what was shown counts as seen
    const early = createGame(configFromLevel(def, 3));
    turn(early, 0);
    expect(early.stage).toBe('play');
    expect(early.cards.filter((c) => c.seen).map((c) => c.id)).toEqual(shown[0]);
  });

  it.each(LEVELS.map((l) => [l.id, l] as const))('%s: the bot, which remembers everything, finishes it with all three stars on every seed', (_id, def) => {
    for (const seed of SEEDS) {
      const s = play(configFromLevel(def, seed));
      expect(s.status, `seed ${seed}`).toBe('won');
      expect(s.mistakes).toBe(0);
      expect(adventureStars(s)).toBe(3);
      // a count of tries leaves room over the worst a perfect memory can need (two a pair, less one)
      if (def.turnLimit) { expect(s.turnsLeft, `seed ${seed}`).toBeGreaterThanOrEqual(1); expect(def.turnLimit).toBeGreaterThanOrEqual(2 * def.board.pairs + 1); }
      // a board is a minute or so for a child: the bot, which never stops to think, needs under half of any clock
      expect(s.timeMs).toBeLessThan(45_000);
      if (def.timeLimitSec) expect(s.timeMs).toBeLessThan(def.timeLimitSec * 1000 * 0.5);
    }
  });

  it('no board is won by doing nothing', () => {
    for (const def of LEVELS) {
      const s = play(configFromLevel(def, 4), () => null, 300_000);
      expect(s.status, def.id).not.toBe('won');
      expect(s.found).toBe(0);
      expect(s.score).toBe(0);
      // where a clock runs, doing nothing loses
      if (def.timeLimitSec) expect(s.status, def.id).toBe('lost');
    }
  });

  it('pressing one card again and again finds nothing', () => {
    for (const def of LEVELS) {
      const s = play(configFromLevel(def, 4), (g) => (g.tick % 20 === 0 ? 0 : null), 200_000);
      expect(s.status, def.id).not.toBe('won');
      expect(s.found).toBe(0);
    }
  });

  it('a player with no memory does not earn three stars on a board of six pairs or more', () => {
    // Luck cannot be ruled out of a game of hidden cards, only made rare: on six and seven pairs the blind player has
    // all three stars in under one run in a hundred (measured over 3000: 0.1 % to 0.7 %), on eight and more in at most
    // one in a thousand.
    const RUNS = 2000;
    for (const def of LEVELS.filter((l) => l.board.pairs >= 6)) {
      let three = 0;
      let lost = 0;
      for (let i = 0; i < RUNS; i++) {
        const s = play(configFromLevel(def, 1000 + i), blind(i + 1));
        if (adventureStars(s) === 3) three++;
        if (s.status === 'lost') lost++;
      }
      expect(three, def.id).toBeLessThanOrEqual(def.board.pairs >= 8 ? RUNS / 1000 : RUNS / 100);
      // where tries are counted or a clock runs, turning without looking mostly loses the board outright
      // where tries are counted, turning without looking loses the board outright (nearly always from eight pairs up);
      // where a clock runs, each mistake costs it time and the blind player loses more often than not
      if (def.turnLimit) expect(lost / RUNS, def.id).toBeGreaterThan(def.board.pairs >= 8 ? 0.99 : 0.9);
      if (def.timeLimitSec) expect(lost / RUNS, def.id).toBeGreaterThan(0.5);
    }
  }, 60_000);

  it('on the small boards too, memory is what earns the stars: the blind player averages under two', () => {
    for (const def of LEVELS.filter((l) => l.board.pairs >= 3 && l.board.pairs < 6)) {
      let stars = 0;
      for (let i = 0; i < 60; i++) stars += adventureStars(play(configFromLevel(def, 2000 + i), blind(i + 1)));
      expect(stars / 60, def.id).toBeLessThan(2);
    }
  });
});

describe('endless', () => {
  it.each(['calm', 'classic', 'turbo'] as const)('%s: every board has a shape and faces enough; the stars rise', (d) => {
    const e = ENDLESS[d];
    for (const b of e.boards) {
      expect(SHAPES[b.pairs]).toBeDefined();
      expect(b.pairs).toBeLessThanOrEqual(b.kind === 'belong' ? FRIENDS.length : MAX_PAIRS);
    }
    expect(e.starsAt![0]).toBeLessThan(e.starsAt![1]);
    expect(e.starsAt![1]).toBeLessThan(e.starsAt![2]);
    expect(e.boards.at(-1)!.pairs).toBe(Math.max(...e.boards.map((b) => b.pairs)));
  });

  it('calm has no clock and small boards; classic a gentle clock; turbo bigger boards and a tighter one', () => {
    expect(ENDLESS.calm.clockMs).toBe(0);
    expect(ENDLESS.calm.mistakeBudget).toBeGreaterThan(0);
    expect(Math.max(...ENDLESS.calm.boards.map((b) => b.pairs))).toBeLessThanOrEqual(6);
    expect(ENDLESS.classic.clockMs).toBeGreaterThan(ENDLESS.turbo.clockMs);
    expect(ENDLESS.classic.clockPerPairMs).toBeGreaterThan(ENDLESS.turbo.clockPerPairMs);
    expect(ENDLESS.turbo.boards[0]!.pairs).toBeGreaterThan(ENDLESS.classic.boards[0]!.pairs);
  });

  it.each(['calm', 'classic', 'turbo'] as const)('%s: the bot plays two minutes without a mistake and passes the third star with room to spare', (d) => {
    for (const seed of [1, 2, 3]) {
      const s = play(configForEndless(d, seed), botTurn, 120_000);
      expect(s.status, `${d} #${seed}`).toBe('playing');
      expect(s.mistakes).toBe(0);
      // the third star asks for about seven tenths of what the bot has by then
      expect(s.score * 0.75).toBeGreaterThanOrEqual(s.cfg.starsAt![2]);
      expect(endlessStars(s)).toBe(3);
    }
  });

  it('a run nobody plays ends where a clock runs, and scores nothing anywhere', () => {
    for (const d of ['classic', 'turbo'] as const) {
      const s = play(configForEndless(d, 5), () => null);
      expect(s.status).toBe('lost');
      expect(s.cause).toBe('time');
      expect(s.score).toBe(0);
    }
    const calm = play(configForEndless('calm', 5), () => null, 120_000);
    expect(calm.score).toBe(0);
    expect(calm.boardsDone).toBe(0);
  });

  it('a player with no memory is soon out, and never past the first star', () => {
    for (const d of ['calm', 'classic', 'turbo'] as const) {
      for (let i = 0; i < 20; i++) {
        const s = play(configForEndless(d, 50 + i), blind(i + 1));
        expect(s.status, `${d} #${i}`).toBe('lost');
        expect(s.cause).toBe(d === 'calm' ? 'mistakes' : 'time');
        expect(endlessStars(s), `${d} #${i}: ${s.score}`).toBeLessThanOrEqual(1);
      }
    }
  });
});
