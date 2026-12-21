import { describe, expect, it } from 'vitest';
import { randInt } from '../../kit/rng';
import { botPress } from './bot';
import { configForEndless, configFromLevel } from './config';
import {
  NEXT_DELAY_MS, STEP_MS, board, canRescue, canUndo, createGame, hint, judgeNow, press, rescue, tick, undo,
} from './game';
import { LEVELS, levelById } from './levels';
import { adventureStars } from './scoring';
import { anyMove, carried, isSorted, moved, solve } from './solver';
import type { GameConfig, GameState, Move, SortEvent } from './types';

/*
 * The Baskets can always be finished (D-171): a board played into a dead end is found out, the child is told, and the
 * way back brings the board to one that can be sorted, from which the bot finishes it. Random games on every level and
 * in endless check that no board is ever left with no way on and no way back.
 */

/** Every move the rules allow on the board as it is. */
function movesOn(s: GameState): Move[] {
  const b = board(s);
  const out: Move[] = [];
  for (let from = 0; from < b.length; from++) for (let to = 0; to < b.length; to++) if (carried(b, from, to)) out.push({ from, to });
  return out;
}

/** A move made as a child makes it: two presses. */
function play(s: GameState, m: Move): SortEvent[] {
  return [...press(s, m.from), ...press(s, m.to)];
}

/** Whether `way` played from the board as it is sorts it. */
function sorts(s: GameState, way: readonly Move[]): boolean {
  let b = board(s);
  for (const m of way) {
    const k = carried(b, m.from, m.to);
    if (!k) return false;
    b = moved(b, m.from, m.to, k);
  }
  return isSorted(b);
}

/** No limit of moves or time: these tests are about the board, and a long random game would otherwise end on them. */
function unlimited(s: GameState): void {
  s.limits = { ...s.limits, moveLimit: 0, timeLimitMs: 0 };
}

/**
 * The promise, checked on the board as it is (judged first): it is sorted, or a way on is known and really sorts it
 * (and a hint would show its first move), or the board is dead and the way back is offered.
 */
function checkFooting(s: GameState, what: string): void {
  judgeNow(s);
  if (isSorted(board(s))) return;
  if (s.verdict === 'open') {
    expect(s.way, what).not.toBeNull();
    expect(sorts(s, s.way!), what).toBe(true);
    expect(canRescue(s), what).toBe(false);
  } else {
    expect(s.verdict, what).toBe('dead');
    // the solver agrees: there is no way from here
    expect(solve(board(s)), what).toBeNull();
    expect(canRescue(s), what).toBe(true);
  }
}

/** Takes the way back and checks it: free, no thing uncovered, and the board it leaves can be sorted. */
function checkRescue(s: GameState, what: string): void {
  const undos = s.undosLeft;
  const moves = s.moves;
  const hidden = s.hidden.slice();
  const ev = rescue(s);
  expect(ev.some((e) => e.type === 'rescue'), what).toBe(true);
  expect(ev.some((e) => e.type === 'reveal'), what).toBe(false);
  // nothing under a cloth comes out (back at the deal, the cloths are as they were dealt)
  s.hidden.forEach((h, i) => expect(h, `${what} cloth ${i}`).toBeGreaterThanOrEqual(hidden[i]!));
  expect(s.undosLeft, what).toBe(undos);
  expect(s.moves, what).toBe(moves);
  expect(s.verdict, what).toBe('open');
  expect(sorts(s, s.way!), what).toBe(true);
  expect(solve(board(s)), what).not.toBeNull();
}

/** The bot finishes the puzzle on the board (the adventure is won; in endless the puzzle is sorted). */
function botFinishes(s: GameState, what: string): void {
  const solved = s.solved;
  for (let i = 0; i < 400 && s.status === 'playing' && s.solved === solved; i++) {
    const b = botPress(s);
    expect(b, what).not.toBeNull();
    press(s, b!);
  }
  expect(s.solved, what).toBe(solved + 1);
}

