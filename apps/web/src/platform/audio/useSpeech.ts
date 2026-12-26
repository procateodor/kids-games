import { useCallback, useEffect, useRef, useState } from 'react';
import type { Locale } from '@poiana/shared';
import { useSettings } from '../settings/settingsStore';
import type * as Speaker from './speaker';

export interface Speech {
  /** The device has a voice of the language, and the sound and the voice are on: what asks for it may be shown. */
  can: boolean;
  /** Says a line now, over whatever was being said; `soft`: after the word being said, for a line that comes by itself. */
  say(words: string, soft?: boolean): void;
  hush(): void;
}

/** The device's voice for a screen (speaker.ts, fetched once `wanted`); silent when the screen goes or the sound is turned off. */
export function useSpeech(locale: Locale, wanted = true): Speech {
  const volume = useSettings((s) => (s.muted || !s.voiceEnabled ? 0 : s.voiceVolume));
  const [has, setHas] = useState<{ locale: Locale; speaker: typeof Speaker } | null>(null);
  const looks = volume > 0 && (wanted || has !== null);
  useEffect(() => {
    if (!looks) return undefined;
    let stop: (() => void) | null = () => {};
    let speaker: typeof Speaker | undefined;
    void import('./speaker').then((m) => {
      if (!stop) return;
      speaker = m;
      stop = m.watchVoices(locale, (can) => setHas(can ? { locale, speaker: m } : null));
    }).catch(() => undefined);
    return () => { stop?.(); stop = null; speaker?.hush(); };
  }, [looks, locale]);
  const speaker = looks && has?.locale === locale ? has.speaker : null;
  const loud = useRef(volume);
  loud.current = volume;
  const say = useCallback((words: string, soft?: boolean) => speaker?.say(words, locale, loud.current, soft), [speaker, locale]);
  const hush = useCallback(() => speaker?.hush(), [speaker]);
  return { can: !!speaker, say, hush };
}
