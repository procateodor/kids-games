// Tailwind writes for browsers older than the app asks for (vite.config BROWSERS: Chrome 111, Safari 16.4, Firefox 128).
// Two of its questions have one answer in all of ours, and cost 1.5 kB gzip (D-225):
// `@supports (color: color-mix(…))` around every colour with an opacity (`bg-background/75`) is always true, and the
// first values of its own properties for browsers without `@property` are never read. A browser list that goes further
// back needs both again: scripts/our-browsers.test.ts holds the two together.
import type { Plugin } from 'vite';

const MIX = /^@supports \(color:\s*color-mix\(in lab, ?red, ?red\)\)\s*$/;
const NO_PROPERTY = /^@supports [^{]*-webkit-hyphens: ?none[^{]*margin-trim: ?block[^{]*$/;

/** The stylesheet with the first question's rules in its place, and without the second's. */
export function forOurBrowsers(css: string): string {
  let out = '';
  let at = 0;
  for (const m of css.matchAll(/@supports [^{]*(?=\{)/g)) {
    if (m.index < at || !(MIX.test(m[0]) || NO_PROPERTY.test(m[0]))) continue;
    const from = m.index + m[0].length + 1;
    let to = from;
    for (let deep = 1; deep; to++) { if (css[to] === '{') deep++; else if (css[to] === '}') deep--; }
    out += css.slice(at, m.index) + (MIX.test(m[0]) ? css.slice(from, to - 1) : '');
    at = to;
  }
  return out + css.slice(at);
}

export function ourBrowsers(): Plugin {
  return {
    name: 'poiana-our-browsers',
    apply: 'build',
    enforce: 'pre',
    transform(code, id) { return id.split('?')[0]!.endsWith('.css') && code.includes('@supports') ? { code: forOurBrowsers(code), map: null } : null; },
  };
}
