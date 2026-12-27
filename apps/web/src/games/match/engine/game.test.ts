import { describe, expect, it } from 'vitest';
import { ARMY, EVERY, FEAST_LEVEL, NO_WANT, adjacent, bestFar, applyGravity, applyPlan, bestMove, canSwap, copyBoard, deal, findGroups, findMoves, hasMove, lineAt, moveValue, refill, resolve, BEE_CALLS, PACE, SWARM, TWO_BEES, lonely, shotOf, shotsFor, shuffle, specialOf, swapCells } from './board';
import { botMove, BOT_THINK } from './bot';
import { configForEndless, configFromLevel, ENDLESS } from './config';
import { BOOST, BOOSTS, GOLDEN, HARVEST, HINT_STEPS, POINTS, STEPS, STEP_MS, applyBoosts, atRest, cancel, createGame, goalCount, hasCell, kindsAt, moveCursor, multiplier, neighbour, press, reachOf, reaches, setOff, swap, swipe, tapCell, tick, wantOf } from './game';
import { levelById } from './levels';
import { adventureStars, endlessStars, goalProgress, movesSpared, outcomeOf, xpFor, XP } from './scoring';
import { BEE, BEES, BIG, COL, CRATE, EMPTY, GOLD, HIVE, HOLE, JAR, ROW, SWEEP, type Board, type GameConfig, type GameEvent, type GameState, type Goal } from './types';

/** A crate from a drawing: a–f a kind (a capital: on a leaf), `.` empty, `~` empty on a leaf, `#` no cell, `X` a little crate, `R` the hive, `*` the bee. */
function board(rows: string[]): Board {
  const w = rows[0]!.length;
  const b: Board = { w, h: rows.length, kind: [], special: [], leaf: [] };
  rows.join('').split('').forEach((ch) => {
    const low = ch.toLowerCase();
    b.kind.push(ch === '#' ? HOLE : ch === 'X' ? CRATE : ch === 'R' ? HIVE : ch === '*' ? BEE : ch === '.' || ch === '~' ? EMPTY : 'abcdef'.indexOf(low));
    b.special.push(0);
    b.leaf.push(ch === '~' || (ch !== low && ch !== 'X' && ch !== 'R') ? 1 : 0);
  });
  return b;
}
const at = (b: Board, col: number, row: number): number => row * b.w + col;
const show = (b: Board): string[] => Array.from({ length: b.h }, (_, r) => b.kind.slice(r * b.w, (r + 1) * b.w).map((k) => (k === HOLE ? '#' : k === CRATE ? 'X' : k === HIVE ? 'R' : k === BEE ? '*' : k === EMPTY ? '.' : 'abcdef'[k])).join(''));

