import { describe, expect, it } from 'vitest';
import { THINGS, growthOf, phaseIn, skyAt } from './growth';

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();

describe('the sky over the meadow', () => {
  it('follows the season and the hour of the day', () => {
    expect(skyAt(at(2027, 1, 10, 12))).toMatchObject({ season: 'winter', phase: 'day' });
    expect(skyAt(at(2027, 4, 10, 7))).toMatchObject({ season: 'spring', phase: 'dawn' });
    expect(skyAt(at(2027, 7, 10, 20))).toMatchObject({ season: 'summer', phase: 'evening' });
    expect(skyAt(at(2027, 10, 10, 19))).toMatchObject({ season: 'autumn', phase: 'night' });
    // the sun is still up on a summer evening when a winter one is dark
    expect(skyAt(at(2027, 7, 10, 18)).phase).toBe('day');
    expect(skyAt(at(2027, 1, 10, 18)).phase).toBe('night');
  });

  it('no two days in a row have the same weather, all year round, and one day has one', () => {
    for (let d = 1; d < 366; d++) expect(skyAt(at(2027, 1, d)).weather, `day ${d}`).not.toBe(skyAt(at(2027, 1, d + 1)).weather);
    for (const h of [0, 6, 13, 23]) expect(skyAt(at(2027, 3, 28, h)).weather).toBe(skyAt(at(2027, 3, 28)).weather);
  });

  it('the calendar’s own days bring something for a while: the fir tree of the winter holidays, the spring’s cords, balloons on Children’s Day', () => {
    const feast = ([[12, 19], [12, 20], [12, 31], [1, 7], [1, 8], [3, 1], [6, 1], [10, 25], [12, 1], [7, 15]] as const).map(([m, d]) => skyAt(at(2026, m, d)).feast);
    expect(feast).toEqual([null, 'fir', 'fir', 'fir', null, 'martisor', 'balloons', 'pumpkins', 'flags', null]);
  });

  it('in the dark theme the picture is never brighter than the page', () => {
    const sky = (h: number) => skyAt(at(2027, 6, 10, h));
    expect([6, 12, 20, 23].map((h) => phaseIn(sky(h), true))).toEqual(['evening', 'evening', 'night', 'night']);
    expect([6, 12, 20, 23].map((h) => phaseIn(sky(h), false))).toEqual(['dawn', 'day', 'evening', 'night']);
  });
});

describe('what stands in the meadow', () => {
  it('grows with the stars: a bare one before the first game won, the flowers with the first, all of it in the end', () => {
    expect(growthOf(0)).toEqual({ have: [], flowers: 0, next: { thing: THINGS[0], left: 2, from: 0 } });
    expect(growthOf(3).have.map((t) => t.id)).toEqual(['flowers']);
    expect(growthOf(25).next).toEqual({ thing: THINGS[4], left: 5, from: 20 });
    expect(growthOf(5000)).toMatchObject({ have: THINGS, next: null });
  });

  it('more stars never take anything away, and never bring two things for one star', () => {
    for (let n = 1; n <= 1960; n++) {
      const [before, after] = [growthOf(n - 1), growthOf(n)];
      expect(after.have.slice(0, before.have.length)).toEqual(before.have);
      expect(after.have.length - before.have.length).toBeLessThanOrEqual(1);
      expect(after.flowers).toBeGreaterThanOrEqual(before.flowers);
    }
  });

  it('comes quickly at first and is never far: no step longer than eighty stars, none shorter than the one before', () => {
    const steps = THINGS.map((t, i) => t.stars - (THINGS[i - 1]?.stars ?? 0));
    expect(steps[0]).toBeLessThanOrEqual(3);
    expect(Math.max(...steps)).toBeLessThanOrEqual(80);
    steps.slice(1).forEach((s, i) => expect(s).toBeGreaterThanOrEqual(steps[i]!));
  });

  it('goes on for three months of play: a child of twenty minutes a day has about 1,100 stars by then, and more to come', () => {
    expect(growthOf(1250).next).not.toBeNull();
    expect(growthOf(1100).have.length - growthOf(600).have.length).toBeGreaterThanOrEqual(5);
    expect(new Set(THINGS.map((t) => t.id)).size).toBe(THINGS.length);
    for (const locale of ['ro', 'en'] as const) expect(new Set(THINGS.map((t) => t.name[locale])).size).toBe(THINGS.length);
  });
});
