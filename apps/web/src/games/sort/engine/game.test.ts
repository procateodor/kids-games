import { describe, expect, it } from 'vitest';
import { configForEndless, configFromLevel, limitsOf, specFor } from './config';
import { boardOf, dealPuzzle } from './deal';
import { NEXT_DELAY_MS, board, createGame, hint, isDone, press, resetPuzzle, tick, topRun, undo } from './game';
import { LEVELS } from './levels';
import { adventureStars, outcomeOf, stillToWin } from './scoring';
import { CAP, anyMove, carried, isSorted, moved, pack, solve } from './solver';
import type { GameState, PuzzleSpec } from './types';

const level = (id: string) => LEVELS.find((l) => l.id === id)!;

/** A run whose board is set by hand: `kinds` are the baskets from the bottom up, `hidden` how many of each lie under a cloth. */
function rig(kinds: number[][], hidden: number[] = kinds.map(() => 0), id = 'u1-1'): GameState {
  const s = createGame(configFromLevel(level(id)));
  let n = 0;
  s.kindOf = [];
  s.baskets = kinds.map((b) => b.map((k) => { s.kindOf.push(k); return n++; }));
  s.hidden = hidden.slice();
  s.held = null;
  s.history = [];
  s.moves = 0;
  s.done = s.baskets.filter((_, i) => isDone(s, i)).length;
  s.spec = { ...s.spec, kinds: kinds.filter((b) => b.length).length };
  // a board set by hand is not the deal: it is judged afresh
  s.verdict = null;
  s.way = null;
  s.boardId++;
  return s;
}

/** Every move of a breadth-first search, for checking that A* finds the shortest way on small boards. */
function bfs(start: number[]): number {
  const seen = new Set<string>([[...start].sort((a, b) => a - b).join()]);
  let level = [start];
  for (let depth = 0; level.length; depth++) {
    const next: number[][] = [];
    for (const b of level) {
      if (isSorted(b)) return depth;
      for (let from = 0; from < b.length; from++) {
        for (let to = 0; to < b.length; to++) {
          const k = carried(b, from, to);
          if (!k) continue;
          const nb = moved(b, from, to, k);
          const key = [...nb].sort((x, y) => x - y).join();
          if (seen.has(key)) continue;
          seen.add(key);
          next.push(nb);
        }
      }
    }
    level = next;
  }
  return -1;
}

describe('the rule of a move', () => {
  it('takes the top run onto an empty basket or onto its own kind, as much of it as fits', () => {
    const b = [pack([0, 1, 1]), pack([2, 1]), pack([]), pack([1, 1, 1, 2]), pack([2, 2, 2])];
    expect(carried(b, 0, 1)).toBe(2); // two of kind 1 onto a 1, room for two
    expect(carried(b, 0, 2)).toBe(2); // onto the empty basket
    expect(carried(b, 0, 4)).toBe(0); // onto another kind
    expect(carried(b, 3, 4)).toBe(1); // a full basket gives its top
    expect(carried(b, 4, 3)).toBe(0); // nothing goes onto a full basket
    expect(carried(b, 2, 0)).toBe(0); // nothing comes out of an empty one
    expect(carried(b, 0, 0)).toBe(0);
  });

  it('never lifts a thing still under the cloth with the one on it', () => {
    // basket 0: kind 1 over a hidden kind 1: only the top one goes
    const b = [pack([1, 1], 1), pack([])];
    expect(carried(b, 0, 1)).toBe(1);
    const after = moved(b, 0, 1, 1);
    // the one under it is uncovered
    expect(carried(after, 0, 1)).toBe(1);
  });

  it('sees a board as sorted only when every basket is empty or four of a kind', () => {
    expect(isSorted([pack([1, 1, 1, 1]), pack([]), pack([0, 0, 0, 0])])).toBe(true);
    expect(isSorted([pack([1, 1, 1]), pack([1])])).toBe(false);
    expect(anyMove([pack([1, 1, 1, 1]), pack([0, 0, 0, 0])])).toBe(false);
  });
});

