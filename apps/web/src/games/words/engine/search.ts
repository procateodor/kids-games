import { randInt, rand, type HasRng } from '../../kit/rng';
import { JOKER } from './types';
import { beginsRude, isRude, isVowel, type Lexicon, type Node } from './lexicon';

/** What lies in the crate: a letter to each place ('' where one is still to be chosen) and each place's neighbours. */
export interface Net { ch: string[]; next: readonly number[][] }

/** Every word of three letters or more that lies in the net, once each, with one way to draw it: one that does without a ladybird where there is such (`wild` where there is not). */
export function wordsIn(net: Net, lex: Lexicon, least = 3): Map<string, { ids: number[]; common: boolean; wild: boolean }> {
  const out = new Map<string, { ids: number[]; common: boolean; wild: boolean }>();
  const used = net.ch.map(() => false);
  const way: number[] = [];
  const go = (i: number, at: Node, wild = false) => {
    if (net.ch[i] === JOKER) { for (const n of at.next.values()) on(i, n, true); return; }
    const n = at.next.get(net.ch[i]!);
    if (n) on(i, n, wild);
  };
  const on = (i: number, n: Node, wild: boolean) => {
    used[i] = true; way.push(i);
    if (n.end && way.length >= least && (wild ? !out.has(n.word) : out.get(n.word)?.wild !== false)) out.set(n.word, { ids: way.slice(), common: n.end === 2, wild });
    for (const j of net.next[i]!) if (!used[j]) go(j, n, wild);
    used[i] = false; way.pop();
  };
  for (let i = 0; i < net.ch.length; i++) if (net.ch[i]) go(i, lex.root);
  return out;
}

/** What letters with a ladybird among them say: a word that `first` likes, else a common one, else any; null when there is none. */
export function meant(lex: Lexicon, letters: readonly string[], first: (word: string) => boolean = () => false): string | null {
  let best: string | null = null; let most = 0;
  const go = (at: Node, i: number): void => {
    if (i === letters.length) { const worth = at.end && (first(at.word) ? 3 : at.end); if (worth > most) { most = worth; best = at.word; } return; }
    if (letters[i] === JOKER) { for (const n of at.next.values()) go(n, i + 1); return; }
    const n = at.next.get(letters[i]!);
    if (n) go(n, i + 1);
  };
  go(lex.root, 0);
  return best;
}

/** The places of something that must not be read, if it lies in the net; `fresh` asks only for what goes through one of these places. */
export function rudeIn(net: Net, lex: Lexicon, fresh?: readonly boolean[]): number[] | null {
  const used = net.ch.map(() => false);
  const way: number[] = [];
  const go = (i: number, part: string): boolean => {
    const word = part + net.ch[i]!;
    way.push(i);
    if (word.length > 2 && isRude(word, lex) && (!fresh || way.some((k) => fresh[k]))) return true;
    if (beginsRude(word)) {
      used[i] = true;
      for (const j of net.next[i]!) if (!used[j] && go(j, word)) return true;
      used[i] = false;
    }
    way.pop();
    return false;
  };
  return net.ch.some((c, i) => !!c && go(i, '')) ? way : null;
}

/** A way through the net that spells `text` (`same` says whether a letter will do), or null. `open`: the last stone may say more than the text does yet, as a syllable does when its first letter is typed. */
export function wayFor(net: Net, text: string, same: (want: string, ch: string) => boolean, open = false): number[] | null {
  const used = net.ch.map(() => false);
  const way: number[] = [];
  const go = (i: number, k: number): boolean => {
    const ch = net.ch[i]!; const n = Math.min(ch.length, text.length - k);
    if (!ch || (n < ch.length && !open)) return false;
    for (let j = 0; j < n; j++) if (!same(text[k + j]!, ch[j]!)) return false;
    used[i] = true; way.push(i);
    if (k + n === text.length) return true;
    for (const j of net.next[i]!) if (!used[j] && go(j, k + n)) return true;
    used[i] = false; way.pop();
    return false;
  };
  for (let i = 0; i < net.ch.length; i++) if (go(i, 0)) return way;
  return null;
}

const shuffled = <T>(list: readonly T[], s: HasRng): T[] => {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = randInt(s, i + 1); [a[i], a[j]] = [a[j]!, a[i]!]; }
  return a;
};

/** Lays one common word through the net, over letters that fit and places still empty, at least one of them. False when none fits. */
function plant(net: Net, lex: Lexicon, s: HasRng, long: number): boolean {
  let left = 900;
  const used = net.ch.map(() => false);
  const way: number[] = [];
  let best: { ids: number[]; word: string } | null = null;
  const go = (i: number, at: Node, empty: number): void => {
    if (left-- < 0 || best) return;
    used[i] = true; way.push(i);
    const own = net.ch[i];
    const tries: [string, Node][] = own ? (at.next.has(own) ? [[own, at.next.get(own)!]] : []) : shuffled([...at.next], s);
    for (const [, n] of tries) {
      const e = empty + (own ? 0 : 1);
      if (n.end === 2 && way.length >= 3 && way.length >= long && e > 0) { best = { ids: way.slice(), word: n.word }; break; }
      if (way.length < 6) for (const j of net.next[i]!.length > 1 ? shuffled(net.next[i]!, s) : net.next[i]!) { if (!used[j]) go(j, n, e); if (best || left < 0) break; }
      if (best || left < 0) break;
    }
    used[i] = false; way.pop();
  };
  for (const i of shuffled(net.ch.map((_, k) => k), s)) { go(i, lex.root, 0); if (best || left < 0) break; }
  const found = best as { ids: number[]; word: string } | null;
  if (!found) return false;
  found.ids.forEach((i, k) => { net.ch[i] = found.word[k]!; });
  return true;
}

/** Letters that lie better in twos than in fours. */
const RARE = 2;
/** One letter by its share in the language, vowels and the others kept in balance, and none too often. */
function draw(net: Net, lex: Lexicon, s: HasRng): string {
  const here = net.ch.filter(Boolean);
  const vowels = here.filter(isVowel).length;
  const want = vowels < here.length * 0.4 ? 1 : vowels > here.length * 0.5 ? -1 : 0;
  const can = lex.share.filter(([c]) => (want === 0 || isVowel(c) === want > 0) && here.filter((x) => x === c).length < Math.max(RARE, here.length / 6));
  let sum = 0;
  for (const [, n] of can) sum += n;
  let at = rand(s) * sum;
  for (const [c, n] of can) { at -= n; if (at <= 0) return c; }
  return can[0]?.[0] ?? 'a';
}

/** One try at the letters of the places still empty, and what it is worth: some words are laid through on purpose, the rest are drawn by the language's own shares. Null when it says something rude. */
export function tryLetters(net: Net, lex: Lexicon, s: HasRng, words: number): { ch: string[]; worth: number } | null {
  const own: Net = { ch: net.ch.slice(), next: net.next };
  for (let k = 0; k < words; k++) if (!plant(own, lex, s, 3 + randInt(s, 3))) break;
  for (let i = 0; i < own.ch.length; i++) if (!own.ch[i]) own.ch[i] = draw(own, lex, s);
  if (rudeIn(own, lex, net.ch.map((c) => !c))) return null;
  let worth = 0;
  for (const [w, { common }] of wordsIn(own, lex)) worth += (common ? 3 : 1) * (w.length > 3 ? 1.5 : 1);
  return { ch: own.ch, worth };
}
