import type { Outcome } from '../types';

/** All gamification tests run in Bucharest time, so DST days are real: spring forward 2026-03-29, back 2026-10-25. */
export function inBucharestTime(): void {
  process.env.TZ = 'Europe/Bucharest';
}

/** A local wall-clock time ('2026-12-18T10:00') as epoch ms. */
export const at = (local: string): number => new Date(local).getTime();

export const win = (over: Partial<Outcome> = {}): Outcome => ({
  gameId: 'sarpele', mode: 'adventure', levelId: 'u1-l1', won: true, stars: 2, score: 100,
  foodEaten: 10, maxLength: 8, durationMs: 60_000, powerUpsUsed: 0, xp: 10, maxCombo: 2, ...over,
});

export const loss = (over: Partial<Outcome> = {}): Outcome => win({ won: false, stars: 0, xp: 0, ...over });

export const run = (over: Partial<Outcome> = {}): Outcome => ({
  gameId: 'sarpele', mode: 'endless', difficulty: 'normal', won: false, stars: 0, score: 80,
  foodEaten: 20, maxLength: 15, durationMs: 120_000, powerUpsUsed: 1, xp: 8, maxCombo: 3, ...over,
});