describe('the solver', () => {
  it('finds the shortest way, as a breadth-first search does, on small deals', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const spec: PuzzleSpec = { kinds: 3, spares: 2, cloths: 0, par: [1, 99], luck: 1 };
      const d = dealPuzzle(spec, seed);
      const start = boardOf(d.baskets, d.hidden);
      expect(d.solution.length, `seed ${seed}`).toBe(bfs(start));
    }
  });

  it('its moves, played one after another, sort the board', () => {
    for (const def of LEVELS) {
      const s = createGame(configFromLevel(def));
      let b = board(s);
      for (const m of s.deal.solution) {
        const k = carried(b, m.from, m.to);
        expect(k, def.id).toBeGreaterThan(0);
        b = moved(b, m.from, m.to, k);
      }
      expect(isSorted(b), def.id).toBe(true);
    }
  });

  it('says so when there is no way out', () => {
    // two baskets, each full of the other's kind at the bottom: nothing can move
    expect(solve([pack([0, 1, 0, 1]), pack([1, 0, 1, 0])])).toBeNull();
  });
});

describe('a press', () => {
  it('lifts the top run at once, puts it back on the same basket, and moves it where it may go', () => {
    const s = rig([[0, 1, 1], [2, 1], [], [0, 2, 2, 2], [0, 0]]);
    expect(press(s, 0)).toEqual([{ type: 'lift', basket: 0, things: [2, 1] }]);
    expect(s.held).toBe(0);
    expect(press(s, 0)).toEqual([{ type: 'putBack', basket: 0 }]);
    expect(s.held).toBeNull();
    expect(s.moves).toBe(0);
    press(s, 0);
    const ev = press(s, 1);
    expect(ev[0]).toMatchObject({ type: 'move', from: 0, to: 1, kind: 1, things: [1, 2], back: [] });
    expect(s.baskets[1]!.map((t) => s.kindOf[t])).toEqual([2, 1, 1, 1]);
    expect(s.moves).toBe(1);
  });

  it('keeps the run lifted where it cannot go, and says so; an empty basket has nothing to lift', () => {
    const s = rig([[0, 1], [2, 2], []]);
    expect(press(s, 2)).toEqual([{ type: 'wrong', basket: 2 }]);
    expect(s.held).toBeNull();
    press(s, 0);
    expect(press(s, 1)).toEqual([{ type: 'wrong', basket: 1 }]);
    expect(s.held).toBe(0);
    expect(s.moves).toBe(0);
  });

  it('moves as many of a run as fit, and the rest go back down', () => {
    const s = rig([[0, 1, 1, 1], [1, 1, 1], [0, 0, 0], []]);
    press(s, 0);
    const ev = press(s, 1);
    expect(ev[0]).toMatchObject({ type: 'move', things: [3], back: [2, 1] });
    expect(ev.some((e) => e.type === 'done' && e.basket === 1)).toBe(true);
    expect(s.baskets[0]!.length).toBe(3);
  });

  it('a basket that is done cheers and cannot be lifted from', () => {
    const s = rig([[1, 1, 1, 1], [0, 0], [0, 0]]);
    expect(press(s, 0)).toEqual([{ type: 'cheer', basket: 0 }]);
    expect(s.held).toBeNull();
  });

  it('takes a thing from a basket under a cloth and shows the one under it', () => {
    const s = rig([[0, 2, 1, 1], [1, 1], []], [3, 0, 0]);
    // only the top is in sight: one thing is lifted, not two
    expect(topRun(s, 0)).toEqual([3]);
    press(s, 0);
    const ev = press(s, 1);
    expect(ev).toContainEqual({ type: 'reveal', basket: 0, thing: 2 });
    expect(s.hidden[0]).toBe(2);
  });

  it('sorting the last basket wins the level', () => {
    const s = rig([[0, 0, 0, 0], [1, 1, 1], [1], []]);
    press(s, 2);
    const ev = press(s, 1);
    expect(ev.map((e) => e.type)).toEqual(['move', 'done', 'win']);
    expect(s.status).toBe('won');
    expect(press(s, 0)).toEqual([]);
  });
});

