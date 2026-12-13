// Inlines src/design/theme-init.js into index.html before first paint and writes its CSP hash to
// dist/csp.json (doc 20 §3.5, doc 21 §2.1). The hash is never typed by hand.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';

export function themeInit(source: string): Plugin {
  let outDir = 'dist';
  const code = () => readFileSync(source, 'utf8').trim();
  const hash = () => `sha256-${createHash('sha256').update(code()).digest('base64')}`;
  return {
    name: 'poiana-theme-init',
    configResolved(c) { outDir = resolve(c.root, c.build.outDir); },
    transformIndexHtml: {
      order: 'pre',
      handler: () => [{ tag: 'script', children: code(), injectTo: 'head-prepend' }],
    },
    closeBundle() {
      mkdirSync(outDir, { recursive: true });
      writeFileSync(join(outDir, 'csp.json'), JSON.stringify({ themeScriptHash: hash() }, null, 1) + '\n');
    },
  };
}
