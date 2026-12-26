import type { AchievementId, LeagueRow } from '@/platform/gamification';

/**
 * The rival passed in the league by a run on this visit, for the pages that come after it (the hub, the league): on the
 * play screen the news shows for a moment only. In memory: nothing is stored, and a later visit starts without it.
 */
let last: LeagueRow | null = null;
export const notePassed = (rivals: readonly LeagueRow[]): void => { if (rivals.length) last = rivals[0]!; };
export const lastPassed = (): LeagueRow | null => last;

/** The achievements of this visit that no card has named: their sign stood over the board for a second, then under the card (D-263). */
let won: readonly AchievementId[] = [];
export const noteWon = (ids: readonly AchievementId[]): void => { won = [...new Set([...won, ...ids])]; };
export const lastWonThere = (): readonly AchievementId[] => won;

export const forgetPassed = (): void => { last = null; won = []; };
