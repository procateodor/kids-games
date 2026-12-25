/**
 * A word's forms, written short: `M pom lup` gives each stem the endings of class M (pom, pomi, pomul, pomii);
 * `ca/l,i,lul,ii` gives cal, cai, calul, caii. A class is only for words that follow it without a change in the stem;
 * every other word has its endings written out, or stands whole (after `=`). Forms longer than ten letters are left out.
 */
export type Classes = Record<string, readonly string[]>;
export const LONGEST = 10;

export function unfold(text: string, classes: Classes): string[] {
  const out = new Set<string>();
  let ends: readonly string[] = [''];
  for (const token of text.trim().split(/\s+/)) {
    if (token === '=' || /^[A-Z]+$/.test(token)) { ends = token === '=' ? [''] : classes[token]!; continue; }
    const at = token.indexOf('/');
    const stem = at < 0 ? token : token.slice(0, at);
    for (const e of at < 0 ? ends : token.slice(at + 1).split(',')) if (stem.length + e.length <= LONGEST) out.add(stem + e);
  }
  return [...out];
}
