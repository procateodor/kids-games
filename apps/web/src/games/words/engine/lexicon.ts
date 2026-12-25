import { hashString } from '../../kit/rng';
import { FULL, PART } from './blocked';

/** A step of the tree of words: the letters that may follow, and whether a word ends here (2: one of the common ones). */
export interface Node { next: Map<string, Node>; end: 0 | 1 | 2; word: string }
const node = (): Node => ({ next: new Map(), end: 0, word: '' });

/** The words of one language, as a tree of letters. */
export class Lexicon {
  readonly root = node();
  /** How often each letter stands in the common words: the crate's letters come in these shares. */
  readonly share: ReadonlyArray<readonly [string, number]>;
  size = 0;

  constructor(common: Iterable<string>, also: Iterable<string> = []) {
    const count = new Map<string, number>();
    for (const w of common) { this.add(w, 2); if (w.length < 7) for (const c of w) count.set(c, (count.get(c) ?? 0) + 1); }
    for (const w of also) this.add(w, 1);
    this.share = [...count].sort((a, b) => b[1] - a[1]);
  }
  private add(word: string, end: 1 | 2): void {
    let at = this.root;
    for (const c of word) { let n = at.next.get(c); if (!n) { n = node(); at.next.set(c, n); } at = n; }
    if (!at.end) this.size++;
    at.end = Math.max(at.end, end) as 1 | 2;
    at.word = word;
  }
  find(word: string): Node | null {
    let at = this.root;
    for (const c of word) { const n = at.next.get(c); if (!n) return null; at = n; }
    return at;
  }
  has(word: string): boolean { return !!this.find(word)?.end; }
}

export const readWords = (text: string): string[] => text.trim().split(/\s+/);

/** Whether letters in a row would say something the table must not (a word both rude and good in this language is good). */
export const isRude = (word: string, lex: Lexicon): boolean => FULL.has(hashString(word)) && !lex.has(word);
export const beginsRude = (part: string): boolean => PART.has(hashString(part));

const VOWELS = new Set('aeiouăâîy');
export const isVowel = (ch: string): boolean => VOWELS.has(ch);
/** The plain letter under a diacritic, for a keyboard that has none. */
const PLAIN: Record<string, string> = { ă: 'a', â: 'a', î: 'i', ș: 's', ş: 's', ț: 't', ţ: 't' };
export const plain = (ch: string): string => PLAIN[ch] ?? ch;

/** Every word that these letters make, each letter used once. */
export function wordsUsable(lex: Lexicon, letters: Iterable<string>, least = 3): string[] {
  const out: string[] = []; const left = new Map<string, number>();
  for (const c of letters) left.set(c, (left.get(c) ?? 0) + 1);
  const go = (at: Node, n: number) => {
    if (at.end && n >= least) out.push(at.word);
    for (const [c, k] of left) { const q = k ? at.next.get(c) : undefined; if (q) { left.set(c, k - 1); go(q, n + 1); left.set(c, k); } }
  };
  go(lex.root, 0);
  return out;
}
