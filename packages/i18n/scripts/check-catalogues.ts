// Catalogue checks (doc 19 §8): every key exists in both languages (plural suffixes aside),
// the same placeholders on both sides, and no empty string.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '../src/locales');
const PLURAL = /_(zero|one|two|few|many|other)$/;
type Tree = { [k: string]: string | Tree };

function flatten(tree: Tree, prefix = '', out = new Map<string, string>()): Map<string, string> {
  for (const [k, v] of Object.entries(tree)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') out.set(key, v);
    else flatten(v, key, out);
  }
  return out;
}
// A set: a placeholder may appear twice in one language („din {{n}} în {{n}}”) and once in the other ("by {{n}}").
const placeholders = (s: string) => [...new Set([...s.matchAll(/\{\{\s*(\w+)[^}]*\}\}/g)].map((m) => m[1]))].sort().join(',');

const problems: string[] = [];
// The games' namespaces, and the platform's under platform/ (doc 15 §3: kept out of the games-only build).
const list = (lang: string) => [
  ...readdirSync(join(root, lang)).filter((f) => f.endsWith('.json')),
  ...readdirSync(join(root, lang, 'platform')).filter((f) => f.endsWith('.json')).map((f) => `platform/${f}`),
  // The public site's (Phase 19), built by apps/site and never loaded by the app.
  ...readdirSync(join(root, lang, 'site')).filter((f) => f.endsWith('.json')).map((f) => `site/${f}`),
];
const namespaces = list('ro');
const enNs = list('en');
for (const f of new Set([...namespaces, ...enNs])) if (!namespaces.includes(f) || !enNs.includes(f)) problems.push(`${f}: missing in one language`);

let keys = 0;
for (const file of namespaces) {
  if (!enNs.includes(file)) continue;
  const ro = flatten(JSON.parse(readFileSync(join(root, 'ro', file), 'utf8')));
  const en = flatten(JSON.parse(readFileSync(join(root, 'en', file), 'utf8')));
  const base = (m: Map<string, string>) => new Set([...m.keys()].map((k) => k.replace(PLURAL, '')));
  const rb = base(ro);
  const eb = base(en);
  for (const k of rb) if (!eb.has(k)) problems.push(`${file}: "${k}" missing in en`);
  for (const k of eb) if (!rb.has(k)) problems.push(`${file}: "${k}" missing in ro`);
  for (const [lang, m] of [['ro', ro], ['en', en]] as const)
    for (const [k, v] of m) if (!v.trim()) problems.push(`${file}: "${k}" empty in ${lang}`);
  for (const k of rb) {
    // A `_one` form may spell the number out („o dată”, "once"), so `count` is optional there.
    const forms = (m: Map<string, string>) => [...m].filter(([key]) => key.replace(PLURAL, '') === k)
      .map(([key, v]) => { const ph = placeholders(v); return key.endsWith('_one') && !ph.split(',').includes('count') ? 'count' + (ph ? `,${ph}` : '') : ph; })
      .map((ph) => ph.split(',').filter(Boolean).sort().join(','));
    const rv = forms(ro);
    const ev = forms(en);
    if (new Set([...rv, ...ev]).size > 1) problems.push(`${file}: "${k}" placeholders differ`);
  }
  keys += rb.size;
}
if (problems.length) {
  for (const p of problems) console.error(p);
  process.exit(1);
}
console.log(`catalogues: ${namespaces.length} namespace(s), ${keys} keys, ro and en in step`);
