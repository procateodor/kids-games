// Content validator (doc 05 §9). Runs in Node: it imports engine `logic/index.ts` files and nothing else.
//   tsx scripts/validate-content.ts            check (CI)
//   tsx scripts/validate-content.ts --release  also fail on missing, stale or unreviewed audio (doc 09 §4)
//   tsx scripts/validate-content.ts --write    store the solver's facts in each hand-written level's `verified` block
//   tsx scripts/validate-content.ts --write --only <gameId>    the same, for one game's levels only
//                                              (doc 05 §9, §11.1 step 4); every game's levels are hand-written (D-120)
// Generic over games: engines, games, sticker sets and mascots are all discovered from their folders.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, basename, dirname } from 'node:path';
import type { LevelEnvelope } from '../src/engine-kit/types';
import { loadEngines, loadStickerSets, validateLevel, type LevelContext } from './validate-level';
import { indexText, pedagogyText, titlesText } from './build-level-index';
import { normalizeRegistry, type RawRegistry } from '../src/platform/curriculum/normalize';


const ROOT = join(import.meta.dirname, '..');
const CONTENT = join(ROOT, 'src/content');
const LEVELS = join(ROOT, '../../content/levels');      // every level, free and plus
const release = process.argv.includes('--release');
const write = process.argv.includes('--write');
// --only <gameId>: with --write, store `verified` blocks for that game only (several people or agents editing
// different games at once never rewrite each other's files); every game is still validated
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : undefined;
const errors: string[] = [];
const warnings: string[] = [];
const err = (where: string, msg: string) => errors.push(`${where}: ${msg}`);

const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : p.endsWith('.json') ? [p] : [];
});
for (const f of walk(CONTENT)) { try { JSON.parse(readFileSync(f, 'utf8')); } catch (e) { err(f, (e as Error).message); } }

