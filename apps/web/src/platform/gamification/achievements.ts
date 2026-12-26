import { ACHIEVEMENT_TIER_GEMS } from './constants';
import { countCompleted, countEndless, countPerfect, countPlayed } from './records';
import type { GamificationData } from './types';

export type AchievementId = 'length' | 'levels' | 'perfect' | 'streak' | 'xp' | 'food' | 'powerUps' | 'games' | 'endless' | 'combo' | 'stickers';

export interface AchievementDef {
  id: AchievementId;
  /** Ascending thresholds; reaching the n-th is tier n. */
  tiers: readonly number[];
  value(d: GamificationData): number;
}

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  { id: 'length', tiers: [20, 50, 100], value: (d) => d.stats.bestLength },
  { id: 'levels', tiers: [1, 10, 25, 50, 100, 200, 400], value: countCompleted },
  { id: 'perfect', tiers: [1, 5, 15, 30, 60, 120, 240], value: countPerfect },
  // (no tier further on: days in a row are not something to ask for)
  { id: 'streak', tiers: [3, 7, 30, 100], value: (d) => d.streak.longest },
  { id: 'xp', tiers: [100, 1000, 5000, 20000, 50000], value: (d) => d.xp.total },
  { id: 'food', tiers: [100, 1000, 5000, 20000], value: (d) => d.stats.foodTotal },
  { id: 'powerUps', tiers: [10, 50, 200, 1000], value: (d) => d.stats.powerUpsTotal },
  { id: 'games', tiers: [3, 8, 15, 27], value: countPlayed },
  { id: 'endless', tiers: [3, 8, 14, 20], value: countEndless },
  { id: 'combo', tiers: [5, 20, 50, 100], value: (d) => d.stats.bestCombo },
  { id: 'stickers', tiers: [5, 15, 30, 60, 108], value: (d) => d.stickers.length },
];

export const tierOf = (def: AchievementDef, value: number): number => def.tiers.filter((t) => value >= t).length;

export const tierGems = (tier: number): number =>
  ACHIEVEMENT_TIER_GEMS[Math.min(tier, ACHIEVEMENT_TIER_GEMS.length) - 1] ?? 0;

/** Tiers newly reached (every tier skipped over counts, each with its gems). */
export function evaluateAchievements(d: GamificationData): { achievements: Record<string, number>; unlocked: { id: AchievementId; tier: number }[] } {
  const achievements = { ...d.achievements };
  const unlocked: { id: AchievementId; tier: number }[] = [];
  for (const def of ACHIEVEMENTS) {
    const had = achievements[def.id] ?? 0;
    const tier = tierOf(def, def.value(d));
    for (let t = had + 1; t <= tier; t++) unlocked.push({ id: def.id, tier: t });
    if (tier > had) achievements[def.id] = tier;
  }
  return { achievements, unlocked };
}

export interface AchievementView {
  id: AchievementId;
  tier: number;
  tiers: number;
  value: number;
  /** The next threshold, or null when every tier is reached. */
  next: number | null;
  /** 0..1 towards the next tier (1 when maxed). */
  progress: number;
  maxed: boolean;
}

export const achievementViews = (d: GamificationData): AchievementView[] =>
  ACHIEVEMENTS.map((def) => {
    const value = def.value(d);
    const tier = Math.max(d.achievements[def.id] ?? 0, tierOf(def, value));
    const next = def.tiers[tier] ?? null;
    const prev = tier > 0 ? def.tiers[tier - 1]! : 0;
    return {
      id: def.id, tier, tiers: def.tiers.length, value, next,
      progress: next === null ? 1 : Math.max(0, Math.min(1, (value - prev) / (next - prev))),
      maxed: next === null,
    };
  });
