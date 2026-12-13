import { useSettings } from '@/platform/settings/settingsStore';
import { audio } from '@/platform/audio/AudioManager';

/**
 * A refused fullscreen request, remembered in memory for one toast back in the shell (not in sessionStorage: doc 11
 * §A.7 lists every stored key and sessionStorage stays empty, e2e/privacy.spec.ts). `shown` once the toast was shown.
 */
let fullscreenFailed: 'no' | 'failed' | 'shown' = 'no';
/** Takes the refused request's toast, once: true the first time after a refusal, false otherwise. */
export function takeFullscreenFailed(): boolean {
  if (fullscreenFailed !== 'failed') return false;
  fullscreenFailed = 'shown';
  return true;
}
/** The remembered state, for tests. */
export const fullscreenFailedState = () => fullscreenFailed;
/** Tests only: forget the refusal. */
export const resetFullscreenFailed = () => { fullscreenFailed = 'no'; };
const markFailed = () => { if (fullscreenFailed === 'no') fullscreenFailed = 'failed'; };

/** An installed app opened with `display: fullscreen` or `standalone` is already as large as it gets (doc 04 §10.4). */
const installed = () => typeof matchMedia === 'function' && (matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches);

/**
 * Fullscreen in the launch gesture (doc 10 §3.3). Unavailable (iPhone, `fullscreenEnabled` false), already
 * fullscreen and installed apps skip the request; a rejection is swallowed and remembered for one toast.
 */
export function requestLaunchFullscreen(): void {
  if (typeof document === 'undefined' || !document.fullscreenEnabled || document.fullscreenElement || installed()) return;
  try {
    void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(markFailed);
  } catch { markFailed(); }
}

/**
 * Runs inside the launch gesture, before navigation (doc 04 §B step 4): audio unlocks, and in classroom mode
 * fullscreen is requested in the same tap. Nothing here delays or blocks the level.
 */
export function prepareLaunch(): void {
  void audio.unlock();
  if (useSettings.getState().classroomMode) requestLaunchFullscreen();
}
