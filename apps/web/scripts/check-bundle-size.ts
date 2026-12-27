// Bundle budgets (doc 02 §6): initial JS ≤ 265 kB gzip (raised from 230 kB by the product owner for the landing on
// @poiana/ui, its animated cast and the library runtime, DECISIONS.md D-127), each engine chunk ≤ 70 kB, CSS total ≤ 53 kB (raised from 40 kB
// by the product owner for the redesigned app and its new games, DECISIONS.md D-102, to 53 kB for the twists, the
// adventure map and the games' slab tiles, D-121, to 55 kB for the landing on @poiana/ui and to 57 kB for its brand themes and their fonts, D-127; the CSS total counts every stylesheet, lazy ones too).
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { uiSources } from '../build/uiSources.ts';

const DIST = join(import.meta.dirname, '../dist');
type Chunk = { file: string; imports?: string[]; css?: string[]; isEntry?: boolean; src?: string; dynamicImports?: string[] };
const manifest = JSON.parse(readFileSync(join(DIST, '.vite/manifest.json'), 'utf8')) as Record<string, Chunk>;
const gz = (file: string) => gzipSync(readFileSync(join(DIST, file))).length;
const kb = (n: number) => `${(n / 1024).toFixed(1)} kB`;

function closure(key: string, seen = new Set<string>()): Set<string> {
  if (seen.has(key)) return seen;
  seen.add(key);
  for (const i of manifest[key]?.imports ?? []) closure(i, seen);
  return seen;
}
const entry = Object.keys(manifest).find((k) => manifest[k]!.isEntry)!;
const initial = [...closure(entry)].reduce((s, k) => s + gz(manifest[k]!.file), 0);
const fails: string[] = [];
console.log(`initial JS  ${kb(initial)} (budget 265 kB)`);
if (initial > 265 * 1024) fails.push('initial JS over budget');

// A game's own cost (D-143): what its chunk adds once the host (the play screen and the games' kit) is loaded.
// (D-165 gave a game drawn in 3D a budget of its own; the app has had none since D-167, so every game has the same.)
const GAME_BUDGET_KB = 70;
const playKey = Object.keys(manifest).find((k) => /src\/screens\/Play\/Play\.tsx$/.test(k));
const loaded = new Set([...closure(entry), ...(playKey ? closure(playKey) : [])]);
// The start panel, the pause menu, the stage and the sound are one chunk for all the games (D-225, build/kitChunk.ts): it
// counts with each of them, whatever else comes to load it, so moving code between chunks cannot make a game look lighter.
const kits = Object.keys(manifest).filter((k) => /^assets\/kit-[\w-]+\.js$/.test(manifest[k]!.file));
if (kits.length !== 1) fails.push(`the games' kit is ${kits.length} chunks, not one`);
const kit = kits.reduce((s, k) => s + gz(manifest[k]!.file), 0);
for (const [key, chunk] of Object.entries(manifest)) {
  const m = key.match(/src\/games\/([^/]+)\/index\.ts$/);
  if (!m) continue;
  const alone = [...closure(key)].filter((k) => !loaded.has(k) && !kits.includes(k)).reduce((s, k) => s + gz(manifest[k]!.file), 0);
  const own = alone + kit;
  const budget = GAME_BUDGET_KB;
  console.log(`game ${m[1]}  ${kb(own)} = ${kb(alone)} + kit ${kb(kit)} (budget ${budget} kB)  ${chunk.file}`);
  if (own > budget * 1024) fails.push(`game ${m[1]} over budget`);
}
// The Glade's band (D-259): every sound of the app in one chunk, asked for only by who has the sound on.
const bandKey = Object.keys(manifest).find((k) => /src\/platform\/audio\/band\/index\.ts$/.test(k));
const band = bandKey ? [...closure(bandKey)].filter((k) => !loaded.has(k)).reduce((s, k) => s + gz(manifest[k]!.file), 0) : 0;
console.log(`the band    ${kb(band)} (budget 14 kB)`);
if (!bandKey || !manifest[bandKey]!.file || loaded.has(bandKey)) fails.push('the band is not a chunk of its own');
if (band > 14 * 1024) fails.push('the band over budget');
const assets = join(DIST, 'assets');
const css = existsSync(assets) ? readdirSync(assets).filter((f) => f.endsWith('.css')).reduce((s, f) => s + gz(`assets/${f}`), 0) : 0;
console.log(`CSS total   ${kb(css)} (budget 57 kB)`);
if (css > 57 * 1024) fails.push('CSS over budget');
// A library part drawn by the app whose file design/ui.css does not list would come without its classes (D-225).
const LIBRARY = '../../packages/ui/src/components';
const parts = readdirSync(LIBRARY, { recursive: true, encoding: 'utf8' }).filter((f) => /^[\w/\\-]+\.tsx$/.test(f)).map((f) => f.replaceAll('\\', '/'))
  .map((f) => ({ f, slots: [...new Set([...readFileSync(join(LIBRARY, f), 'utf8').matchAll(/data-slot="([\w-]+)"/g)].map((m) => m[1]!))] }));
