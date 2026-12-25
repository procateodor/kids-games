import { describe, expect, it } from 'vitest';
import { RIVALS, gamificationStrings, type RivalId } from '@/platform/gamification';
import { KINDS } from './catalog/kinds';
import { NOUNS, WORDS, nameFor, nameOrder, nameParts, nameText, turnName } from './names';

const every = NOUNS.flatMap((noun) => WORDS.map((word) => ({ noun, word })));

describe('the names a character can have', () => {
  it('are two kind words, hundreds of them, each unlike the others in both languages', () => {
    expect(every.length).toBeGreaterThanOrEqual(400);
    for (const locale of ['ro', 'en'] as const) expect(new Set(every.map((n) => nameText(n, locale))).size).toBe(every.length);
    expect(nameText({ noun: 'fox', word: 'brave' }, 'ro')).toBe('Vulpița Curajoasă');
    expect(nameText({ noun: 'fox', word: 'brave' }, 'en')).toBe('Brave Fox');
  });

  it('agree in Romanian, every pair: a creature in -a has the feminine word, one in -l or -le the masculine', () => {
    // (read off the words as they are shown, not off the list's own gender)
    const feminine = (word: string) => /(ă|ie|oare)$/.test(word);
    const sameInBoth = ['Iute'];
    for (const n of every) {
      const { noun, word } = nameParts(n, 'ro');
      const her = noun.endsWith('a');
      expect(her || /(ul|le)$/.test(noun), noun).toBe(true);
      if (!sameInBoth.includes(word)) expect(feminine(word), `${noun} ${word}`).toBe(her);
    }
  });

  it('have the right word in both genders, one by one', () => {
    const pair = (word: string) => [nameParts({ noun: 'bear', word }, 'ro').word, nameParts({ noun: 'fox', word }, 'ro').word].join('/');
    expect(WORDS.map(pair)).toEqual([
      'Vesel/Veselă', 'Curajos/Curajoasă', 'Isteț/Isteață', 'Jucăuș/Jucăușă', 'Iute/Iute', 'Blând/Blândă', 'Fermecat/Fermecată', 'Prietenos/Prietenoasă',
      'Puternic/Puternică', 'Sclipitor/Sclipitoare', 'Hazliu/Hazlie', 'Zglobiu/Zglobie', 'Visător/Visătoare', 'Viteaz/Vitează', 'Auriu/Aurie', 'Curios/Curioasă',
      'Harnic/Harnică', 'Înstelat/Înstelată', 'Darnic/Darnică', 'Norocos/Norocoasă', 'Luminos/Luminoasă', 'Grijuliu/Grijulie', 'Răbdător/Răbdătoare', 'Minunat/Minunată',
    ]);
  });

  it('are never the name of one of the league’s invented rivals, in whose table the child stands', () => {
    for (const locale of ['ro', 'en'] as const) {
      const rivals = new Set(RIVALS.map((r) => gamificationStrings[locale].rival[r.id as RivalId]));
      expect(every.map((n) => nameText(n, locale)).filter((n) => rivals.has(n))).toEqual([]);
    }
  });

  it('are written with the Romanian letters (comma below, not cedilla) and in plain words in English', () => {
    for (const n of every) {
      expect(nameText(n, 'ro')).not.toMatch(/[şţŞŢãÃ]/);
      expect(nameText(n, 'en')).toMatch(/^[A-Z][a-z]+ [A-Z][a-z]+$/);
    }
  });

  it('turn one word at a time, round and round, and the language says which comes first', () => {
    const fox = { noun: 'fox', word: 'merry' };
    expect(turnName(fox, 'noun', 1)).toEqual({ noun: 'bear', word: 'merry' });
    expect(turnName(fox, 'noun', -1)).toEqual({ noun: NOUNS.at(-1), word: 'merry' });
    expect(NOUNS.reduce((n) => turnName(n, 'noun', 1), fox)).toEqual(fox);
    expect(WORDS.reduce((n) => turnName(n, 'word', -1), fox)).toEqual(fox);
    expect([nameOrder('ro')[0], nameOrder('en')[0]]).toEqual(['noun', 'word']);
  });

  it('come from the creature until the child turns one, and an id nobody knows is a name all the same', () => {
    expect(nameText(nameFor('dragon'), 'ro')).toBe('Dragonul Vesel');
    expect(nameText(nameFor('child'), 'ro')).toBe('Licuriciul Vesel');
    // no animal goes by the name of another creature; the two bears are bears
    const others = KINDS.map((k) => k.id).filter((id) => nameFor(id).noun !== id);
    expect(others).toEqual(['child', 'koala', 'panda']);
    expect([nameText(nameFor('panda'), 'ro'), nameText(nameFor('koala'), 'en')]).toEqual(['Ursulețul Vesel', 'Merry Bear']);
    expect(nameText({ noun: 'yeti', word: 'gone' }, 'ro')).toBe('Vulpița Veselă');
    expect(turnName({ noun: 'yeti', word: 'gone' }, 'word', 1)).toEqual({ noun: 'yeti', word: 'brave' });
  });
});
