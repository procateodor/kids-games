// One level file against the rules of doc 05 §9: the envelope schema, curriculum links, voice script, word limits,
// sticker, and the engine pass (config schema, lint, solvability, script replay, anchors, verified facts).
// Used by validate-content.ts and by its unit test of deliberately broken fixtures (doc 14 §2).
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { levelEnvelope } from '../src/engine-kit/level-schema';
import type { EngineLogic, LevelEnvelope } from '../src/engine-kit/types';

export type AnyLogic = EngineLogic<unknown, unknown, unknown, { type: string }>;
export interface LevelContext {
  lines: Record<'ro' | 'en', Record<string, string>>;
  competence: Map<string, { id: string; grades: string[] }>;
  engines: Map<string, AnyLogic>;
}
export interface LevelResult { level: LevelEnvelope | null; errors: string[]; usedSfx: string[]; usedVoice: string[] }

const MOTIFS: Record<string, string[]> = {
  nav: ['carrot', 'burrow', 'rock', 'bush', 'butterfly'],
  bal: ['apple', 'number-block', 'scale', 'sack', 'bear-paw'],
};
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
  const [motif, bg] = l.success.sticker.split('/');
  const prefix = l.id.split('-')[0]!;
  if (!MOTIFS[prefix]?.includes(motif!) || !['sun', 'violet', 'mint'].includes(bg!)) err(l.id, `unknown sticker ${l.success.sticker}`);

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
  return { level: l, errors, usedSfx, usedVoice };
}
