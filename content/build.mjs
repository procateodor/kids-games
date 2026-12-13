#!/usr/bin/env node
// content:build (doc 13 Phase 1, task 4): copies the content source into the apps.
// VITE_PLATFORM=off → every level goes into the web bundle. on → only `access: "free"` levels;
// plus levels go to apps/api/content-plus/ (doc 18 §6).
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const platform = process.env.VITE_PLATFORM === 'on' ? 'on' : 'off';
const webContent = join(ROOT, 'apps/web/src/content');
const plusDir = join(ROOT, 'apps/api/content-plus/levels');

rmSync(join(webContent, 'levels'), { recursive: true, force: true });
if (platform === 'on') rmSync(plusDir, { recursive: true, force: true });
let web = 0;
let plus = 0;
// Every game folder, generated (tools/build-levels.mjs) or hand-written: nothing here names a game.
for (const game of readdirSync(join(ROOT, 'content/levels'))) {
  const src = join(ROOT, 'content/levels', game);
  if (!statSync(src).isDirectory()) continue;
  for (const f of readdirSync(src).filter((f) => f.endsWith('.json'))) {
    const text = readFileSync(join(src, f), 'utf8');
    const level = JSON.parse(text);
    const toWeb = platform === 'off' || level.access === 'free';
    const dest = toWeb ? join(webContent, 'levels', game) : join(plusDir, game);
    mkdirSync(dest, { recursive: true });
    writeFileSync(join(dest, f), text);
    toWeb ? web++ : plus++;
  }
}
for (const dir of ['curriculum', 'voice']) {
  rmSync(join(webContent, dir), { recursive: true, force: true });
  // The voice fragments (content/voice/games/*) are a source of lines.*.json (tools/build-levels.mjs), not app content.
  cpSync(join(ROOT, 'content', dir), join(webContent, dir), { recursive: true, filter: (p) => !p.startsWith(join(ROOT, 'content/voice/games')) });
}
// The voice script of the app: the shared and generated lines plus every game's fragment (content/voice/games/<gameId>.
// {ro,en}.json, checked by tools/build-levels.mjs), in game order. An id defined twice stops the build.
const FRAGMENTS = join(ROOT, 'content/voice/games');
let fragmentLines = 0;
for (const lang of ['ro', 'en']) {
  const file = join(webContent, 'voice', `lines.${lang}.json`);
  const script = JSON.parse(readFileSync(file, 'utf8'));
  const games = existsSync(FRAGMENTS) ? readdirSync(FRAGMENTS).filter((f) => f.endsWith(`.${lang}.json`)).sort() : [];
  for (const f of games) {
    for (const [id, text] of Object.entries(JSON.parse(readFileSync(join(FRAGMENTS, f), 'utf8')).lines ?? {})) {
      if (id in script.lines) throw new Error(`content:build: voice ${id} of content/voice/games/${f} is already defined`);
      script.lines[id] = text;
      if (lang === 'ro') fragmentLines++;
    }
  }
  if (games.length) writeFileSync(file, JSON.stringify(script, null, 2) + '\n');
}
console.log(`content:build (${platform}): ${web} level(s) in the web bundle, ${plus} plus level(s) for the API${fragmentLines ? `, ${fragmentLines} voice line(s) from game fragments` : ''}`);
