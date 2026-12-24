import { describe, expect, it } from 'vitest';
import { hashString } from '../../kit/rng';
import { FULL } from '../engine/blocked';
import { readWords } from '../engine/lexicon';
import * as en from './en';
import * as ro from './ro';

describe.each([['ro', ro, /^[a-zăâîșț]+$/, 600], ['en', en, /^[a-z]+$/, 600]] as const)('the words of %s', (_, pack, letters, least) => {
  const common = readWords(pack.COMMON); const also = readWords(pack.ALSO);
  it('are written with the language’s own letters, each once, two letters or more', () => {
    const bad = [...common, ...also].filter((w) => !letters.test(w) || w.length < 2 || w.length > 10);
    expect(bad).toEqual([]);
    expect(common.filter((w, i) => common.indexOf(w) !== i)).toEqual([]);
    expect(also.filter((w, i) => also.indexOf(w) !== i || common.includes(w))).toEqual([]);
    expect(common.length).toBeGreaterThan(least);
    expect(common.length + also.length).toBeGreaterThan(1500);
  });
  it('hold no word the game must not say (the few that are good words in this language are named in blocked.ts’s maker)', () => {
    const both = [...common, ...also].filter((w) => FULL.has(hashString(w)));
    expect(both.length).toBeLessThanOrEqual(3);
  });
});
