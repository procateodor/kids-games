import { useSettings } from '@/platform/settings/settingsStore';
import { audio } from '@/platform/audio/AudioManager';

export const FULLSCREEN_FAILED = 'poiana.fullscreenFailed';

/** An installed app opened with `display: fullscreen` or `standalone` is already as large as it gets (doc 04 §10.4). */
const installed = () => typeof matchMedia === 'function' && (matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches);

/**
 * Fullscreen in the launch gesture (doc 10 §3.3). Unavailable (iPhone, `fullscreenEnabled` false), already
 * fullscreen and installed apps skip the request; a rejection is swallowed and remembered for one toast.
 */
export function requestLaunchFullscreen(): void {
  if (typeof document === 'undefined' || !document.fullscreenEnabled || document.fullscreenElement || installed()) return;
  try {
    void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => sessionStorage.setItem(FULLSCREEN_FAILED, '1'));
  } catch { sessionStorage.setItem(FULLSCREEN_FAILED, '1'); }
}

/**
 * Runs inside the launch gesture, before navigation (doc 04 §B step 4): audio unlocks, and in classroom mode
 * fullscreen is requested in the same tap. Nothing here delays or blocks the level.
 */
export function prepareLaunch(): void {
  void audio.unlock();
  if (useSettings.getState().classroomMode) requestLaunchFullscreen();
}
