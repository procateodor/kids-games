// Bundles the API for the image (doc 16 §1.6): dist/index.js (the server) and dist/migrate.js (the release step).
// __MIGRATION_WHEN__ is the `when` of the newest migration in src/db/migrations, so readiness can tell whether the
// database holds this image's schema without reading the journal at run time. Workspace packages are bundled in;
// npm dependencies stay external and are installed in the image, except the ones a workspace package lists under
// devDependencies because only their source is needed (react-email: its components, not its preview server).
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
// Workspace packages (@poiana/*) are bundled; their own npm dependencies stay external like ours.
const workspaceDeps = (name, seen = new Set()) => {
  if (seen.has(name)) return [];
  seen.add(name);
  const dir = { '@poiana/shared': 'shared', '@poiana/emails': 'emails', '@poiana/i18n': 'i18n', '@poiana/tokens': 'tokens' }[name];
  const p = JSON.parse(readFileSync(new URL(`../../../packages/${dir}/package.json`, import.meta.url), 'utf8'));
  return Object.keys(p.dependencies ?? {}).flatMap((d) => (d.startsWith('@poiana/') ? workspaceDeps(d, seen) : [d]));
};
const external = [...new Set(Object.keys(pkg.dependencies ?? {}).flatMap((d) => (d.startsWith('@poiana/') ? workspaceDeps(d) : [d])))];
const journal = JSON.parse(readFileSync(new URL('../src/db/migrations/meta/_journal.json', import.meta.url), 'utf8'));
const when = Math.max(...journal.entries.map((e) => e.when));

await build({
  entryPoints: { index: 'src/index.ts', migrate: 'src/db/migrate.ts', 'create-staff': 'scripts/create-staff.ts' },
  outdir: 'dist', bundle: true, platform: 'node', format: 'esm', target: 'node22', sourcemap: true,
  external, jsx: 'automatic', loader: { '.json': 'json' },
  define: { __MIGRATION_WHEN__: String(when) },
  logLevel: 'warning',
});
console.log(`api build: dist/index.js, dist/migrate.js (migration ${journal.entries.at(-1).tag}, when ${when})`);
