import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PICTURES, syllableVoice, WORDS, wordVoice } from '../logic/words';
import { syllable } from '../schema';
import { ROOT } from './helpers';

/**
 * A rule-based syllabifier for the dictionary's words (Romanian rules, simplified): one vowel nucleus per syllable
 * (the diphthongs IE, EA, OA kept together); between two nuclei one consonant goes to the next syllable, a group of
 * two splits (MOR-COV, FÂN-TÂ-NĂ) unless it is a consonant followed by L or R (FL, TR…), which both go to the next
 * one; consonants before the first nucleus and after the last stay with it.
 */
const VOWELS = new Set([...'AĂÂEIÎOU']);
const DIPHTHONGS = ['IE', 'EA', 'OA'];
const LIQUID = /^[BCDFGHPTV][LR]$/;
export function syllabify(w: string): string[] {
  const ls = [...w];
  const nuclei: Array<[number, number]> = [];
  for (let i = 0; i < ls.length; i++) {
    if (!VOWELS.has(ls[i]!)) continue;
    const two = ls[i]! + (ls[i + 1] ?? '');
    if (DIPHTHONGS.includes(two)) { nuclei.push([i, i + 1]); i++; } else nuclei.push([i, i]);
  }
  const starts = [0];
  for (let k = 1; k < nuclei.length; k++) {
    const from = nuclei[k - 1]![1] + 1;
    const to = nuclei[k]![0];
    const cluster = ls.slice(from, to).join('');
    if (cluster.length <= 1) starts.push(from);
    else if (cluster.length === 2) starts.push(LIQUID.test(cluster) ? from : from + 1);
    else starts.push(to - (LIQUID.test(cluster.slice(-2)) ? 2 : 1));
  }
  return starts.map((s, k) => ls.slice(s, starts[k + 1] ?? ls.length).join(''));
}

const fragment = (lang: string) => JSON.parse(readFileSync(join(ROOT, `content/voice/games/cuvintele-ilincai.${lang}.json`), 'utf8')).lines as Record<string, string>;

describe('the word list (games plan §2.B, „Levels”)', () => {
  it.each(PICTURES.map((p) => [p]))('%s: the syllables follow the rules and spell the word', (id) => {
    const w = WORDS[id];
    expect(w.syllables.join('')).toBe(w.spelling);
    expect(syllabify(w.spelling)).toEqual(w.syllables);
    for (const s of w.syllables) expect(syllable.safeParse(s).success).toBe(true);
  });
  it('the syllabifier knows the classic cases', () => {
    expect(syllabify('SOARE')).toEqual(['SOA', 'RE']);
    expect(syllabify('CARTE')).toEqual(['CAR', 'TE']);
    expect(syllabify('CAPRA')).toEqual(['CA', 'PRA']);
  });
  it('spellings use ș and ț with the comma below, never the cedilla', () => {
    const all = JSON.stringify(WORDS);
    expect(all).not.toMatch(/[şţŞŢ]/);
    expect(WORDS.balanta.spelling).toContain('Ț');
    expect(WORDS.iepuras.spelling).toContain('Ș');
  });
  it('voice ids are ASCII and every word and syllable has a line in both languages', () => {
    expect(syllableVoice('ȚĂ')).toBe('sil.syl.t1a1');
    expect(syllableVoice('FÂN')).toBe('sil.syl.fa2n');
    expect(syllableVoice('RAȘ')).toBe('sil.syl.ras1');
    for (const lang of ['ro', 'en']) {
      const lines = fragment(lang);
      for (const id of PICTURES) {
        expect(lines[wordVoice(id)], `${lang} ${id}`).toBeTruthy();
        for (const s of WORDS[id].syllables) expect(lines[syllableVoice(s)], `${lang} ${s}`).toBeTruthy();
      }
    }
    expect(fragment('ro')['sil.syl.t1a1']).toBe('ță');
  });
});
