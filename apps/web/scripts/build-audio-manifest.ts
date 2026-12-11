// Builds src/content/audio-manifest.json from the files under public/audio (doc 09 §6.1).
// Usage: npm run audio:manifest [-- --approve <lineId|all>] [-- --locale ro|en]
// Needs `ffprobe` (it comes with the ffmpeg used for mastering) to read durations; the manifest is committed,
// so CI checks audio integrity from `bytes` without ffmpeg.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { readLines, textHash, type Locale } from './voice-config';

const ROOT = join(import.meta.dirname, '..');
const AUDIO = join(ROOT, 'public/audio');
const MANIFEST = join(ROOT, 'src/content/audio-manifest.json');

export interface Entry {
  file: string; bytes: number; durationMs: number;
  textHash?: string; source?: string; reviewed?: boolean; stale?: boolean; placeholder?: boolean;
}
export interface Manifest { schemaVersion: 1; sfx: Record<string, Entry>; voice: Partial<Record<Locale, Record<string, Entry>>> }

const walk = (dir: string): string[] => (existsSync(dir)
  ? readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)]))
  : []);

function durationMs(path: string): number {
  const out = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', path], { encoding: 'utf8' });
  return Math.round(Number(out.trim()) * 1000);
}

export function buildManifest(opts: { approve?: string; approveLocale?: Locale } = {}): Manifest {
  const prev: Manifest = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : { schemaVersion: 1, sfx: {}, voice: {} };
  const placeholders: Record<string, number> = existsSync(join(AUDIO, 'sfx/PLACEHOLDERS.json'))
    ? JSON.parse(readFileSync(join(AUDIO, 'sfx/PLACEHOLDERS.json'), 'utf8')).files : {};
  const next: Manifest = { schemaVersion: 1, sfx: {}, voice: {} };

  for (const path of walk(join(AUDIO, 'sfx')).filter((p) => p.endsWith('.mp3')).sort()) {
    const rel = relative(AUDIO, path).split('\\').join('/');
    const [, folder, file] = rel.split('/') as [string, string, string];
    const id = folder === 'shared' ? `sfx.${file.replace(/\.mp3$/, '')}` : `${folder}/${file.replace(/\.mp3$/, '')}`;
    const bytes = statSync(path).size;
    const old = prev.sfx[id];
    const e: Entry = { file: rel, bytes, durationMs: old && old.bytes === bytes ? old.durationMs : durationMs(path) };
    if (placeholders[id] === bytes) e.placeholder = true;
    next.sfx[id] = e;
  }

  const summary: string[] = [];
  for (const locale of ['ro', 'en'] as const) {
    const dir = join(AUDIO, 'voice', locale);
    if (!existsSync(dir)) continue;
    const lines = readLines(locale);
    const table: Record<string, Entry> = {};
    for (const path of walk(dir).filter((p) => p.endsWith('.mp3')).sort()) {
      const id = path.slice(dir.length + 1).replace(/\.mp3$/, '');
      if (!(id in lines)) { summary.push(`${locale}: ${id}.mp3 has no line in lines.${locale}.json (ignored)`); continue; }
      const bytes = statSync(path).size;
      const old = prev.voice[locale]?.[id];
      const same = old && old.bytes === bytes;
      const e: Entry = { file: `voice/${locale}/${id}.mp3`, bytes, durationMs: same ? old.durationMs : durationMs(path) };
      if (same && old.textHash) e.textHash = old.textHash;
      e.source = same ? old.source : undefined;
      e.reviewed = same ? old.reviewed === true : false;
      const approve = opts.approve && (!opts.approveLocale || opts.approveLocale === locale) && (opts.approve === 'all' || opts.approve === id);
      if (approve) {
        e.reviewed = true;
        if (!e.textHash) { e.textHash = textHash(locale, id, lines[id]!); e.source = 'recorded'; }
      }
      e.stale = e.textHash !== undefined && e.textHash !== textHash(locale, id, lines[id]!);
      if (e.source === undefined) delete e.source;
      table[id] = e;
    }
    const ids = Object.keys(lines);
    const present = ids.filter((id) => table[id]).length;
    const stale = Object.values(table).filter((e) => e.stale).length;
    const unreviewed = Object.values(table).filter((e) => !e.reviewed).length;
    summary.push(`${locale}: ${present}/${ids.length} present, ${ids.length - present} missing, ${stale} stale, ${unreviewed} unreviewed`);
    // A language's set is complete or absent (doc 09 §3.8): an incomplete set is kept for review but reported.
    if (present > 0) next.voice[locale] = table;
  }
  writeFileSync(MANIFEST, `${JSON.stringify(next, null, 2)}\n`);
  const ph = Object.values(next.sfx).filter((e) => e.placeholder).length;
  console.log(`audio:manifest: ${Object.keys(next.sfx).length} effects (${ph} placeholder)`);
  for (const s of summary) console.log(`  ${s}`);
  return next;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop()!)) {
  const args = process.argv.slice(2);
  const at = args.indexOf('--approve');
  const loc = args.indexOf('--locale');
  buildManifest({ approve: at >= 0 ? args[at + 1] : undefined, approveLocale: loc >= 0 ? (args[loc + 1] as Locale) : undefined });
}
