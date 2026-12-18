import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, achievementViews, evaluateAchievements, tierGems, tierOf } from '../achievements';
import { applyOutcome } from '../engine';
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
    const d: GamificationData = { ...emptyData(), stats: { ...emptyData().stats, bestLength: 55 } };
    const r = evaluateAchievements(d);
    expect(r.unlocked).toEqual([{ id: 'length', tier: 1 }, { id: 'length', tier: 2 }]);
    expect(evaluateAchievements({ ...d, achievements: r.achievements }).unlocked).toEqual([]);
    expect([1, 2, 3, 4, 5].map(tierGems)).toEqual([10, 20, 40, 80, 80]);
  });

  it('a run that reaches length 20 unlocks the first tier and pays for it', () => {
    const r = applyOutcome(emptyData(), run({ maxLength: 20, foodEaten: 0, powerUpsUsed: 0, xp: 5 }), at('2026-12-18T10:00'));
    expect(r.summary.achievements).toEqual([{ id: 'length', tier: 1 }]);
    expect(r.summary.gems.gained).toContainEqual({ source: 'achievement', amount: 10 });
  });

  it('views: tier, next threshold and progress; maxed at the top', () => {
    const d: GamificationData = { ...emptyData(), xp: { total: 550, byDay: {} } };
    const xp = achievementViews(d).find((v) => v.id === 'xp')!;
    expect(xp).toMatchObject({ tier: 1, tiers: 4, value: 550, next: 1000, maxed: false });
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
});