const lines = {
  ro: JSON.parse(readFileSync(join(CONTENT, 'voice/lines.ro.json'), 'utf8')).lines as Record<string, string>,
  en: JSON.parse(readFileSync(join(CONTENT, 'voice/lines.en.json'), 'utf8')).lines as Record<string, string>,
};
if (Object.keys(lines.ro).sort().join() !== Object.keys(lines.en).sort().join()) err('voice', 'ro and en id sets differ');
const rawRegistry = JSON.parse(readFileSync(join(CONTENT, 'curriculum/competencies.ro.json'), 'utf8')) as RawRegistry;
const registry = normalizeRegistry(rawRegistry);
const proposedOnly = new Set(rawRegistry.competencies.filter((c) => (c as { alignment?: string }).alignment === 'proposed').map((c) => c.id));
const competence = new Map(registry.competencies.map((c) => [c.id, { ...c, proposedOnly: proposedOnly.has(c.id) }]));
// ------------------------------------------------------------ engines (logic only) and levels
const engines = await loadEngines(ROOT);
const stickers = await loadStickerSets(ROOT);
const ctx: LevelContext = { lines, competence, engines, stickers };
// sticker sets: a motif belongs to one game only
{
  const owner = new Map<string, string>();
  for (const [prefix, motifs] of stickers) for (const m of motifs) {
    if (!/^[a-z][a-z-]*$/.test(m)) err(`stickers/sets/${prefix}.ts`, `motif name ${m} is not lower-case kebab`);
    if (owner.has(m)) err(`stickers/sets/${prefix}.ts`, `motif ${m} is also in the ${owner.get(m)} set`);
    owner.set(m, prefix);
  }
}
const written: string[] = [];
const levels: LevelEnvelope[] = [];
const usedSfx = new Set<string>();
const usedVoice = new Set<string>();
for (const file of walk(LEVELS)) {
  const raw = JSON.parse(readFileSync(file, 'utf8'));
  const r = validateLevel(raw, basename(file), ctx);
  const generated = existsSync(join(dirname(file), 'LEVELS.generated.md'));
  if (write && (!only || raw.gameId === only) && r.facts && !generated && JSON.stringify(raw.verified) !== JSON.stringify(r.facts)) {
    raw.verified = r.facts;
    writeFileSync(file, JSON.stringify(raw, null, 2) + '\n');
    written.push(file);
    r.errors = r.errors.filter((e) => !e.startsWith(`${raw.id}: verified block out of date`));
  }
  errors.push(...r.errors);
  if (r.level) levels.push(r.level);
  r.usedSfx.forEach((x) => usedSfx.add(x));
  r.usedVoice.forEach((x) => usedVoice.add(x));
}
// order gap-free per game; duplicate stickers
const byGame = new Map<string, LevelEnvelope[]>();
levels.forEach((l) => byGame.set(l.gameId, [...(byGame.get(l.gameId) ?? []), l]));
for (const [game, ls] of byGame) {
  const orders = ls.map((l) => l.order).sort((a, b) => a - b);
  orders.forEach((o, i) => { if (o !== i + 1) err(game, `order is not gap-free (${orders.join(',')})`); });
  const st = ls.map((l) => l.success.sticker);
  if (new Set(st).size !== st.length) warnings.push(`${game}: two levels share a sticker`);
}
// games: engine exists; mascot and sticker set registered; level ids carry the prefix; bands match level age bands
const mascots = readdirSync(join(ROOT, 'src/engine-kit/characters')).map((f) => f.match(/^([a-z][a-z0-9-]*)\.character\.tsx?$/)?.[1]).filter(Boolean);
for (const f of readdirSync(join(CONTENT, 'games'))) {
  const g = JSON.parse(readFileSync(join(CONTENT, 'games', f), 'utf8'));
  if (`${g.id}.json` !== f) err(f, `id ${g.id} does not match the file name`);
  if (!engines.has(g.engine)) err(f, `engine ${g.engine} does not exist`);
  if (!mascots.includes(g.mascot)) err(f, `mascot ${g.mascot} has no src/engine-kit/characters/${g.mascot}.character.ts`);
  if (!stickers.has(g.levelPrefix)) err(f, `level prefix ${g.levelPrefix} has no sticker set src/ui/stickers/sets/${g.levelPrefix}.ts`);
  const ls = (byGame.get(g.id) ?? []).sort((a, b) => a.order - b.order);
  if (!ls.length) err(f, 'no levels');
  for (const l of ls) {
    if (!l.id.startsWith(`${g.levelPrefix}-`)) err(l.id, `id does not start with the game's prefix ${g.levelPrefix}-`);
    if (l.engine !== g.engine) err(l.id, `engine ${l.engine} differs from the game's ${g.engine}`);
  }
  for (const l of ls) {
    let band = 0;
    g.bands.forEach((b: { fromOrder: number }, i: number) => { if (l.order >= b.fromOrder) band = i; });
    if (g.bands[band].ageBand !== l.ageBand) err(l.id, `age band ${l.ageBand} differs from its band in ${f}`);
  }
}
for (const game of byGame.keys()) if (!existsSync(join(CONTENT, 'games', `${game}.json`))) err(game, `levels exist but src/content/games/${game}.json does not`);
for (const [file, text] of [['index', indexText], ['pedagogy', pedagogyText], ['titles', titlesText]] as const) {
  try { if (readFileSync(join(CONTENT, `levels/${file}.generated.json`), 'utf8') !== text()) err(file, 'out of date: run npm run build:index'); }
  catch { err(file, 'missing: run npm run build:index'); }
}
// ------------------------------------------------------------ audio (doc 09 §6.1, §11)
// Without --release a missing file is a warning: voice files exist only once a key was available (Phase 7 task 5).
{
  type Entry = { file: string; bytes: number; stale?: boolean; reviewed?: boolean; placeholder?: boolean };
  const manifest = JSON.parse(readFileSync(join(CONTENT, 'audio-manifest.json'), 'utf8')) as { sfx: Record<string, Entry>; voice: Partial<Record<'ro' | 'en', Record<string, Entry>>> };
  const PUBLIC = join(ROOT, 'public/audio');
  const audioIssue = (msg: string) => (release ? err('audio', msg) : warnings.push(`audio: ${msg}`));
  const checkFile = (id: string, e: Entry) => {
    const f = join(PUBLIC, e.file);
    if (!existsSync(f)) err('audio', `${id}: file ${e.file} is missing`);
    else if (statSync(f).size !== e.bytes) err('audio', `${id}: ${e.file} has ${statSync(f).size} bytes, the manifest says ${e.bytes} (run npm run audio:manifest)`);
  };
  for (const [id, e] of Object.entries(manifest.sfx)) checkFile(id, e);
  const placeholders = Object.keys(manifest.sfx).filter((id) => manifest.sfx[id]!.placeholder);
  if (placeholders.length) audioIssue(`${placeholders.length} effect(s) are synthesised placeholders`);
  const SHARED = ['sfx.tap', 'sfx.open', 'sfx.close', 'sfx.start', 'sfx.hint', 'sfx.retry', 'sfx.success', 'sfx.confetti', 'sfx.sticker', 'sfx.pick', 'sfx.return'];
  for (const id of [...SHARED, ...usedSfx]) if (!manifest.sfx[id]) err('audio', `declared effect ${id} has no file`);
  for (const lang of ['ro', 'en'] as const) {
    const block = manifest.voice[lang];
    for (const [id, e] of Object.entries(block ?? {})) {
      checkFile(`${lang}/${id}`, e);
      if (!(id in lines[lang])) err('audio', `voice ${lang}/${id} is not in lines.${lang}.json`);
    }
    // A set is complete or absent (doc 09 §3.8): Romanian always, English when its block exists.
    if (lang === 'en' && !block) continue;
    const missing = Object.keys(lines[lang]).filter((id) => !block?.[id]);
    if (lang === 'en' && missing.length) err('audio', `voice.en covers only part of the script (${missing.length} missing)`);
    else if (missing.length) audioIssue(`voice ${lang}: ${missing.length} of ${Object.keys(lines[lang]).length} lines have no file`);
    for (const [id, e] of Object.entries(block ?? {})) {
      if (e.stale) audioIssue(`voice ${lang}/${id} is stale`);
      else if (!e.reviewed) audioIssue(`voice ${lang}/${id} is not reviewed`);
    }
  }
  for (const id of usedVoice) if (!(id in lines.ro)) err('audio', `voice id ${id} used by a level is not in the script`);
}

for (const f of written) console.log(`wrote    verified block of ${f.slice(join(ROOT, '../..').length + 1)}`);
if (written.length) console.log('         run `npm run content:build && npm run build:index` to copy the levels into the app');
warnings.forEach((w) => console.warn(`warning  ${w}`));
if (errors.length) { errors.forEach((e) => console.error(e)); console.error(`\n${errors.length} error(s)`); process.exit(1); }
console.log(`validate:content: ${levels.length} level(s) valid, ${Object.keys(lines.ro).length} voice lines per language`);
