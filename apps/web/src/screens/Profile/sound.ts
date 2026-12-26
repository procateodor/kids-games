import { useCallback, useEffect, useRef, useState } from 'react';
import type { Locale } from '@poiana/shared';
import { fetchBand } from '@/platform/audio/player';
import { SPEECH_FALLBACK, findSystemVoice, speakWithSystemVoice } from '@/platform/audio/voice';
import { useSettings } from '@/platform/settings/settingsStore';
import { DressingSound } from './dressingSound';

const level = () => { const s = useSettings.getState(); return s.muted ? 0 : s.sfxVolume; };

/** The page's sounds, made on the first one asked for and gone with the page. */
export function useDressingSound(): () => DressingSound {
  const sound = useRef<DressingSound | null>(null);
  // (the band is sent for with the page, so the first hat is heard; not by who has the sound off)
  useEffect(() => { if (level() > 0) void fetchBand(); return () => { sound.current?.dispose(); sound.current = null; }; }, []);
  return useCallback(() => (sound.current ??= new DressingSound(level)), []);
}

/** The app's own voice on the device, where there is one, to say a name aloud; over whatever it was saying. */
export function useNameVoice(locale: Locale): { can: boolean; say(name: string): void } {
  const volume = useSettings((s) => (s.muted || !s.voiceEnabled ? 0 : s.voiceVolume));
  const wanted = SPEECH_FALLBACK && volume > 0;
  const [found, setFound] = useState<{ locale: Locale; voice: SpeechSynthesisVoice | null } | null>(null);
  useEffect(() => {
    if (!wanted) return undefined;
    let live = true;
    void findSystemVoice(locale).then((voice) => { if (live) setFound({ locale, voice }); });
    return () => { live = false; window.speechSynthesis?.cancel(); };
  }, [wanted, locale]);
  const voice = wanted && found?.locale === locale ? found.voice : null;
  return { can: !!voice, say: (name) => { if (voice) { speechSynthesis.cancel(); speakWithSystemVoice(name, voice, volume, locale, () => {}); } } };
}
