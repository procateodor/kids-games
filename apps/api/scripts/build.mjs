// Bundles the API for the image (doc 16 §1.6): dist/index.js (the server) and dist/migrate.js (the release step).
// __MIGRATION_WHEN__ is the `when` of the newest migration in src/db/migrations, so readiness can tell whether the
// database holds this image's schema without reading the journal at run time. Workspace packages are bundled in;
// npm dependencies stay external and are installed in the image.
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const journal = JSON.parse(readFileSync(new URL('../src/db/migrations/meta/_journal.json', import.meta.url), 'utf8'));
const when = Math.max(...journal.entries.map((e) => e.when));

await build({
  entryPoints: { index: 'src/index.ts', migrate: 'src/db/migrate.ts' },
  outdir: 'dist', bundle: true, platform: 'node', format: 'esm', target: 'node22', sourcemap: true,
  external: Object.keys(pkg.dependencies ?? {}),
  define: { __MIGRATION_WHEN__: String(when) },
  logLevel: 'warning',
});
console.log(`api build: dist/index.js, dist/migrate.js (migration ${journal.entries.at(-1).tag}, when ${when})`);
