// One level file against the rules of doc 05 §9: the envelope schema, curriculum links, voice script, word limits,
// the two languages (title length, English without Romanian letters, quotation marks), sticker, and the engine pass
// (config schema, lint, solvability, script replay, anchors, verified facts). Nothing here names a game or an engine:
// engines come from src/engines/*/logic/index.ts and sticker motifs from src/ui/stickers/sets/<prefix>.ts.
// Used by validate-content.ts and by its unit test of deliberately broken fixtures (doc 14 §2).
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { levelEnvelope } from '../src/engine-kit/level-schema';
import type { EngineLogic, LevelEnvelope } from '../src/engine-kit/types';

export type AnyLogic = EngineLogic<unknown, unknown, unknown, { type: string }>;
export interface LevelContext {
  lines: Record<'ro' | 'en', Record<string, string>>;
  /** `proposedOnly`: the registry entry says `alignment: proposed` (not yet reviewed by a teacher). */
  competence: Map<string, { id: string; grades: string[]; proposedOnly?: boolean }>;
  engines: Map<string, AnyLogic>;
  /** Sticker motifs by level-id prefix (`nav` → carrot, burrow, …), from `loadStickerSets`. */
  stickers: Map<string, readonly string[]>;
}
export interface LevelResult {
  level: LevelEnvelope | null; errors: string[]; usedSfx: string[]; usedVoice: string[];
  /** The solver's facts, when the level is solvable: what `verified` must equal (`validate-content --write` stores it). */
  facts?: Record<string, unknown>;
}

const BACKGROUNDS = ['sun', 'violet', 'mint'];
/** A level title is shown on the level node, in the success overlay and in teacher tables (doc 05 §9). */
export const TITLE_MAX = 28;
/** Proper names that keep their Romanian letters in English. */
const NAMES = /Țup|Martinel|Ilinca/g;
const words = (s: string) => s.trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

/** Every engine's logic-only entry, as the validator may import it (doc 05 §9). */
export async function loadEngines(root: string): Promise<Map<string, AnyLogic>> {
  const engines = new Map<string, AnyLogic>();
  const dir = join(root, 'src/engines');
  for (const id of existsSync(dir) ? readdirSync(dir) : []) {
    const entry = join(dir, id, 'logic/index.ts');
    if (existsSync(entry)) engines.set(id, (await import(pathToFileURL(entry).href)).default as AnyLogic);
  }
  return engines;
}

/** Every game's sticker set: src/ui/stickers/sets/<prefix>.ts default-exports the motif names (imports only types). */
export async function loadStickerSets(root: string): Promise<Map<string, readonly string[]>> {
  const sets = new Map<string, readonly string[]>();
  const dir = join(root, 'src/ui/stickers/sets');
  for (const f of existsSync(dir) ? readdirSync(dir).filter((f) => /^[a-z]+\.ts$/.test(f)).sort() : []) {
    sets.set(f.slice(0, -3), (await import(pathToFileURL(join(dir, f)).href)).default as readonly string[]);
  }
  return sets;
}

/** The checks of tools/build-levels.mjs `loc()` and `checkTitle()`, for every text of a level, generated or hand-written. */
function checkTexts(l: LevelEnvelope, err: (where: string, msg: string) => void) {
  const texts: Array<[string, { ro: string; en: string }]> = [
    ['title', l.title], ['instruction', l.instruction.text], ['objective', l.pedagogy.objective],
    ['newConcept', l.pedagogy.newConcept], ['buildsOn', l.pedagogy.buildsOn], ...l.hints.map((h, i) => [`hint ${i + 1}`, h.text] as [string, { ro: string; en: string }]),
  ];
  for (const [where, t] of texts) {
    if (t.en === t.ro && t.ro.replace(NAMES, '').replace(/[^\p{L}]/gu, '').length > 0) err(l.id, `${where}: English text is a copy of the Romanian text`);
    if (/[ăâîșțĂÂÎȘȚşţŞŢ]/.test(t.en.replace(NAMES, ''))) err(l.id, `${where}: English text contains Romanian letters`);
    if (/“/.test(t.ro)) err(l.id, `${where}: Romanian text uses the English opening quotation mark`);
    if (/„/.test(t.en)) err(l.id, `${where}: English text uses Romanian quotation marks`);
  }
  for (const lang of ['ro', 'en'] as const) {
    const n = [...l.title[lang]].length;
    if (n > TITLE_MAX) err(l.id, `title (${lang}): ${n} characters > ${TITLE_MAX}`);
  }
}

