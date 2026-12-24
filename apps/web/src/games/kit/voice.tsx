import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Volume2 } from 'lucide-react';
import { cn } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { SPEECH_FALLBACK, findSystemVoice, speakWithSystemVoice } from '@/platform/audio/voice';
import { useSettings } from '@/platform/settings/settingsStore';

export interface Voice {
  /** A voice is there and the sound is on: what asks for it may be shown. */
  can: boolean;
  /** Says a line now, over whatever was being said. */
  say(line: string): void;
}

/** Quotation marks and dashes a voice would read out or stumble over. */
const plain = (line: string): string => line.replace(/[„”“"]/g, '').replace(/\s*[·—]\s*/g, ', ').trim();

/**
 * What the read-aloud games count that is not masculine: one of it, many of it. A Romanian voice says a bare number in
 * the masculine („doi pete”, „unu rundă”), so these are told the number's own form; friends and steps, which are
 * masculine, are right as they are. The fruit and animals of the quiz have their own list (quiz/questions/words.ts).
 */
const HERS = [['pată', 'pete'], ['secundă', 'secunde'], ['rundă', 'runde'], ['bucățică', 'bucățele'], ['stea', 'stele'], ['întrebare', 'întrebări'], ['greșeală', 'greșeli'], ['încercare', 'încercări']] as const;
const ITS = [['lucru', 'lucruri'], ['loc', 'locuri'], ['punct', 'puncte'], ['răspuns', 'răspunsuri']] as const;
const HER = new Set<string>(HERS.flat());
const COUNTED = new RegExp(`(?<![\\d.,:+-])(\\d+)( de)? (${[...HERS, ...ITS].flat().sort((a, b) => b.length - a.length).join('|')})(?!\\p{L})`, 'gu');

/** A Romanian line with its counts as they are said: „2 pete” is „două pete”, „12 lucruri” „douăsprezece lucruri”, „22 de pete” „20 și două de pete”. */
export const roSpoken = (line: string): string => line.replace(COUNTED, (all, digits: string, de: string | undefined, what: string) => {
  const n = Number(digits);
  const last = n % 100;
  const her = HER.has(what);
  const said = n === 1 ? (her ? 'o' : 'un') : last === 2 ? 'două' : last === 12 ? 'douăsprezece'
    : last > 20 && last % 10 === 2 ? `${last - 2} și două` : last > 20 && last % 10 === 1 && her ? `${last - 1} și una` : null;
  return said === null ? all : `${n > 100 ? `${n - last} ` : ''}${said}${de ?? ''} ${what}`;
});

/**
 * Reads a game's lines aloud, for a child who cannot read yet (D-207): `line` is said whenever it changes while `on`,
 * a new line over the old one, so the voice never falls behind the play. The words are those a screen reader is given.
 * Only a voice installed on the device speaks (platform/audio/voice.ts: an online one would send the words away), and
 * only with the sound and the voice on in the settings; where there is none, the game is as it was.
 */
export function useVoice(line: string, on: boolean, locale: Locale): Voice {
  const volume = useSettings((s) => (s.muted || !s.voiceEnabled ? 0 : s.voiceVolume));
  const wanted = SPEECH_FALLBACK && volume > 0;
  const [found, setFound] = useState<{ locale: Locale; voice: SpeechSynthesisVoice | null } | null>(null);
  useEffect(() => {
    if (!wanted) return undefined;
    let live = true;
    void findSystemVoice(locale).then((voice) => { if (live) setFound({ locale, voice }); });
    return () => { live = false; };
  }, [wanted, locale]);
  const voice = wanted && found?.locale === locale ? found.voice : null;
  const loud = useRef(volume);
  loud.current = volume;

  const say = (words: string) => {
    if (!voice || !words || document.hidden) return;
    speechSynthesis.cancel();
    speakWithSystemVoice(locale === 'ro' ? roSpoken(plain(words)) : plain(words), voice, loud.current, locale, () => {});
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