describe('the helpers', () => {
  it('undo takes the last move back, and the move stays counted; there are five a puzzle', () => {
    const s = rig([[0, 1], [1], [], [0, 0, 0]]);
    press(s, 0); press(s, 1);
    expect(s.moves).toBe(1);
    const ev = undo(s);
    expect(ev[0]).toMatchObject({ type: 'undo', from: 1, to: 0 });
    expect(s.baskets.map((b) => b.length)).toEqual([2, 1, 0, 3]);
    expect(s.moves).toBe(1);
    expect(s.undosLeft).toBe(4);
    expect(undo(s)).toEqual([]);
  });

  it('undo takes a finished basket back, with its points', () => {
    const s = rig([[0, 1], [1, 1, 1], [], [0, 0, 0]]);
    press(s, 0); press(s, 1);
    expect(s.done).toBe(1);
    const score = s.score;
    undo(s);
    expect(s.done).toBe(0);
    expect(s.score).toBe(score - 50);
  });

  it('a hint shows a first move of a shortest way and costs the third star', () => {
    const s = createGame(configFromLevel(level('u1-4')));
    const ev = hint(s);
    expect(ev[0]).toMatchObject({ type: 'hint' });
    expect(s.hint).not.toBeNull();
    expect(carried(board(s), s.hint!.from, s.hint!.to)).toBeGreaterThan(0);
    expect(s.hintsLeft).toBe(2);
    // played from there by the solver, the level is won in the par, and yet not with three stars
    for (const m of solve(board(s))!) { press(s, m.from); press(s, m.to); }
    expect(s.status).toBe('won');
    expect(s.moves).toBe(s.limits.par);
    expect(adventureStars(s)).toBe(2);
  });

  it('a hint where no way is left spends nothing, and says the board is lost', () => {
    const s = rig([[0, 1, 0, 1], [1, 0, 1, 0]]);
    expect(hint(s)).toEqual([{ type: 'dead' }, { type: 'noWay' }]);
    expect(s.hintsLeft).toBe(3);
  });

  it('putting the board back as dealt keeps the moves made', () => {
    const s = createGame(configForEndless('calm', 4));
    const dealt = s.baskets.map((b) => b.slice());
    const m = s.deal.solution[0]!;
    press(s, m.from); press(s, m.to);
    expect(resetPuzzle(s)).toEqual([{ type: 'reset' }]);
    expect(s.baskets).toEqual(dealt);
    expect(s.moves).toBe(1);
  });
});

