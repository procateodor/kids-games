import { describe, expect, it } from 'vitest';
import { LEX } from '../dev/testing';
import { LONGEST, unfold } from './forms';
import * as en from './en';
import * as ro from './ro';

describe('forms written short', () => {
  it('unfold into the word’s own endings, and a bare word stays as it is', () => {
    expect(unfold('M pom lup', ro.CLASSES)).toEqual(['pom', 'pomi', 'pomul', 'pomii', 'lup', 'lupi', 'lupul', 'lupii']);
    expect(unfold('M ca/l,i,lul,ii = da', ro.CLASSES)).toEqual(['cal', 'cai', 'calul', 'caii', 'da']);
  });
  it.each([
    ['ro', ['casa', 'casele', 'calul', 'caii', 'copii', 'copilul', 'fetele', 'floarea', 'mare', 'mari', 'frumoasă', 'frumoși', 'cânt', 'cântă', 'cântăm', 'citește', 'citim', 'aleargă', 'mănâncă', 'familie', 'ajută', 'iubește', 'părinți', 'mașini', 'pătrat', 'zâmbește']],
    ['en', ['cats', 'houses', 'boxes', 'babies', 'leaves', 'children', 'mice', 'played', 'playing', 'plays', 'jumps', 'eats', 'ran', 'running', 'stopped', 'baked', 'ladybug', 'robots', 'kites', 'bigger']],
  ] as const)('the everyday forms are known in %s', (loc, words) => { expect(words.filter((w) => !LEX[loc].has(w))).toEqual([]); });
  it('make no word that nobody says', () => {
    const wrong = {
      ro: [/uu/, /iiii/, /iie/, /ăă/, /ăe/, /aă/, /ăa/, /ș[aă]ț/, /iesti/, /[^aeiouăâî]{5}/, /[bcdfghjklmnpstvz]â$/, /sci$/, /(.)\1\1(?<!iii)/],
      en: [/[^ne]eded$/, /(?<!^(br|r|s|sw|cl|st|spr|str|w))inging$/, /yy/, /sss/, /[^aeiou]ys$/, /[sxz]s$(?<!ss)/, /chs$/, /shs$/, /eing$(?<!(being|seeing|agreeing|freeing))/, /iing(?<!(skiing|taxiing))$/, /[^aeiou]yed$/],
    };
    for (const [loc, pack] of [['ro', ro], ['en', en]] as const) {
      const made = unfold(pack.FORMS, pack.CLASSES);
      expect(made.filter((w) => w.length > LONGEST || wrong[loc].some((r) => r.test(w))), loc).toEqual([]);
    }
  });
  it('a misspelling is not taught', () => {
    for (const w of ['patrat', 'masina', 'sapte', 'copi', 'fati', 'calii', 'cași']) expect(LEX.ro.has(w), w).toBe(false);
    for (const w of ['childs', 'mouses', 'foots', 'runned', 'eated', 'goed', 'sheeps', 'leafs', 'babys']) expect(LEX.en.has(w), w).toBe(false);
  });
});
