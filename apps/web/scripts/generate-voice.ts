// Generates the narrator's voice files (doc 09 §3.6). An authoring tool for a developer machine: never part of
// `npm run build` or CI. Usage:
//   npm run voice:generate -- [--locale ro|en] [--only <lineId>] [--force] [--dry-run]
// Needs AZURE_SPEECH_KEY and AZURE_SPEECH_REGION in the process environment (a git-ignored .env.local is fine) and a
// local ffmpeg. The key is never printed, never committed and never given a VITE_ prefix. The service receives the
// text of the voice lines and nothing else. NOT VERIFIED in this repository: the REST endpoint and the output-format
// name below were taken from the provider's public documentation pattern and must be checked against its current
// documentation before the first run; so must the redistribution terms of generated audio (doc 09 §3.7).
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildManifest, type Manifest } from './build-audio-manifest';
import { master } from './voice-master';
import { rateFor, readLines, textHash, VOICES, type Locale } from './voice-config';

const ROOT = join(import.meta.dirname, '..');
const args = process.argv.slice(2);
const opt = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const locale = (opt('--locale') ?? 'ro') as Locale;
const only = opt('--only');
const force = args.includes('--force');
const dryRun = args.includes('--dry-run');

const voice = VOICES[locale];
if (!voice.name) { console.error(`generate-voice: no voice chosen for "${locale}" in scripts/voice-config.ts (doc 09 §3.8)`); process.exit(1); }
const lines = readLines(locale);
const lexicon: Record<string, { alias?: string; ipa?: string }> = locale === 'ro'
  ? JSON.parse(readFileSync(join(ROOT, 'src/content/voice/pronunciation.ro.json'), 'utf8')).entries : {};
const manifest: Manifest = JSON.parse(readFileSync(join(ROOT, 'src/content/audio-manifest.json'), 'utf8'));
const outDir = join(ROOT, 'public/audio/voice', locale);

const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Lexicon entries apply only to the TTS request, never to captions (doc 09 §3.5). */
function ssml(id: string, text: string): string {
  let body = xml(text.normalize('NFC'));
  for (const [word, e] of Object.entries(lexicon)) {
    const w = xml(word);
    if (e.alias && e.alias !== word) body = body.split(w).join(`<sub alias="${xml(e.alias)}">${w}</sub>`);
    else if (e.ipa) body = body.split(w).join(`<phoneme alphabet="ipa" ph="${xml(e.ipa)}">${w}</phoneme>`);
  }
  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${voice.lang}"><voice name="${voice.name}"><prosody rate="${rateFor(id)}">${body}</prosody></voice></speak>`;
}

const todo = Object.entries(lines).filter(([id, text]) => {
  if (only && id !== only) return false;
  if (force) return true;
  const e = manifest.voice[locale]?.[id];
  const file = join(outDir, `${id}.mp3`);
  return !(e && e.textHash === textHash(locale, id, text) && existsSync(file) && statSync(file).size === e.bytes);
});
console.log(`generate-voice: ${todo.length} of ${Object.keys(lines).length} ${locale} line(s) to synthesise`);
if (dryRun) { for (const [id, text] of todo) console.log(`  ${id}: ${ssml(id, text)}`); process.exit(0); }
if (!todo.length) process.exit(0);

for (const name of ['AZURE_SPEECH_KEY', 'AZURE_SPEECH_REGION']) {
  if (!process.env[name]) { console.error(`generate-voice: ${name} is not set`); process.exit(1); }
}
const endpoint = `https://${process.env.AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`;

async function synthesise(id: string, text: string): Promise<Buffer> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Ocp-Apim-Subscription-Key': process.env.AZURE_SPEECH_KEY!,
      'Content-Type': 'application/ssml+xml',
      'X-Microsoft-OutputFormat': 'riff-48khz-16bit-mono-pcm',
      'User-Agent': 'poiana-voice-tool',
    },
    body: ssml(id, text),
  });
  if (!res.ok) throw new Error(`${id}: the service answered ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

const tmp = mkdtempSync(join(tmpdir(), 'poiana-voice-'));
mkdirSync(outDir, { recursive: true });
const failed: string[] = [];
const sources: Record<string, string> = {};
try {
  for (let i = 0; i < todo.length; i += 4) {                                   // at most four requests in parallel
    await Promise.all(todo.slice(i, i + 4).map(async ([id, text]) => {
      try {
        const raw = join(tmp, `${id}.wav`);
        writeFileSync(raw, await synthesise(id, text));
        const ms = master(raw, join(outDir, `${id}.mp3`));
        if (ms > 6000) { failed.push(`${id} is ${ms} ms (> 6,000): shorten „${text}” or raise its rate`); rmSync(join(outDir, `${id}.mp3`)); return; }
        sources[id] = textHash(locale, id, text);
        console.log(`  ${id} ${ms} ms`);
      } catch (e) { failed.push(String((e as Error).message)); }
    }));
  }
} finally { rmSync(tmp, { recursive: true, force: true }); }

// Record hashes and the source for the new files, then rebuild the manifest (reviewed: false until a person listens).
const m = buildManifest();
for (const [id, hash] of Object.entries(sources)) {
  const e = m.voice[locale]?.[id];
  if (e) { e.textHash = hash; e.source = `tts:azure:${voice.name}`; e.reviewed = false; e.stale = false; }
}
writeFileSync(join(ROOT, 'src/content/audio-manifest.json'), `${JSON.stringify(m, null, 2)}\n`);
if (failed.length) { console.error(`generate-voice: ${failed.length} line(s) failed:\n  ${failed.join('\n  ')}`); process.exit(1); }