const listed = uiSources(readFileSync('src/design/ui.css', 'utf8'), process.env.VITE_PLATFORM === 'on');
const scripts = existsSync(assets) ? readdirSync(assets).filter((f) => f.endsWith('.js')).map((f) => readFileSync(join(assets, f), 'utf8')).join('\n') : '';
// A class design/ui.css leaves out must stay unworn, or what wears it comes without it.
const leftOut = [...readFileSync('src/design/ui.css', 'utf8').matchAll(/@source not inline\('([^{'][^']*)'\)/g)].flatMap((m) => m[1]!.split(' '));
const worn = leftOut.filter((c) => scripts.split(c).slice(1).some((after, k) => /^[\s"'`]/.test(after) && /[\s"'`]$/.test(scripts.split(c)[k]!)));
if (worn.length) fails.push(`design/ui.css leaves out classes the app wears: ${worn.join(' ')}`);
const drawn = new Set([...scripts.matchAll(/["'`]data-slot["'`]:["'`]([\w-]+)["'`]/g)].map((m) => m[1]!));
for (const { f, slots } of parts) {
  const own = slots.filter((s) => drawn.has(s) && !parts.some((o) => o.f !== f && o.slots.includes(s)));
  if (own.length && !listed.includes(`/components/${f}'`)) fails.push(`design/ui.css does not list the library's ${f}, which the app draws (${own.join(', ')})`);
}
const fonts = existsSync(assets) ? readdirSync(assets).filter((f) => f.endsWith('.woff2')) : [];
console.log(`fonts       ${fonts.length} file(s)`);
if (fails.length) { fails.forEach((f) => console.error(f)); process.exit(1); }

// The fixture engine never reaches a production bundle (doc 13 Phase 4 acceptance).
const leaked = readdirSync(assets).filter((f) => f.endsWith('.js') && /tap-count|fx\/tapped/.test(readFileSync(join(assets, f), 'utf8')));
if (leaked.length) { console.error(`fixture engine found in ${leaked.join(', ')}`); process.exit(1); }
console.log('fixtures    none in dist');

// Doc 16 §1.1: the `off` build carries no platform code, so anonymous mode cannot make an /api request.
// Checked when the build was made without VITE_PLATFORM=on (the default, and the gate's build).
if (process.env.VITE_PLATFORM !== 'on') {
  // Progress sync too (doc 13 Phase 15): the outbox and the cursors exist only in the platform build; so do the
  // board's pairing and its device record (Phase 16); entitlements, the token check (jose), the plus cache and the
  // offline pack (Phase 17); error reporting and its relay (Phase 20).
  // (a built file's name ends in eight random letters, and „canvas-DWiKuqr1.js” read as the QR library: they are left out)
  const named = (js: string) => js.replace(/-[\w-]{8}(?=\.js\b)/g, '');
  const api = readdirSync(assets).filter((f) => f.endsWith('.js') && /\/api\/v1|X-Client-Version|QueryClient|poiana\.outbox\.v1|poiana\.sync\.v1|poiana\.device\.v1|devices\/pairings|uqr|poiana\.entitlements\.v1|poiana\.pack\.v1|poiana-plus-v1|content\/manifest|ERR_JWS_|ERR_JWKS_|telemetry\/errors|__SENTRY__/.test(named(readFileSync(join(assets, f), 'utf8'))));
  if (api.length) { console.error(`platform code in the off build: ${api.join(', ')}`); process.exit(1); }
  console.log('platform    none in the off build');
}

// Doc 10 §7.2, doc 11 part A: the service worker never caches, queues or replays `/api/*`. It has a way round
// `api/` (src/sw/sw.ts); a background-sync queue or an /api route would show here.
if (existsSync(join(DIST, 'sw.js'))) {
  const sw = readFileSync(join(DIST, 'sw.js'), 'utf8');
  if (/background-sync|BackgroundSync|"\/api\/v1/.test(sw) || !sw.includes('/^api\\//')) {
    console.error('the service worker touches /api'); process.exit(1);
  }
  console.log('sw          never caches /api');
}
