// Installs the scenery's looping keyframes (keyframes.*.css; D-101): the games' scenes on the library tiles, the hills,
// their stars and the tiles' rings. They live in this lazily loaded chunk, not in the stylesheet, which keeps the CSS
// within its budget (doc 02 §6) and out of the first paint; until they arrive each element shows its resting picture.
// The rules go in through the CSSOM (a constructed sheet, or insertRule on browsers without one), which a
// Content-Security-Policy without 'unsafe-inline' allows, unlike an injected <style>. (Moved from the old landing, D-127.)
import scenes from './keyframes.scenes.css?inline';
import hills from './keyframes.hills.css?inline';

const css = [scenes, hills].join('\n');

let installed = false;

/** Splits a stylesheet into its top-level rules (the file holds only @keyframes and comments). */
function rules(text: string): string[] {
  const out: string[] = [];
  let depth = 0, start = -1;
  const src = text.replace(/\/\*[\s\S]*?\*\//g, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '{') { if (depth === 0 && start < 0) start = src.lastIndexOf('@', i); depth++; }
    else if (c === '}' && --depth === 0 && start >= 0) { out.push(src.slice(start, i + 1)); start = -1; }
  }
  return out;
}

export function installSceneryMotion(doc: Document = document): void {
  if (installed) return;
  installed = true;
  try {
    if ('adoptedStyleSheets' in doc && typeof CSSStyleSheet !== 'undefined' && 'replaceSync' in CSSStyleSheet.prototype) {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet];
      return;
    }
    const target = [...doc.styleSheets].reverse().find((s) => { try { return !!s.cssRules; } catch { return false; } });
    if (!target) return;
    for (const rule of rules(css)) target.insertRule(rule, target.cssRules.length);
  } catch { /* no keyframes: the pictures stay at rest */ }
}
