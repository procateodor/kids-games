// design/ui.css lists the library's files whose classes the app needs. A line marked `/* off */` is for something only
// the build without the platform draws (the landing's news form): the other build leaves it out (D-225, about 1 kB gzip).
import type { Plugin } from 'vite';

export const uiSources = (css: string, platform: boolean): string => (platform ? css.replace(/^@source [^;\n]*; \/\* off \*\/$/gm, '') : css);

/** Stands before Tailwind, which reads the list. */
export function uiSourcesOf(platform: boolean): Plugin {
  return {
    name: 'poiana-ui-sources',
    enforce: 'pre',
    transform(code, id) { return /\/design\/ui\.css$/.test(id.split('?')[0]!) ? { code: uiSources(code, platform), map: null } : null; },
  };
}
