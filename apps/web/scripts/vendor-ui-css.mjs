// Writes the third-party UI libraries' stylesheets into our own CSS (D-117). The libraries would inject them as <style>
// tags, which the Content-Security-Policy refuses (build/noInjectedStyles turns that off), so we ship the rules we use:
//   src/ui/toast/sonner.css     sonner: the toaster's layout, stacking, swipe and motion (we draw the pill: ui/Toast)
//   src/ui/overlays/vaul.css    vaul: the drawer's motion for the two sides our sheets use (we draw the sheet: overlays/Drawer)
// Run after updating either library:  node scripts/vendor-ui-css.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const pkgDir = (name, entry) => { let d = dirname(require.resolve(entry)); while (!d.endsWith(`node_modules/${name}`)) d = dirname(d); return d; };

function rulesOf(css) {
  const rules = [];
  let depth = 0, start = 0;
  for (let i = 0; i < css.length; i++) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}' && --depth === 0) { rules.push(css.slice(start, i + 1).trim()); start = i + 1; }
  }
  return rules;
}
function vendor({ name, entry, file, out, drop, fix = (r) => r, note }) {
  const dir = pkgDir(name, entry);
  const version = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).version;
  const all = rulesOf(readFileSync(join(dir, file), 'utf8'));
  const kept = all.filter((r) => !drop.test(r.slice(0, r.indexOf('{'))))
    // inside kept @media blocks, drop the nested rules for dropped parts too
    .map((r) => (r.startsWith('@media') ? r.replace(/[^{}]*\{[^{}]*\}/g, (inner) => (drop.test(inner.slice(0, inner.indexOf('{'))) ? '' : inner)) : r))
    .map(fix).map((r) => r.replace(/\n\s*\n/g, '\n'));
  writeFileSync(out, `/* ${name} ${version}: ${note} (scripts/vendor-ui-css.mjs, D-117) */\n${kept.join('\n')}\n`);
  console.log(`${out}: ${kept.length} of ${all.length} rules`);
}

vendor({
  name: 'sonner', entry: 'sonner', file: 'dist/styles.css', out: 'src/ui/toast/sonner.css',
  note: 'layout, stacking, swipe and motion only; our pill is ui/Toast',
  drop: /data-styled|data-rich-colors|data-description|data-title|data-icon|data-button|data-cancel|data-close-button|data-sonner-theme|sonner-loading|sonner-spinner|sonner-loader|sonner-fade|sonner-spin|data-promise/,
  // the grey scale only served the dropped visuals; the focus ring is ours (the app's ring token, not sonner's shadow)
  fix: (r) => r.replace(/\s*--gray\d+:[^;]*;/g, '').replace(/box-shadow: 0px 4px 12px rgba\(0, 0, 0, 0\.1\), 0 0 0 2px rgba\(0, 0, 0, 0\.2\);/, 'outline: 4px solid var(--focus-ring); outline-offset: 3px;'),
});
vendor({
  name: 'vaul', entry: 'vaul', file: 'style.css', out: 'src/ui/overlays/vaul.css',
  note: 'the drawer and overlay motion for the bottom and right sides; our sheet is ui/overlays/Drawer',
  // our sheets open at the bottom or on the right, without snap points; the handle is ours
  drop: /data-vaul-handle|direction='(top|left)'|snap-points='true'|delayed-snap-points|slide(From|To)(Top|Left)/,
});
