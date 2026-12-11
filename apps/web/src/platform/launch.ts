import { useSettings } from '@/platform/settings/settingsStore';
import { audio } from '@/platform/audio/AudioManager';

/**
 * Runs inside the launch gesture, before navigation (doc 04 §B step 4): audio unlocks, and in classroom mode
 * fullscreen is requested in the same tap. Rejections are swallowed: the level starts anyway.
 */
export function prepareLaunch(): void {
  void audio.unlock();
  if (useSettings.getState().classroomMode && document.fullscreenEnabled && !document.fullscreenElement) {
    void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {
      sessionStorage.setItem('poiana.fullscreenFailed', '1');
    });
  }
}
