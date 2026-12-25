import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Volume2 } from 'lucide-react';
import { cn } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import type * as Speech from '@/platform/audio/voice';
import { useSettings } from '@/platform/settings/settingsStore';
import { roSpoken } from './strings';

export interface Voice {
  /** A voice is there and the sound is on: what asks for it may be shown. */
  can: boolean;
  /** Says a line now, over whatever was being said. */
  say(line: string): void;
}

/** Quotation marks and dashes a voice would read out or stumble over. */
const plain = (line: string): string => line.replace(/[„”“"]/g, '').replace(/\s*[·—]\s*/g, ', ').trim();

/**
 * Reads a game's lines aloud, for a child who cannot read yet (D-207): `line` is said whenever it changes while `on`,
 * a new line over the old one, so the voice never falls behind the play. The words are those a screen reader is given.
 * Only a voice installed on the device speaks (platform/audio/voice.ts: an online one would send the words away), and
 * only with the sound and the voice on in the settings; where there is none, the game is as it was.
 */
export function useVoice(line: string, on: boolean, locale: Locale): Voice {
  const volume = useSettings((s) => (s.muted || !s.voiceEnabled ? 0 : s.voiceVolume));
  const [found, setFound] = useState<{ locale: Locale; voice: SpeechSynthesisVoice | null; speech: typeof Speech } | null>(null);
  // (the voice is looked for, and what speaks is loaded, once there is something to say: most games never say a word)
  const wanted = volume > 0 && (on || found !== null);
  useEffect(() => {
    if (!wanted) return undefined;
    let live = true;
    void import('@/platform/audio/voice').then(async (speech) => {
      const voice = speech.SPEECH_FALLBACK ? await speech.findSystemVoice(locale) : null;
      if (live) setFound({ locale, voice, speech });
    }).catch(() => undefined);
    return () => { live = false; };
  }, [wanted, locale]);
  const voice = wanted && found?.locale === locale ? found.voice : null;
  const loud = useRef(volume);
  loud.current = volume;

  const say = (words: string) => {
    if (!voice || !found || !words || document.hidden) return;
    speechSynthesis.cancel();
    found.speech.speakWithSystemVoice(locale === 'ro' ? roSpoken(plain(words)) : plain(words), voice, loud.current, locale, () => {});
  };
  const latest = useRef(say);
  latest.current = say;
  useEffect(() => {
    if (!voice || !on) return undefined;
    latest.current(line);
    // a pause, the end, the sound turned off or the game left: it stops in the middle of a word
    return () => { window.speechSynthesis?.cancel(); };
  }, [voice, on, line]);
  return { can: !!voice, say };
}

/** The line said over the result: the first star still to win, by its rule, as the card shows it (`said` where none is missing). */
export function starLine(said: string, outcome: { kept?: readonly boolean[] } | null, rules: readonly string[], toWin: string): string {
  const missed = rules[(outcome?.kept?.indexOf(false) ?? -1) + 1];
  return outcome?.kept?.includes(false) && missed ? `${toWin} ${missed}` : said;
}

/** The friend beside a line, as a key that says the line again; only the friend where nothing can speak. */
export function SayAgain({ voice, line, label, className, children }: { voice: Voice; line: string; label: string; className?: string; children: ReactNode }) {
  if (!voice.can) return children;
  return (
    <button type="button" data-say aria-label={label} onClick={() => voice.say(line)}
      className={cn('relative shrink-0 cursor-pointer rounded-full transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring', className)}>
      {children}
      <span aria-hidden className="absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full border-2 border-card bg-blue-500 text-white [&_svg]:size-3.5"><Volume2 strokeWidth={3} /></span>
    </button>
  );
}
