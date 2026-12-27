import { useEffect, useState } from 'react';
import { takeKept } from '@/platform/storage/safeStorage';
import { useGamificationStore } from './store';
import type { GamificationData } from './types';

/**
 * Reads the layer through a selector over the stored data, e.g.
 * `useGamification((d) => selectHearts(d, now))`. The selector runs on each render, so it may build new objects.
 */
export function useGamification<T>(selector: (data: GamificationData) => T): T {
  return selector(useGamificationStore((s) => s.data));
}

/** The actions (stable references). */
export const gamificationActions = () => {
  const { recordOutcome, sync, buyHeartRefill, buyStreakFreeze, spendGems, claimQuest, buyBoost, takeBoosts, saveGame, addStickers, noteDressed, noteBest, notePending, noteTry, skipLevel, acknowledgeLeagueResult, setDailyGoal, reset } = useGamificationStore.getState();
  return { recordOutcome, sync, buyHeartRefill, buyStreakFreeze, spendGems, claimQuest, buyBoost, takeBoosts, saveGame, addStickers, noteDressed, noteBest, notePending, noteTry, skipLevel, acknowledgeLeagueResult, setDailyGoal, reset };
};

/** The current time for selectors, refreshed every `periodMs` (UI only: countdowns, midnight, a new week). */
export function useNow(periodMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), periodMs);
    return () => window.clearInterval(id);
  }, [periodMs]);
  return now;
}

/** Stores what time did (missed days, hearts, a new week) once on mount and whenever the tab comes back. */
export function useGamificationSync(): void {
  useEffect(() => {
    // (a page that slept while another one played reads what is kept before it writes)
    const run = () => { if (document.visibilityState === 'hidden') return; takeKept(useGamificationStore); useGamificationStore.getState().sync(); };
    run();
    document.addEventListener('visibilitychange', run);
    return () => document.removeEventListener('visibilitychange', run);
  }, []);
}
