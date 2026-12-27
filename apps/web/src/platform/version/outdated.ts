import { isOlderRelease } from '@poiana/shared';
import { useOfflineStore } from '@/platform/offline/sw-register';
import { look } from '@/platform/offline/copy';

/**
 * `minClientVersion` (doc 21 §9, doc 11 part A): an installed app older than the API accepts is told to update, from
 * the library screens and never mid-game (UpdateToast). Marking it also looks for the new version now.
 */
export function markOutdated() {
  if (useOfflineStore.getState().outdated) return;
  useOfflineStore.getState().set({ outdated: true });
  void look().catch(() => {});
}

/** Checks this build's release against the API's minimum (from `bootstrap`). A `dev` build is never outdated. */
export function checkRelease(minClientVersion: string, release: string = __APP_RELEASE__) {
  if (isOlderRelease(release, minClientVersion)) markOutdated();
}
