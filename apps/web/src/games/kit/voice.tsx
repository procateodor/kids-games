import { useEffect } from 'react';
import type { Locale } from '@poiana/shared';
import { useSpeech, type Speech } from '@/platform/audio/useSpeech';

export type Voice = Pick<Speech, 'can' | 'say'>;

/**
 * Reads a game's lines aloud, for a child who cannot read yet (D-207): `line` is said whenever it changes while `on`; the
 * word being said is let out first, so nothing is chopped and the voice still never falls behind the play. The words are
 * those a screen reader is given, told as a person would (platform/audio/spoken.ts, D-260). Only a voice installed on the
 * device speaks, and only with the sound and the voice on in the settings; where there is none, the game is as it was.
 */
export function useVoice(line: string, on: boolean, locale: Locale, live = on): Voice {
  // (looked for once there is something to say: most games never say a word; `live`: the game says words of its own, line or no line)
  const { can, say, hush } = useSpeech(locale, live);
  const speaks = can && on;
  // a pause, the end, or the game left: it stops in the middle of a word
  useEffect(() => (can && live ? hush : undefined), [can, live, hush]);
  useEffect(() => { if (speaks) say(line, true); }, [speaks, say, line]);
  return { can, say };
}

/** What a start panel says of itself: the name, what to do and the friend's tip; what else is on it only where it stays short. */
export function introLine(title: string, goals: readonly string[], tip = ''): string {
  const told = (n: number) => [/[.!?…]$/.test(title) ? title : `${title}.`, ...goals.slice(0, n), tip].filter(Boolean).join(' ');
  return told(9).length > 110 ? told(1) : told(9);
}

/** The start panel's words said aloud: what `StandardIntro` takes as `aloud`, so only the games that read to a child load a voice. */
export function ReadIntro({ title, goals, tip, locale }: IntroRead): null {
  useVoice(introLine(title, goals, tip), true, locale);
  return null;
}
export interface IntroRead { title: string; goals: readonly string[]; tip?: string; locale: Locale }

/** The line said over the result: the first star still to win, by its rule, as the card shows it (`said` where none is missing). */
export function starLine(said: string, outcome: { kept?: readonly boolean[] } | null, rules: readonly string[], toWin: string): string {
  const missed = rules[(outcome?.kept?.indexOf(false) ?? -1) + 1];
  return outcome?.kept?.includes(false) && missed ? `${toWin} ${missed}` : said;
}
