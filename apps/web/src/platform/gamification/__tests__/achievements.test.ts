import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, MATERIALS, achievementViews, evaluateAchievements, tierGems, tierOf } from '../achievements';
import { GAMES } from '@/games/registry';
import { STICKERS } from '@/album/stickers';
import { applyOutcome, creditDue } from '../engine';
import { useGamificationStore } from '../store';
import { emptyData } from '../state';
import type { GamificationData } from '../types';
import { at, run, inBucharestTime } from './helpers';

inBucharestTime();
const def = (id: string) => ACHIEVEMENTS.find((a) => a.id === id)!;

describe('achievements', () => {
  it('tiers by threshold', () => {
    expect(tierOf(def('length'), 19)).toBe(0);
    expect(tierOf(def('length'), 20)).toBe(1);
    expect(tierOf(def('length'), 99)).toBe(2);
    expect(tierOf(def('length'), 100)).toBe(3);
    expect(tierOf(def('streak'), 7)).toBe(2);
  });

  it('reports every tier crossed, each once, with gems', () => {
    const d: GamificationData = { ...emptyData(), stats: { ...emptyData().stats, foodTotal: 1_200 } };
    const r = evaluateAchievements(d);
    expect(r.unlocked).toEqual([{ id: 'food', tier: 1 }, { id: 'food', tier: 2 }]);
    expect(evaluateAchievements({ ...d, achievements: r.achievements }).unlocked).toEqual([]);
    expect([1, 2, 3, 4, 5].map(tierGems)).toEqual([10, 20, 40, 80, 80]);
  });

  it('a run that eats its hundredth snack unlocks the first tier and pays for it', () => {
    const r = applyOutcome(emptyData(), run({ maxLength: 20, foodEaten: 100, powerUpsUsed: 0, xp: 5 }), at('2026-12-18T10:00'));
    expect(r.summary.achievements).toEqual([{ id: 'food', tier: 1 }]);
    expect(r.summary.gems.gained).toContainEqual({ source: 'achievement', amount: 10 });
  });

  it('the two of before are asked for no more, and stay with whoever has them (D-271)', () => {
    const d: GamificationData = { ...emptyData(), xp: { total: 60_000, byDay: {} }, stats: { ...emptyData().stats, bestLength: 150 }, achievements: { xp: 2 } };
    expect(evaluateAchievements(d)).toEqual({ achievements: { xp: 2 }, unlocked: [] });
  });

  it('every tier brings a material no lower than the one before it, and the last one is what its medal ends as', () => {
    for (const a of ACHIEVEMENTS) {
      expect(a.made, a.id).toHaveLength(a.tiers.length);
      const at = a.made.map((m) => MATERIALS.indexOf(m));
      expect(at, a.id).toEqual([...at].sort((x, y) => x - y));
      if (!a.old) expect(at.at(-1), a.id).toBe(MATERIALS.length - 1);
    }
  });

  it('views: tier, next threshold and progress; maxed at the top', () => {
    const d: GamificationData = { ...emptyData(), xp: { total: 550, byDay: {} } };
    const xp = achievementViews(d).find((v) => v.id === 'xp')!;
    expect(xp).toMatchObject({ tier: 1, tiers: 5, value: 550, next: 1000, maxed: false });
    expect(xp.progress).toBeCloseTo(0.5);
    const top = achievementViews({ ...d, stats: { ...d.stats, bestLength: 150 } }).find((v) => v.id === 'length')!;
    expect(top).toMatchObject({ tier: 3, next: null, progress: 1, maxed: true });
  });

  it('levels and perfect count across games', () => {
    const d: GamificationData = { ...emptyData(), games: {
      a: { levels: { x: { stars: 3, bestScore: 1, completed: true, plays: 1 }, y: { stars: 1, bestScore: 1, completed: true, plays: 1 } }, endlessBest: {} },
      b: { levels: { z: { stars: 0, bestScore: 0, completed: false, plays: 2 } }, endlessBest: {} },
    } };
    const v = achievementViews(d);
    expect(v.find((a) => a.id === 'levels')!.value).toBe(2);
    expect(v.find((a) => a.id === 'perfect')!.value).toBe(1);
  });

  it('the kinds of D-255: games tried, games without end, the best combo, the stickers', () => {
    const lost = { stars: 0 as const, bestScore: 0, completed: false, plays: 1 };
    const d: GamificationData = { ...emptyData(), stats: { ...emptyData().stats, bestCombo: 21 }, stickers: ['a/b', 'a/c'], games: {
      // a level lost is a game tried; one only opened, with nothing in its record, is not
      a: { levels: { x: lost }, endlessBest: {} }, b: { levels: {}, endlessBest: { calm: 0 } }, c: { levels: {}, endlessBest: {} },
    } };
    const value = (id: string) => achievementViews(d).find((v) => v.id === id)!.value;
    expect([value('games'), value('endless'), value('combo'), value('stickers')]).toEqual([2, 1, 21, 2]);
  });

  it('asks for no more than there is, and for no more days in a row than before', () => {
    const top = (id: string) => def(id).tiers.at(-1)!;
    const levels = GAMES.reduce((n, g) => n + g.levelCount, 0);
    expect(top('levels')).toBeLessThanOrEqual(levels);
    expect(top('perfect')).toBeLessThanOrEqual(levels);
    expect(top('games')).toBe(GAMES.length);
    expect(top('endless')).toBeLessThanOrEqual(GAMES.filter((g) => g.facets.modes.includes('endless')).length);
    expect(top('stickers')).toBe(STICKERS.length);
    expect(def('streak').tiers).toEqual([3, 7, 30, 100]);
  });

  it('a record from before gets what it has already earned once, with its gems, and no run tells it', () => {
    const stats = { ...emptyData().stats, foodTotal: 21_000, bestCombo: 6 };
    const old: GamificationData = { ...emptyData(), gems: 5, stats, achievements: { food: 3 } };
    const paid = creditDue(old);
    expect([paid.gems, paid.achievements]).toEqual([5 + 80 + 10, { food: 4, combo: 1 }]);
    expect(creditDue(paid)).toBe(paid);
    const now = at('2026-12-28T10:00');
    expect(applyOutcome(old, run({ foodEaten: 1, xp: 0, powerUpsUsed: 0 }), now).summary.achievements).toEqual([]);
    useGamificationStore.setState({ data: old });
    useGamificationStore.getState().sync(now);
    useGamificationStore.getState().sync(now);
    expect(useGamificationStore.getState().data).toMatchObject({ gems: 95, achievements: { food: 4, combo: 1 } });
    useGamificationStore.getState().reset();
  });

  it('what the quiet stickers of an old record bring is quiet too; a run tells what its own bring', () => {
    const four = ['a/1', 'a/2', 'a/3', 'a/4'];
    const now = at('2026-12-28T10:00');
    const one = (stickers: () => { won: string[]; quiet: string[] }) => applyOutcome({ ...emptyData(), stickers: four }, run({ foodEaten: 0, xp: 0, powerUpsUsed: 0 }), now, { stickers });
    const quiet = one(() => ({ won: [], quiet: ['a/5'] }));
    expect([quiet.summary.achievements, quiet.data.achievements.stickers, quiet.data.gems - emptyData().gems]).toEqual([[], 1, 10]);
    const won = one(() => ({ won: ['a/5'], quiet: [] }));
    expect([won.summary.achievements, won.data.gems - emptyData().gems]).toEqual([[{ id: 'stickers', tier: 1 }], 10]);
  });
});
