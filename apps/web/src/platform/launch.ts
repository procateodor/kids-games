import { useSettings } from '@/platform/settings/settingsStore';

/**
 * Runs inside the launch gesture, before navigation (doc 04 §B step 4): in classroom mode fullscreen is requested
 * in the same tap. Audio unlock joins it in Phase 4. A rejection is swallowed: the level starts anyway.
 */
export function prepareLaunch(): void {
  if (useSettings.getState().classroomMode && document.fullscreenEnabled && !document.fullscreenElement) {
    void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {
      sessionStorage.setItem('poiana.fullscreenFailed', '1');
    });
  }
  launchHooks.forEach((h) => h());
}
const launchHooks = new Set<() => void>();
/** Lets the audio module (Phase 4) unlock in the same gesture without this file importing it. */
export const onLaunch = (h: () => void) => { launchHooks.add(h); return () => launchHooks.delete(h); };
