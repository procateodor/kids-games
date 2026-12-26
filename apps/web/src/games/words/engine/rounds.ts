import type { Aim, Put, Round } from './types';

/**
 * How a level's rounds are written (rounds/ro.ts, rounds/en.ts): a line with the level's id, then a line a round. The
 * first sign says what is played:
 *
 *     + casmă  casă10 masă03 sac30d     a crossing: the letters, then each word with its first letter's column and row (d: down)
 *     ~ ba,na,nă,lon  ba-na-nă10 ba-lon11   the same, a syllable to a stone
 *     # animals  porcaă  porc10 …       a crossing whose words belong to one family: its sign stands for every picture
 *     _ aeou  cAl lUp nOr               each word lacks one letter (the capital), found among these
 *     * castel  s 4                     any words at all from these letters, so many of them; a word through the golden letter counts twice
 *     " lapter  lapte  Pisica bea ____.     the friend's sentence and the word it lacks
 *     < podcal  pod dop cal lac         words and what they say backwards
 *     = calpr  cal cap car              a ladder: each word is the one above it with one letter changed
 *     o gold 3  16 20                   the crate: its aim, how many, the stones in it and the letters in the sack
 *     o long 3  18 16 1               the same, with a ladybird in it that stands for any letter
 */
export function readRounds(text: string): Map<string, Round[]> {
  const out = new Map<string, Round[]>();
  let at: Round[] = [];
  for (const line of text.trim().split('\n')) {
    const [sign, ...rest] = line.trim().split(/\s+/) as [string, ...string[]];
    if (/^u\d-\d$/.test(sign)) { out.set(sign, (at = [])); continue; }
    at.push(readRound(sign, rest));
  }
  return out;
}

const stones = (t: string): string[] => (t.includes(',') ? t.split(',') : [...t]);
const PLACED = /^(.+?)(\d)(\d)(d?)$/;
const placed = (t: string): Put => { const [, w, x, y, d] = PLACED.exec(t)!; return d ? [w!, +x!, +y!, 1] : [w!, +x!, +y!]; };

function readRound(sign: string, r: string[]): Round {
  const base: Round = { kind: 'cross', letters: [], put: [], gold: -1, need: 0 };
  switch (sign) {
    case '#': return { ...base, family: r[0]!, letters: stones(r[1]!), put: r.slice(2).map(placed) };
    case '_': return { ...base, kind: 'gap', letters: stones(r[0]!), put: r.slice(1).map((w, i) => [w, 1, i]) };
    case '*': return { ...base, kind: 'free', letters: stones(r[0]!), gold: [...r[0]!].indexOf(r[1]!), need: +r[2]! };
    case '"': return { ...base, kind: 'say', letters: stones(r[0]!), put: [[r[1]!, 0, 0]], text: r.slice(2).join(' ') };
    case '<': return { ...base, kind: 'mirror', letters: stones(r[0]!), put: r.slice(1).map((w, i) => [w, i % 2 ? w.length + 1 : 0, i >> 1]) };
    case '=': return { ...base, kind: 'ladder', letters: stones(r[0]!), put: r.slice(1).map((w, i) => [w, 0, i]) };
    case 'o': return { ...base, kind: 'crate', need: +r[1]!, aim: r[0] as Aim, stones: +r[2]!, sack: +r[3]!, jokers: +(r[4] ?? 0) };
    default: return { ...base, letters: stones(r[0]!), put: r.slice(1).map(placed) };
  }
}