export function validateLevel(raw: unknown, fileName: string, ctx: LevelContext): LevelResult {
  const errors: string[] = [];
  const usedSfx: string[] = [];
  const usedVoice: string[] = [];
  const err = (where: string, msg: string) => errors.push(`${where}: ${msg}`);
  const parsed = levelEnvelope.safeParse(raw);
  if (!parsed.success) {
    parsed.error.issues.forEach((i) => err(fileName, `${i.path.join('.')}: ${i.message}`));
    return { level: null, errors, usedSfx, usedVoice };
  }
  const l = parsed.data as LevelEnvelope;
  if (`${l.id}.json` !== fileName) err(fileName, `id ${l.id} does not match the file name`);
  for (const c of l.competencies) {
    const reg = ctx.competence.get(c.ref);
    if (!reg) err(l.id, `unknown competence ${c.ref}`);
    else if (reg.proposedOnly && c.alignment !== 'proposed') err(l.id, `competence ${c.ref} may be linked only as proposed until a teacher has reviewed it`);
    else if (c.alignment === 'direct' && !reg.grades.some((g) => (l.grades as string[]).includes(g))) err(l.id, `direct link ${c.ref} to a grade the level is not tagged for`);
  }
  const voices: Array<[string, { ro: string; en: string } | null]> = [
    [l.instruction.voice, l.instruction.text], ...l.hints.map((h) => [h.voice, h.text] as [string, { ro: string; en: string }]), [l.success.voice, null],
  ];
  for (const [id, text] of voices) {
    for (const lang of ['ro', 'en'] as const) {
      if (!(id in ctx.lines[lang])) { err(l.id, `voice ${id} missing in lines.${lang}.json`); continue; }
      if (text && text[lang] !== ctx.lines[lang][id]) err(l.id, `caption of ${id} (${lang}) differs from the script`);
    }
  }
  for (const lang of ['ro', 'en'] as const) {
    if (l.ageBand === '3-6' && words(l.instruction.text[lang]) > 12) err(l.id, `instruction over 12 words (${lang})`);
    for (const h of l.hints) if (words(h.text[lang]) > 16) err(l.id, `hint over 16 words (${lang})`);
    if (words(l.instruction.text[lang]) > 16) err(l.id, `instruction over 16 words (${lang})`);
  }
  if (/[şţŞŢ]/.test(JSON.stringify(l))) err(l.id, 'cedilla letter');
  checkTexts(l, err);
  const [motif, bg] = l.success.sticker.split('/');
  const prefix = l.id.split('-')[0]!;
  if (!ctx.stickers.get(prefix)?.includes(motif!) || !BACKGROUNDS.includes(bg!)) err(l.id, `unknown sticker ${l.success.sticker}`);

  // engine pass (Phases 5–6)
  const engine = ctx.engines.get(l.engine);
  if (!engine) { err(l.id, `engine ${l.engine} has no logic/index.ts`); return { level: l, errors, usedSfx, usedVoice }; }
  const cfg = engine.configSchema.safeParse(l.config);
  if (!cfg.success) { cfg.error.issues.forEach((i) => err(l.id, `config.${i.path.join('.')}: ${i.message}`)); return { level: l, errors, usedSfx, usedVoice }; }
  for (const p of engine.lint(cfg.data, l)) err(l.id, p);
  const declared = engine.audio(cfg.data);
  declared.sfx.forEach((n) => usedSfx.push(`${l.engine}/${n}`));
  declared.voice.forEach((id) => { usedVoice.push(id); for (const lang of ['ro', 'en'] as const) if (!(id in ctx.lines[lang])) err(l.id, `engine voice ${id} missing in lines.${lang}.json`); });
  voices.forEach(([id]) => usedVoice.push(id));
  const solved = engine.solve(cfg.data);
  if (!solved.solvable) err(l.id, 'not solvable');
  else {
    let st = engine.init(cfg.data);
    for (const a of solved.script) st = engine.reduce(st, a, cfg.data).state;
    if (!engine.evaluate(st, cfg.data).solved) err(l.id, 'replaying the solver script does not solve the level');
  }
  const anchors = [...l.hints.map((h) => h.highlight), ...(l.demo ? (l.demo.kind === 'ghost-tap' ? [l.demo.target] : l.demo.kind === 'ghost-drag' ? [l.demo.from, l.demo.to] : [...l.demo.commands.map((c) => `command:${c}`), l.demo.thenTap]) : [])];
  for (const a of anchors) if (!engine.anchorPattern.test(a)) err(l.id, `anchor ${a} is not one the engine provides`);
  if (JSON.stringify(l.verified) !== JSON.stringify(solved.facts)) err(l.id, `verified block out of date: ${JSON.stringify(solved.facts)}`);
  return { level: l, errors, usedSfx, usedVoice, facts: solved.solvable ? solved.facts : undefined };
}
