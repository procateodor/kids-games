// Content validator (doc 05 §9). Runs in Node: it imports engine `logic/index.ts` files and nothing else.
//   tsx scripts/validate-content.ts            check (CI)
//   tsx scripts/validate-content.ts --release  also fail on missing, stale or unreviewed audio (doc 09 §4)
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { levelEnvelope } from '../src/engine-kit/level-schema';
import type { EngineLogic, LevelEnvelope } from '../src/engine-kit/types';
import { indexText } from './build-level-index';


const ROOT = join(import.meta.dirname, '..');
const CONTENT = join(ROOT, 'src/content');
const LEVELS = join(ROOT, '../../content/levels');      // every level, free and plus
const release = process.argv.includes('--release');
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
const registry = JSON.parse(readFileSync(join(CONTENT, 'curriculum/competencies.ro.json'), 'utf8')) as { competencies: { id: string; grades: string[] }[] };
const competence = new Map(registry.competencies.map((c) => [c.id, c]));
const MOTIFS: Record<string, string[]> = {
  nav: ['carrot', 'burrow', 'rock', 'bush', 'butterfly'],
  bal: ['apple', 'number-block', 'scale', 'sack', 'bear-paw'],
};
const words = (s: string) => s.trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

// ------------------------------------------------------------ engines (logic only)
type AnyLogic = EngineLogic<unknown, unknown, unknown, { type: string }>;
const engines = new Map<string, AnyLogic>();
for (const dir of existsSync(join(ROOT, 'src/engines')) ? readdirSync(join(ROOT, 'src/engines')) : []) {
  const entry = join(ROOT, 'src/engines', dir, 'logic/index.ts');
  if (existsSync(entry)) engines.set(dir, (await import(pathToFileURL(entry).href)).default as AnyLogic);
}

// ------------------------------------------------------------ levels
const levels: LevelEnvelope[] = [];
const usedSfx = new Set<string>();
const usedVoice = new Set<string>();
for (const file of walk(LEVELS)) {
  const raw = JSON.parse(readFileSync(file, 'utf8'));
  const parsed = levelEnvelope.safeParse(raw);
  const where = basename(file);
  if (!parsed.success) { parsed.error.issues.forEach((i) => err(where, `${i.path.join('.')}: ${i.message}`)); continue; }
  const l = parsed.data as LevelEnvelope;
  levels.push(l);
  if (`${l.id}.json` !== where) err(where, `id ${l.id} does not match the file name`);
  for (const c of l.competencies) {
    const reg = competence.get(c.ref);
    if (!reg) err(l.id, `unknown competence ${c.ref}`);
    else if (c.alignment === 'direct' && !reg.grades.some((g) => (l.grades as string[]).includes(g))) err(l.id, `direct link ${c.ref} to a grade the level is not tagged for`);
  }
  const voices: Array<[string, { ro: string; en: string } | null]> = [
    [l.instruction.voice, l.instruction.text], ...l.hints.map((h) => [h.voice, h.text] as [string, { ro: string; en: string }]), [l.success.voice, null],
  ];
  for (const [id, text] of voices) {
    for (const lang of ['ro', 'en'] as const) {
      if (!(id in lines[lang])) { err(l.id, `voice ${id} missing in lines.${lang}.json`); continue; }
      if (text && text[lang] !== lines[lang][id]) err(l.id, `caption of ${id} (${lang}) differs from the script`);
    }
  }
  for (const lang of ['ro', 'en'] as const) {
    if (l.ageBand === '3-6' && words(l.instruction.text[lang]) > 12) err(l.id, `instruction over 12 words (${lang})`);
    for (const h of l.hints) if (words(h.text[lang]) > 16) err(l.id, `hint over 16 words (${lang})`);
    if (words(l.instruction.text[lang]) > 16) err(l.id, `instruction over 16 words (${lang})`);
    if (/[şţŞŢ]/.test(JSON.stringify(l))) err(l.id, 'cedilla letter');
  }
  const [motif, bg] = l.success.sticker.split('/');
  const prefix = l.id.split('-')[0]!;
  if (!MOTIFS[prefix]?.includes(motif!) || !['sun', 'violet', 'mint'].includes(bg!)) err(l.id, `unknown sticker ${l.success.sticker}`);

  // engine pass (Phases 5–6)
  const engine = engines.get(l.engine);
  if (!engine) { err(l.id, `engine ${l.engine} has no logic/index.ts`); continue; }
  const cfg = engine.configSchema.safeParse(l.config);
  if (!cfg.success) { cfg.error.issues.forEach((i) => err(l.id, `config.${i.path.join('.')}: ${i.message}`)); continue; }
  for (const p of engine.lint(cfg.data, l)) err(l.id, p);
  const declared = engine.audio(cfg.data);
  declared.sfx.forEach((n) => usedSfx.add(`${l.engine}/${n}`));
  declared.voice.forEach((id) => { usedVoice.add(id); for (const lang of ['ro', 'en'] as const) if (!(id in lines[lang])) err(l.id, `engine voice ${id} missing in lines.${lang}.json`); });
  voices.forEach(([id]) => usedVoice.add(id));
  const solved = engine.solve(cfg.data);
  if (!solved.solvable) err(l.id, 'not solvable');
  let st = engine.init(cfg.data);
  for (const a of solved.script) st = engine.reduce(st, a, cfg.data).state;
  if (!engine.evaluate(st, cfg.data).solved) err(l.id, 'replaying the solver script does not solve the level');
  const anchors = [...l.hints.map((h) => h.highlight), ...(l.demo ? (l.demo.kind === 'ghost-tap' ? [l.demo.target] : l.demo.kind === 'ghost-drag' ? [l.demo.from, l.demo.to] : [...l.demo.commands.map((c) => `command:${c}`), l.demo.thenTap]) : [])];
  for (const a of anchors) if (!engine.anchorPattern.test(a)) err(l.id, `anchor ${a} is not one the engine provides`);
  if (JSON.stringify(l.verified) !== JSON.stringify(solved.facts)) err(l.id, `verified block out of date: ${JSON.stringify(solved.facts)}`);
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
// games: engine exists; bands match level age bands
for (const f of readdirSync(join(CONTENT, 'games'))) {
  const g = JSON.parse(readFileSync(join(CONTENT, 'games', f), 'utf8'));
  if (!engines.has(g.engine)) err(f, `engine ${g.engine} does not exist`);
  const ls = (byGame.get(g.id) ?? []).sort((a, b) => a.order - b.order);
  if (!ls.length) err(f, 'no levels');
  for (const l of ls) {
    let band = 0;
    g.bands.forEach((b: { fromOrder: number }, i: number) => { if (l.order >= b.fromOrder) band = i; });
    if (g.bands[band].ageBand !== l.ageBand) err(l.id, `age band ${l.ageBand} differs from its band in ${f}`);
  }
}
try { if (readFileSync(join(CONTENT, 'levels/index.generated.json'), 'utf8') !== indexText()) err('index', 'out of date: run npm run build:index'); }
catch { err('index', 'missing: run npm run build:index'); }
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

warnings.forEach((w) => console.warn(`warning  ${w}`));
if (errors.length) { errors.forEach((e) => console.error(e)); console.error(`\n${errors.length} error(s)`); process.exit(1); }
console.log(`validate:content: ${levels.length} level(s) valid, ${Object.keys(lines.ro).length} voice lines per language`);
