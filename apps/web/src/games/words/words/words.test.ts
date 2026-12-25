import { describe, expect, it } from 'vitest';
import { hashString } from '../../kit/rng';
import { FULL } from '../engine/blocked';
import { readWords } from '../engine/lexicon';
import * as en from './en';
import { LONGEST, unfold } from './forms';
import * as ro from './ro';

describe.each([['ro', ro, /^[a-zăâîșț]+$/, 600, 4], ['en', en, /^[a-z]+$/, 600, 1]] as const)('the words of %s', (_, pack, letters, least, strangers) => {
  const common = readWords(pack.COMMON); const also = readWords(pack.ALSO);
  it('are written with the language’s own letters, each once, two letters or more', () => {
    const bad = [...common, ...also].filter((w) => !letters.test(w) || w.length < 2 || w.length > LONGEST);
    expect(bad).toEqual([]);
    expect(common.filter((w, i) => common.indexOf(w) !== i)).toEqual([]);
    expect(also.filter((w, i) => also.indexOf(w) !== i || common.includes(w))).toEqual([]);
    expect(common.length).toBeGreaterThan(least);
    expect(common.length + also.length).toBeGreaterThan(1500);
  });
  it('hold no word the game must not say, in no form (four Romanian words and one English are rude only in the other language)', () => {
    const forms = unfold(pack.FORMS, pack.CLASSES);
    expect(forms.filter((w) => !letters.test(w))).toEqual([]);
    expect(new Set([...common, ...also, ...forms].filter((w) => FULL.has(hashString(w)))).size).toBe(strangers);
  });
});
