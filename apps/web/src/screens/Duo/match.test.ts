import { describe, expect, it } from 'vitest';
import {
  BRIDGE, FRESH, GIFT, LILIES, MOST_HEAD_START, ROUNDS, SIDES, across, crowned, isOver, laid, liliesFor, marksFor, newMatch, nextTime, praise, roundOf, total, whoseTurn, windOf, withCheers, withTurn,
  type Match, type Played, type Praise, type Side, type Way,
} from './match';

const NONE = { left: false, right: false };
const turn = (lilies: number, count = 0, row = 0): Played => ({ lilies, plain: lilies, points: lilies * 100, count, row });
/** A match in which the left one opened these many a turn and the right one those; the left one begins. */
const match = (left: readonly number[], right: readonly number[], way: Way = 'race', start = newMatch(way, 'left', NONE)): Match =>
  left.reduce((m, n, i) => withTurn(withTurn(m, turn(n)), turn(right[i]!)), start);

describe('a match', () => {
  it('gives each of the two three turns, one after the other, and the one who began never plays twice running', () => {
    let m = newMatch('race', 'right', NONE);
    const order: Side[] = [];
    while (!isOver(m)) { order.push(whoseTurn(m)); m = withTurn(m, turn(1)); }
    expect(order).toEqual(['right', 'left', 'right', 'left', 'right', 'left']);
    expect(m.turns.map((t) => t.side)).toEqual(order);
    expect(withTurn(m, turn(5))).toBe(m); // a turn after the last is none
  });

  it('counts its rounds from one to three', () => {
    let m = newMatch('together', 'left', NONE);
    const rounds: number[] = [];
    for (; !isOver(m); m = withTurn(m, turn(2))) rounds.push(roundOf(m));
    expect(rounds).toEqual([1, 1, 2, 2, 3, 3]);
    expect(roundOf(m)).toBe(ROUNDS);
  });

  it('opens a lily from the start of a turn and one more for each mark reached', () => {
    const marks = [10, 20, 30, 40];
    expect([0, 9, 10, 25, 39, 40, 9000].map((points) => liliesFor(marks, points))).toEqual([1, 1, 2, 3, 4, 5, 5]);
    expect(liliesFor(marks, -30)).toBe(1);
    expect(marks.length + 1).toBe(LILIES);
  });

  it('gives two lilies to whoever plays with help, and the head start to whom it is for', () => {
    expect(newMatch('race', 'left', { left: true, right: false }).given).toEqual({ left: GIFT, right: 0 });
    expect(newMatch('race', 'left', NONE, { headStart: 3, bridge: 18 }).given).toEqual({ left: 3, right: 0 });
    expect(newMatch('race', 'left', { left: true, right: true }, { headStart: -4, bridge: 18 }).given).toEqual({ left: GIFT, right: GIFT + 4 });
    // (a head start is for a race: on a bridge there is nobody to be ahead of)
    expect(newMatch('together', 'left', NONE, { headStart: 3, bridge: 18 }).given).toEqual({ left: 0, right: 0 });
  });

  it('crowns the one farther along, and both when they are level', () => {
    expect(crowned(match([3, 3, 3], [2, 2, 2]))).toEqual(['left']);
    expect(crowned(match([1, 1, 1], [5, 1, 1]))).toEqual(['right']);
    expect(crowned(match([2, 3, 4], [2, 3, 4]))).toEqual(SIDES);
    expect(total(match([2, 3, 4], [2, 3, 4]), 'left')).toBe(10); // (one of them the wind's)
    expect(total(match([2, 3, 4], [4, 3, 2], 'together'), 'left')).toBe(9);
    expect(laid(match([2, 3, 4], [4, 3, 1], 'together'))).toBe(17);
  });
});

