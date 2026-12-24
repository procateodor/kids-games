import { describe, expect, it } from 'vitest';
import { GEAR, GEAR_COUNT, HATS, stagePrize, stageXp, xpForLevel } from './data';
import { LEVELS } from './levels';
import { nickname } from './names';
import {
  EMPTY_SAVE, applyRewards, campWaits, cornerFor, cornerOf, fullStats, lends, lent, levelOfSave, ownStats, placePoint, pointsLeft, readSave, starsOf, suggestPoints, supportFor, whyNotBuy, type Save,
} from './save';
import { buyGear, buyHat, redoPoints, redoPrice, setLook, wearGear, wearHat, whyNotHat } from './shop';
import { carelessPicker, playMatch } from './sim';

describe('reading a save', () => {
  it('starts with a champion no rival shares a name with, and leaves a chosen name alone (D-205)', () => {
    const names = new Set(LEVELS.flatMap((l) => [l.rival.name.ro, l.rival.name.en]));
    for (const raw of [undefined, { made: false, nick: [0, 0] }]) {
      const mine = nickname(...readSave(raw).nick);
      expect(names.has(mine.ro) || names.has(mine.en)).toBe(false);
    }
    expect(readSave({ made: true, nick: [0, 0] }).nick).toEqual([0, 0]);
  });

  it('makes a whole save out of nothing and out of rubbish, and never throws', () => {
    for (const raw of [undefined, null, 0, 'x', [], [1, 2], { v: 9 }, { animal: 'cat', xp: -5, coins: NaN, pts: 'abc', own: 5, wear: [99, 'a'], stars: 7, sup: {}, nick: [99, -1] }, { pts: [1e9, 1e9], xp: 1e12, cleared: 1e9, own: 'xyz1'.repeat(50) }]) {
      const s = readSave(raw);
      expect(s.v).toBe(1);
      expect(s.pts).toHaveLength(6);
      expect(s.wear).toHaveLength(6);
      expect(s.own).toHaveLength(GEAR_COUNT);
      expect(s.animal).toBeGreaterThanOrEqual(0);
      expect(s.animal).toBeLessThan(12);
      expect(s.cleared).toBeLessThanOrEqual(96);
      expect(pointsLeft(s)).toBeGreaterThanOrEqual(0);
      expect(s.pts.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(3 * (levelOfSave(s) - 1));
      expect(JSON.stringify(s).length).toBeLessThan(2000);
      expect(() => cornerOf(s)).not.toThrow();
    }
    expect(readSave(undefined)).toEqual({ ...EMPTY_SAVE, own: '0'.repeat(GEAR_COUNT), hats: '0'.repeat(HATS.length) });
  });

  it('keeps a good save as it is, and takes off what is not owned', () => {
    const good: Save = { ...EMPTY_SAVE, made: true, animal: 3, palette: 2, pattern: 1, nick: [4, 9], xp: xpForLevel(5), coins: 77, pts: [2, 2, 2, 2, 2, 2], own: '11'.padEnd(GEAR_COUNT, '0'), wear: [1, -1, -1, -1, -1, -1], hats: '11'.padEnd(HATS.length, '0'), hat: 2, cleared: 9, stars: '333213321', sup: [10, 2] };
    expect(readSave(JSON.parse(JSON.stringify(good)))).toEqual(good);
    expect(readSave({ ...good, wear: [5, 2, -1, -1, -1, -1] }).wear).toEqual([-1, -1, -1, -1, -1, -1]);
    expect(readSave({ ...good, hat: 5 }).hat).toBe(0);
  });

  it('a save from before the hats keeps everything it had, with a bare head', () => {
    const { hats: _hats, hat: _hat, ...old } = { ...EMPTY_SAVE, made: true, coins: 640, own: '1'.padEnd(GEAR_COUNT, '0'), wear: [0, -1, -1, -1, -1, -1], cleared: 40, stars: '3'.repeat(40) };
    const s = readSave(JSON.parse(JSON.stringify(old)));
    expect(s).toEqual({ ...old, hats: '0'.repeat(HATS.length), hat: 0 });
    expect(cornerOf(s).look.hat).toBe(0);
  });
});

describe('what a match gives', () => {
  it('a first win gives the prize, the experience, the stars and the next match; charm adds to the prize', () => {
    const { save, won } = applyRewards(EMPTY_SAVE, { stage: 1, boss: false, won: true, stars: 2 });
    expect(won.first).toBe(true);
    expect(won.xp).toBe(stageXp(1, false));
    expect(won.coins).toBeGreaterThanOrEqual(stagePrize(1, false));
    expect(save.cleared).toBe(1);
    expect(starsOf(save, 1)).toBe(2);
    const charming = applyRewards({ ...EMPTY_SAVE, xp: xpForLevel(9), pts: [0, 0, 0, 0, 0, 24] }, { stage: 1, boss: false, won: true, stars: 2 });
    expect(charming.won.coins).toBeGreaterThan(won.coins);
  });

  it('a win again gives a smaller share, and more for a star that is new', () => {
    const once = applyRewards(EMPTY_SAVE, { stage: 20, boss: false, won: true, stars: 1 });
    const same = applyRewards(once.save, { stage: 20, boss: false, won: true, stars: 1 });
    const better = applyRewards(once.save, { stage: 20, boss: false, won: true, stars: 3 });
    expect(same.won.first).toBe(false);
    expect(same.won.coins).toBeLessThan(once.won.coins);
    expect(same.won.xp).toBeLessThan(once.won.xp);
    expect(better.won.coins).toBeGreaterThan(same.won.coins);
    expect(starsOf(better.save, 20)).toBe(3);
    expect(starsOf(applyRewards(better.save, { stage: 20, boss: false, won: true, stars: 1 }).save, 20)).toBe(3);
  });

  it('a lost match costs nothing and brings the crowd behind the next try, up to three times, until it is won', () => {
    const rich: Save = { ...EMPTY_SAVE, coins: 50, xp: 100 };
    let s = rich;
    for (let i = 1; i <= 5; i++) {
      const r = applyRewards(s, { stage: 4, boss: false, won: false, stars: 0 });
      expect(r.won).toEqual({ coins: 0, xp: 0, levels: 0, points: 0, first: false });
      s = r.save;
      expect(supportFor(s, 4)).toBe(Math.min(3, i));
    }
    expect({ ...s, sup: rich.sup }).toEqual(rich);
    expect(supportFor(s, 5)).toBe(0);
    // (a step less of it goes along to the next match; what one lost try brought ends with the match)
    const on = applyRewards(s, { stage: 4, boss: false, won: true, stars: 1 }).save;
    expect([supportFor(on, 5), supportFor(applyRewards(on, { stage: 5, boss: false, won: true, stars: 1 }).save, 6)]).toEqual([2, 1]);
    expect(applyRewards({ ...rich, sup: [4, 1] }, { stage: 4, boss: false, won: true, stars: 1 }).save.sup).toEqual([0, 0]);
    expect(applyRewards({ ...rich, sup: [96, 3] }, { stage: 96, boss: true, won: true, stars: 1 }).save.sup).toEqual([0, 0]);
    expect(supportFor(applyRewards(s, { stage: 4, boss: false, won: true, stars: 1 }).save, 4)).toBe(0);
  });

  it('levels come with experience, three points each', () => {
    const r = applyRewards({ ...EMPTY_SAVE, xp: xpForLevel(2) - 1 }, { stage: 1, boss: false, won: true, stars: 3 });
    expect(r.won.levels).toBe(1);
    expect(r.won.points).toBe(3);
    expect(pointsLeft(r.save)).toBe(3);
  });
});

describe('the camp', () => {
  const lvl5: Save = { ...EMPTY_SAVE, xp: xpForLevel(5), coins: 500 };

  it('points go where the child puts them, never more than there are; the suggestion places them all', () => {
    expect(pointsLeft(lvl5)).toBe(12);
    let s = lvl5;
    for (let i = 0; i < 20; i++) s = placePoint(s, 0);
    expect(s.pts[0]).toBe(12);
    expect(pointsLeft(s)).toBe(0);
    expect(placePoint(s, 9)).toBe(s);
    const sug = suggestPoints(lvl5);
    expect(pointsLeft(sug)).toBe(0);
    expect(sug.pts.filter((n) => n >= 1).length).toBeGreaterThanOrEqual(4);
    expect(ownStats(sug).reduce((a, b) => a + b, 0)).toBe(26 + 12);
  });

  it('placing the points again costs coins that are shown, and gives every point back', () => {
    const placed = suggestPoints(lvl5);
    expect(redoPrice(lvl5)).toBe(0);
    expect(redoPoints(lvl5)).toBeNull();
    const price = redoPrice(placed);
    expect(price).toBeGreaterThan(0);
    const redone = redoPoints(placed)!;
    expect(redone.coins).toBe(placed.coins - price);
    expect(pointsLeft(redone)).toBe(12);
    expect(redoPoints({ ...placed, coins: price - 1 })).toBeNull();
  });

  it('the shop sells at the price shown, says why not, and what is bought is worn', () => {
    const first = GEAR[0]!;
    expect(whyNotBuy(EMPTY_SAVE, first)).toBe('coins');
    expect(buyGear(EMPTY_SAVE, 0)).toBeNull();
    const s = buyGear(lvl5, 0)!;
    expect(s.coins).toBe(lvl5.coins - first.price);
    expect(s.wear[0]).toBe(0);
    expect(whyNotBuy(s, first)).toBe('owned');
    expect(fullStats(s)[first.main]).toBe(fullStats(lvl5)[first.main]! + first.mainBy);
    const high = GEAR.find((g) => g.level > 5 && g.league === 1);
    if (high) expect(whyNotBuy({ ...lvl5, coins: 99999 }, high)).toBe('level');
    expect(whyNotBuy({ ...lvl5, coins: 99999, xp: xpForLevel(40) }, GEAR[7]!)).toBe('league');
    expect(wearGear(s, 0, -1).wear[0]).toBe(-1);
    expect(wearGear(s, 0, 3)).toBe(s);
  });

  it('every thing on the shelf has its price, its league and its level, dearer and better tier by tier', () => {
    expect(GEAR).toHaveLength(48);
    for (const g of GEAR) {
      expect(g.price).toBeGreaterThan(0);
      expect(g.league).toBeGreaterThanOrEqual(1);
      expect(g.league).toBeLessThanOrEqual(12);
      if (g.tier > 0) { const below = GEAR[g.id - 1]!; expect(g.price).toBeGreaterThan(below.price); expect(g.mainBy).toBeGreaterThan(below.mainBy); }
    }
    expect(GEAR.filter((g) => g.league === 1).length).toBeGreaterThanOrEqual(4);
  });

  it('hats are for looks: bought once their champion is beaten, worn or taken off, and no stat moves', () => {
    const rich: Save = { ...EMPTY_SAVE, coins: 5000, cleared: 7 };
    expect(whyNotHat(EMPTY_SAVE, HATS[0]!)).toBe('coins');
    expect(whyNotHat(rich, HATS[1]!)).toBe('champion');
    expect(whyNotHat({ ...rich, cleared: 8 }, HATS[1]!)).toBeNull();
    expect(buyHat(rich, 2)).toBeNull();
    expect(buyHat(rich, 99)).toBeNull();
    const s = buyHat(rich, 1)!;
    expect(s.coins).toBe(5000 - HATS[0]!.price);
    expect(s.hat).toBe(1);
    expect(cornerOf(s).look.hat).toBe(HATS[0]!.kind);
    expect(whyNotHat(s, HATS[0]!)).toBe('owned');
    expect(fullStats(s)).toEqual(fullStats(rich));
    expect(wearHat(s, 0).hat).toBe(0);
    expect(wearHat(s, 3)).toBe(s);
    expect(new Set(HATS.map((h) => h.kind)).size).toBe(HATS.length);
    for (const h of HATS.slice(1)) { expect(h.price).toBeGreaterThan(HATS[h.id - 2]!.price); expect(h.league).toBe(h.id - 1); }
  });

  it('the look is chosen from lists: a number out of range is brought back in', () => {
    const s = setLook(EMPTY_SAVE, { animal: 99, palette: -3, nick: [500, 2] });
    expect(s.made).toBe(true);
    expect(s.animal).toBe(11);
    expect(s.palette).toBe(0);
    expect(s.nick).toEqual([15, 2]);
  });
});

describe('nobody is stuck', () => {
  it('a careless child who never opens the camp still wins every match of the road, lent what waits there', () => {
    let save = EMPTY_SAVE;
    let n = 0;
    let most = 0;
    for (const level of LEVELS) {
      for (let t = 1; ; t++) {
        const s = playMatch(level, lent(save, level.stage), ++n * 7919, carelessPicker(n * 104_729));
        save = applyRewards(save, { stage: level.stage, boss: level.boss, won: s.status === 'won', stars: 1 }).save;
        most = Math.max(most, t);
        if (s.status === 'won' || t > 12) break;
      }
    }
    expect(save.cleared).toBe(96);
    expect(most).toBeLessThanOrEqual(12);
    // the points are still the child's to place, and nothing was bought
    expect(save.pts).toEqual([0, 0, 0, 0, 0, 0]);
    expect(save.own).not.toContain('1');
  });
  it('a champion with its points placed and its gear on is lent nothing, and it always wears its own', () => {
    const own: Save = { ...EMPTY_SAVE, wear: [6, 6, 6, 6, 6, 6], sup: [96, 3] };
    expect(lent(own, 96)).toEqual(own);
    const bare: Save = { ...EMPTY_SAVE, sup: [96, 3] };
    expect(cornerFor(bare, 96).look).toEqual(cornerOf(bare).look);
    expect(cornerFor(bare, 96).stats).not.toEqual(cornerOf(bare).stats);
    expect(cornerFor(bare, 95)).toEqual(cornerOf(bare));
    // (the screen says a champion is lent something only when it is)
    expect([lends(own, 96), lends(bare, 96), lends(bare, 95)]).toEqual([false, true, false]);
  });
  it('the sign that something waits says which screen: points to place first, then gear better than what is worn', () => {
    expect(campWaits(EMPTY_SAVE)).toBeNull();
    expect(campWaits({ ...EMPTY_SAVE, xp: xpForLevel(2), coins: 9999 })).toBe('champion');
    expect(campWaits({ ...EMPTY_SAVE, coins: 9999 })).toBe('shop');
    expect(campWaits({ ...EMPTY_SAVE, coins: 9999, wear: [6, 6, 6, 6, 6, 6] })).toBeNull();
  });
});
