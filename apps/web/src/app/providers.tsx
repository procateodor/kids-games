import { useEffect, type ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { useSettings } from '@/platform/settings/settingsStore';
import { applyTheme, watchSystemTheme } from '@/platform/settings/theme';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { changeLocale, getI18n } from '@/platform/i18n/init';
import { useProgress } from '@/platform/progress/progressStore';
import { warmVoicePackWhenIdle } from '@/platform/audio/voicePack';
import { audio } from '@/platform/audio/AudioManager';

/** The one place where settings become side effects on the document (doc 10 §4). */
export function SettingsEffects({ children }: { children: ReactNode }) {
  const classroom = useSettings((s) => s.classroomMode);
  const theme = useSettings((s) => s.theme);
  const locale = useSettings((s) => s.locale);
  const reducedPref = useSettings((s) => s.reducedMotion);
  const className = useSettings((s) => s.className);
  const reduced = useReducedMotionSetting(reducedPref);

  useEffect(() => {
    if (classroom) document.documentElement.setAttribute('data-classroom', 'true');
    else document.documentElement.removeAttribute('data-classroom');
  }, [classroom]);
  useEffect(() => { applyTheme(theme); return watchSystemTheme(theme); }, [theme]);
  useEffect(() => { if (getI18n().language !== locale) void changeLocale(locale); }, [locale]);
  useEffect(() => { document.documentElement.setAttribute('data-reduced-motion', String(reduced)); }, [reduced]);
  // The local class takes its name from the settings; a synced class keeps the name it has on the server (doc 10 §7.1).
  const activeClassId = useSettings((s) => s.activeClassId);
  useEffect(() => { if (activeClassId === 'local') useProgress.getState().setProfileName(className); }, [className, activeClassId]);
  const muted = useSettings((s) => s.muted);
  const sfxVolume = useSettings((s) => s.sfxVolume);
  const voiceVolume = useSettings((s) => s.voiceVolume);
  const voiceEnabled = useSettings((s) => s.voiceEnabled);
  useEffect(() => { audio.configure({ muted, sfxVolume, voiceVolume, voiceEnabled, locale }); }, [muted, sfxVolume, voiceVolume, voiceEnabled, locale]);
  useEffect(() => { if (import.meta.env.PROD) warmVoicePackWhenIdle(locale); }, [locale]);
  useEffect(() => {
    // The safety net of doc 09 §7: any gesture unlocks audio until it first succeeds (not while the page starts: creating
    // the audio context blocks the main thread, D-101). No shared effect is loaded here: the settings' sample is the only
    // one ever played, and it loads its own; the games make their sounds without files.
    const unlock = () => { void audio.unlock().then((ok) => { if (ok) { window.removeEventListener('pointerup', unlock, true); window.removeEventListener('keydown', unlock, true); } }); };
    window.addEventListener('pointerup', unlock, true);
    window.addEventListener('keydown', unlock, true);
    // Ambient loops pause while the tab is hidden (doc 08 §8); GameHost also pauses them in low-performance mode.
    const onVisible = () => {
      document.documentElement.toggleAttribute('data-ambient', document.hidden);
      if (document.hidden) document.documentElement.setAttribute('data-ambient', 'paused');
      if (!document.hidden) void audio.unlock(); else audio.stopVoice();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => { window.removeEventListener('pointerup', unlock, true); window.removeEventListener('keydown', unlock, true); document.removeEventListener('visibilitychange', onVisible); };
  }, []);

  return (
    <MotionConfig reducedMotion={reducedPref === 'on' ? 'always' : reducedPref === 'off' ? 'never' : 'user'}>
      {children}
    </MotionConfig>
  );
}