describe('the last round of a race', () => {
  const two = (left: readonly [number, number], right: readonly [number, number], start = newMatch('race', 'left', NONE)) => match(left, right, start.way, start);

  it('begins with a wind for both, which brings the one behind nearer and never past the other', () => {
    for (let a = 2; a <= 10; a++) for (let b = 2; b <= 10; b++) {
      const m = two([Math.ceil(a / 2), Math.floor(a / 2)], [Math.ceil(b / 2), Math.floor(b / 2)]);
      const wind = windOf(m);
      expect(Math.min(wind.left, wind.right)).toBe(1);
      const gap = total(m, 'left') - total(m, 'right');
      expect(Math.abs(gap)).toBe(Math.floor(Math.abs(a - b) / 2));
      expect(gap * (a - b)).toBeGreaterThanOrEqual(0);
    }
    expect(windOf(two([5, 5], [1, 1]))).toEqual({ left: 1, right: 5 });
  });

  it('has none before it is there, nor on a bridge, and what it brought is no part of the next head start', () => {
    expect(windOf(withTurn(withTurn(withTurn(newMatch('race', 'left', NONE), turn(5)), turn(1)), turn(5)))).toEqual({ left: 0, right: 0 });
    expect(windOf(match([5, 5, 5], [1, 1, 1], 'together'))).toEqual({ left: 0, right: 0 });
    expect(nextTime(match([4, 4, 3], [2, 2, 3]), FRESH).headStart).toBe(-2);
  });

  it('is played by whoever opened two fewer to marks of their own: what brought them 1 and 2 brings as many as the other had', () => {
    const marks = [100, 200, 300, 400];
    const m = two([4, 4], [1, 2]);
    expect(marksFor(m, marks)).toBe(marks); // the one ahead: the game's own
    const eased = marksFor(withTurn(m, turn(4)), marks);
    expect(liliesFor(eased, 150)).toBeGreaterThan(liliesFor(marks, 150));
    eased.forEach((mark, i) => { expect(mark).toBeGreaterThanOrEqual(marks[i]! / 2); expect(mark).toBeLessThan(marks[i]!); });
    // not before it, not for one lily fewer, not on a bridge, not after the end
    for (const other of [withTurn(two([4, 4], [4, 3]), turn(4)), withTurn(withTurn(newMatch('race', 'left', NONE), turn(5)), turn(1)), withTurn(match([4, 4], [1, 1], 'together'), turn(4)), match([4, 4, 4], [1, 1, 1])]) expect(marksFor(other, marks)).toBe(marks);
  });

  it('praises no growth that only the eased marks made', () => {
    const m = withTurn(withTurn(two([4, 4], [1, 1]), turn(4)), { ...turn(5), plain: 1, points: 100 });
    expect(praise(m).right).toEqual({ kind: 'played' });
  });
});

describe('the next match of the same two', () => {
  it('gives the one behind half of the gap as a head start, and takes it back the same way', () => {
    const after = nextTime(match([2, 2, 2], [4, 4, 4]), FRESH);
    expect(after.headStart).toBe(3); // for the left one, who was six behind
    const m = match([2, 2, 2], [4, 4, 4], 'race', newMatch('race', 'left', NONE, after));
    expect(total(m, 'left')).toBe(11); // 6, the head start of 3, and 2 of the wind's
    expect(nextTime(m, after).headStart).toBe(5);
    expect(nextTime(match([4, 4, 4], [2, 2, 2]), after).headStart).toBe(0);
  });

  it('treats both sides alike, whatever the gap', () => {
    for (let gap = 0; gap <= 12; gap++) {
      const [a, b] = [match([1 + Math.min(4, gap), 1 + Math.max(0, Math.min(4, gap - 4)), 1 + Math.max(0, gap - 8)], [1, 1, 1]), match([1, 1, 1], [1 + Math.min(4, gap), 1 + Math.max(0, Math.min(4, gap - 4)), 1 + Math.max(0, gap - 8)])];
      expect(nextTime(a, FRESH).headStart).toBe(0 - nextTime(b, FRESH).headStart);
      expect(Math.abs(nextTime(a, FRESH).headStart)).toBeLessThanOrEqual(MOST_HEAD_START);
    }
  });

  it('makes the bridge longer after one they laid alone, and shorter after one a friend had to finish', () => {
    const [good, short] = [match([4, 4, 4], [3, 3, 3], 'together'), match([1, 1, 1], [2, 2, 2], 'together')];
    expect(nextTime(good, FRESH)).toEqual({ headStart: 0, bridge: BRIDGE.first + BRIDGE.step });
    expect(nextTime(short, FRESH)).toEqual({ headStart: 0, bridge: BRIDGE.first - BRIDGE.step });
    let between = FRESH;
    for (let i = 0; i < 9; i++) between = nextTime({ ...good, bridge: between.bridge, given: { left: 9, right: 9 } }, between);
    expect(between.bridge).toBe(BRIDGE.most);
    for (let i = 0; i < 9; i++) between = nextTime({ ...short, bridge: between.bridge }, between);
    expect(between.bridge).toBe(BRIDGE.least);
  });

  it('a race leaves the bridge alone, and a bridge the head start', () => {
    expect(nextTime(match([1, 1, 1], [5, 5, 5]), { headStart: 1, bridge: 22 }).bridge).toBe(22);
    expect(nextTime(match([1, 1, 1], [5, 5, 5], 'together'), { headStart: 1, bridge: 18 }).headStart).toBe(1);
  });
});

