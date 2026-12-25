import { useSettings } from '@/platform/settings/settingsStore';
import { audio } from './AudioManager';

/**
 * The player of recorded sounds with the device's settings applied to it. Only the settings' samples play a recorded
 * sound (the games make theirs without files, games/kit/sound.ts), so the player and Howler (12 kB) come with the
 * settings' own chunk, not with the first page, and the first touch of a visit no longer creates an audio context
 * nothing will use. `sample` unlocks the context itself, inside the gesture that asked for it.
 */
const apply = () => {
  const { muted, sfxVolume, voiceVolume, voiceEnabled, locale } = useSettings.getState();
  audio.configure({ muted, sfxVolume, voiceVolume, voiceEnabled, locale });
};
apply();
useSettings.subscribe(apply);
document.addEventListener('visibilitychange', () => { if (document.hidden) audio.stopVoice(); });

export { audio };
