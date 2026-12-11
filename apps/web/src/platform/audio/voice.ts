import type { Locale } from '@poiana/shared';
import roLines from '@/content/voice/lines.ro.json';

const lines: Partial<Record<Locale, Record<string, string>>> = { ro: roLines.lines };

/** The English script is a dynamic import, started when the interface language becomes English (doc 09 §3.3). */
export async function loadVoiceScript(locale: Locale): Promise<void> {
  if (lines[locale]) return;
  if (locale === 'en') lines.en = (await import('@/content/voice/lines.en.json')).default.lines;
}

/** The caption of a line that is not in a level file (retry, notice, success). */
export const voiceText = (lineId: string, locale: Locale): string | undefined => lines[locale]?.[lineId];

/** Development only, or with VITE_SPEECH_FALLBACK=on: a local system voice reads a line whose file is missing (doc 09 §4). */
export const SPEECH_FALLBACK = import.meta.env.DEV || import.meta.env.VITE_SPEECH_FALLBACK === 'on';

/** A local system voice for the language; never an online one (it would send text off the device). */
export async function findSystemVoice(locale: Locale): Promise<SpeechSynthesisVoice | null> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const prefix = locale === 'ro' ? 'ro' : 'en';
  const pick = () => {
    const vs = speechSynthesis.getVoices().filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith(prefix) && v.localService);
    return vs.find((v) => v.default) ?? vs[0] ?? null;
  };
  const now = pick();
  if (now) return now;
  return new Promise((resolve) => {
    const done = () => { clearTimeout(timer); resolve(pick()); };
    const timer = setTimeout(done, 1500);
    speechSynthesis.addEventListener('voiceschanged', done, { once: true });
  });
}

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
