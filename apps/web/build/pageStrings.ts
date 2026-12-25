// The descriptions of the pages (shell `seo.*Description`, a line for every game) are written into the static pages by
// scripts/write-static-pages.mjs, which reads the catalogue itself. The app never shows them, yet with every game they
// grew in its first bundle (1.6 kB gzip with 26 games), so its builds leave them out of the catalogue.
import type { Plugin } from 'vite';

/** A shell catalogue without the lines only the static pages use. */
export function appStrings(json: string): string {
  const shell = JSON.parse(json) as { seo?: Record<string, string> };
  if (shell.seo) shell.seo = Object.fromEntries(Object.entries(shell.seo).filter(([key]) => !key.endsWith('Description')));
  return JSON.stringify(shell);
}

export function pageStrings(): Plugin {
  return {
    name: 'poiana-page-strings',
    apply: 'build',
    enforce: 'pre',
    transform(code, id) {
      return /[\\/]locales[\\/][a-z]+[\\/]shell\.json$/.test(id.split('?')[0]!) ? { code: appStrings(code), map: null } : null;
    },
  };
}
