#!/usr/bin/env node
// The voice-line checker and writer (D-120). Every game writes its level files by hand (content/levels/<gameId>/, checked by
// apps/web/scripts/validate-content.ts) and its voice lines in fragments, content/voice/games/<gameId>.{ro,en}.json.
// This tool checks every fragment line (both languages, words, caption width, characters, id collisions) and writes
// content/voice/lines.{ro,en}.json with the shared lines only (tools/shared-voice.mjs); content/build.mjs adds the
// fragments when it copies the script into the app, so a new game edits no shared file. Until D-120 it also generated
// the levels of Țup's Path and Martinel's Scale; they are hand-written now, like the others.
import { mkdirSync, writeFileSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sharedVoice, sharedVoiceEn } from './shared-voice.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
// `--check` (added in this repository, DECISIONS.md D-099): compare every output with the file on disk instead of
// writing it, and fail on a stale or unknown level file. Without the flag (or with `--write`) the tool writes, as before.
const CHECK = process.argv.includes('--check');
const written = new Set();
const stale = [];
const out = (p, s) => {
  const f = join(ROOT, p); written.add(f);
  if (CHECK) { if (!existsSync(f) || readFileSync(f, 'utf8') !== s) stale.push(p); return; }
  mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, s);
};
const fail = (m) => { console.error('LEVEL ERROR: ' + m); process.exitCode = 1; };

