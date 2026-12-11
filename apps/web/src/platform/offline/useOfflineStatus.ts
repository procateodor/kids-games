import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { OFFLINE_KEY, initialOfflineState, useOfflineStore } from './sw-register';
import { showToast } from '@/ui/toastStore';
import { getI18n } from '@/platform/i18n/init';

const HOUR = 60 * 60 * 1000;

/**
 * Registers the service worker once, from `app/providers.tsx` (doc 11 §A.3). A new version waits (`prompt`): the
 * update toast reads `updateAvailable` and is shown only on shell screens; the first completed precache turns the
 * badge to ready and shows „Gata! Poiana merge acum și fără internet.” once.
 */
export function useOfflineStatus(): void {
  const set = useOfflineStore((s) => s.set);
  const {
    needRefresh: [needRefresh],
    offlineReady: [offlineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      // Look for a new build hourly while the app stays open on a classroom machine.
      setInterval(() => { if (navigator.onLine) void registration.update(); }, HOUR);
    },
    onRegisterError(error) {
      console.warn('Service worker registration failed', error);
      useOfflineStore.getState().set({ state: 'unavailable' });
    },
  });

  useEffect(() => { set({ state: initialOfflineState(), apply: () => void updateServiceWorker(true) }); }, [set, updateServiceWorker]);
  useEffect(() => { set({ updateAvailable: needRefresh }); }, [needRefresh, set]);
  useEffect(() => {
    if (!offlineReady) return;
    let first = true;
    try { first = !localStorage.getItem(OFFLINE_KEY); localStorage.setItem(OFFLINE_KEY, __APP_BUILD__); } catch { /* storage unavailable */ }
    set({ state: 'ready' });
    if (first) showToast({ id: 'offline-ready', tone: 'success', text: getI18n().t('shell:offline.readyToast') });
  }, [offlineReady, set]);
}
