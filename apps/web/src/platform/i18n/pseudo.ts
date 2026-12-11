/**
 * The pseudo-locale of doc 14 §8.3, for development and e2e builds only (`?pseudo=1`): every interface and content
 * string is accented, bracketed and made about 40 % longer, so text that is hard-coded, clipped or overflowing shows.
 * It is applied on top of the current language and is never available in a production build.
 */
const MAP: Record<string, string> = {
  a: 'á', b: 'ƀ', c: 'ç', d: 'ð', e: 'é', f: 'ƒ', g: 'ĝ', h: 'ĥ', i: 'í', j: 'ĵ', k: 'ķ', l: 'ļ', m: 'ɱ', n: 'ñ', o: 'ö',
  p: 'þ', q: 'ǫ', r: 'ŕ', s: 'š', t: 'ţ', u: 'ú', v: 'ṽ', w: 'ŵ', x: 'ẋ', y: 'ý', z: 'ž',
  A: 'Å', B: 'Ɓ', C: 'Ç', D: 'Ð', E: 'É', F: 'Ƒ', G: 'Ĝ', H: 'Ĥ', I: 'Í', J: 'Ĵ', K: 'Ķ', L: 'Ļ', M: 'Ṁ', N: 'Ñ', O: 'Ö',
  P: 'Þ', Q: 'Ǫ', R: 'Ŕ', S: 'Š', T: 'Ţ', U: 'Û', V: 'Ṽ', W: 'Ŵ', X: 'Ẋ', Y: 'Ý', Z: 'Ž',
};

/** Accents letters, pads with short words to about 140 % of the length, and brackets the result. */
export function pseudoize(s: string): string {
  if (!s || s.startsWith('[')) return s;
  // markup for <Trans> (`<src>…</src>`) and any leftover placeholder keep their spelling
  const accented = s.split(/(<\/?[a-z0-9]+>|\{\{[^}]+\}\})/).map((part, i) => (i % 2 ? part : [...part].map((ch) => MAP[ch] ?? ch).join(''))).join('');
  const extra = Math.ceil([...s.replace(/<\/?[a-z0-9]+>/g, '')].length * 0.4);
  const pad: string[] = [];
  for (let left = extra; left > 0; left -= 5) pad.push('~'.repeat(Math.min(4, left)));
  return `[${accented}${pad.length ? ` ${pad.join(' ')}` : ''}]`;
}

let enabled = false;
export const pseudoEnabled = (): boolean => enabled;

/** Turns the pseudo-locale on from `?pseudo=1` at start-up, until the app is reloaded without it. Nothing is stored. */
export function initPseudo(search: string, devTools: boolean): boolean {
  if (!devTools) return false;
  enabled = new URLSearchParams(search).get('pseudo') === '1';
  return enabled;
}

/** The i18next post-processor; registered only when the pseudo-locale is on. */
export const pseudoProcessor = { type: 'postProcessor' as const, name: 'pseudo', process: (value: string) => pseudoize(value) };
