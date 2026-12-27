import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** Custom properties set from components through `style`, not in a stylesheet. `--_name` is always component-local (D-098). */
const INLINE = new Set(['--boot-at', '--foot', '--ground', '--gx', '--gy', '--k', '--lean', '--m-run', '--stage-scale', '--tilt', '--w']);
/** Third-party stylesheets written by scripts/vendor-ui-css.mjs (D-117): their properties are set by the library itself. */
const VENDORED = new Set(['ui/toast/sonner.css', 'ui/overlays/vaul.css']);

const cssFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? cssFiles(join(dir, e.name)) : e.name.endsWith('.css') ? [join(dir, e.name)] : []));

describe('stylesheets', () => {
  it('use only custom properties the tokens or the app define', () => {
    const src = join(import.meta.dirname, '..', 'src');
    const files = cssFiles(src);
    const tokens = readFileSync(join(import.meta.dirname, '..', '..', '..', 'packages', 'tokens', 'dist', 'tokens.css'), 'utf8');
    // @poiana/ui's tokens and themes (D-127): the parts built with the library (design/ui.css) use them
    const lib = ['poiana.css', 'themes.css'].map((f) => readFileSync(join(import.meta.dirname, '..', '..', '..', 'packages', 'ui', 'src', 'styles', f), 'utf8'));
    const defined = new Set([tokens, ...lib, ...files.map((f) => readFileSync(f, 'utf8'))].flatMap((s) => [...s.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1])));
    const missing = files.filter((f) => !VENDORED.has(f.slice(src.length + 1))).flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/var\((--[\w-]+)/g)]
      .map((m) => m[1]!).filter((v) => !defined.has(v) && !INLINE.has(v) && !v.startsWith('--_')).map((v) => `${f.slice(src.length + 1)}: ${v}`));
    expect(missing).toEqual([]);
  });
});
