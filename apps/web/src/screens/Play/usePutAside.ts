import { useEffect, useRef } from 'react';
import { endlessRun } from '@/games/kit/help';
import type { GameOutcome } from '@/games/kit/types';
import { gamificationActions, selectEndlessBest, useGamificationStore, type Outcome, type Stars } from '@/platform/gamification';
import { lockOf } from '@/platform/gamification/settle';
import { takeKept } from '@/platform/storage/safeStorage';

/** A game's outcome as the record takes it: a game that has no such counter (the quests and the feats read them) reports none, and it counts as 0. */
export const asOutcome = (gameId: string, o: GameOutcome, levelId?: string): Outcome => ({
  gameId, mode: o.mode, levelId, difficulty: o.difficulty, won: o.won, stars: Math.max(0, Math.min(3, Math.round(o.stars))) as Stars, score: o.score,
  foodEaten: o.foodEaten ?? 0, maxLength: o.maxLength ?? 0, durationMs: o.durationMs, powerUpsUsed: o.powerUpsUsed ?? 0, xp: o.xp, maxCombo: o.maxCombo,
});

interface Aside {
  id: string;
  /** This page has its lock. */
  held: boolean;
  /** The run on the screen lies in the record. */
  put: boolean;
  /** Another page counted it while this one was away. */
  counted: boolean;
  stood: number | null;
}
const fresh = (id = ''): Aside => ({ id, held: false, put: false, counted: false, stood: null });

/*
 * An endless run whose page is put aside, or closed: nobody can tell which, and a run ended here would be gone for a child
 * who comes back. So its record so far is kept and the run goes on (to the run itself the record is the old one still, till
 * it ends), and all it would bring is put beside the record, to be counted at a later start of the app should this page
 * never come back (platform/gamification/settle.ts).
 *
 * It can never count twice. A page that plays holds a lock of its own (Web Locks: the browser lets it go when the page dies,
 * in whatever way, and never before), and only who holds the lock counts the run: this page as it ends, or a later one that
 * found the lock free. What is counted goes from the record in the same write. Left for another page the lock is given up, for
 * the browser may keep this one aside for „Înapoi” or not: back from there, a page whose run was counted meanwhile starts
 * afresh (or plays on without the internet, and that run counts no more); and until it knows, a run that ends stays where it
 * was put. Without locks (an old Safari, a page not served safely) nothing is put aside but the record.
 */
export function usePutAside(gameId: string, pace: string | undefined): {
  /** The record as it stood when the run on the screen was put aside; null while nothing of it is kept yet. */
  stood(): number | null;
  /** The run is over: the name it may have been put aside under, and the record as it stood then; null when it is not this page's to count. */
  over(): { id: string; stood: number | null } | null;
} {
  const now = useRef(fresh());
  useEffect(() => {
    if (!pace) return undefined;
    const me = now.current = fresh(`${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`);
    let gone = false;
    let free = () => {};
    const hold = () => {
      void navigator.locks?.request(lockOf(me.id), () => new Promise<void>((done) => {
        if (gone) { done(); return; }
        free = () => { me.held = false; done(); };
        me.held = true;
        if (!me.put) return;
        takeKept(useGamificationStore);
        if (useGamificationStore.getState().data.pending?.id === me.id) return;
        me.counted = true;
        void import('@/platform/storage/family').then((m) => m.makeWay());
      })).catch(() => {});
    };
    const aside = (e: Event) => {
      const leaves = e.type === 'pagehide';
      if (!leaves && !document.hidden) return;
      const was = selectEndlessBest(useGamificationStore.getState().data, gameId, pace);
      const o = endlessRun.outcome();
      if (o && o.score > was) {
        me.stood ??= was;
        gamificationActions().noteBest(gameId, pace, o.score);
      }
      if (o && me.held && !me.counted) {
        me.put = true;
        gamificationActions().notePending({ id: me.id, at: Date.now(), outcome: asOutcome(gameId, o) });
      }
      if (leaves) free();
    };
    const back = (e: PageTransitionEvent) => { if (e.persisted && !me.held) hold(); };
    hold();
    window.addEventListener('pagehide', aside);
    window.addEventListener('pageshow', back);
    document.addEventListener('visibilitychange', aside);
    return () => {
      window.removeEventListener('pagehide', aside);
      window.removeEventListener('pageshow', back);
      document.removeEventListener('visibilitychange', aside);
      gone = true;
      // (the game's loop goes after this and ends the run on its way out, which is counted while the lock is still held)
      setTimeout(() => free());
    };
  }, [pace, gameId]);
  return {
    stood: () => now.current.stood,
    over() {
      const me = now.current;
      const { stood } = me;
      me.stood = null;
      const mine = !me.put || (me.held && !me.counted);
      me.put = me.counted = false;
      return mine ? { id: me.id, stood } : null;
    },
  };
}