/**
 * A child pressing at random (`seed`): legal moves picked at random, every board checked; on a dead board a few more
 * moves are made now and then (a child does not stop at once), and then the way back is taken. Ends with the bot
 * finishing the puzzle from where the child left it. Returns how many dead ends were met.
 */
function wander(s: GameState, seed: number, steps: number, what: string): number {
  const r = { rng: seed >>> 0 };
  let deadEnds = 0;
  unlimited(s);
  for (let i = 0; i < steps && s.status === 'playing' && !isSorted(board(s)); i++) {
    checkFooting(s, `${what} step ${i}`);
    if (s.verdict === 'dead') {
      deadEnds++;
      const options = movesOn(s);
      // a move more into the dead end, half the time, while there is one
      if (options.length && randInt(r, 2) === 0) { play(s, options[randInt(r, options.length)]!); continue; }
      checkRescue(s, `${what} step ${i}`);
      continue;
    }
    const options = movesOn(s);
    expect(options.length, `${what} step ${i}: an open board has a move`).toBeGreaterThan(0);
    play(s, options[randInt(r, options.length)]!);
  }
  checkFooting(s, `${what} end`);
  if (s.verdict === 'dead') checkRescue(s, `${what} end`);
  if (!isSorted(board(s))) botFinishes(s, what);
  return deadEnds;
}

/** A level that has met a dead end, found by a random game from its deal: the moves that lead there. */
function deadEndOf(id: string, seed = 1): Move[] {
  for (let tryN = 0; tryN < 200; tryN++) {
    const s = createGame(configFromLevel(levelById(id)!));
    unlimited(s);
    const r = { rng: (seed + tryN * 7919) >>> 0 };
    const made: Move[] = [];
    for (let i = 0; i < 40 && s.status === 'playing'; i++) {
      const options = movesOn(s);
      if (!options.length) break;
      const m = options[randInt(r, options.length)]!;
      play(s, m);
      made.push(m);
      judgeNow(s);
      if (s.verdict === 'dead') return made;
    }
  }
  throw new Error(`no dead end found on ${id}`);
}

describe('a dead end', () => {
  it('is found after the move that makes it, said once, and the undo key turns into the way back, past the undos’ count', () => {
    const way = deadEndOf('u2-2');
    const s = createGame(configFromLevel(levelById('u2-2')!));
    for (const m of way.slice(0, -1)) { play(s, m); judgeNow(s); }
    expect(s.verdict).toBe('open');
    expect(canRescue(s)).toBe(false);
    // the undos are all spent: an undo alone could not help now
    s.undosLeft = 0;
    const ev = play(s, way[way.length - 1]!);
    // a move off the known way: the board is judged afresh
    expect(s.verdict === null || ev.some((e) => e.type === 'stuck')).toBe(true);
    const said = judgeNow(s);
    if (!ev.some((e) => e.type === 'stuck')) expect(said).toEqual([{ type: 'dead' }]);
    expect(judgeNow(s)).toEqual([]);
    expect(s.verdict).toBe('dead');
    expect(canUndo(s)).toBe(false);
    expect(canRescue(s)).toBe(true);
    // a hint on a lost board points to the way back and spends nothing
    expect(hint(s)).toEqual([{ type: 'noWay' }]);
    expect(s.hintsLeft).toBe(3);
    checkRescue(s, 'u2-2');
    expect(s.rescues).toBe(1);
    // from where it was brought back, the bot finishes the level
    botFinishes(s, 'u2-2');
    expect(s.status).toBe('won');
  });

  it('is found at once where no move is left at all', () => {
    // the top of basket 1 onto basket 0: then both tops are of kinds that do not go on each other, and no basket is empty
    const s = createGame(configFromLevel(levelById('u1-1')!));
    let n = 0;
    s.kindOf = [];
    const kinds = [[0, 1], [1, 0, 1]];
    s.baskets = kinds.map((b) => b.map((k) => { s.kindOf.push(k); return n++; }));
    s.hidden = [0, 0];
    s.history = [];
    s.verdict = null;
    s.way = null;
    s.boardId++;
    unlimited(s);
    expect(anyMove(board(s))).toBe(true);
    const ev = play(s, { from: 1, to: 0 });
    expect(ev.map((e) => e.type)).toContain('stuck');
    expect(s.verdict).toBe('dead');
    expect(canRescue(s)).toBe(true);
  });

  it('a rescue keeps the moves made, spends no undo and takes no star', () => {
    const way = deadEndOf('u1-7');
    const s = createGame(configFromLevel(levelById('u1-7')!));
    for (const m of way) play(s, m);
    judgeNow(s);
    expect(s.verdict).toBe('dead');
    const moves = s.moves;
    rescue(s);
    expect(s.moves).toBe(moves);
    expect(s.undosLeft).toBe(5);
    botFinishes(s, 'u1-7');
    // the stars are counted on the moves alone, as an undo's are: the rescue itself takes none
    expect(adventureStars(s)).toBe(1 + (s.moves <= s.limits.two ? 1 : 0) + (s.moves <= s.limits.three ? 1 : 0));
  });

  it('undo still works as before on a board that can be sorted, and a board judged again after it', () => {
    const s = createGame(configFromLevel(levelById('u1-4')!));
    const m = movesOn(s)[0]!;
    play(s, m);
    undo(s);
    expect(s.verdict).toBeNull();
    judgeNow(s);
    expect(s.verdict).toBe('open');
    expect(canRescue(s)).toBe(false);
  });
});

