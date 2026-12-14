// Keeps third-party UI libraries from writing <style> tags at runtime, which the Content-Security-Policy refuses
// (`style-src 'self'`, doc 21 §2.1; D-117). Each library's injector becomes a no-op, and the rules it would have
// written live in our own stylesheets, imported where the library is used (ui/toast, ui/overlays/Drawer), or, for
// NumberFlow, in a constructed stylesheet (allowed by the policy). A library
// update that renames its injector fails the build here, instead of shipping styles the policy blocks.
import type { Plugin } from 'vite';

const PATCHES: Array<{ file: RegExp; find: string; replace: string }> = [
  // sonner and vaul: a module-level __insertCSS("…") with their whole stylesheet
  { file: /node_modules\/sonner\/dist\/index\.m?js$/, find: 'function __insertCSS(code) {', replace: 'function __insertCSS(code) { return;' },
  { file: /node_modules\/vaul\/dist\/index\.m?js$/, find: 'function __insertCSS(code) {', replace: 'function __insertCSS(code) { return;' },
  // NumberFlow writes a <style> into each number's shadow root; a constructed stylesheet carries the same rules and is
  // allowed by the policy (ui/AnimatedNumber loads NumberFlow only where constructed stylesheets exist)
  { file: /node_modules\/number-flow\/dist\/lite\.m?js$/,
    find: 'const c = document.createElement("style");\n      this.nonce && (c.nonce = this.nonce), c.textContent = P, this.shadowRoot.appendChild(c),',
    replace: 'const c = new CSSStyleSheet();\n      c.replaceSync(P), this.shadowRoot.adoptedStyleSheets = [c],' },
  // Radix Dialog's scroll lock (react-remove-scroll): its body rule is in ui/overlays/Drawer.module.css
  { file: /node_modules\/react-style-singleton\/dist\/es(2015|5)\/singleton\.js$/, find: 'function makeStyleTag() {', replace: 'function makeStyleTag() { return null;' },
];

export function noInjectedStyles(): Plugin {
  return {
    name: 'poiana-no-injected-styles',
    enforce: 'pre',
    transform(code, id) {
      const p = PATCHES.find((x) => x.file.test(id.split('?')[0]!));
      if (!p) return null;
      if (!code.includes(p.find)) this.error(`noInjectedStyles: "${p.find}" not found in ${id}; check the library's update`);
      return { code: code.replace(p.find, p.replace), map: null };
    },
  };
}
