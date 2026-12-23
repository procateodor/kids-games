import { createContext } from 'react';
import type { BoostKind } from '@/platform/gamification';

/**
 * A hand after losing (D-206): a level lost twice running begins with a little help the next time, a little more after
 * every further loss, until it is won. It is free, it is said plainly, and nothing sells it. The count lasts while the
 * app is open: a child who comes back another day meets the level as it is.
 */
export const MAX_HELP = 3;
/** How many losses running before the first help. */
const PATIENCE = 2;

const lost = new Map<string, number>();
const key = (game: string, level: string) => `${game}/${level}`;

/** A level's run is over: a loss is counted, a win starts the count again. */
export function noteResult(game: string, level: string, won: boolean): void {
  if (won) lost.delete(key(game, level)); else lost.set(key(game, level), (lost.get(key(game, level)) ?? 0) + 1);
}

/** How much help the level's next run begins with: 0 for none, up to `MAX_HELP`. */
export const helpFor = (game: string, level: string): number =>
  Math.min(MAX_HELP, Math.max(0, (lost.get(key(game, level)) ?? 0) - PATIENCE + 1));

/** The help as most games give it: so many more chances, through the same door as the endless shop's. */
export const chances = (help: number): BoostKind[] => Array<BoostKind>(help).fill('chance');

/** The help the next run would begin with, for the panel of a level lost (kit/Overlays.tsx). */
export const NextHelp = createContext(0);

/** The hearts there are now and the most there can be, for the same panel; null where a level costs none. */
export const HeartsLeft = createContext<{ count: number; max: number } | null>(null);