describe('limits', () => {
  it('the stars: three within a seventh over the par with no hint, two within a third, and a cloth gives two moves more', () => {
    expect(limitsOf({ kinds: 4, spares: 2, cloths: 0, par: [0, 0], luck: 1 }, 10)).toMatchObject({ three: 12, two: 13, moveLimit: 0, timeLimitMs: 0 });
    expect(limitsOf({ kinds: 6, spares: 1, cloths: 0, par: [0, 0], luck: 1 }, 20)).toMatchObject({ three: 23, two: 26 });
    expect(limitsOf({ kinds: 4, spares: 2, cloths: 2, par: [0, 0], luck: 1 }, 10)).toMatchObject({ three: 14, two: 15 });
  });

  it('what can still be won: the moves left for three stars and for two, and what the end gives is never less than was promised', () => {
    for (const id of ['u1-1', 'u1-4', 'u2-2', 'u3-1']) {
      for (const [waste, bulb] of [[0, 0], [0, 1], [1, 0], [3, 0], [9, 0]] as const) {
        const s = createGame(configFromLevel(level(id)));
        expect(stillToWin(s), id).toEqual({ three: s.limits.three, two: s.limits.two });
        // the first thing back and forth: moves made for nothing
        for (let i = 0; i < waste && s.status === 'playing'; i++) { const m = solve(board(s))![0]!; press(s, m.from); press(s, m.to); undo(s); }
        if (bulb) { hint(s); expect(stillToWin(s).three, id).toBeNull(); }
        for (const m of solve(board(s)) ?? []) {
          press(s, m.from); press(s, m.to);
          const { three, two } = stillToWin(s);
          if (s.status !== 'playing') break;
          expect([three, two], id).toEqual([s.hintsUsed || s.moves >= s.limits.three ? null : s.limits.three - s.moves, s.moves >= s.limits.two ? null : s.limits.two - s.moves]);
        }
        if (s.status !== 'won') continue;
        const { three, two } = stillToWin(s);
        expect(adventureStars(s), `${id}, ${waste} wasted, ${bulb} hints`).toBe(three !== null ? 3 : two !== null ? 2 : 1);
      }
    }
  });

  it('a counted level is lost when its moves run out', () => {
    const s = rig([[0, 1, 0, 1], [1, 0, 1, 0], [], []], undefined, 'u2-2');
    s.limits = { ...s.limits, moveLimit: 5 };
    // a thing back and forth between the two empty baskets: moves spent, nothing sorted
    press(s, 0); press(s, 2);
    for (let i = 0; s.status === 'playing' && i < 20; i++) { const [a, c] = i % 2 ? [3, 2] : [2, 3]; press(s, a); press(s, c); }
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('moves');
    expect(s.moves).toBe(5);
    expect(outcomeOf(s).stars).toBe(0);
    expect(createGame(configFromLevel(level('u2-2'))).limits.moveLimit).toBeGreaterThan(0);
  });

  it('a clocked level is lost when its time runs out', () => {
    const s = createGame(configFromLevel(level('u3-3')));
    while (s.status === 'playing') tick(s);
    expect(s.cause).toBe('time');
    expect(Math.round(s.timeMs)).toBe(s.limits.timeLimitMs);
  });
});

describe('endless', () => {
  it('deals the next puzzle a moment after one is sorted, a kind more every two', () => {
    const s = createGame(configForEndless('classic', 9));
    expect(s.spec.kinds).toBe(3);
    for (let n = 1; n <= 3; n++) {
      for (const m of solve(board(s))!) { press(s, m.from); press(s, m.to); }
      expect(s.nextAtMs).toBeGreaterThan(0);
      // nothing can be pressed while the sorted puzzle is shown
      expect(press(s, 0)).toEqual([]);
      let ev: ReturnType<typeof tick> = [];
      for (let i = 0; i < (NEXT_DELAY_MS / 16) + 2 && !ev.length; i++) ev = tick(s);
      expect(ev).toEqual([{ type: 'next', puzzle: n + 1 }]);
      expect(s.moves).toBe(0);
    }
    expect(s.solved).toBe(3);
    expect(s.spec.kinds).toBe(specFor(s.cfg, 4).kinds);
    expect(specFor(s.cfg, 4).kinds).toBe(4);
    expect(s.score).toBeGreaterThan(0);
  });

  it('a puzzle allows its moves (a quarter again as many as the par, and a few) and, but in calm, its time', () => {
    const calm = createGame(configForEndless('calm', 1));
    expect(calm.limits.moveLimit).toBe(Math.ceil(calm.limits.par * 1.25) + 4);
    expect(calm.limits.timeLimitMs).toBe(0);
    const turbo = createGame(configForEndless('turbo', 1));
    expect(turbo.spec).toMatchObject({ kinds: 4, spares: 1 });
    expect(turbo.limits.timeLimitMs).toBeGreaterThan(0);
  });

  it('the things never come in more than four to a basket, nor a basket done at the deal', () => {
    for (const d of ['calm', 'classic', 'turbo'] as const) {
      const s = createGame(configForEndless(d, 3));
      expect(s.baskets.every((b) => b.length === 0 || b.length === CAP)).toBe(true);
      expect(s.baskets.some((_, i) => isDone(s, i))).toBe(false);
    }
  });
});