// ---------- Two languages (doc 05 §3 `LocalizedText`, doc 19 §5) ----------
// Romanian is the source; English must exist for every text, must not be empty, must not be a copy of
// the Romanian text, and must not contain Romanian letters outside the proper names.
const NAMES = /Țup|Martinel|Ilinca/g;
const lettersOf = (t) => t.replace(NAMES, '').replace(/[^\p{L}]/gu, '');
function loc(where, ro, en) {
  if (typeof ro !== 'string' || !ro.trim()) fail(`${where}: missing Romanian text`);
  if (typeof en !== 'string' || !en.trim()) { fail(`${where}: missing English text`); return { ro, en: en ?? '' }; }
  if (en === ro && lettersOf(ro).length > 0) fail(`${where}: English text is a copy of the Romanian text`);
  if (/[ăâîșțĂÂÎȘȚşţŞŢ]/.test(en.replace(NAMES, ''))) fail(`${where}: English text contains Romanian letters`);
  if (/[“]/.test(ro)) fail(`${where}: Romanian text uses the English opening quotation mark`);
  if (/[„]/.test(en)) fail(`${where}: English text uses Romanian quotation marks`);
  return { ro, en };
}
// ---------- Voice manifests (one per language, identical ids) ----------
const voice = { ...sharedVoice }, voiceEn = { ...sharedVoiceEn };
for (const k of Object.keys(sharedVoice)) loc(`voice ${k}`, sharedVoice[k], sharedVoiceEn[k]);
for (const k of Object.keys(sharedVoiceEn)) if (!(k in sharedVoice)) fail(`voice ${k}: exists in English only`);
// The age band of every level: a 3–6 intro has at most 12 words.
const ageOf = new Map();
const LEVEL_DIR = join(ROOT, 'content/levels');
for (const game of existsSync(LEVEL_DIR) ? readdirSync(LEVEL_DIR) : []) {
  for (const f of readdirSync(join(LEVEL_DIR, game)).filter((f) => /^[a-z]+-\d{2}\.json$/.test(f))) {
    try { const l = JSON.parse(readFileSync(join(LEVEL_DIR, game, f), 'utf8')); ageOf.set(l.id, l.ageBand); } catch { fail(`content/levels/${game}/${f}: not valid JSON`); }
  }
}
const baseVoice = { ...voice }, baseVoiceEn = { ...voiceEn };
// Fragments of the hand-written games: content/voice/games/<gameId>.{ro,en}.json, `{ "lines": { id: text } }`. Every
// id starts with the game's level prefix (`sir-01.intro`, `sir.not-yet`), exists in both languages and in no other file.
const FRAGMENTS = join(ROOT, 'content/voice/games');
const fragmentGames = existsSync(FRAGMENTS) ? [...new Set(readdirSync(FRAGMENTS).map((f) => f.match(/^([a-z0-9-]+)\.(ro|en)\.json$/)?.[1]).filter(Boolean))].sort() : [];
for (const f of existsSync(FRAGMENTS) ? readdirSync(FRAGMENTS) : []) if (!/^[a-z0-9-]+\.(ro|en)\.json$/.test(f)) fail(`content/voice/games/${f}: not a <gameId>.ro.json or <gameId>.en.json fragment`);
for (const game of fragmentGames) {
  const read = (lang) => {
    const f = join(FRAGMENTS, `${game}.${lang}.json`);
    if (!existsSync(f)) { fail(`content/voice/games/${game}.${lang}.json is missing`); return {}; }
    try { return JSON.parse(readFileSync(f, 'utf8')).lines ?? {}; } catch (e) { fail(`content/voice/games/${game}.${lang}.json: ${e.message}`); return {}; }
  };
  const ro = read('ro'), en = read('en');
  const gameFile = join(ROOT, 'apps/web/src/content/games', `${game}.json`);
  const prefix = existsSync(gameFile) ? JSON.parse(readFileSync(gameFile, 'utf8')).levelPrefix : null;
  if (!prefix) fail(`content/voice/games/${game}.*.json: apps/web/src/content/games/${game}.json (with its levelPrefix) does not exist`);
  for (const k of Object.keys(ro)) {
    if (prefix && !k.startsWith(`${prefix}.`) && !k.startsWith(`${prefix}-`)) fail(`voice ${k} (${game}): the id does not start with the game's prefix ${prefix}`);
    if (k in voice) { fail(`voice ${k} (${game}): the id is already used by another line`); continue; }
    if (!(k in en)) { fail(`voice ${k} (${game}): missing in ${game}.en.json`); continue; }
    loc(`voice ${k}`, ro[k], en[k]);
    voice[k] = ro[k]; voiceEn[k] = en[k];
  }
  for (const k of Object.keys(en)) if (!(k in ro)) fail(`voice ${k} (${game}): exists in English only`);
}
const words = (t) => t.replace(/[!?.,„”“’]/g, '').split(/\s+/).filter(Boolean).length;
// A caption is one line in the InstructionBanner (doc 12 §C.5): text area 1,096 stage units wide, and the
// smallest size it may use is 36. Width is estimated from the font's advance widths (tools/caption-metrics.json,
// produced by tools/measure-caption-font.mjs); the table ignores kerning, so 3 % of the width is kept in reserve.
const METRICS = JSON.parse(readFileSync(join(ROOT, 'tools/caption-metrics.json'), 'utf8'));
const CAPTION = { area: 1096, size: 36, reserve: 0.03 };
const captionWidth = (t) => [...t].reduce((a, c) => a + (METRICS.advances[c] ?? METRICS.fallback), 0) * CAPTION.size / 1000;
for (const [lang, set] of [['ro', voice], ['en', voiceEn]]) for (const [k, t] of Object.entries(set)) {
  if (/[şţŞŢ]/.test(t)) fail(`${k} (${lang}): cedilla diacritics`);
  const lim = /^[a-z]+-\d\d\.intro$/.test(k) && ageOf.get(k.slice(0, -'.intro'.length)) === '3-6' ? 12 : 16;
  if (words(t) > lim) fail(`${k} (${lang}): ${words(t)} words > ${lim}`);
  for (const c of t) if (!(c in METRICS.advances)) fail(`${k} (${lang}): character “${c}” is not in tools/caption-metrics.json`);
  const w = captionWidth(t), max = CAPTION.area * (1 - CAPTION.reserve);
  if (w > max) fail(`${k} (${lang}): caption is ${Math.round(w)} units wide at size ${CAPTION.size}, limit ${Math.round(max)} (${t.length} characters)`);
}
{ const a = Object.keys(voice).sort().join('|'), b = Object.keys(voiceEn).sort().join('|'); if (a !== b) fail('voice: the Romanian and English id sets differ'); }
out('content/voice/lines.ro.json', JSON.stringify({ locale: 'ro-RO', schemaVersion: 1, lines: baseVoice }, null, 2) + '\n');
out('content/voice/lines.en.json', JSON.stringify({ locale: 'en-GB', schemaVersion: 1, lines: baseVoiceEn }, null, 2) + '\n');

console.log(`voice lines: ro ${Object.keys(voice).length}, en ${Object.keys(voiceEn).length}${fragmentGames.length ? ` (fragments: ${fragmentGames.join(', ')})` : ''}`);
for (const [lang, set] of [['ro', voice], ['en', voiceEn]]) { const ws = Object.entries(set).map(([k, t]) => [captionWidth(t), k]).sort((x, y) => y[0] - x[0]);
  console.log(`captions ${lang}: ${Object.values(set).reduce((a, t) => a + words(t), 0)} words; widest ${ws[0][1]} = ${Math.round(ws[0][0])} of ${Math.round(CAPTION.area * (1 - CAPTION.reserve))} units at size ${CAPTION.size}`); }

// ---------- --check: stale or unknown files fail the run (D-099) ----------
if (CHECK) {
  for (const p of stale) console.error(`stale    ${p}`);
  if (stale.length) { console.error(`${stale.length} file(s) out of date: run node tools/build-levels.mjs`); process.exitCode = 1; }
  else if (!process.exitCode) console.log('check: every generated file is up to date');
}
