import { ACHIEVEMENT_TIER_GEMS } from './constants';
import { countCompleted, countEndless, countPerfect, countPlayed } from './records';
import type { GamificationData } from './types';

export type AchievementId = 'length' | 'levels' | 'perfect' | 'streak' | 'xp' | 'food' | 'powerUps' | 'games' | 'endless' | 'combo' | 'stickers';

/** What a medal is made of, from the first to the last (D-271). The shape grows with it too, so it is told apart without its colour. */
export const MATERIALS = ['leaf', 'wood', 'silver', 'gold', 'crystal'] as const;
export type Material = (typeof MATERIALS)[number];

export interface AchievementDef {
  id: AchievementId;
  /** Ascending thresholds; reaching the n-th is tier n. What is kept is the tier, so a threshold never changes: new ones come at the end. */
  tiers: readonly number[];
  /** What its medal is made of at each tier. A tier of the same material as the one before brings its gems, and the medal stays as it was. */
  made: readonly Material[];
  /** No longer asked for (D-271): who has won it keeps its medal, and it goes no further. */
  old?: true;
  value(d: GamificationData): number;
}

const FIVE: readonly Material[] = MATERIALS;
/** Four steps that are further apart: the first is worth more than a leaf. */
const FOUR: readonly Material[] = MATERIALS.slice(1);

/**
 * Two are not asked for any more: the XP are told by the day's goal and by the league, and the snake's length is one
 * game's, which has a medal of its own.
 */
export const ACHIEVEMENTS: readonly AchievementDef[] = [
  { id: 'length', tiers: [20, 50, 100], made: ['wood', 'silver', 'gold'], old: true, value: (d) => d.stats.bestLength },
  { id: 'levels', tiers: [1, 10, 25, 50, 100, 200, 400], made: ['leaf', 'wood', 'wood', 'silver', 'silver', 'gold', 'crystal'], value: countCompleted },
  { id: 'perfect', tiers: [1, 5, 15, 30, 60, 120, 240], made: ['leaf', 'leaf', 'wood', 'silver', 'silver', 'gold', 'crystal'], value: countPerfect },
  // (no tier further on: days in a row are not something to ask for)
  { id: 'streak', tiers: [3, 7, 30, 100], made: FOUR, value: (d) => d.streak.longest },
  { id: 'xp', tiers: [100, 1000, 5000, 20000, 50000], made: [...FOUR, 'crystal'], old: true, value: (d) => d.xp.total },
  { id: 'food', tiers: [100, 1000, 5000, 20000], made: FOUR, value: (d) => d.stats.foodTotal },
  { id: 'powerUps', tiers: [10, 50, 200, 1000], made: FOUR, value: (d) => d.stats.powerUpsTotal },
  { id: 'games', tiers: [3, 8, 15, 27], made: FOUR, value: countPlayed },
  { id: 'endless', tiers: [3, 8, 14, 20], made: FOUR, value: countEndless },
  { id: 'combo', tiers: [5, 20, 50, 100, 250], made: FIVE, value: (d) => d.stats.bestCombo },
  { id: 'stickers', tiers: [5, 15, 30, 60, 108], made: FIVE, value: (d) => d.stickers.length },
];

export const tierOf = (def: AchievementDef, value: number): number => def.tiers.filter((t) => value >= t).length;

export const tierGems = (tier: number): number =>
  ACHIEVEMENT_TIER_GEMS[Math.min(tier, ACHIEVEMENT_TIER_GEMS.length) - 1] ?? 0;

/** Tiers newly reached (every tier skipped over counts, each with its gems). */
export function evaluateAchievements(d: GamificationData): { achievements: Record<string, number>; unlocked: { id: AchievementId; tier: number }[] } {
  const achievements = { ...d.achievements };
  const unlocked: { id: AchievementId; tier: number }[] = [];
  for (const def of ACHIEVEMENTS) {
    if (def.old) continue;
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
