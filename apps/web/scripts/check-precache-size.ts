// Precache budget (doc 11 §A.5): total ≤ 12 MB uncompressed, no single file over 3 MB; effects ≤ 1 MB and the
// Romanian voice ≤ 6 MB (doc 09 §6.3). Reads the list of what is kept for offline,
// dist/offline.json (build/offlineCopy.ts, D-279).
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DIST = join(import.meta.dirname, '../dist');
const list = join(DIST, 'offline.json');
if (!existsSync(list) || !existsSync(join(DIST, 'sw.js'))) { console.error('check-precache-size: dist/offline.json or dist/sw.js not found (run the build first)'); process.exit(1); }
const { build, files } = JSON.parse(readFileSync(list, 'utf8')) as { build: string; files: Record<string, string> };
const urls = Object.keys(files);
const size = (u: string) => (existsSync(join(DIST, u)) ? statSync(join(DIST, u)).size : 0);
const mb = (n: number) => `${(n / 1024 / 1024).toFixed(2)} MB`;
const sum = (f: (u: string) => boolean) => urls.filter(f).reduce((a, u) => a + size(u), 0);
const total = sum(() => true);
const sfx = sum((u) => u.startsWith('audio/sfx/'));
const voice = sum((u) => u.startsWith('audio/voice/ro/'));
const big = urls.filter((u) => size(u) > 3 * 1024 * 1024);
console.log(`precache    ${urls.length} files, ${mb(total)} (budget 12 MB); effects ${mb(sfx)} (1 MB); voice ro ${mb(voice)} (6 MB)`);
const fails = [
  // the worker knows the page by its name, and serves nothing the list leaves out
  !readFileSync(join(DIST, 'index.html'), 'utf8').includes(`name="poiana-build" content="${build}"`) && 'index.html is not the page of the list',
  urls.length < 100 && 'the list is not whole',
  total > 12 * 1024 * 1024 && 'precache over 12 MB',
  sfx > 1024 * 1024 && 'effects over 1 MB',
  voice > 6 * 1024 * 1024 && 'Romanian voice over 6 MB',
  urls.some((u) => u.startsWith('audio/voice/en/')) && 'the English voice must not be precached',
  // Phase 19 (doc 14 §8.2): the back office reaches only the devices of staff who open it.
  urls.some((u) => /(^|\/)admin-[^/]*$/.test(u)) && 'the back office must not be precached',
  urls.some((u) => /(^|\/)reporting-[^/]*$/.test(u)) && 'error reporting is online-only and must not be precached',
  ...big.map((u) => `${u} is over 3 MB`),
].filter(Boolean);
if (fails.length) { fails.forEach((f) => console.error(f)); process.exit(1); }
