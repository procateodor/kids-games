import { useEffect, useState, type ReactNode } from 'react';
import { Volume2 } from 'lucide-react';
import type { Locale } from '@poiana/shared';
import { SPEECH_FALLBACK, findSystemVoice, speakWithSystemVoice } from '@/platform/audio/voice';
import { useSettings } from '@/platform/settings/settingsStore';

/**
 * A friend on the hub as a key that says their line aloud; only the friend where the device has no voice of its own, or
 * with the sound off. As the games' `SayAgain` (kit/voice.tsx), for a line said only when asked for: a file of its own,
 * since the games' one, shared with the hub, was cut from them and the largest game went over its size.
 */
export function Speaker({ line, label, locale, children }: { line: string; label: string; locale: Locale; children: ReactNode }) {
  const volume = useSettings((s) => (s.muted || !s.voiceEnabled ? 0 : s.voiceVolume));
  const wanted = SPEECH_FALLBACK && volume > 0;
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  useEffect(() => {
    if (!wanted) return undefined;
    let live = true;
    void findSystemVoice(locale).then((v) => { if (live) setVoice(v); });
    return () => { live = false; setVoice(null); window.speechSynthesis?.cancel(); };
  }, [wanted, locale]);
  if (!wanted || !voice) return children;
  const say = () => { speechSynthesis.cancel(); speakWithSystemVoice(line.replace(/[„”“"]/g, ''), voice, volume, locale, () => {}); };
  return (
    <button type="button" data-say="" aria-label={label} onClick={say}
      className="relative block cursor-pointer rounded-full transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring">
      {children}
      <span aria-hidden className="absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full border-2 border-card bg-blue-500 text-white [&_svg]:size-3.5"><Volume2 strokeWidth={3} /></span>
    </button>
  );
}