const cfg = (over: Partial<GameConfig> = {}): GameConfig => ({
  mode: 'adventure', levelId: 't', seed: 7, shape: ['......', '......', '......', '......', '......', '......'], stamps: [], kinds: 4, moves: 10,
  goals: [{ type: 'score', n: 100000 }], specials: EVERY, hintSteps: HINT_STEPS, par: { score: 100, moves: 2 }, ...over,
});
/** A run whose crate is the drawing (the deal is thrown away). */
function game(rows: string[], over: Partial<GameConfig> = {}): GameState {
  const s = createGame(cfg({ shape: rows.map((r) => r.replace(/[^#X]/g, '.')), ...over }));
  const b = board(rows);
  for (let i = 0; i < b.kind.length; i++) { s.kind[i] = b.kind[i]!; s.special[i] = 0; s.leaf[i] = b.leaf[i]!; }
  s.leavesTotal = s.leavesLeft = b.leaf.reduce((n, l) => n + l, 0);
  return s;
}
/** Steps the run until it is at rest again (or over), gathering what was reported. */
function run(s: GameState, max = 3000): GameEvent[] {
  const all: GameEvent[] = [];
  for (let n = 0; n < max; n++) {
    all.push(...tick(s));
    if (s.status !== 'playing' || (atRest(s) && n > 0)) break;
  }
  return all;
}
const types = (events: GameEvent[]) => events.map((e) => e.type);
/** A crate with no match and no move in it: three kinds (c, d, e) in slanting stripes. Rows are then drawn over it. */
const quiet = (w: number, h: number, over: Record<number, string> = {}): string[] =>
  Array.from({ length: h }, (_, y) => over[y] ?? Array.from({ length: w }, (_, x) => 'cde'[(x + y) % 3]).join(''));
/** The same with one move in it: the drop in the third row swapped with the apple on its right lines three apples up. */
const ONE_MOVE = quiet(4, 4, { 2: 'aaba' });
const FROM = 10;
const TO = 11;

describe('the crate: lines and matches', () => {
  it('measures a line across and down, only of fruit', () => {
    const b = board(['aaab', 'bcdb', 'cdcb', 'X#R.']);
    expect(lineAt(b, 0, true)).toBe(3);
    expect(lineAt(b, 1, false)).toBe(1);
    expect(lineAt(b, 3, false)).toBe(3);
    expect(lineAt(b, at(b, 0, 3), true)).toBe(0);
    expect(lineAt(b, at(b, 2, 3), true)).toBe(0);
  });

  it('finds lines of three or more and joins the ones that cross', () => {
    expect(findGroups(board(['abab', 'baba', 'abab']))).toEqual([]);
    const line = findGroups(board(['aaaa', 'bcbc', 'cbcb']));
    expect(line).toHaveLength(1);
    expect(line[0]).toMatchObject({ kind: 0, cells: [0, 1, 2, 3], len: 4, horiz: true, cross: -1 });
    const ell = findGroups(board(['abcb', 'acbc', 'aaab']));
    expect(ell).toHaveLength(1);
    expect(ell[0]!.cells).toEqual([0, 4, 8, 9, 10]);
    expect(ell[0]!.cross).toBe(8);
    const two = findGroups(board(['aaab', 'cdcb', 'dcdb']));
    expect(two.map((g) => g.kind).sort()).toEqual([0, 1]);
    expect(two.find((g) => g.kind === 1)!.horiz).toBe(false);
  });

  it('names the special a match leaves, by how far the level has come', () => {
    const three = { kind: 0, cells: [0, 1, 2], len: 3, horiz: true, cross: -1, arms: 0, square: false };
    const four = { ...three, cells: [0, 1, 2, 3], len: 4 };
    const fourDown = { ...four, horiz: false };
    const five = { ...three, cells: [0, 1, 2, 3, 4], len: 5 };
    const ell = { ...three, cells: [0, 1, 2, 5, 8], cross: 2, arms: 2 };
    const cross = { ...ell, arms: 4 };
    const square = { ...three, cells: [0, 1, 3, 4], len: 0, square: true };
    const tee4 = { ...four, cross: 1 };
    // the levels: 0 none, 1 the hedgehog, 2 the bee too, 3 the squirrel, 4 the jars, 5 the hive
    const grows = (g: typeof three) => [0, 1, 2, 3, 4, EVERY].map((level) => specialOf(g, level));
    expect(grows(three)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(grows(four)).toEqual([0, ROW, ROW, ROW, ROW, ROW]);
    // four in a line are never for nothing: until the squirrel is known the hedgehog comes; five bring the best of those known
    expect(grows(fourDown)).toEqual([0, ROW, ROW, COL, COL, COL]);
    expect(grows(five)).toEqual([0, ROW, ROW, ROW, BIG, HIVE]);
    expect(grows(ell)).toEqual([0, 0, 0, 0, JAR, JAR]);
    expect(grows(cross)).toEqual([0, 0, 0, 0, BIG, BIG]);
    expect(grows(square)).toEqual([0, 0, BEE, BEE, BEE, BEE]);
    expect(specialOf(tee4, 1)).toBe(ROW);
    expect(specialOf(tee4, 4)).toBe(JAR);
    // four in a line with a square on it is the runner; five in a line is always the hive
    expect(specialOf({ ...four, square: true }, EVERY)).toBe(ROW);
    expect(specialOf({ ...cross, len: 5 }, EVERY)).toBe(HIVE);
  });

  it('knows which cells are neighbours and swaps them whole', () => {
    const b = board(['abc', 'def']);
    expect(adjacent(b, 0, 1)).toBe(true);
    expect(adjacent(b, 0, 3)).toBe(true);
    expect(adjacent(b, 2, 3)).toBe(false);
    expect(adjacent(b, 0, 4)).toBe(false);
    b.special[0] = ROW;
    swapCells(b, 0, 1);
    expect(show(b)).toEqual(['bac', 'def']);
    expect(b.special.slice(0, 2)).toEqual([0, ROW]);
  });
});

describe('the crate: moves', () => {
  it('takes a swap only when it makes a match or sets a special off', () => {
    const b = board(['aaba', 'cdcd', 'dcdc']);
    expect(canSwap(b, 2, 3)).toBe(true);
    expect(canSwap(b, 0, 1)).toBe(false);
    expect(canSwap(b, 4, 5)).toBe(false);
    expect(canSwap(b, 0, 5)).toBe(false);
    const holes = board(['a#', 'Xb']);
    expect(canSwap(holes, 0, 1)).toBe(false);
    expect(canSwap(holes, 0, 2)).toBe(false);
    const hive = board(['Rab', 'cdc']);
    expect(canSwap(hive, 0, 1)).toBe(true);
    const pair = board(['abc', 'cab']);
    expect(canSwap(pair, 0, 1)).toBe(false);
    pair.special[0] = ROW; pair.special[1] = JAR;
    expect(canSwap(pair, 0, 1)).toBe(true);
  });

  it('lists every legal move, and says when there is none', () => {
    expect(findMoves(board(quiet(6, 6)))).toEqual([]);
    const b = board(ONE_MOVE);
    expect(findMoves(b)).toEqual([FROM, TO]);
    expect(findMoves(b, true)).toEqual([FROM, TO]);
    expect(hasMove(b)).toBe(true);
    expect(hasMove(board(['abc', 'bca', 'cab']))).toBe(false);
  });
  it('deals a crate with no match and a move, keeping what a level drew', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const b = board(['......', '.aab..', '......', '......', '#....#', 'X....X']);
      deal(b, { rng: seed }, 4);
      expect(b.kind.includes(EMPTY)).toBe(false);
      expect(findGroups(b)).toEqual([]);
      expect(hasMove(b)).toBe(true);
      expect(show(b)[1]!.slice(1, 4)).toBe('aab');
      expect(b.kind[at(b, 0, 4)]).toBe(HOLE);
      expect(b.kind[at(b, 0, 5)]).toBe(CRATE);
    }
  });

  it('shuffles a stuck crate into one with a move, with the same pieces', () => {
    // five kinds in stripes two apart: no match and no move
    const b = board(Array.from({ length: 6 }, (_, y) => Array.from({ length: 6 }, (_, x) => 'abcde'[(x + 2 * y) % 5]).join('')));
    expect(findGroups(b)).toEqual([]);
    expect(hasMove(b)).toBe(false);
    const before = b.kind.slice().sort();
    b.special[0] = COL;
    shuffle(b, { rng: 5 }, 5);
    expect(findGroups(b)).toEqual([]);
    expect(hasMove(b)).toBe(true);
    expect(b.kind.slice().sort()).toEqual(before);
    expect(b.special.filter(Boolean)).toEqual([COL]);
  });
  it('deals afresh when no order of the pieces has a move', () => {
    const b = board(['ab', 'ba', '..', '..'].map((r) => r + '....'));
    for (let i = 0; i < b.kind.length; i++) if (b.kind[i] === EMPTY) b.kind[i] = HOLE;
    shuffle(b, { rng: 3 }, 4);
    // four cells in a square never hold a move: the crate is dealt again and left as it comes
    expect(b.kind.filter((k) => k >= 0)).toHaveLength(4);
  });
});

describe('the crate: a clearing', () => {
  it('picks a line of three and counts it by kind', () => {
    const b = board(['aaAb', 'cdcd']);
    const plan = resolve(b, findGroups(b), EVERY);
    expect(plan.count).toBe(3);
    expect(plan.picked).toEqual([3, 0, 0, 0, 0, 0]);
    expect(plan.leaves).toBe(1);
    expect(plan.spawns).toEqual([]);
    applyPlan(b, plan);
    expect(show(b)).toEqual(['...b', 'cdcd']);
    expect(b.leaf[2]).toBe(0);
  });

  it('leaves a line piece where the swap was, or in the middle of a chain match', () => {
    const b = board(['aaaa', 'cdcd']);
    expect(resolve(b, findGroups(b), 1, 3, 7).spawns).toEqual([{ i: 3, kind: 0, special: ROW }]);
    expect(resolve(b, findGroups(b), 1, 7, 1).spawns).toEqual([{ i: 1, kind: 0, special: ROW }]);
    expect(resolve(b, findGroups(b), 1).spawns).toEqual([{ i: 2, kind: 0, special: ROW }]);
    expect(resolve(b, findGroups(b), 0).spawns).toEqual([]);
    const plan = resolve(b, findGroups(b), 1, 3, 7);
    applyPlan(b, plan);
    expect(show(b)[0]).toBe('...a');
    expect(b.special[3]).toBe(ROW);
  });

  it('leaves a jar at the corner of an L and the hive for five in a line', () => {
    const ell = board(['abcb', 'acbc', 'aaab']);
    expect(resolve(ell, findGroups(ell), 4).spawns).toEqual([{ i: 8, kind: 0, special: JAR }]);
    const five = board(['aaaaa', 'bcbcb']);
    expect(resolve(five, findGroups(five), EVERY).spawns).toEqual([{ i: 2, kind: HIVE, special: 0 }]);
    expect(resolve(five, findGroups(five), 4).spawns).toEqual([{ i: 2, kind: 0, special: BIG }]);
  });

  it('sets a line piece off along its row or its column', () => {
    const b = board(['aaab', 'cdcd', 'dcdc']);
    b.special[1] = COL;
    const plan = resolve(b, findGroups(b), EVERY);
    expect(plan.blasts).toMatchObject([{ i: 1, fx: COL, size: 0 }]);
    expect(plan.count).toBe(5);
    const row = board(['bcdcb', 'aaadc', 'cdcdb']);
    row.special[at(row, 0, 1)] = ROW;
    expect(resolve(row, findGroups(row), EVERY).count).toBe(5);
  });

  it('sets a burst off round itself, and the specials it reaches in a chain', () => {
    const b = board(quiet(5, 5, { 2: 'aaaec' }));
    b.special[at(b, 1, 2)] = JAR;
    b.special[at(b, 2, 1)] = ROW;
    const plan = resolve(b, findGroups(b), EVERY);
    expect(plan.blasts.map((x) => x.fx)).toEqual([JAR, ROW]);
    // the 3 × 3 round the burst (9) and the two cells of the row beyond it
    expect(plan.count).toBe(11);
  });
  it('sweeps a kind with the hive, and the commonest kind when a blast reaches it', () => {
    const b = board(['Rab', 'aba', 'bcb']);
    const shots = shotsFor(b, 0, 1);
    expect(shots).toMatchObject([{ i: 1, fx: SWEEP, arg: 0 }]);
    swapCells(b, 0, 1);
    const plan = resolve(b, findGroups(b), EVERY, 0, 1, shots);
    expect(plan.picked[0]).toBe(3);
    expect(plan.count).toBe(4);
    const hit = board(['aaab', 'bRbc', 'cbcb']);
    hit.special[1] = COL;
    const chain = resolve(hit, findGroups(hit), EVERY);
    expect(chain.blasts.map((x) => x.fx)).toEqual([COL, SWEEP]);
    expect(chain.picked[1]).toBe(5);
    // or the kind the goal asks for, when it is hit or set off alone
    const alone = resolve(hit, [], EVERY, -1, -1, [shotOf(HIVE, 5)], { ...NO_WANT, pick: [0, 0, 5, 0, 0, 0] });
    expect(alone.picked).toEqual([0, 0, 3, 0, 0, 0]);
  });

  it('breaks the little crates beside a match and in a blast', () => {
    const b = board(['aaaX', 'XbcX', 'cbcb']);
    const plan = resolve(b, findGroups(b), 0);
    expect(plan.crates.sort()).toEqual([3, 4]);
    applyPlan(b, plan);
    expect(show(b)).toEqual(['....', '.bcX', 'cbcb']);
    const blast = board(['bXb', 'cac', 'bXb']);
    expect(resolve(blast, [], EVERY, -1, -1, [shotOf(COL, 4)]).crates).toEqual([1, 7]);
  });
});

describe('the helpers (D-282)', () => {
  /** A 7 × 7 crate with no match in it, helpers set in their cells: [col, row, helper]. */
  const crate = (...helpers: Array<[number, number, number]>): Board => {
    const b = board(quiet(7, 7));
    for (const [c, r, h] of helpers) { const i = at(b, c, r); if (h >= HIVE) b.kind[i] = h; else b.special[i] = h; }
    return b;
  };
  /** What the helpers at (3, 3) and (4, 3) do when they are swapped. */
  const together = (one: number, two: number, want = NO_WANT) => {
    const b = crate([3, 3, one], [4, 3, two]);
    const [i, j] = [at(b, 3, 3), at(b, 4, 3)];
    expect(canSwap(b, i, j)).toBe(true);
    const shots = shotsFor(b, i, j);
    swapCells(b, i, j);
    return { b, plan: resolve(b, [], EVERY, i, j, shots, want), j };
  };
  const alone = (h: number, want = NO_WANT) => { const b = crate([3, 3, h]); return resolve(b, [], EVERY, -1, -1, [shotOf(h, at(b, 3, 3))], want); };
  const cells = (plan: { clear: number[] }) => plan.clear.flatMap((c, i) => (c ? [i] : []));

  it('four in a square are a match, and call the bee', () => {
    const b = board(['aab', 'aac', 'cbc']);
    const g = findGroups(b);
    expect(g).toHaveLength(1);
    expect(g[0]).toMatchObject({ cells: [0, 1, 3, 4], len: 0, square: true });
    expect(resolve(b, g, EVERY, 4, 8).spawns).toEqual([{ i: 4, kind: BEE, special: 0 }]);
    // a swap that only makes a square is a move
    const m = board(['abc', 'aac', 'cad']);
    expect(canSwap(m, 1, 4)).toBe(false);
    const q = board(['aabc', 'badc', 'cbcd']);
    expect(canSwap(q, 4, 5)).toBe(false);
    q.kind[8] = 0;
    expect(canSwap(q, 4, 8)).toBe(true);
    // a line with a square on it is one match: all of it goes
    expect(findGroups(board(['aaab', 'aacb', 'cbca']))[0]!.cells).toEqual([0, 1, 2, 4, 5]);
  });

  it('a cross calls the big jar, an L and a T the jar', () => {
    const cross = board(['bab', 'aaa', 'cac']);
    expect(findGroups(cross)[0]).toMatchObject({ cross: 4, arms: 4 });
    expect(resolve(cross, findGroups(cross), EVERY).spawns).toEqual([{ i: 4, kind: 0, special: BIG }]);
    const tee = board(['aaa', 'bac', 'cab']);
    expect(findGroups(tee)[0]!.arms).toBe(3);
    expect(resolve(tee, findGroups(tee), EVERY).spawns).toEqual([{ i: 1, kind: 0, special: JAR }]);
  });

  it('each does its own thing by itself: a row, a column, 9 cells, 21 cells, a kind, three calls', () => {
    expect(cells(alone(ROW))).toEqual([21, 22, 23, 24, 25, 26, 27]);
    expect(cells(alone(COL))).toEqual([3, 10, 17, 24, 31, 38, 45]);
    expect(cells(alone(JAR))).toEqual([16, 17, 18, 23, 24, 25, 30, 31, 32]);
    expect(alone(BIG).count).toBe(21);
    expect(alone(HIVE).count).toBeGreaterThan(14);
    expect(alone(BEE).count).toBe(1 + BEE_CALLS);
  });

  it('the bee goes where the goal is: the kind asked for, a leaf, a little crate; never to another helper', () => {
    const want = { ...NO_WANT, pick: [0, 0, 0, 9, 0, 0] };
    expect(alone(BEE, want).picked).toEqual([0, 0, 0, 3, 0, 0]);
    const b = crate([3, 3, BEE], [2, 3, ROW]);
    b.leaf[48] = 1; b.kind[42] = CRATE;
    const plan = resolve(b, [], EVERY, -1, -1, [shotOf(BEE, 24)], { ...NO_WANT, leaves: true, crates: true });
    expect(plan.leaves).toBe(1);
    expect(plan.crates).toEqual([42]);
    expect(plan.clear[23]).toBe(0);
  });

  it('a pair does something of its own, and more than the two apart', () => {
    const both = [ROW, COL, JAR, BIG, HIVE, BEE];
    for (const one of both) for (const two of both) {
      const { plan, j } = together(one, two);
      const name = `${one} + ${two}`;
      const best = Math.max(alone(one).count, alone(two).count);
      expect(plan.count, name).toBeGreaterThan(best);
      expect(plan.blasts[0]!.i, name).toBe(j);
      // (the same whichever of the two was dragged)
      expect(Math.abs(plan.count - together(two, one).plan.count), name).toBeLessThanOrEqual(6);
      expect(plan.len, name).toBeLessThanOrEqual(PACE.most);
    }
  });

  it('two runners take a row and a column, a runner with a jar three lines, with a big one five', () => {
    expect(together(ROW, ROW).plan.blasts.map((x) => x.fx)).toEqual([ROW, COL]);
    expect(together(ROW, COL).plan.count).toBe(13);
    expect(together(ROW, JAR).plan).toMatchObject({ count: 21, blasts: [{ fx: ROW, size: 1 }] });
    expect(together(JAR, COL).plan).toMatchObject({ count: 21, blasts: [{ fx: COL, size: 1 }] });
    expect(together(BIG, ROW).plan).toMatchObject({ count: 35, blasts: [{ fx: ROW, size: 2 }] });
  });

  it('jars splash further together: 25 cells, then more, and two big ones nearly everything', () => {
    const n = [together(JAR, JAR), together(JAR, BIG), together(BIG, BIG)].map((x) => x.plan.count);
    expect(n[0]).toBe(25);
    expect(n[1]).toBeGreaterThan(n[0]!);
    expect(n[2]).toBeGreaterThan(n[1]!);
  });

  it('the bee carries a runner or a jar to where it does most, and calls after that', () => {
    const want = { ...NO_WANT, leaves: true };
    const b = crate([3, 3, BEE], [4, 3, ROW]);
    for (let x = 0; x < 7; x++) b.leaf[at(b, x, 6)] = 1;
    const shots = shotsFor(b, 24, 25);
    expect(shots).toMatchObject([{ fx: BEES, size: 1, turn: ROW }, { fx: 0 }]);
    swapCells(b, 24, 25);
    const plan = resolve(b, [], EVERY, 24, 25, shots, want);
    expect(plan.leaves).toBe(7);
    expect(Math.floor(plan.blasts[1]!.i / 7)).toBe(6);
    expect(plan.blasts[0]!.to[0]).toHaveLength(1 + BEE_CALLS);
  });

  it('two bees are three, a bee and a hive the whole swarm', () => {
    expect(together(BEE, BEE).plan.count).toBe(2 + TWO_BEES * BEE_CALLS);
    expect(together(HIVE, BEE).plan.count).toBe(2 + SWARM * BEE_CALLS);
  });

  it('the hive picks every fruit of the kind of the helper it meets, and four of them become such helpers that go off one after another', () => {
    const { plan, b, j } = together(HIVE, JAR);
    const kind = b.kind[at(b, 3, 3)]!;
    expect(plan.turned).toHaveLength(ARMY);
    expect(plan.turned.every((q) => q.special === JAR && b.kind[q.i] === kind)).toBe(true);
    b.kind.forEach((k, i) => { if (k === kind) expect(plan.clear[i], `${i}`).toBe(1); });
    const goes = plan.blasts.filter((x) => x.i !== j).map((x) => x.at);
    expect(new Set(goes).size).toBe(ARMY);
    // (the jars stand apart: hardly a fruit is taken twice)
    for (const p of plan.turned) for (const q of plan.turned) if (p !== q) expect(Math.hypot((p.i % 7) - (q.i % 7), Math.floor(p.i / 7) - Math.floor(q.i / 7))).toBeGreaterThan(2);
  });

  it('the hive\'s pairs are each a sight of their own: whole rows, whole columns, splashes here and there, a swarm; only two hives take the whole crate, and what lies under it', () => {
    const rows = together(HIVE, ROW).plan;
    const cols = together(HIVE, COL).plan;
    expect(new Set(rows.turned.map((q) => Math.floor(q.i / 7))).size).toBe(ARMY);
    expect(new Set(cols.turned.map((q) => q.i % 7)).size).toBe(ARMY);
    expect(rows.blasts.slice(1).every((x) => x.fx === ROW)).toBe(true);
    expect(cols.blasts.slice(1).every((x) => x.fx === COL)).toBe(true);
    const n = [BEE, JAR, ROW, COL, BIG].map((h) => together(HIVE, h).plan.count);
    for (const c of n) { expect(c).toBeGreaterThan(20); expect(c).toBeLessThan(46); }
    const b = crate([3, 3, HIVE], [4, 3, HIVE]);
    b.leaf.fill(1); b.kind[48] = CRATE;
    const shots = shotsFor(b, 24, 25);
    swapCells(b, 24, 25);
    const all = resolve(b, [], EVERY, 24, 25, shots);
    expect([all.count, all.leaves, all.crates]).toEqual([48, 48, [48]]);
  });

  it('the bee goes first to what no match can get to', () => {
    const b = board(['f#ab', '##bc', 'abcd', 'bcda']);
    expect(lonely(b, 0)).toBe(true);
    expect(lonely(b, 2)).toBe(false);
    b.kind[8] = BEE;
    b.leaf.fill(1);
    const call = (want: typeof NO_WANT) => resolve(b, [], EVERY, -1, -1, [shotOf(BEE, 8)], want).blasts[0]!.to[0]!;
    expect(call({ ...NO_WANT, leaves: true })[0]).toBe(0);
    // (where the goal does not ask for it, it is a fruit like any other)
    expect(call({ ...NO_WANT, pick: [0, 0, 0, 9, 0, 0] })[0]).not.toBe(0);
  });

  it('keeps the fruit of a helper that is carried, and the bee does not call where that will splash', () => {
    const b = crate([3, 3, BEE], [4, 3, JAR]);
    const kind = b.kind[25]!;
    const shots = shotsFor(b, 24, 25);
    expect(shots[0]).toMatchObject({ fx: BEES, turn: JAR, arg: kind });
    swapCells(b, 24, 25);
    const plan = resolve(b, [], EVERY, 24, 25, shots);
    expect(plan.blasts[1]).toMatchObject({ fx: JAR, arg: kind });
    // two used up, the jar's nine (or fewer, by an edge), and three more
    expect(plan.count).toBeGreaterThanOrEqual(BEE_CALLS + 9);
  });

  it('runs outward in time: the further a piece, the later it goes, and a helper it reaches goes off after that', () => {
    const plan = alone(ROW);
    expect(plan.at.slice(24, 28)).toEqual([0, 1, 2, 3].map((d) => PACE.gather + Math.round(d * PACE.run)));
    const b = crate([3, 3, ROW], [6, 3, COL]);
    const chain = resolve(b, [], EVERY, -1, -1, [shotOf(ROW, 24)]);
    expect(chain.blasts.map((x) => [x.i, x.at])).toEqual([[24, PACE.gather], [27, PACE.gather + Math.round(3 * PACE.run) + PACE.fuse]]);
    expect(chain.at[6]).toBeGreaterThan(chain.at[13]!);
    expect(chain.count).toBe(13);
  });

  it('is set off where it stands by a second tap, or a second press of the key or the button, for one move', () => {
    const start = () => { const s = game(quiet(5, 5, { 2: 'aadec', 3: 'cdaed' })); s.special[12] = ROW; return s; };
    const tap = start();
    tapCell(tap, 12);
    expect([tap.sel, tap.moves]).toEqual([12, 10]);
    expect(reachOf(tap, 12)).toEqual([10, 11, 12, 13, 14]);
    tapCell(tap, 12);
    expect(tap.want).toEqual({ a: 12, b: 12 });
    const events = [...tick(tap)];
    expect(types(events)).toEqual(['clear', 'blast']);
    expect(events[0]).toMatchObject({ count: 5, points: 50 });
    expect([tap.moves, tap.helped, tap.sel]).toEqual([9, 1, -1]);
    expect(outcomeOf(tap).powerUpsUsed).toBe(1); // (what the album's sticker for helpers set off goes by)
    const key = start();
    key.cursor = 12;
    press(key); press(key);
    expect(key.want).toEqual({ a: 12, b: 12 });
    // a plain fruit is only put down, and nothing goes off while the crate moves
    const plain = start();
    expect(setOff(plain, 0)).toBe(false);
    expect(reachOf(plain, 0)).toEqual([]);
    swap(plain, 12, 17);
    tick(plain);
    expect(setOff(plain, 12)).toBe(false);
  });

  it('remembers two taps on a helper while the crate still moves, follows it as it falls, and sets it off when all is at rest', () => {
    // a match below the hedgehog: it falls a row as the child taps it
    const s = game(quiet(6, 6, { 4: 'aabacd' }));
    s.special[at(s, 2, 2)] = ROW;
    const kind = s.kind[at(s, 2, 2)]!;
    swap(s, at(s, 2, 4), at(s, 3, 4));
    while (s.phase !== 'clear') tick(s);
    tapCell(s, at(s, 2, 2));
    expect(s.sel).toBe(at(s, 2, 2));
    while (s.phase === 'clear') tick(s);
    expect(s.sel).toBe(at(s, 2, 3));
    expect([s.kind[s.sel], s.special[s.sel]]).toEqual([kind, ROW]);
    tapCell(s, at(s, 2, 3));
    expect(s.want).toEqual({ a: at(s, 2, 3), b: at(s, 2, 3) });
    expect(s.hurry).toBe(true);
    const all: GameEvent[] = [];
    for (let n = 0; n < 900 && !types(all).includes('blast'); n++) all.push(...tick(s));
    expect(all.find((e) => e.type === 'blast')).toMatchObject({ fx: ROW });
    expect(s.moves).toBe(8);
    // a plain fruit is not taken in hand while the rest moves; and a helper that is picked meanwhile is forgotten
    const t = game(quiet(6, 6, { 4: 'aabacd' }));
    swap(t, at(t, 2, 4), at(t, 3, 4));
    while (t.phase !== 'clear') tick(t);
    tapCell(t, at(t, 5, 0));
    expect(t.sel).toBe(-1);
    const u = game(quiet(6, 6, { 4: 'aabacd' }));
    u.special[at(u, 1, 4)] = ROW;
    swap(u, at(u, 2, 4), at(u, 3, 4));
    tick(u);
    tapCell(u, at(u, 1, 4)); tapCell(u, at(u, 1, 4));
    expect(u.want.a).toBe(at(u, 1, 4));
    while (u.phase !== 'clear') tick(u);
    expect([u.want.a, u.sel]).toEqual([-1, -1]);
  });

  it('comes only by the child\'s own move in the crate that teaches it, never by falling fruit; after that by luck too', () => {
    const made = (over: Partial<GameConfig>) => {
      const n = [0, 0];
      for (let seed = 1; seed <= 40; seed++) {
        const s = createGame({ ...configFromLevel(levelById('u2-3')!, seed), ...over });
        for (let k = 0; k < 4000 && s.status === 'playing'; k++) {
          if (atRest(s)) { const m = findMoves(s); swap(s, m[0]!, m[1]!); }
          for (const e of tick(s)) if (e.type === 'made' && (e.special === JAR || e.special === BIG)) n[s.cascade > 1 ? 1 : 0]!++;
        }
      }
      return n;
    };
    const lesson = made({});
    expect(lesson[0]).toBeGreaterThan(0);
    expect(lesson[1]).toBe(0);
    expect(made({ lesson: 0 })[1]).toBeGreaterThan(0);
  });

  it('counts towards a goal of helpers, however they are set off', () => {
    const s = game(quiet(5, 5), { goals: [{ type: 'help', n: 2 }] });
    s.special[12] = ROW; s.special[14] = COL;
    expect(wantOf(s).help).toBe(true);
    setOff(s, 12);
    // told when the show is over, not over its first word
    expect(types([...tick(s)])).not.toContain('goal');
    const during: GameEvent[] = [];
    while (s.phase === 'clear') during.push(...tick(s));
    expect(types(during)).toContain('goal');
    expect(goalCount(s, { type: 'help', n: 2 })).toEqual({ value: 2, max: 2 });
  });

  it('is what the hint shows when nothing in the crate does as much', () => {
    const b = board(quiet(5, 5));
    expect(bestMove(b, EVERY)).toBeNull();
    b.special[12] = BIG;
    expect(bestMove(b, EVERY)).toEqual({ a: 12, b: 12 });
    // but it is not spent for less than it is worth
    const c = board(quiet(5, 5, { 4: 'aabad' }));
    c.special[2] = ROW;
    expect(bestMove(c, EVERY)).toEqual({ a: 22, b: 23 });
  });

  it('points at the first helper called in a level that teaches one, until one has been set off', () => {
    const s = createGame(configFromLevel(levelById('u1-3')!));
    swap(s, 14, 20);
    run(s);
    const wait = (seconds: number) => { const all: GameEvent[] = []; for (let n = 0; n < 60 * seconds; n++) all.push(...tick(s)); return all.filter((e) => e.type === 'hint'); };
    expect(wait(4)).toEqual([{ type: 'hint', helper: true }]);
    expect(s.hintA).toBe(s.hintB);
    expect(s.special[s.hintA]).toBe(ROW);
    setOff(s, s.hintA);
    run(s);
    // the lesson is over: from here the child has the usual while to look for itself
    expect(s.status).toBe('playing');
    expect(wait(4)).toEqual([]);
    expect(wait(3)).toEqual([{ type: 'hint', helper: false }]);
  });

  it('lets a hand that goes on hurry the crate, and plays the same', () => {
    const play = (hurry: boolean) => {
      const s = game(quiet(6, 6, { 3: 'aabacd' }));
      swap(s, 20, 21);
      let n = 0;
      while (n < 3000 && (n === 0 || !atRest(s))) { tick(s); n++; if (hurry && s.phase === 'clear' && !s.hurry) swap(s, 20, 21); }
      return { n, kind: s.kind.slice(), hurry: s.hurry };
    };
    const slow = play(false);
    const fast = play(true);
    expect(fast.kind).toEqual(slow.kind);
    expect(fast.n).toBeLessThan(slow.n * 0.75);
    expect(fast.hurry).toBe(false);
  });
});

describe('the crate: falling and filling', () => {
  it('drops the pieces down their columns, past holes, on to little crates', () => {
    const b = board(['ab.c', '.#.X', 'c.b.', '..X.']);
    const drop = new Array<number>(16).fill(9);
    applyGravity(b, drop);
    expect(show(b)).toEqual(['...c', '.#.X', 'a.b.', 'cbX.']);
    expect(drop[at(b, 0, 2)]).toBe(2);
    expect(drop[at(b, 0, 3)]).toBe(1);
    expect(drop[at(b, 1, 3)]).toBe(3);
    expect(drop[at(b, 2, 2)]).toBe(0);
  });

  it('keeps a special with its piece as it falls', () => {
    const b = board(['a', '.', '.']);
    b.special[0] = JAR;
    applyGravity(b, [0, 0, 0]);
    expect(b.special).toEqual([0, 0, JAR]);
  });

  it('fills what is open to the top from the seed, the same every time', () => {
    const fill = (seed: number) => {
      const b = board(['..#', 'a..', '.b.']);
      const drop = new Array<number>(9).fill(0);
      refill(b, { rng: seed }, 4, drop);
      return { b, drop };
    };
    const one = fill(3);
    // under the apple the cell is closed off: it stays empty (gravity fills it, not the sky)
    expect(one.b.kind.map((k, i) => (k === EMPTY ? i : -1)).filter((i) => i >= 0)).toEqual([6]);
    expect(one.drop[0]).toBe(1);
    expect(one.drop[1]).toBe(2);
    expect(one.drop[4]).toBe(2);
    // past a hole at the top
    expect(one.b.kind[2]).toBe(HOLE);
    expect(one.drop[5]).toBe(3);
    expect(one.drop[8]).toBe(3);
    expect(show(fill(3).b)).toEqual(show(one.b));
    expect(show(fill(4).b)).not.toEqual(show(one.b));
    expect(one.b.kind.every((k) => k < 4)).toBe(true);
  });
});

describe('the worth of a move', () => {
  it('prefers what the goal asks for, then the bigger match', () => {
    const b = board(quiet(5, 4, { 0: 'aabad', 3: 'bbabd' }));
    // two moves: three apples in the top row, three drops in the bottom one
    expect(findMoves(b)).toEqual([2, 3, 17, 18]);
    expect(bestMove(b, EVERY)).toEqual({ a: 2, b: 3 });
    expect(bestMove(b, EVERY, { ...NO_WANT, pick: [0, 5, 0, 0, 0, 0] })).toEqual({ a: 17, b: 18 });
    expect(bestMove(b, EVERY, { ...NO_WANT, pick: [5, 0, 0, 0, 0, 0] })).toEqual({ a: 2, b: 3 });
    expect(moveValue(b, 17, 18, EVERY, { ...NO_WANT, pick: [0, 2, 0, 0, 0, 0] }) - moveValue(b, 17, 18, EVERY)).toBe(320);
    expect(bestMove(board(['abc', 'bca', 'cab']), EVERY)).toBeNull();
  });
  it('counts leaves, little crates, specials made and the basket', () => {
    const leaves = board(['Aabac', 'cdcdc']);
    expect(moveValue(leaves, 2, 3, EVERY, { ...NO_WANT, leaves: true }) - moveValue(leaves, 2, 3, EVERY)).toBe(320);
    const crates = board(['aabac', 'cXcdc']);
    expect(moveValue(crates, 2, 3, EVERY, { ...NO_WANT, crates: true }) - moveValue(crates, 2, 3, EVERY)).toBe(320);
    const made = board(['abaa', 'cacd', 'dcdc']);
    expect(moveValue(made, 1, 5, 1)).toBe(40 + 90);
    expect(moveValue(made, 1, 5, 0)).toBe(40);
    expect(moveValue(made, 1, 5, 1, { ...NO_WANT, basket: true })).toBe(40 + 90 + 200);
    // a chain seen ahead counts double at its second step: the drops fall into a line of their own
    const chain = board(['cbdc', 'aaba', 'cbdc', 'dbcd']);
    expect(moveValue(chain, 6, 7, 0)).toBe(30 + 60);
    expect(moveValue(chain, 6, 7, 0, { ...NO_WANT, basket: true })).toBe(30 + 60 + 200);
    const copy = copyBoard(chain);
    expect(copy).toEqual(chain);
    expect(copy.kind).not.toBe(chain.kind);
  });
});

describe('a run: a move', () => {
  it('starts at rest with the level\'s moves, no match and a move to make', () => {
    const s = createGame(configFromLevel(levelById('u1-1')!));
    expect(s.status).toBe('playing');
    expect(atRest(s)).toBe(true);
    expect(s.moves).toBe(12);
    expect(findGroups(s)).toEqual([]);
    expect(hasMove(s)).toBe(true);
    expect(show(s)[2]!.slice(1, 5)).toBe('aaba');
    expect(movableAt(s, s.cursor)).toBe(true);
    expect(STEP_MS).toBeCloseTo(16.667, 2);
  });
  const movableAt = (s: GameState, i: number) => s.kind[i]! >= 0 && s.kind[i]! <= HIVE;

  it('plays a swap that makes a match: slide, pick, fall, rest', () => {
    const s = game(ONE_MOVE);
    expect(swap(s, FROM, TO)).toBe(true);
    const phases: string[] = [];
    const all: GameEvent[] = [];
    for (let n = 0; n < 2000 && (n === 0 || !atRest(s)); n++) {
      all.push(...tick(s));
      if (phases[phases.length - 1] !== s.phase) phases.push(s.phase);
    }
    expect(phases.slice(0, 3)).toEqual(['swap', 'clear', 'fall']);
    expect(phases[phases.length - 1]).toBe('idle');
    expect(types(all).slice(0, 2)).toEqual(['swap', 'clear']);
    expect(all[1]).toEqual({ type: 'clear', at: 9, points: 30, cascade: 1, count: 3 });
    expect(types(all)).toContain('land');
    expect(s.moves).toBe(9);
    expect(s.movesMade).toBe(1);
    expect(s.picked[0]).toBeGreaterThanOrEqual(3);
    expect(s.pickedAll).toBeGreaterThanOrEqual(3);
    expect(s.score).toBeGreaterThanOrEqual(30);
    expect(s.kind.includes(EMPTY)).toBe(false);
    expect(findGroups(s)).toEqual([]);
    expect(s.timeMs).toBeCloseTo(s.step * STEP_MS, 5);
  });
  it('bumps a swap that is no move back, at no cost', () => {
    const s = game(ONE_MOVE);
    const before = s.kind.slice();
    expect(swap(s, 0, 1)).toBe(true);
    const first = [...tick(s)];
    expect(first).toEqual([{ type: 'nope', a: 0, b: 1 }]);
    expect(s.phase).toBe('bump');
    for (let n = 0; n < STEPS.bump; n++) tick(s);
    expect(s.phase).toBe('idle');
    expect(s.kind).toEqual(before);
    expect(s.moves).toBe(10);
    expect(s.movesMade).toBe(0);
  });
  it('a swap asked for while another bumps back waits its turn (D-243)', () => {
    const s = game(ONE_MOVE);
    swap(s, 0, 1);
    tick(s);
    expect(swap(s, FROM, TO)).toBe(true);
    for (let n = 0; n <= STEPS.bump; n++) tick(s);
    expect(s.phase).toBe('swap');
    expect([s.swapA, s.swapB]).toEqual([FROM, TO]);
  });
  it('refuses swaps that cannot be asked', () => {
    const s = game(quiet(4, 4, { 0: 'cdX#', 2: 'aaba' }));
    expect(swap(s, 0, 2)).toBe(false);
    expect(swap(s, 1, 2)).toBe(false);
    expect(swap(s, 2, 3)).toBe(false);
    expect(swipe(s, 0, -1, 0)).toBe(false);
    expect(neighbour(s, 0, 1, 0)).toBe(1);
    expect(neighbour(s, 0, 0, -1)).toBe(-1);
    expect(neighbour(s, 2, 1, 0)).toBe(-1);
    expect(neighbour(s, 7, 1, 0)).toBe(-1);
    expect(hasCell(s, 3)).toBe(false);
    expect(hasCell(s, 2)).toBe(true);
    expect(hasCell(s, -1)).toBe(false);
    s.status = 'won';
    expect(swap(s, FROM, TO)).toBe(false);
    expect(tick(s)).toEqual([]);
  });
  it('raises the multiplier with each step of a chain, up to five', () => {
    // picking the three apples lets the drops above fall into a line of their own
    const s = game(['cdcd', 'bdbb', 'aaca', 'dcbc', 'cdcd'], { seed: 3 });
    swap(s, at(s, 2, 2), at(s, 2, 3));
    const clears = run(s).filter((e) => e.type === 'clear');
    expect(clears.length).toBeGreaterThanOrEqual(2);
    expect(clears[0]).toMatchObject({ cascade: 1, points: 30 });
    expect(clears[1]).toMatchObject({ cascade: 2 });
    expect((clears[1] as { points: number }).points % 20).toBe(0);
    expect(s.maxCascade).toBeGreaterThanOrEqual(2);
    expect(s.cascade).toBe(0);
    s.cascade = 9;
    expect(multiplier(s)).toBe(5);
    s.doubled = true;
    expect(multiplier(s)).toBe(10);
  });

  it('makes a line piece from four, and sets it off when it is matched', () => {
    // the apple under the third row's gap goes up: four apples in a line
    const s = game(quiet(5, 5, { 2: 'aadac', 3: 'cdaed' }));
    swap(s, at(s, 2, 2), at(s, 2, 3));
    const made: GameEvent[] = [];
    while (s.phase !== 'fall') made.push(...tick(s));
    expect(made.find((e) => e.type === 'made')).toEqual({ type: 'made', i: at(s, 2, 2), special: ROW });
    expect(s.kind[at(s, 2, 2)]).toBe(0);
    expect(s.special[at(s, 2, 2)]).toBe(ROW);
    // a line piece among three matched: a blast, and every piece of its row is picked
    const t = game(quiet(5, 5, { 2: 'aadec', 3: 'cdaed' }));
    t.special[at(t, 0, 2)] = ROW;
    swap(t, at(t, 2, 2), at(t, 2, 3));
    const fired: GameEvent[] = [];
    while (t.phase !== 'fall') fired.push(...tick(t));
    expect(fired.find((e) => e.type === 'blast')).toMatchObject({ type: 'blast', i: at(t, 0, 2), fx: ROW });
    expect((fired.find((e) => e.type === 'clear') as { count: number }).count).toBe(5);
    expect(t.specialsUsed).toBe(1);
    expect(show(t)[2]).not.toContain('a');
  });
  it('lets the hive sweep the kind it is swapped with', () => {
    const s = game(quiet(5, 5, { 0: 'adecd', 2: 'eRaec', 4: 'decda' }));
    swap(s, at(s, 1, 2), at(s, 2, 2));
    const events: GameEvent[] = [];
    while (s.phase !== 'fall') events.push(...tick(s));
    expect((events.find((e) => e.type === 'clear') as { count: number }).count).toBe(4);
    expect(events.find((e) => e.type === 'blast')).toMatchObject({ type: 'blast', i: at(s, 2, 2), fx: SWEEP, n: 3 });
    expect(s.picked[0]).toBe(3);
  });
});

describe('a run: goals, the end, the stars', () => {
  it('clears leaves and counts them towards the goal', () => {
    const s = game(quiet(4, 4, { 2: 'AAbA' }), { goals: [{ type: 'leaves' }], moves: 6 });
    expect(goalCount(s, { type: 'leaves' })).toEqual({ value: 0, max: 3 });
    swap(s, FROM, TO);
    const events = run(s, 20);
    expect(events).toContainEqual({ type: 'leaf', n: 2 });
    expect(s.leavesLeft).toBe(1);
    expect(goalProgress(s)).toEqual({ value: 2, max: 3 });
    expect(wantOf(s).leaves).toBe(true);
    expect(s.score).toBe(3 * POINTS.piece + 2 * POINTS.leaf);
  });
  it('breaks a little crate beside a match and counts it', () => {
    const s = game(quiet(4, 4, { 2: 'aaba', 3: 'cXec' }), { goals: [{ type: 'crates', n: 1 }], moves: 6, par: { score: 0, moves: 5 } });
    expect(wantOf(s).crates).toBe(true);
    swap(s, FROM, TO);
    const events: GameEvent[] = [];
    for (let n = 0; n < 2000 && s.status === 'playing'; n++) events.push(...tick(s));
    expect(events).toContainEqual({ type: 'crate', i: at(s, 1, 3) });
    expect(events).toContainEqual({ type: 'goal', index: 0 });
    expect(s.status).toBe('won');
    expect(s.cratesBroken).toBe(1);
    // the five moves left popped into points, one by one
    const bonus = events.filter((e) => e.type === 'bonus');
    expect(bonus).toHaveLength(5);
    expect(bonus[4]).toEqual({ type: 'bonus', left: 0, points: POINTS.move });
    expect(s.left).toBe(5);
    expect(s.moves).toBe(0);
    expect(s.score).toBeGreaterThanOrEqual(30 + POINTS.crate + 5 * POINTS.move);
    expect(types(events)[events.length - 1]).toBe('won');
    expect(adventureStars(s)).toBe(3);
  });
  it('wins a pick goal and gives the stars by the score and the moves left', () => {
    const goals: Goal[] = [{ type: 'pick', kind: 0, n: 3 }];
    const s = game(ONE_MOVE, { goals, moves: 4, par: { score: 100000, moves: 9 } });
    expect(wantOf(s).pick[0]).toBe(3);
    expect(goalProgress(s)).toEqual({ value: 0, max: 3 });
    swap(s, FROM, TO);
    for (let n = 0; n < 2000 && s.status === 'playing'; n++) tick(s);
    expect(s.status).toBe('won');
    expect(s.left).toBe(3);
    expect(adventureStars(s)).toBe(1);
    s.cfg = { ...s.cfg, par: { score: 10, moves: 9 } };
    expect(adventureStars(s)).toBe(2);
    s.cfg = { ...s.cfg, par: { score: 10, moves: 3 } };
    expect(adventureStars(s)).toBe(3);
    const o = outcomeOf(s, 0);
    expect(o).toMatchObject({ mode: 'adventure', levelId: 't', won: true, stars: 3, score: s.score, foodEaten: s.pickedAll, maxCombo: s.maxCascade });
    expect(o.xp).toBe(XP.base + 3 * XP.perStar);
    expect(xpFor(s, 1)).toBe(XP.base + XP.perStar);
    expect(o.cause).toBeUndefined();
  });
  it('wins at once when the last move reaches the goal', () => {
    const s = game(ONE_MOVE, { goals: [{ type: 'score', n: 30 }], moves: 1 });
    swap(s, FROM, TO);
    const events = run(s);
    expect(s.status).toBe('won');
    expect(s.left).toBe(0);
    expect(types(events)).not.toContain('bonus');
  });
  it('ends gently when the moves run out, and gives no stars', () => {
    const s = game(ONE_MOVE, { moves: 1 });
    swap(s, FROM, TO);
    const events = run(s);
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('moves');
    expect(events[events.length - 1]).toEqual({ type: 'lost', cause: 'moves' });
    expect(adventureStars(s)).toBe(0);
    const o = outcomeOf(s);
    expect(o).toMatchObject({ won: false, stars: 0, cause: 'moves' });
    expect(o.xp).toBe(0);
  });
  it('says when the moves run low', () => {
    const s = game(ONE_MOVE, { moves: 6 });
    swap(s, FROM, TO);
    expect(run(s)).toContainEqual({ type: 'low', left: 5 });
  });
});

describe('a run: hints and shuffles', () => {
  it('hints a move after a while of no input, sooner where a level says so', () => {
    const s = game(ONE_MOVE, { hintSteps: 90 });
    const events: GameEvent[] = [];
    for (let n = 0; n < 89; n++) events.push(...tick(s));
    expect(s.hintA).toBe(-1);
    events.push(...tick(s));
    expect(types(events)).toEqual(['hint']);
    expect([s.hintA, s.hintB]).toEqual([FROM, TO]);
    for (let n = 0; n < 200; n++) expect(tick(s)).toEqual([]);
    swap(s, s.hintA, s.hintB);
    tick(s);
    expect(s.hintA).toBe(-1);
    expect(configFromLevel(levelById('u1-1')!).hintSteps).toBeLessThan(HINT_STEPS);
    expect(configFromLevel(levelById('u1-2')!).hintSteps).toBe(HINT_STEPS);
  });
  it('shuffles, and says so, when no move is left', () => {
    // a crate with one move in its top row and none anywhere else; what drops in is the seed's, so some seeds leave
    // no move behind: the crate is shuffled, and can be played again
    const rows = Array.from({ length: 6 }, (_, y) => Array.from({ length: 6 }, (_, x) => 'abcde'[(x + 2 * y) % 5]).join(''));
    rows[0] = 'ffcfea';
    let shuffles = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const s = game(rows, { seed, kinds: 6 });
      expect(findMoves(s)).toEqual([2, 3]);
      swap(s, 2, 3);
      const events: GameEvent[] = [];
      for (let n = 0; n < 2000 && !(atRest(s) && n > 0) && s.phase !== 'shuffle'; n++) events.push(...tick(s));
      if (s.phase !== 'shuffle') continue;
      shuffles++;
      expect(types(events)).toContain('shuffle');
      expect(hasMove(s)).toBe(false);
      expect(swap(s, 0, 1)).toBe(false);
      for (let n = 0; n < STEPS.shuffle; n++) tick(s);
      expect(s.phase).toBe('idle');
      expect(hasMove(s)).toBe(true);
      expect(findGroups(s)).toEqual([]);
    }
    expect(shuffles).toBeGreaterThan(0);
  });
});

describe('a run: the four ways to play', () => {
  it('taps a piece, then a neighbour, to swap them', () => {
    const s = game(ONE_MOVE);
    tapCell(s, FROM);
    expect(s.sel).toBe(FROM);
    expect(s.cursorOn).toBe(false);
    tapCell(s, FROM);
    expect(s.sel).toBe(-1);
    tapCell(s, FROM);
    tapCell(s, 0);
    expect(s.sel).toBe(0);
    tapCell(s, FROM);
    tapCell(s, TO);
    expect(s.want).toEqual({ a: FROM, b: TO });
    expect(s.sel).toBe(-1);
    tapCell(s, 5);
    expect(s.sel).toBe(-1);
    const h = game(quiet(4, 4, { 0: 'c#Xc' }));
    tapCell(h, 1);
    expect(h.sel).toBe(-1);
    tapCell(h, 2);
    expect(h.sel).toBe(-1);
    tapCell(h, -1);
    expect(h.sel).toBe(-1);
  });
  it('swipes a piece towards a neighbour', () => {
    const s = game(ONE_MOVE);
    expect(swipe(s, TO, -1, 0)).toBe(true);
    expect(s.want).toEqual({ a: TO, b: FROM });
    expect(swipe(s, 0, 1, 0)).toBe(false);
    expect(swipe(s, 0, -1, 0)).toBe(false);
  });
  it('moves a cursor, picks a piece up and swaps it with a direction', () => {
    const s = game(quiet(4, 4, { 0: 'cd#c', 2: 'aaba' }));
    s.cursor = 0;
    moveCursor(s, 1, 0);
    expect(s.cursorOn).toBe(true);
    expect(s.cursor).toBe(1);
    moveCursor(s, 1, 0);
    expect(s.cursor).toBe(3);
    moveCursor(s, 1, 0);
    expect(s.cursor).toBe(3);
    moveCursor(s, 0, -1);
    expect(s.cursor).toBe(3);
    s.cursor = FROM;
    press(s);
    expect(s.sel).toBe(FROM);
    press(s);
    expect(s.sel).toBe(-1);
    press(s);
    cancel(s);
    expect(s.sel).toBe(-1);
    press(s);
    moveCursor(s, 1, 0);
    expect(s.want).toEqual({ a: FROM, b: TO });
    expect(s.sel).toBe(-1);
    expect(s.cursor).toBe(FROM);
    run(s);
    // a piece held at the crate's edge is put down by a direction that leads nowhere
    s.cursor = 0;
    press(s);
    expect(s.sel).toBe(0);
    moveCursor(s, -1, 0);
    expect(s.sel).toBe(-1);
    expect(s.want.a).toBe(-1);
    s.status = 'lost';
    press(s);
    moveCursor(s, 1, 0);
    expect(s.sel).toBe(-1);
    expect(s.cursor).toBe(0);
  });
  it('does not pick up while the crate is moving, or what is not a piece', () => {
    const s = game(quiet(4, 4, { 0: 'cdXc', 2: 'aaba' }));
    s.cursor = 2;
    press(s);
    expect(s.sel).toBe(-1);
    swap(s, FROM, TO);
    tick(s);
    s.cursor = 0;
    press(s);
    expect(s.sel).toBe(-1);
    tapCell(s, 0);
    expect(s.sel).toBe(-1);
  });
});

describe('a swap asked for while the crate still moves', () => {
  // two moves far apart: the lower one picks three on the bottom row, the upper one lies in columns nothing falls in
  const TWO = quiet(8, 5, { 0: 'aabacded', 4: 'dcedaaba' });
  const at8 = (col: number, row: number) => row * 8 + col;
  it('is played as soon as the crate is at rest', () => {
    const s = game(TWO);
    expect(swap(s, at8(6, 4), at8(7, 4))).toBe(true);
    while (s.phase !== 'clear') tick(s);
    expect(swap(s, at8(2, 0), at8(3, 0))).toBe(true);
    expect(s.movesMade).toBe(1);
    const events = run(s);
    expect(types(events).filter((e) => e === 'swap')).toEqual(['swap']);
    expect(s.movesMade).toBe(2);
    expect(s.want.a).toBe(-1);
  });
  it('is not asked with a piece being picked or falling, and is forgotten when one of its pieces falls', () => {
    const s = game(TWO);
    swap(s, at8(6, 4), at8(7, 4));
    while (s.phase !== 'clear') tick(s);
    expect(swap(s, at8(4, 4), at8(3, 4))).toBe(false);
    expect(swap(s, at8(5, 1), at8(5, 2))).toBe(true);
    while (s.phase === 'clear') tick(s);
    expect(s.want.a).toBe(-1);
    expect(swap(s, at8(5, 1), at8(5, 2))).toBe(false);
    run(s);
    expect(s.movesMade).toBe(1);
  });
});

describe('a run without end', () => {
  it('is dealt from the seed: the same run twice, another from another seed', () => {
    const play = (seed: number) => {
      const s = createGame(configForEndless('classic', seed));
      for (let n = 0; n < 60 * 40 && s.status === 'playing'; n++) { botMove(s); tick(s); }
      return s;
    };
    const a = play(42);
    const b = play(42);
    expect(b.kind).toEqual(a.kind);
    expect(b.score).toBe(a.score);
    expect(b.rng).toBe(a.rng);
    expect(play(43).kind).not.toEqual(a.kind);
    expect(a.movesMade).toBeGreaterThan(10);
  });

  it('starts with the basket of its difficulty', () => {
    expect(createGame(configForEndless('calm', 1)).moves).toBe(30);
    expect(createGame(configForEndless('classic', 1)).moves).toBe(20);
    expect(createGame(configForEndless('turbo', 1)).moves).toBe(15);
    expect(ENDLESS.calm.kinds).toBeLessThan(ENDLESS.classic.kinds);
    const s = createGame(configForEndless('classic', 1));
    expect(goalProgress(s)).toBeNull();
    expect(wantOf(s).basket).toBe(true);
    expect(s.w).toBe(7);
  });

  it('gives a move back for four in a line and for a chain, never past the basket\'s size', () => {
    const endless = { mode: 'endless' as const, goals: [], moves: 20, starsAt: [100, 200, 300] as const };
    const four = quiet(5, 5, { 2: 'aadac', 3: 'cdaed' });
    const firstClear = (s: GameState) => {
      const events: GameEvent[] = [];
      while (s.phase !== 'clear') events.push(...tick(s));
      return events;
    };
    const s = game(four, endless);
    s.moves = 10;
    swap(s, at(s, 2, 2), at(s, 2, 3));
    expect(firstClear(s)).toContainEqual({ type: 'moves', n: 1 });
    expect(s.moves).toBe(10);
    // a full basket takes no more
    const full = game(four, endless);
    swap(full, at(full, 2, 2), at(full, 2, 3));
    expect(types(firstClear(full))).toContain('moves');
    expect(full.moves).toBe(20);
    run(full);
    expect(full.moves).toBeLessThanOrEqual(20);
    // a plain three gives nothing back
    const plain = game(ONE_MOVE, endless);
    swap(plain, FROM, TO);
    expect(types(firstClear(plain))).not.toContain('moves');
    expect(plain.moves).toBe(19);
    // the second step of a chain does
    const chain = game(['cbdc', 'aaba', 'cbdc', 'dbcd'], endless);
    swap(chain, 6, 7);
    firstClear(chain);
    while (chain.phase !== 'fall') tick(chain);
    expect(firstClear(chain)).toContainEqual({ type: 'moves', n: 1 });
  });
  it('grows harder every thousand points: a new kind, then leaves that earn the moves', () => {
    expect(kindsAt(configForEndless('classic', 1), 0)).toBe(5);
    expect(kindsAt(configForEndless('classic', 1), 1)).toBe(6);
    expect(kindsAt(configForEndless('calm', 1), 1)).toBe(5);
    expect(kindsAt(configForEndless('calm', 1), 4)).toBe(6);
    const s = createGame(configForEndless('classic', 5));
    s.score = 990;
    const events: GameEvent[] = [];
    for (let n = 0; n < 60 * 30 && s.stage < 1; n++) { botMove(s); events.push(...tick(s)); }
    expect(s.stage).toBe(1);
    expect(s.kinds).toBe(6);
    expect(events).toContainEqual({ type: 'stage', stage: 1, what: 'kind' });
    expect(s.leavesLeft).toBe(0);
    s.score = 1990;
    events.length = 0;
    for (let n = 0; n < 60 * 30 && s.stage < 2; n++) { botMove(s); events.push(...tick(s)); }
    expect(events).toContainEqual({ type: 'stage', stage: 2, what: 'leaves' });
    expect(s.leavesLeft).toBeGreaterThan(0);
    expect(wantOf(s).leaves).toBe(true);
    // from here a leaf cleared is a move back, and a chain alone is not
    const leaf = s.leaf.indexOf(1);
    expect(leaf).toBeGreaterThanOrEqual(0);
  });

  it('pays a leaf cleared with a move once leaves are laid', () => {
    const s = game(quiet(4, 4, { 2: 'AAbA' }), { mode: 'endless', goals: [], moves: 20, starsAt: [100, 200, 300] });
    s.stage = 2;
    s.score = 2000;
    s.moves = 10;
    swap(s, FROM, TO);
    const events: GameEvent[] = [];
    while (s.phase !== 'clear') events.push(...tick(s));
    expect(events).toContainEqual({ type: 'moves', n: 2 });
    expect(s.moves).toBe(11);
  });
  it('ends when the basket is empty, with stars by the score', () => {
    const s = game(ONE_MOVE, { mode: 'endless', goals: [], moves: 20, starsAt: [20, 500000, 900000], difficulty: 'classic' });
    // past the stage where chains pay: only leaves and big matches would bring a move back
    s.stage = 9;
    s.moves = 1;
    swap(s, FROM, TO);
    run(s);
    expect(s.status).toBe('lost');
    expect(endlessStars(s)).toBe(1);
    const o = outcomeOf(s, 5);
    expect(o).toMatchObject({ mode: 'endless', won: true, stars: 1, difficulty: 'classic', newBest: true, cause: 'moves' });
    expect(o.xp).toBe(Math.min(XP.endlessCap, Math.floor(s.score / XP.endlessDivisor)));
    expect(outcomeOf(s, s.score).won).toBe(false);
    s.score = 900000;
    expect(endlessStars(s)).toBe(3);
    expect(xpFor(s, 3)).toBe(XP.endlessCap);
    expect(endlessStars(game(ONE_MOVE))).toBe(0);
  });
});

describe('boosts', () => {
  it('offers four, each doing what it says', () => {
    expect(BOOSTS).toEqual(['moves', 'hints', 'double', 'chance']);
    const s = createGame(configForEndless('classic', 3));
    applyBoosts(s, BOOSTS);
    expect(s.moves).toBe(20 + BOOST.moves);
    expect(s.movesCap).toBe(20 + BOOST.moves);
    expect(s.hintSteps).toBe(BOOST.hintSteps);
    expect(s.doubleMoves).toBe(BOOST.doubleMoves);
    expect(s.spare).toBe(1);
  });

  it('doubles the points of the first ten moves', () => {
    const plain = game(ONE_MOVE);
    const boosted = game(ONE_MOVE);
    applyBoosts(boosted, ['double']);
    for (const s of [plain, boosted]) {
      swap(s, FROM, TO);
      while (s.phase !== 'clear') tick(s);
    }
    expect(plain.score).toBe(30);
    expect(boosted.score).toBe(60);
    expect(boosted.doubleMoves).toBe(BOOST.doubleMoves - 1);
  });
  it('gives five more moves, once, when the basket is empty', () => {
    const s = game(ONE_MOVE, { mode: 'endless', goals: [], moves: 20, starsAt: [100, 200, 300] });
    applyBoosts(s, ['chance']);
    s.stage = 9;
    s.moves = 1;
    swap(s, FROM, TO);
    const events = run(s);
    expect(types(events)).toContain('chance');
    expect(s.status).toBe('playing');
    expect(s.moves).toBe(BOOST.chance);
    expect(s.spare).toBe(0);
  });
  it('a level finished with the moves a chance gave has no star for moves spared', () => {
    const s = game(ONE_MOVE, { par: { score: 0, moves: 3 }, moves: 1, goals: [{ type: 'score', n: 100000 }] });
    applyBoosts(s, ['chance']);
    swap(s, FROM, TO);
    run(s);
    expect([s.status, s.moves]).toEqual(['playing', BOOST.chance]);
    s.status = 'won';
    s.left = 4;
    expect(movesSpared(s)).toBe(false);
    s.refilled = false;
    expect(movesSpared(s)).toBe(true);
  });
});

describe('the bot', () => {
  it('waits a moment, then plays the best move it sees', () => {
    const s = game(ONE_MOVE);
    botMove(s);
    expect(s.want.a).toBe(-1);
    for (let n = 0; n < BOT_THINK; n++) tick(s);
    botMove(s);
    expect(s.want).toEqual({ a: FROM, b: TO });
    tick(s);
    botMove(s);
    expect(s.phase).toBe('swap');
    expect(s.want.a).toBe(-1);
  });
});

describe('the golden fruit and its ladder', () => {
  /** One move (three apples up) with the apple that makes it golden, and drops far apart that a ladder can bring together. */
  const crate = (): GameState => {
    const s = game(['cdecde', 'decdec', 'aabaeb', 'cdebcd', 'decdbc', 'ecdecd']);
    return s;
  };

  it('sets nothing off by itself, is no special to swap with, and gives a ladder when it is picked', () => {
    const s = crate();
    s.special[at(s, 0, 2)] = GOLD;
    s.special[at(s, 3, 3)] = ROW;
    // beside a line piece it is a fruit like any other
    const b = copyBoard(s);
    b.special[at(b, 3, 2)] = GOLD;
    expect(canSwap(b, at(b, 3, 2), at(b, 3, 3))).toBe(false);
    expect(shotsFor(b, at(b, 3, 2), at(b, 3, 3))).toEqual([]);
    swap(s, at(s, 2, 2), at(s, 3, 2));
    const seen = run(s);
    expect(seen.filter((e) => e.type === 'ladder')).toEqual([{ type: 'ladder', i: at(s, 0, 2) }]);
    expect(seen.filter((e) => e.type === 'blast')).toEqual([]);
    expect(s.ladder).toBe(1);
  });

  it('the ladder swaps any two pieces that make a match, once, and counts as a power', () => {
    const s = game(['cdecde', 'decdec', 'eacade', 'cdebcd', 'decdbc', 'ecdeca']);
    const from = at(s, 5, 5);
    const to = at(s, 2, 2);
    expect(swap(s, from, to)).toBe(false);
    s.ladder = 1;
    expect(reaches(s, from, to)).toBe(true);
    // a far swap that would match nothing is still no move
    const none = s.kind.findIndex((_, i) => i > 6 && !canSwap(s, 0, i, true));
    expect(swap(s, 0, none)).toBe(false);
    const moves = s.moves;
    tapCell(s, from);
    tapCell(s, to);
    const seen = run(s);
    expect(seen[0]).toEqual({ type: 'climb', a: from, b: to });
    expect(seen.some((e) => e.type === 'clear')).toBe(true);
    expect([s.ladder, s.moves, outcomeOf(s).powerUpsUsed]).toEqual([0, moves - 1, 1]);
  });

  it('a neighbour is swapped without spending it, and a tap on a piece out of its reach picks that one up', () => {
    const s = crate();
    s.ladder = 1;
    tapCell(s, at(s, 0, 0));
    expect(reaches(s, at(s, 0, 0), at(s, 5, 5))).toBe(false);
    tapCell(s, at(s, 5, 5));
    expect(s.sel).toBe(at(s, 5, 5));
    s.sel = -1;
    swap(s, at(s, 2, 2), at(s, 3, 2));
    run(s);
    expect(s.ladder).toBe(1);
  });

  it('with it the keyboard’s cursor goes on to any piece, and a press swaps', () => {
    const s = game(['cdecde', 'decdec', 'eacade', 'cdebcd', 'decdbc', 'ecdeca']);
    s.ladder = 1;
    s.cursor = at(s, 5, 5);
    press(s);
    for (let i = 0; i < 3; i++) { moveCursor(s, 0, -1); moveCursor(s, -1, 0); }
    expect([s.sel, s.cursor]).toEqual([at(s, 5, 5), at(s, 2, 2)]);
    press(s);
    expect(s.want).toEqual({ a: at(s, 5, 5), b: at(s, 2, 2) });
    // a press on the piece itself puts it down
    const t = game(ONE_MOVE);
    t.ladder = 1;
    press(t); press(t);
    expect(t.sel).toBe(-1);
  });

  it('the bot looks at the whole crate when it has one', () => {
    const s = game(['cdecde', 'decdec', 'eacade', 'cdebcd', 'decdbc', 'ecdeca']);
    const far = bestFar(s, EVERY)!;
    expect(adjacent(s, far.a, far.b)).toBe(false);
    s.ladder = 1;
    for (let i = 0; i < BOT_THINK + 2; i++) { botMove(s); tick(s); }
    expect(s.ladder).toBe(0);
  });

  it('drops in now and then in endless, one at a time, and never by itself in a level', () => {
    const s = createGame(configForEndless('calm', 11));
    let gold = 0;
    while (s.status === 'playing' && s.movesMade < 60) {
      botMove(s);
      for (const e of tick(s)) if (e.type === 'gold') { gold++; expect(s.special[e.i]).toBe(GOLD); }
      expect(s.special.filter((x) => x === GOLD).length).toBeLessThanOrEqual(1);
      expect(s.ladder).toBeLessThanOrEqual(GOLDEN.most);
    }
    expect(gold).toBeGreaterThanOrEqual(3);
    const level = createGame(configFromLevel(levelById('u3-7')!));
    while (level.status === 'playing') { botMove(level); expect(tick(level).some((e) => e.type === 'gold')).toBe(false); }
  });
});

describe('harvest day', () => {
  it('makes three in a line call a runner, four a jar, five the hive and a square the bee', () => {
    const left = (rows: string[]) => findGroups(board(rows)).map((g) => specialOf(g, FEAST_LEVEL));
    expect(left(['aaab', 'bcdc'])).toEqual([ROW]);
    expect(left(['ab', 'ac', 'ab'])).toEqual([COL]);
    expect(left(['aaaab'])).toEqual([JAR]);
    expect(left(['aaaaa'])).toEqual([HIVE]);
    expect(left(['aab', 'aac'])).toEqual([BEE]);
  });

  it('comes every third stage of endless, lasts five moves and changes only what the swap itself makes', () => {
    const s = createGame(configForEndless('classic', 3));
    const seen: number[] = [];
    let made = 0;
    while (s.status === 'playing' && s.movesMade < 120) {
      botMove(s);
      const stage = s.stage;
      const ev = tick(s);
      if (ev.some((e) => e.type === 'feast')) { seen.push(s.stage); expect(s.feast).toBe(HARVEST.moves); expect(Math.floor(s.stage / 3)).toBeGreaterThan(Math.floor(stage / 3)); }
      if (s.feasting && s.phase === 'clear' && s.phaseStep === 0 && s.cascade === 1 && s.plan!.groups.length) { made++; expect(s.plan!.spawns.length).toBeGreaterThan(0); }
    }
    expect(seen.length).toBeGreaterThan(0);
    expect(made).toBeGreaterThan(0);
  });
});
