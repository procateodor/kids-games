import { describe, expect, it } from 'vitest';
import type { Locale } from '../../kit/types';
import type { Question } from '../engine/types';
import { MAKERS, deal, shuffle } from './gen';
import { ALPHABET, COUNTABLE, DAYS, GROUPS, MONTHS, NAMEABLE, OPPOSITES, ORDER_WORDS, ORDINALS, RHYMES, SHAPES, SYLLABLES, THINGS } from './words';
import { spoken } from '@/platform/audio/spoken';

const LOCALES: readonly Locale[] = ['ro', 'en'];
const GRADES = [1, 2, 3, 4, 5, 6, 7, 8];
/** What fits a 320 px phone: a question in four lines, an answer in two, the fact in four. */
export const LIMIT = { text: 110, option: 34, why: 120, alt: 260 };

/** Every maker at every grade in both languages, `n` questions each. */
function each(n: number, see: (q: Question, name: string, grade: number, L: Locale) => void): void {
  for (const L of LOCALES) for (const [name, make] of Object.entries(MAKERS)) for (const g of GRADES) {
    const r = { rng: 1000 * g + name.length };
    for (let i = 0; i < n; i++) see(make(r, g, L), name, g, L);
  }
}

describe('every generated question', () => {
  it('has four different answers, one of them right, its fact, and fits a phone', { timeout: 60_000 }, () => {
    // plain checks, gathered: there are tens of thousands of questions here
    const bad: string[] = [];
    each(150, (q, name, g, L) => {
      const no = (what: string) => bad.push(`${L} ${name} grade ${g}: ${q.key}: ${what}`);
      if (q.options.length !== 4) no('not four answers');
      if (new Set(q.options.map((o) => o.toLocaleLowerCase(L))).size !== 4) no(`answers alike: ${q.options.join(' | ')}`);
      if (!Number.isInteger(q.right) || q.right < 0 || q.right > 3) no('no right answer');
      for (const o of q.options) if (o.trim() !== o || o.length === 0 || o.length > LIMIT.option) no(`answer: „${o}”`);
      if (q.text.length < 6 || q.text.length > LIMIT.text) no(`question: ${q.text}`);
      if (q.why.length < 6 || q.why.length > LIMIT.why || !/[.!]$/.test(q.why)) no(`fact: ${q.why}`);
      if (/undefined|NaN|null|\[object/.test(`${q.text} ${q.options.join(' ')} ${q.why} ${q.alt ?? ''}`)) no('a hole in the words');
      if (q.idea !== name || !q.key.startsWith(`${name}:`)) no('idea or key');
      // a picture always comes with its words, and words only with a picture
      if (!!q.picture !== !!q.alt) no('picture and words');
      if (q.alt && q.alt.length > LIMIT.alt) no(`picture's words: ${q.alt}`);
    });
    expect(bad.slice(0, 20)).toEqual([]);
  });

  it('asks the same thing whenever its key is the same', { timeout: 60_000 }, () => {
    const seen = new Map<string, string>();
    each(120, (q, _name, _g, L) => {
      const id = `${L}|${q.key}`;
      // the words may differ (a sharing is asked as a sum or as a little story); what is asked, and its answer, may not
      const what = q.options[q.right]!;
      if (seen.has(id)) expect(seen.get(id), id).toBe(what);
      else seen.set(id, what);
    });
  });

  it('is the same from the same seed, in the same order', () => {
    for (const make of Object.values(MAKERS)) {
      const a = { rng: 99 };
      const b = { rng: 99 };
      for (let i = 0; i < 20; i++) expect(make(a, 4, 'ro')).toEqual(make(b, 4, 'ro'));
    }
  });
});

describe('the right answer is right', () => {
  const ask = (name: string, n: number, see: (q: Question, L: Locale, g: number) => void) => {
    for (const L of LOCALES) for (const g of GRADES) { const r = { rng: 31 * g + 5 }; for (let i = 0; i < n; i++) see(MAKERS[name]!(r, g, L), L, g); }
  };
  const right = (q: Question) => q.options[q.right]!;
  /** The sum on the left of „=” in a fact, worked out. */
  const worked = (why: string): { value: number; result: number } => {
    const m = /(\d+) ([+−×:÷]) (\d+) = (\d+)/.exec(why)!;
    const [a, op, b, c] = [Number(m[1]), m[2], Number(m[3]), Number(m[4])];
    return { value: op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : a / b, result: c };
  };

  it('counting: as many as are drawn', () => {
    ask('count', 60, (q) => {
      const p = q.picture!;
      if (p.kind !== 'things') throw new Error('a picture of things');
      expect(right(q)).toBe(String(p.rows.reduce((n, r) => n + r.n, 0)));
      expect(p.rows.every((r) => r.n >= 1 && r.n <= 5)).toBe(true);
      // the picture's words name each thing and never the number
      expect(/\d/.test(q.alt!)).toBe(false);
      expect(q.alt!.split(',')).toHaveLength(Number(right(q)));
    });
  });

  it('most and fewest: the row that really is', () => {
    ask('most', 60, (q, L) => {
      const p = q.picture!;
      if (p.kind !== 'things') throw new Error('a picture of things');
      const sizes = p.rows.map((r) => r.n);
      expect(new Set(sizes).size).toBe(4);
      const fewest = q.key.startsWith('most:f');
      const best = p.rows[sizes.indexOf(fewest ? Math.min(...sizes) : Math.max(...sizes))]!;
      expect(right(q).toLocaleLowerCase(L)).toBe(THINGS[L][best.thing].many);
    });
  });

  it('bigger and smaller, neighbours, sums, differences, doubles, halves, tables, shares, rows of numbers', () => {
    ask('bigger', 60, (q) => {
      const four = q.options.map(Number);
      expect(Number(right(q))).toBe(q.key.startsWith('bigger:s') ? Math.min(...four) : Math.max(...four));
    });
    ask('next', 60, (q) => {
      const [, kind, n] = q.key.split(':');
      expect(Number(right(q))).toBe(kind === 'after' ? Number(n) + 1 : kind === 'before' ? Number(n) - 1 : Number(n));
      expect(q.options.every((o) => Number(o) >= 0)).toBe(true);
    });
    for (const name of ['addpic', 'subpic', 'add', 'sub', 'times', 'share']) {
      ask(name, 80, (q) => {
        const { value, result } = worked(q.why);
        expect(value, `${q.key}: ${q.why}`).toBe(result);
        // the answer is the result, or (a sum with a number missing) the number that was missing
        if (!q.key.includes('?')) expect(right(q), q.key).toBe(String(result));
        expect(q.options.every((o) => /^\d+$/.test(o)), q.key).toBe(true);
      });
    }
    ask('add', 200, (q) => {
      if (!q.key.includes('?')) return;
      const m = /(\d+) \+ \? = (\d+)/.exec(q.text)!;
      expect(Number(m[1]) + Number(right(q))).toBe(Number(m[2]));
    });
    ask('subpic', 60, (q) => {
      const p = q.picture!;
      if (p.kind !== 'things') throw new Error('a picture of things');
      const all = p.rows.reduce((n, r) => n + r.n, 0);
      const gone = p.rows.reduce((n, r) => n + (r.gone ?? 0), 0);
      expect(right(q)).toBe(String(all - gone));
      expect(/\d/.test(q.alt!)).toBe(false);
      // every thing drawn is named once, the crossed-out ones after the others
      expect(q.alt!.split(/[,.:]/).filter((w) => w.trim().split(' ').length === 1 && w.trim()).length).toBe(all);
    });
    ask('double', 60, (q) => expect(Number(right(q))).toBe(2 * Number(q.key.split(':')[1])));
    ask('halve', 60, (q) => expect(2 * Number(right(q))).toBe(Number(q.key.split(':')[1])));
    ask('seq', 80, (q) => {
      const t = q.key.slice(4).split(', ').map(Number);
      expect(t).toHaveLength(4);
      const d = t[1]! - t[0]!;
      expect(t[2]! - t[1]!).toBe(d);
      expect(t[3]! - t[2]!).toBe(d);
      expect(Number(right(q))).toBe(t[3]! + d);
      expect(q.options.every((o) => Number(o) >= 0)).toBe(true);
    });
  });

  it('shapes: by name, sides and corners; a square is never set against a rectangle', () => {
    const sides: Record<string, number> = { triangle: 3, square: 4, rectangle: 4, pentagon: 5, hexagon: 6 };
    ask('shape', 120, (q, L) => {
      const [, kind, shape] = q.key.split(':') as [string, string, keyof typeof SHAPES.ro];
      const name = SHAPES[L][shape].name;
      if (kind === 'name' || kind === 'which') expect(right(q).toLocaleLowerCase(L)).toBe(name);
      else expect(right(q)).toBe(String(sides[shape]));
      if (kind === 'which') expect(sides[shape]).not.toBe(4);
      if (shape === 'square' && kind === 'name') expect(q.options.map((o) => o.toLocaleLowerCase(L))).not.toContain(SHAPES[L].rectangle.name);
      // the picture's words describe the shape; they do not name it where the name is the answer
      if (kind === 'name') expect(q.alt!.toLocaleLowerCase(L).includes(name)).toBe(false);
    });
  });

  it('patterns: the row goes on as it began', () => {
    ask('pattern', 80, (q, L) => {
      const p = q.picture!;
      if (p.kind !== 'pattern') throw new Error('a pattern');
      const row = p.shapes;
      // the shortest unit that makes the row; the answer is the next of it
      let unit = 1;
      while (unit < row.length && !row.every((s, i) => s === row[i % unit])) unit++;
      expect(unit * 2).toBeLessThanOrEqual(row.length);
      expect(right(q).toLocaleLowerCase(L)).toBe(SHAPES[L][row[row.length % unit]!].name);
    });
  });

  it('ribbons: the longest or the shortest, each of its own length', () => {
    ask('ribbons', 60, (q, L) => {
      const p = q.picture!;
      if (p.kind !== 'ribbons') throw new Error('ribbons');
      const lengths = p.ribbons.map((r) => r.length);
      expect(new Set(lengths).size).toBe(4);
      expect(new Set(p.ribbons.map((r) => r.mark)).size).toBe(4);
      const best = p.ribbons[lengths.indexOf(q.key.startsWith('ribbons:s') ? Math.min(...lengths) : Math.max(...lengths))]!;
      expect(right(q).endsWith(SHAPES[L][best.mark].name)).toBe(true);
    });
  });

  it('the odd one out: three of a kind and one of another', () => {
    ask('odd', 80, (q, L) => {
      const groups = Object.values(GROUPS[L]);
      const home = (w: string) => groups.findIndex((g) => g.words.includes(w.toLocaleLowerCase(L)));
      const homes = q.options.map(home);
      expect(homes.every((h) => h >= 0)).toBe(true);
      const odd = homes[q.right]!;
      expect(homes.filter((h) => h === odd)).toHaveLength(1);
      expect(new Set(homes).size).toBe(2);
    });
  });

  it('the clock: the hour the hands show', () => {
    ask('clock', 60, (q) => {
      const p = q.picture!;
      if (p.kind !== 'clock') throw new Error('a clock');
      expect([0, 30]).toContain(p.minute);
      expect(right(q)).toContain(String(p.hour));
      expect(right(q).includes('o\'clock') || right(q).includes('fix')).toBe(p.minute === 0);
      // the picture's words say where the hands point, not the time
      expect(q.alt!.includes(right(q))).toBe(false);
    });
  });

  it('days and months in their order', () => {
    ask('day', 60, (q, L) => {
      const [, kind, i] = q.key.split(':');
      const d = DAYS[L];
      const step = kind === 'after' ? 1 : kind === 'before' ? 6 : 2;
      expect(right(q).toLocaleLowerCase(L)).toBe(d[(Number(i) + step) % 7]!.toLocaleLowerCase(L));
    });
    ask('month', 80, (q, L) => {
      const [, kind, i] = q.key.split(':');
      const m = MONTHS[L];
      const want = kind === 'after' ? m[(Number(i) + 1) % 12]! : kind === 'before' ? m[(Number(i) + 11) % 12]! : kind === 'which' ? m[Number(i)]! : ORDINALS[L][Number(i)]!;
      expect(right(q).toLocaleLowerCase(L)).toBe(want.toLocaleLowerCase(L));
    });
  });

  it('letters and words: neighbours in the alphabet, alphabetical order, first letters, syllables, opposites, rhymes', () => {
    ask('letter', 60, (q, L) => {
      const [, way, letter] = q.key.split(':');
      const abc = [...ALPHABET[L]];
      expect(right(q)).toBe(abc[abc.indexOf(letter!) + (way === 'a' ? 1 : -1)]);
    });
    ask('alpha', 60, (q) => {
      const sorted = [...q.options].sort();
      expect(right(q)).toBe(sorted[0]);
      // never two words that begin with the same two letters
      expect(sorted[0]!.slice(0, 2)).not.toBe(sorted[1]!.slice(0, 2));
    });
    ask('first', 40, (q, L) => {
      const p = q.picture!;
      if (p.kind !== 'thing') throw new Error('a thing');
      expect(right(q)).toBe(THINGS[L][p.thing].one.charAt(0).toLocaleUpperCase(L));
    });
    ask('syll', 60, (q, L) => {
      const word = q.key.slice(5);
      const cut = SYLLABLES[L].find((w) => w.replace(/-/g, '') === word)!;
      expect(right(q)).toBe(String(cut.split('-').length));
      expect(q.options.map(Number).every((n) => n >= 1 && n <= 6)).toBe(true);
    });
    ask('opp', 60, (q, L) => {
      const word = q.key.slice(4);
      const pairs = Object.values(OPPOSITES[L]).flat();
      const fits = pairs.filter((p) => (p[0] === word && p[1] === right(q).toLocaleLowerCase(L)) || (p[2] !== false && p[1] === word && p[0] === right(q).toLocaleLowerCase(L)));
      expect(fits.length, `${L} ${word}`).toBeGreaterThan(0);
      // no other answer on offer is an opposite of the word too
      for (const o of q.options.filter((_, i) => i !== q.right)) {
        expect(pairs.some((p) => (p[0] === word && p[1] === o.toLocaleLowerCase(L)) || (p[1] === word && p[0] === o.toLocaleLowerCase(L))), `${L} ${word}: ${o}`).toBe(false);
      }
    });
    ask('rhyme', 60, (q, L) => {
      const [, word] = q.key.split(':');
      const family = RHYMES[L].find((f) => f.includes(word!))!;
      const mine = q.options.filter((o) => family.includes(o.toLocaleLowerCase(L)));
      expect(mine).toEqual([right(q)]);
    });
  });
});

describe('the word lists', () => {
  it('name every drawn thing and shape in both languages', () => {
    for (const L of LOCALES) {
      for (const thing of NAMEABLE) expect(THINGS[L][thing].one.length).toBeGreaterThan(1);
      for (const thing of COUNTABLE) { expect(THINGS[L][thing].many.length).toBeGreaterThan(1); expect(NAMEABLE).toContain(thing); }
      expect(new Set(NAMEABLE.map((t) => THINGS[L][t].one)).size).toBe(NAMEABLE.length);
      expect(Object.values(SHAPES[L]).every((s) => s.name && s.a)).toBe(true);
      expect(DAYS[L]).toHaveLength(7);
      expect(MONTHS[L]).toHaveLength(12);
      expect(ORDINALS[L]).toHaveLength(12);
    }
    expect([...ALPHABET.ro]).toHaveLength(31);
    expect([...ALPHABET.en]).toHaveLength(26);
  });

  it('Romanian syllables: one vowel a syllable, in words where nobody can argue', () => {
    const vowels = /[aăâeiîou]/g;
    for (const cut of SYLLABLES.ro) {
      const parts = cut.split('-');
      for (const part of parts) expect(part.match(vowels) ?? [], cut).toHaveLength(1);
      // no two vowels side by side anywhere in the word, and no short final „i”
      expect(/[aăâeiîou]{2}/.test(cut.replace(/-/g, '')), cut).toBe(false);
      expect(cut.endsWith('i'), cut).toBe(false);
    }
    for (const L of LOCALES) {
      expect(new Set(SYLLABLES[L]).size).toBe(SYLLABLES[L].length);
      expect(SYLLABLES[L].every((w) => w.split('-').length <= 5)).toBe(true);
    }
    // English: left out because people say them both ways
    for (const w of ['fire', 'orange', 'chocolate', 'flower', 'family', 'every', 'different', 'camera']) expect(SYLLABLES.en.map((c) => c.replace(/-/g, ''))).not.toContain(w);
  });

  it('words for alphabetical order use only the plain letters, each once', () => {
    for (const L of LOCALES) {
      expect(ORDER_WORDS[L].every((w) => /^[a-z]+$/.test(w))).toBe(true);
      expect(new Set(ORDER_WORDS[L]).size).toBe(ORDER_WORDS[L].length);
    }
  });

  it('no word is in two groups, in two rhyme families, or its own opposite', () => {
    for (const L of LOCALES) {
      const grouped = Object.values(GROUPS[L]).flatMap((g) => g.words);
      expect(new Set(grouped).size).toBe(grouped.length);
      expect(Object.values(GROUPS[L]).every((g) => g.words.length >= 4)).toBe(true);
      const rhymed = RHYMES[L].flat();
      expect(new Set(rhymed).size).toBe(rhymed.length);
      expect(RHYMES[L].every((f) => f.length >= 2)).toBe(true);
      for (const p of Object.values(OPPOSITES[L]).flat()) expect(p[0]).not.toBe(p[1]);
      // a word asked about has one opposite only: a second word with two opposites is asked one way (`false`)
      const pairs = Object.values(OPPOSITES[L]).flat();
      const asked = pairs.flatMap((p) => (p[2] === false ? [p[0]] : [p[0], p[1]]));
      expect(new Set(asked).size, L).toBe(asked.length);
    }
  });
});

describe('dealing', () => {
  it('shuffles the answers and keeps track of the right one', () => {
    const places = new Set<number>();
    for (let seed = 1; seed <= 80; seed++) {
      const q = deal({ rng: seed }, { key: 'k', idea: 'i', text: 't?', why: 'w.' }, 'right', ['a', 'b', 'c', 'never']);
      expect(q.options).toHaveLength(4);
      expect(q.options[q.right]).toBe('right');
      expect(q.options).not.toContain('never');
      places.add(q.right);
    }
    expect(places.size).toBe(4);
    expect(shuffle({ rng: 3 }, [1, 2, 3, 4, 5]).sort()).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('a question said aloud', () => {
  it('counts in words that agree: „un măr”, „două mere”, „doi morcovi”', () => {
    expect(spoken('2 mere și încă 1 floare. Câte sunt?', 'ro')).toBe('două mere și încă o floare. Câte sunt?');
    expect(spoken('Din 12 ouă luăm 3.', 'ro')).toBe('Din douăsprezece ouă luăm trei.');
    expect([spoken('1 ou', 'ro'), spoken('1 pește', 'ro'), spoken('1 stea', 'ro'), spoken('1 măr', 'ro')]).toEqual(['un ou', 'un pește', 'o stea', 'un măr']);
    expect(['2 morcovi', '22 de mere', '2 + 12 = 14.'].map((l) => spoken(l, 'ro'))).toEqual(['doi morcovi', 'douăzeci și două de mere', 'doi plus doisprezece fac paisprezece.']);
    expect(spoken('2 apples', 'en')).toBe('2 apples');
  });
});
