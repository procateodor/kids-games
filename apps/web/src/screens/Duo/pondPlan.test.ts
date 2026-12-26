import { describe, expect, it } from 'vitest';
import { BRIDGE, LILIES, MOST_HEAD_START, GIFT, ROUNDS, SIDES, newMatch, withTurn, type Way } from './match';
import { ASHORE, HOP_MS, hopMs, leaps, isWindy, lengthOf, planPond, standing, stopAt } from './pondPlan';

/** The pond's own box on the screens the app is looked at on: what the panel beside or under it leaves. */
const PONDS: ReadonlyArray<readonly [string, number, number, number]> = [
  ['a small phone', 320, 270, 60], ['a phone', 360, 420, 60], ['a tall phone', 390, 510, 60], ['a small phone on its side', 340, 320, 44], ['a phone on its side', 532, 390, 44],
  ['a tablet upright', 768, 660, 60], ['a tablet on its side', 1024, 470, 60], ['a laptop', 1280, 470, 60], ['a large screen', 1920, 720, 60],
];
const LONGEST = ROUNDS * LILIES + MOST_HEAD_START + GIFT;
const ways: ReadonlyArray<readonly [Way, number]> = [['race', ROUNDS * LILIES], ['race', LONGEST], ['together', BRIDGE.least], ['together', BRIDGE.first], ['together', BRIDGE.most]];

describe.each(PONDS)('the pond of %s (%i x %i)', (_, w, h, top) => {
  it.each(ways)('%s, %i lilies: all of them on the water, in order, with a friend on each inside the picture', (way, lilies) => {
    const plan = planPond(way, lilies, w, h, top);
    const along = (s: { x: number; y: number }) => (plan.tall ? h - s.y : s.x);
    expect(plan.near).toBeGreaterThan(0);
    expect(plan.far).toBeGreaterThan(plan.near);
    for (const side of SIDES) {
      const stops = plan.stops[side];
      expect(stops).toHaveLength(lilies + 2);
      const water = stops.slice(1, -1);
      for (const s of water) {
        expect(along(s)).toBeGreaterThanOrEqual(plan.near);
        expect(along(s)).toBeLessThanOrEqual(plan.far);
        expect(s.x).toBeGreaterThanOrEqual(plan.leaf * 0.4);
        expect(s.x).toBeLessThanOrEqual(w - plan.leaf * 0.4);
      }
      // the ears of a friend stay on the picture, and its feet as well
      for (const s of stops) {
        expect(s.y - plan.friend * s.scale * 0.72).toBeGreaterThanOrEqual(0);
        expect(s.y).toBeLessThanOrEqual(h);
        expect(s.x).toBeGreaterThanOrEqual(0);
        expect(s.x).toBeLessThanOrEqual(w);
      }
      // (a child's own character on the two banks is whole from side to side: an elephant's ears are as wide as its picture)
      for (const s of [stops[0]!, stops.at(-1)!]) {
        expect(s.x - (plan.friend * s.scale) / 2).toBeGreaterThanOrEqual(-0.5);
        expect(s.x + (plan.friend * s.scale) / 2).toBeLessThanOrEqual(w + 0.5);
      }
      if (way === 'race') for (let i = 1; i < stops.length; i++) expect(along(stops[i]!)).toBeGreaterThan(along(stops[i - 1]!));
    }
  });

  it('keeps the two lanes of a race apart', () => {
    const { stops, leaf, tall } = planPond('race', LONGEST, w, h, top);
    const off = (s: { x: number; y: number }) => (tall ? s.x : s.y);
    const [last, first] = [Math.max(...stops.left.map(off)), Math.min(...stops.right.map(off))];
    expect(first - last).toBeGreaterThan(leaf * (tall ? 0.6 : 0.2));
  });
});

describe('where the two stand', () => {
  const none = { left: false, right: false };
  const played = (lilies: number) => ({ lilies, plain: lilies, points: 0, count: 0, row: 0 });

  it('in a race: each as far along as the lilies they have, the head start with them', () => {
    const start = newMatch('race', 'left', none, { headStart: -3, bridge: 18 });
    expect(standing(start)).toEqual({ at: { left: 0, right: 3 }, laid: [] });
    expect(standing(withTurn(start, played(4))).at).toEqual({ left: 4, right: 3 });
    expect(lengthOf(start)).toBe(19);
  });

  it('before the last round: first as they have hopped, then as the wind has carried them, and never past the end of the lane', () => {
    let m = newMatch('race', 'left', none, { headStart: 5, bridge: 18 });
    for (const n of [5, 1, 5, 1]) { expect(isWindy(m)).toBe(false); m = withTurn(m, played(n)); }
    expect(isWindy(m)).toBe(true);
    expect(standing(m, false).at).toEqual({ left: 15, right: 2 });
    expect(standing(m).at).toEqual({ left: 16, right: 10 });
    for (const n of [5, 5]) m = withTurn(m, played(n));
    expect(isWindy(m)).toBe(false);
    expect(standing(m).at.left).toBe(lengthOf(m));
  });

  it('on a bridge: the one who played last in front, the other a little behind, each lily in the colour of who laid it', () => {
    const start = newMatch('together', 'right', { left: true, right: false });
    expect(standing(start)).toEqual({ at: { left: 2, right: 0 }, laid: ['left', 'left'] });
    const m = withTurn(start, played(3));
    expect(standing(m)).toEqual({ at: { right: 5, left: 3 }, laid: ['left', 'left', 'right', 'right', 'right'] });
    expect(standing(newMatch('together', 'left', none))).toEqual(ASHORE);
  });

  it('both are across once the bridge is whole, however many lilies are left over', () => {
    let m = newMatch('together', 'left', none);
    for (let i = 0; i < 4; i++) m = withTurn(m, played(5));
    expect(standing(m).at).toEqual({ left: 19, right: 19 });
    expect(standing(m).laid).toHaveLength(18);
    const plan = planPond('together', 18, 390, 510, 60);
    expect(stopAt(plan, 'left', 19)).toEqual(plan.stops.left.at(-1));
    expect(stopAt(plan, 'left', 400)).toEqual(plan.stops.left.at(-1));
  });
});

describe('a hop', () => {
  it('leaves from where the friend stands, lands on every lily between and ends at the last', () => {
    const { stops, friend } = planPond('race', 15, 390, 510, 60);
    const way = leaps(stops.left, 2, 5, friend * 0.42);
    expect(way[0]).toMatchObject({ x: stops.left[2]!.x, y: stops.left[2]!.y, at: 0 });
    expect(way.at(-1)).toMatchObject({ x: stops.left[5]!.x, y: stops.left[5]!.y, at: 1 });
    expect(way.map((l) => l.at)).toEqual([...way.map((l) => l.at)].sort((a, b) => a - b));
    for (const i of [3, 4]) expect(way.some((l) => l.x === stops.left[i]!.x && l.y === stops.left[i]!.y)).toBe(true);
    expect(leaps(stops.left, 4, 4, 10)).toEqual([]);
  });

  it('takes a quarter of a second, and a long way no more than a second and a half', () => {
    expect(hopMs(1)).toBe(HOP_MS);
    for (let n = 1; n < 30; n++) expect(n * hopMs(n)).toBeLessThanOrEqual(1500);
  });
});
