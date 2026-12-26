import type { Locale } from '@poiana/shared';

/**
 * Which of a device's voices speaks (D-260): the most natural one there is in the language, warm and of our region where
 * there is a choice. Known by its name and address, since the browser says nothing of its kind. Only a voice installed on
 * the device: an online one would send the words away. Fetched with the first voice looked for.
 */
export type VoiceKind = 'natural' | 'standard' | 'robot';
type V = Pick<SpeechSynthesisVoice, 'lang' | 'localService'> & Partial<Pick<SpeechSynthesisVoice, 'name' | 'voiceURI' | 'default'>>;

const OF: Record<Locale, RegExp> = { ro: /^(?:ro|ron|rum)(?:[-_]|$)/i, en: /^(?:en|eng)(?:[-_]|$)/i };
export const ownVoice = (v: V, locale: Locale): boolean => v.localService === true && OF[locale].test(v.lang);

/** Never: what the browser calls local and yet asks a server, Apple's joke voices, and eSpeak's whispers and croaks. */
const NEVER = /\bonline\b|-network\b|^(?:albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|(?:pipe )?organ|superstar|trinoids|whisper|wobble|zarvox)\b|\+(?:whisper|croak)/i;
/** The old and the synthetic: eSpeak, Apple's Fred and his friends, and the Eloquence set. */
const ROBOT = /espeak|speechd|eloquence|\.synthesis\.voice\.|^(?:fred|kathy|junior|ralph|agnes|bruce|princess|vicki|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
const FINEST = /premium|natural|neural|wavenet/i;
const BETTER = /enhanced|îmbunătățit/i;
/** Warm voices, women's nearly all: what a small child hears a story from. */
const WARM = /\b(?:ioana|alina|serena|kate|martha|stephanie|hazel|susan|sonia|libby|samantha|ava|allison|zoe|nicky|aria|jenny|zira|karen|matilda|catherine|moira|female)\b/i;

const told = (v: V): string => `${v.name ?? ''} ${v.voiceURI ?? ''}`;
const quality = (v: V): number => {
  const s = told(v);
  if (ROBOT.test(v.name ?? '') || ROBOT.test(v.voiceURI ?? '')) return 0;
  if (FINEST.test(s)) return 100;
  if (/siri/i.test(s)) return /compact/i.test(s) ? 70 : 90;
  return BETTER.test(s) ? 80 : /compact|\bdesktop\b/i.test(s) ? 50 : 60;
};
/** What English is spoken with: ours is British, as the words on the screen are. */
const region = (v: V, locale: Locale): number => {
  const place = /[-_]([a-z]{2})\b/i.exec(v.lang)?.[1]?.toUpperCase() ?? '';
  return locale === 'ro' ? (place === 'RO' ? 2 : 0) : place === 'GB' ? 12 : /^(?:IE|AU|NZ)$/.test(place) ? 6 : /^(?:US|CA)$/.test(place) ? 4 : 0;
};
const worth = (v: V, locale: Locale): number => quality(v) + region(v, locale) + (WARM.test(v.name ?? '') ? 8 : 0) + (v.default ? 3 : 0);

export const kindOf = (v: V): VoiceKind => { const q = quality(v); return q >= 80 ? 'natural' : q > 0 ? 'standard' : 'robot'; };

/** The device's own voices of a language, the best first (the device's order between equals); empty where it has none. */
export function ranked<T extends V>(voices: readonly T[], locale: Locale): T[] {
  return voices.filter((v) => ownVoice(v, locale) && !NEVER.test(v.name ?? '') && !NEVER.test(v.voiceURI ?? ''))
    .map((v, i) => ({ v, i, w: worth(v, locale) })).sort((a, b) => b.w - a.w || a.i - b.i).map(({ v }) => v);
}
