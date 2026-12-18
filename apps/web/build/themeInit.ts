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
    // Right after <meta charset>, which must stay within the first 1024 bytes of the page (HTML spec; Lighthouse).
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => {
        const charset = /<meta charset="UTF-8"\s*\/?>/i;
        if (!charset.test(html)) throw new Error('poiana-theme-init: index.html has no <meta charset="UTF-8">');
        return html.replace(charset, (tag) => `${tag}\n    <script>${code()}</script>`);
      },
    },
    closeBundle() {
      mkdirSync(outDir, { recursive: true });
      writeFileSync(join(outDir, 'csp.json'), JSON.stringify({ themeScriptHash: hash() }, null, 1) + '\n');
    },
  };
}
