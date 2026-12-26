import type { LeagueRow } from '@/platform/gamification';

/**
 * The rival passed in the league by a run on this visit, for the pages that come after it (the hub, the league): on the
 * play screen the news shows for a moment only. In memory: nothing is stored, and a later visit starts without it.
 */
let last: LeagueRow | null = null;
export const notePassed = (rivals: readonly LeagueRow[]): void => { if (rivals.length) last = rivals[0]!; };
export const lastPassed = (): LeagueRow | null => last;

export const forgetPassed = (): void => { last = null; };