describe('a hint', () => {
  it('is always the first move of a real way to a sorted board, and following hints sorts every level', () => {
    for (const def of LEVELS) {
      const s = createGame(configFromLevel(def));
      unlimited(s);
      // a few wrong turnings first, then hint after hint (more than the three a puzzle allows)
      const r = { rng: 5 };
      for (let i = 0; i < 4; i++) {
        judgeNow(s);
        if (s.verdict !== 'open') break;
        const options = movesOn(s);
        play(s, options[randInt(r, options.length)]!);
      }
      judgeNow(s);
      if (s.verdict === 'dead') rescue(s);
      for (let i = 0; i < 60 && s.status === 'playing'; i++) {
        s.hintsLeft = 3;
        const ev = hint(s);
        const shown = ev.find((e) => e.type === 'hint');
        expect(shown, `${def.id} hint ${i}`).toBeDefined();
        expect(sorts(s, s.way!), def.id).toBe(true);
        expect(s.hint, def.id).toEqual(s.way![0]);
        play(s, s.hint!);
      }
      expect(s.status, def.id).toBe('won');
    }
  });
});

describe('random games never leave a child with no way on and no way back', () => {
  it.each(LEVELS.map((l) => [l.id, l] as const))('%s', (id, def) => {
    let deadEnds = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const s = createGame(configFromLevel(def));
      deadEnds += wander(s, seed * 104729, 80, `${id} #${seed}`);
      expect(s.status, `${id} #${seed}`).toBe('won');
    }
    // (one spare basket: random play meets dead ends; it is checked that it does, so the test tests something)
    if (def.spares === 1) expect(deadEnds, id).toBeGreaterThan(0);
  }, 60_000);

  it.each(['calm', 'classic', 'turbo'] as const)('endless %s, puzzle after puzzle as they grow', (d) => {
    let deadEnds = 0;
    for (const seed of [3, 4]) {
      const cfg: GameConfig = configForEndless(d, seed);
      const s = createGame(cfg);
      for (let puzzle = 1; puzzle <= 9 && s.status === 'playing'; puzzle++) {
        expect(s.puzzle).toBe(puzzle);
        deadEnds += wander(s, seed * 31 + puzzle, 60, `${d} #${seed} puzzle ${puzzle}`);
        // the next puzzle comes a moment after
        for (let i = 0; i < NEXT_DELAY_MS / STEP_MS + 2 && s.puzzle === puzzle; i++) tick(s);
      }
      expect(s.puzzle, `${d} #${seed}`).toBe(10);
    }
    if (d === 'turbo') expect(deadEnds).toBeGreaterThan(0);
  }, 60_000);
});