describe('what is told at the end', () => {
  const played = (left: Played[], right: Played[], cheers = { left: 0, right: 0 }) =>
    withCheers(withCheers(left.reduce((m, t, i) => withTurn(withTurn(m, t), right[i]!), newMatch('race', 'left', NONE)), 'left', cheers.left), 'right', cheers.right);

  it('serves the one with fewer lilies first, and never says the same thing of both while there is another', () => {
    const m = played([turn(2, 9), turn(2, 4), turn(1, 3)], [turn(5, 8), turn(4, 7), turn(5, 6)]);
    expect(praise(m)).toEqual({ left: { kind: 'most', n: 9 }, right: { kind: 'full' } });
  });

  it('tells the longest row only when it is one, and is the longest', () => {
    expect(praise(played([turn(1, 1, 2), turn(1), turn(1)], [turn(2, 1), turn(2), turn(2)])).left).toEqual({ kind: 'played' });
    expect(praise(played([turn(1, 1, 4), turn(1), turn(1)], [turn(2, 5), turn(2), turn(2)])).left).toEqual({ kind: 'row', n: 4 });
  });

  it('knows who cheered', () => {
    expect(praise(played([turn(1), turn(1), turn(1)], [turn(3), turn(3), turn(3)], { left: 12, right: 6 })).left).toEqual({ kind: 'cheers', n: 12 });
  });

  it('says of every match, however it went, one true thing about each', () => {
    let seed = 3;
    const rnd = (n: number) => { seed = (seed * 48271) % 2147483647; return seed % n; };
    const best = (m: Match, side: Side, what: 'count' | 'row') => Math.max(...m.turns.filter((t) => t.side === side).map((t) => t[what]));
    const isTrue = (m: Match, side: Side, p: Praise): boolean => {
      const mine = m.turns.filter((t) => t.side === side);
      switch (p.kind) {
        case 'most': return p.n === best(m, side, 'count') && p.n > best(m, across(side), 'count');
        case 'row': return p.n === best(m, side, 'row') && p.n > best(m, across(side), 'row');
        case 'grew': return p.from === mine[0]!.plain && p.to === mine.at(-1)!.plain && p.to > p.from;
        case 'cheers': return p.n === m.cheers[side] && p.n > m.cheers[across(side)];
        case 'full': return mine.some((t) => t.plain === LILIES);
        case 'best': return p.n > 0 && p.n === best(m, side, 'count');
        case 'played': return mine.length === ROUNDS;
      }
    };
    for (let i = 0; i < 400; i++) {
      const some = () => [0, 1, 2].map(() => turn(1 + rnd(5), rnd(12), rnd(7)));
      const m = played(some(), some(), { left: rnd(9), right: rnd(9) });
      const said = praise(m);
      for (const side of SIDES) expect(isTrue(m, side, said[side])).toBe(true);
      if (said.left.kind === said.right.kind) expect(said.left.kind).toBe('played');
    }
  });
});
