/** The Duolingo-style layer: XP, streak, hearts, gems, quests, achievements, league, game records. Device only. */
export * from './constants';
export type * from './types';
export { useGamificationStore, type GamificationStore, type ActionResult } from './store';
export { useGamification, gamificationActions, useNow, useGamificationSync } from './hooks';
export * from './selectors';
export { applyOutcome, normalize, sanitizeOutcome, type RecordOptions, type SpendResult, type StickerJudge } from './engine';
export { ACHIEVEMENTS, MATERIALS, tierOf, type AchievementDef, type AchievementId, type AchievementView, type Material } from './achievements';
export { QUEST_POOL, dailyQuests, type QuestKind, type QuestView } from './quests';
export { LEAGUE_TIERS, RIVALS, TOP_TIER, type LeagueTier, type LeagueRow, type LeagueZone, type RivalId, type RivalAnimal } from './league';
export { PAGE_STICKERS, beforeRun, fullPages, gameRecord, levelStatus, nextLevel, starsOf } from './records';
export type { StreakDay } from './streak';
export { gamificationStrings, roDe, type GamificationStrings } from './strings';
export { parseData, isGameSave } from './schema';
export { emptyData } from './state';
export { dayKey, weekStartKey, type Clock } from './time';
