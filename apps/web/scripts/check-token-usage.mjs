// Shell CSS uses semantic tokens only (doc 20 §7.3): no literal colours and no palette tokens in src/ui and
// src/screens module CSS. Painted art (stickers, avatars, characters, scenes, engines) keeps the palette.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const tokens = readFileSync(join(ROOT, '../../packages/tokens/dist/tokens.css'), 'utf8');
const declared = new Set([...tokens.matchAll(/--([\w-]+):/g)].map((m) => m[1]));
const palette = new Set(JSON.parse(readFileSync(join(ROOT, '../../packages/tokens/src/primitive/color.tokens.json'), 'utf8')).color
  ? Object.keys(JSON.parse(readFileSync(join(ROOT, '../../packages/tokens/src/primitive/color.tokens.json'), 'utf8')).color) : []);
const PAINTED = [/src\/ui\/stickers\//, /src\/ui\/avatars\//, /src\/engine-kit\//, /src\/engines\//];
const LOCAL = new Set(['face', 'face-hover', 'edge', 'label', 'depth', 'stage-scale', 'tap-min']);

const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.module.css') ? [p] : []; });
const problems = [];
for (const file of [...walk(join(ROOT, 'src/ui')), ...(() => { try { return walk(join(ROOT, 'src/screens')); } catch { return []; } })()]) {
  const rel = relative(ROOT, file);
  if (PAINTED.some((r) => r.test(rel))) continue;
  const text = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  text.split('\n').forEach((line, i) => {
    if (/#[0-9a-fA-F]{3,8}\b/.test(line)) problems.push(`${rel}:${i + 1} literal colour`);
    for (const m of line.matchAll(/var\(--([\w-]+)/g)) {
      const name = m[1];
      if (LOCAL.has(name) || name.startsWith('_')) continue;   // --_name: a component-local variable, never a token
      if (!declared.has(name)) problems.push(`${rel}:${i + 1} unknown token --${name}`);
      else if (palette.has(name)) problems.push(`${rel}:${i + 1} palette token --${name} in shell CSS`);
    }
  });
}
// The painted Run button variant is the documented exception (doc 12 §A.1).
const filtered = problems.filter((p) => !/Button\.module\.css.*--(success-500|success-ink|success-900|white)/.test(p));
if (filtered.length) { filtered.forEach((p) => console.error(p)); process.exit(1); }
console.log('token usage: shell CSS uses semantic tokens only');
