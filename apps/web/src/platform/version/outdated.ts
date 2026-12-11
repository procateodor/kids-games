import { isOlderRelease } from '@poiana/shared';
import { useOfflineStore } from '@/platform/offline/sw-register';

/**
 * `minClientVersion` (doc 21 §9, doc 11 part A): an installed app older than the API accepts is told to update, from
 * the library screens and never mid-game (UpdateToast). Marking it also asks the service worker to look for the new
 * version now, so that „Actualizează” can apply it.
 */
export function markOutdated() {
  if (useOfflineStore.getState().outdated) return;
  useOfflineStore.getState().set({ outdated: true });
  void navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {});
}

/** Checks this build's release against the API's minimum (from `bootstrap`). A `dev` build is never outdated. */
export function checkRelease(minClientVersion: string, release: string = __APP_RELEASE__) {
  if (isOlderRelease(release, minClientVersion)) markOutdated();
}
