import { useEffect, useState } from 'react';
import { followCopy, moveNow } from './copy';
import { OFFLINE_KEY, initialOfflineState, useOfflineStore } from './sw-register';
import { onceStarted, showNotice } from '@/ui/Toast';
import { getI18n } from '@/platform/i18n/init';
import { BUILD } from '@/platform/version/build';

/**
 * The copy for offline as the rest of the app sees it (D-279), mounted once. The page moves to a newer version by itself
 * (copy.ts): nothing here asks for a press. The first whole copy turns the
 * badge to ready and shows „Gata! Poiana merge acum și fără internet.” once, as a background notice: on the landing it
 * waits until the hero is scrolled past or left, so it does not cover the friends on a first visit (R3 mobile), and
 * always until a first game has been started.
 */
export function useOfflineStatus(): void {
  const set = useOfflineStore((s) => s.set);
  const [offlineReady, setReady] = useState(false);
  useEffect(() => {
    set({ state: initialOfflineState(), apply: moveNow });
    return followCopy({
      ready: () => setReady(true),
      newer: () => set({ updateAvailable: true }),
      not: () => set({ state: 'unavailable' }),
    });
  }, [set]);
  useEffect(() => {
    if (!offlineReady) return;
    let first = true;
    try { first = !localStorage.getItem(OFFLINE_KEY); localStorage.setItem(OFFLINE_KEY, BUILD); } catch { /* storage unavailable */ }
    set({ state: 'ready' });
    if (!first) return;
    // not to a child who has not played yet: it lay over the first page while they looked for what to press
    const tell = () => showNotice({ id: 'offline-ready', tone: 'success', text: getI18n().t('shell:offline.readyToast') });
    let off: (() => void) | undefined = undefined;
    let gone = false;
    void import('@/platform/gamification').then(({ useGamificationStore }) => {
      if (gone) return;
      if (useGamificationStore.getState().data.stats.runs > 0) tell();
      else off = onceStarted(tell);
    }, () => undefined);
    return () => { gone = true; off?.(); };
  }, [offlineReady, set]);
}
