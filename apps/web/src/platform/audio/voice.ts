import type { Locale } from '@poiana/shared';

const lines: Partial<Record<Locale, Record<string, string>>> = {};
const loading: Partial<Record<Locale, Promise<void>>> = {};
const listeners = new Set<() => void>();
let version = 0;

/**
 * The voice script of a language is a dynamic import (doc 09 §3.3): it grows with every game, and the landing and the
 * browse screens never caption a line, so it stays out of the first bundle (D-102 budgets). The play route waits for it
 * before it renders (app/router.tsx), and a change of language loads the other one; both are in the precache. A script
 * that arrives later bumps the version (`subscribeVoiceScript`) so captions drawn from it re-render; one that fails
 * to load leaves the captions on the script already loaded, and the next call tries again.
 */
export function loadVoiceScript(locale: Locale): Promise<void> {
  if (lines[locale]) return Promise.resolve();
  loading[locale] ??= (locale === 'en' ? import('@/content/voice/lines.en.json') : import('@/content/voice/lines.ro.json'))
    .then((m) => { lines[locale] = m.default.lines; version++; listeners.forEach((l) => l()); })
    .catch((e: unknown) => { delete loading[locale]; console.warn(`[audio] cannot load the ${locale} voice script`, e); });
  return loading[locale];
}

/** For `useSyncExternalStore`: the version changes each time a voice script arrives. */
export const subscribeVoiceScript = (l: () => void): (() => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const voiceScriptVersion = (): number => version;

/**
 * The caption of a line that is not in a level file (retry, notice, success). While the language's script is missing
 * (still loading, or it failed) the caption comes from a script that is loaded, rather than staying blank.
 */
export const voiceText = (lineId: string, locale: Locale): string | undefined => {
  const own = lines[locale];
  if (own) return own[lineId];
  for (const other of Object.values(lines)) if (other?.[lineId]) return other[lineId];
  return undefined;
};

/** Development only, or with VITE_SPEECH_FALLBACK=on: a local system voice reads a line whose file is missing (doc 09 §4). */
export const SPEECH_FALLBACK = import.meta.env.DEV || import.meta.env.VITE_SPEECH_FALLBACK === 'on';

const LANGUAGE: Record<Locale, RegExp> = { ro: /^(ro|ron|rum)([-_]|$)/i, en: /^(en|eng)([-_]|$)/i };

/** The voices installed on the device for the language, waited for where the list comes late; never an online one (it would send text off the device). */
export async function systemVoices(locale: Locale): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const own = () => speechSynthesis.getVoices().filter((v) => v.localService && LANGUAGE[locale].test(v.lang));
  const voices = own();
  if (voices.length) return voices;
  return new Promise((resolve) => {
    // Whichever comes first: the listener goes in both cases (one would be left per level when the timeout won).
    const done = () => { clearTimeout(timer); speechSynthesis.removeEventListener('voiceschanged', done); resolve(own()); };
    const timer = setTimeout(done, 1500);
    speechSynthesis.addEventListener('voiceschanged', done, { once: true });
  });
}

/** The most natural of them (voiceRank.ts, fetched where there is one to choose). */
export async function findSystemVoice(locale: Locale): Promise<SpeechSynthesisVoice | null> {
  const voices = await systemVoices(locale);
  return voices.length ? (await import('./voiceRank')).ranked(voices, locale)[0] ?? null : null;
}

/** One short line of the voice script, as it is (the settings' sample); the games and the hub speak through speaker.ts. */
export function speakWithSystemVoice(text: string, voice: SpeechSynthesisVoice, volume: number, locale: Locale, done: () => void): void {
  const u = new SpeechSynthesisUtterance(text);
  u.lang = locale === 'ro' ? 'ro-RO' : 'en-GB';
  u.voice = voice;
  u.rate = 0.9;
  u.volume = volume;
  u.onend = done;
  u.onerror = done;
  speechSynthesis.speak(u);
}
