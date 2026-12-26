// Writes src/design/boot.css into index.html's head and moves the built stylesheet below the empty root, so the browser
// draws the loading picture from the page's first bytes: a stylesheet in the head holds back everything, one in the body
// only what comes after it. The app's script still waits for it. Its hash for the Content-Security-Policy joins the theme
// snippet's in dist/csp.json (build/themeInit.ts, listed before this one), never typed by hand (doc 21 §2.1).
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';

/** The rules without their comments and spare blanks (inside quotes nothing is touched). */
export const shorten = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '')
  .split(/("[^"]*")/).map((part, i) => (i % 2 ? part : part.replace(/\s+/g, ' ').replace(/ ?([{};,]) ?/g, '$1'))).join('').trim();

const ROOT = '<div id="root"></div>';
/** The built page: the picture in its head, the stylesheet after the root. */
export function placeBoot(html: string, css: string): string {
  if (!html.includes(ROOT)) throw new Error('poiana-boot-screen: index.html has no empty #root');
  const sheets = html.match(/[ \t]*<link rel="stylesheet"[^>]*>\n?/g) ?? [];
  const rest = sheets.reduce((h, s) => h.replace(s, ''), html);
  return rest
    .replace(/(<meta name="viewport"[^>]*>)/, (m) => `${m}\n    <style>${css}</style>`)
    .replace(ROOT, () => [ROOT, ...sheets.map((s) => s.trim())].join('\n    '));
}

export function bootScreen(source: string): Plugin {
  let outDir = 'dist';
  const css = () => shorten(readFileSync(source, 'utf8'));
  return {
    name: 'poiana-boot-screen',
    configResolved(c) { outDir = resolve(c.root, c.build.outDir); },
    transformIndexHtml: { order: 'post', handler: (html) => placeBoot(html, css()) },
    closeBundle() {
      const file = join(outDir, 'csp.json');
      const bootStyleHash = `sha256-${createHash('sha256').update(css()).digest('base64')}`;
      writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, 'utf8')), bootStyleHash }, null, 1) + '\n');
    },
  };
}
