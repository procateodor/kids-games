#!/usr/bin/env node
// content:build (doc 13 Phase 1, task 4): copies the content source into the apps.
// VITE_PLATFORM=off → every level goes into the web bundle. on → only `access: "free"` levels;
// plus levels go to apps/api/content-plus/ (doc 18 §6).
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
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
for (const game of readdirSync(join(ROOT, 'content/levels'))) {
  const src = join(ROOT, 'content/levels', game);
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
  cpSync(join(ROOT, 'content', dir), join(webContent, dir), { recursive: true });
}
console.log(`content:build (${platform}): ${web} level(s) in the web bundle, ${plus} plus level(s) for the API`);
