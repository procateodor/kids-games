// Voice settings shared by generate-voice.ts and build-audio-manifest.ts (doc 09 §3.6–§3.8).
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export type Locale = 'ro' | 'en';
/**
 * The voice per language. Romanian: doc 09 §3.7. English: a British neural female voice chosen on the provider's
 * language-support page when the set is generated (doc 09 §3.8); `null` until someone chooses it.
 */
export const VOICES: Record<Locale, { name: string | null; lang: string }> = {
  ro: { name: 'ro-RO-AlinaNeural', lang: 'ro-RO' },
  en: { name: null, lang: 'en-GB' },
};

const ROOT = join(import.meta.dirname, '..');
export const LEVELS = join(ROOT, '../../content/levels');
export const VOICE_SCRIPT = (l: Locale) => join(ROOT, `src/content/voice/lines.${l}.json`);

/** Level id → age band, for the speaking rate. */
function ageBands(): Map<string, string> {
  const out = new Map<string, string>();
  for (const game of readdirSync(LEVELS)) for (const f of readdirSync(join(LEVELS, game)))
    if (f.endsWith('.json')) { const l = JSON.parse(readFileSync(join(LEVELS, game, f), 'utf8')); out.set(l.id, l.ageBand); }
  return out;
}
let bands: Map<string, string> | null = null;

/** `-10%` for 3–6 levels and every `shared.*` and `nav.dir.*` line; `-4%` for the others (doc 09 §3.6 step 4). */
export function rateFor(lineId: string): string {
  if (lineId.startsWith('shared.') || lineId.startsWith('nav.dir.')) return '-10%';
  bands ??= ageBands();
  const level = lineId.match(/^([a-z]+-\d\d)\./)?.[1];
  return level && bands.get(level) === '3-6' ? '-10%' : '-4%';
}

/** sha256(voiceName + '|' + prosody + '|' + NFC text), first 16 hex characters (doc 09 §3.6 step 2). */
export function textHash(locale: Locale, lineId: string, text: string): string {
  const voice = VOICES[locale].name ?? `unset-${locale}`;
  return createHash('sha256').update(`${voice}|${rateFor(lineId)}|${text.normalize('NFC')}`).digest('hex').slice(0, 16);
}

export const readLines = (l: Locale): Record<string, string> => JSON.parse(readFileSync(VOICE_SCRIPT(l), 'utf8')).lines;
