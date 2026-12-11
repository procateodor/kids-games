import { useSettings, selectSpeakDirections, selectSpeedFactor } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';

/** What a Scene's director needs from the settings, without engines importing the settings store (doc 05 §2). */
export function useDirectorEnv(levelWantsDirections = false) {
  const s = useSettings();
  const reduced = useReducedMotionSetting(s.reducedMotion);
  return {
    speed: selectSpeedFactor(s),
    reduced,
    lowPerf: typeof document !== 'undefined' && document.documentElement.dataset.perf === 'low',
    speakDirections: selectSpeakDirections(s, levelWantsDirections),
  };
}
