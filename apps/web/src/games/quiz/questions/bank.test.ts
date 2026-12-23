import { describe, expect, it } from 'vitest';
import type { Locale } from '../../kit/types';
import { PLANS, SUBJECTS } from '../engine/levels';
import { EMPTY_BANK, indexBank, loadBank, subjectOf, type Fact } from './bank';
import { FACTS as EN } from './bank.en';
import { FACTS as RO } from './bank.ro';
import { MAKERS } from './gen';

const BANKS: Record<Locale, readonly Fact[]> = { ro: RO, en: EN };
/** What fits a 320 px phone: a question in four lines, an answer in two, the fact in four. */
const LIMIT = { q: 110, answer: 34, why: 120 };
/** Names that are simply long: a sunflower in Romanian, a watering can, a thermometer. */
const KNOWN_LONG = ['en pla-garden-09', 'en wea-weather-04', 'ro pla-garden-06'];

describe('the bank of facts', () => {
  it('holds at least 300 questions, the same ones in both languages, in the same order', () => {
    expect(RO.length).toBeGreaterThanOrEqual(300);
    expect(EN.map((f) => f.id)).toEqual(RO.map((f) => f.id));
  });

  it('gives every question its own id: a subject and a number, counted from 01 with no gaps', () => {
    for (const facts of Object.values(BANKS)) {
      expect(new Set(facts.map((f) => f.id)).size).toBe(facts.length);
      const next = new Map<string, number>();
      for (const f of facts) {
        expect(f.id).toMatch(/^[a-z]+-[a-z]+-\d\d$/);
        const subject = subjectOf(f.id);
        const n = (next.get(subject) ?? 0) + 1;
        expect(f.id, f.id).toBe(`${subject}-${String(n).padStart(2, '0')}`);
        next.set(subject, n);
      }
    }
  });

  it('every question has one right answer and three other, different ones, a fact, and fits a phone', () => {
    const bad: string[] = [];
    for (const [L, facts] of Object.entries(BANKS) as Array<[Locale, readonly Fact[]]>) {
      for (const f of facts) {
        const no = (what: string) => bad.push(`${L} ${f.id}: ${what}`);
        const four = [f.right, ...f.wrong];
        if (f.wrong.length !== 3) no('not three wrong answers');
        if (new Set(four.map((a) => a.toLocaleLowerCase(L))).size !== 4) no(`answers alike: ${four.join(' | ')}`);
        for (const a of four) if (!a || a.trim() !== a || a.length > LIMIT.answer || /[.!?]$/.test(a)) no(`answer: „${a}” (${a.length})`);
        if (f.q.trim() !== f.q || !f.q.endsWith('?') || f.q.length < 10 || f.q.length > LIMIT.q) no(`question (${f.q.length}): ${f.q}`);
        if (f.why.trim() !== f.why || !f.why.endsWith('.') || f.why.length < 10 || f.why.length > LIMIT.why) no(`fact (${f.why.length}): ${f.why}`);
        // one sentence of explanation, and no doubled spaces anywhere
        if (/[.!?] [A-ZĂÂÎȘȚ]/.test(f.why)) no(`more than one sentence: ${f.why}`);
        if (/ {2}/.test(`${f.q}${four.join('')}${f.why}`)) no('two spaces');
      }
    }
    expect(bad).toEqual([]);
  });

  it('does not give an answer away by its length: the right one is never the only long one', () => {
    // a child who picks the longest answer without reading must not be right by it
    const stands: string[] = [];
    for (const [L, facts] of Object.entries(BANKS)) for (const f of facts) {
      const next = Math.max(...f.wrong.map((w) => w.length));
      if (f.right.length >= next * 1.5 && f.right.length - next >= 6) stands.push(`${L} ${f.id}: ${f.right} | ${f.wrong.join(' | ')}`);
    }
    expect(stands.map((x) => x.split(':')[0]).sort()).toEqual(KNOWN_LONG);
  });

  it('writes Romanian with its own letters (ș and ț with a comma below, never a cedilla)', () => {
    const all = RO.map((f) => `${f.q} ${f.right} ${f.wrong.join(' ')} ${f.why}`).join(' ');
    expect(/[şţŞŢ]/.test(all)).toBe(false);
    expect(/[ăâîșț]/.test(all)).toBe(true);
    // Romanian quotation marks, where there are any
    expect(/"/.test(all)).toBe(false);
  });

  it('answers a number with the same number in both languages', () => {
    RO.forEach((f, i) => {
      if (/^\d+$/.test(f.right)) {
        expect(EN[i]!.right, f.id).toBe(f.right);
        expect([...EN[i]!.wrong].sort(), f.id).toEqual([...f.wrong].sort());
      }
    });
  });

  it('asks about no records; the superlatives left compare a few given things, or are fixed facts of the sky', () => {
    const record = /\b(tallest|longest|shortest|fastest|slowest|largest|biggest|smallest|highest|heaviest|oldest|deepest|closest|farthest|coldest|warmest|hottest|first|last)\b/i;
    const found = EN.filter((f) => record.test(f.q)).map((f) => `${f.id}: ${f.q}`);
    expect(found).toEqual([
      'pla-grow-06: What comes out first from a seed planted in damp soil?',
      'pla-seasons-07: Which is the coldest season?',
      'pla-seasons-08: Which is the warmest season?',
      'pla-seasons-09: In which season are the days longest?',
      'pla-seasons-10: In which season are the nights longest?',
      "bod-body-15: What are a child's first teeth called?",
      'wea-science-12: When is your shadow longest?',
      'sky-day-13: When is the Sun highest in the sky?',
      'sky-space-02: Which planet is closest to the Sun?',
      'sky-space-04: Which is the largest planet in the Solar System?',
      'ear-earth-14: Which of these landforms is the highest?',
    ]);
  });

  it('covers every subject the levels draw on, and no other', () => {
    for (const facts of Object.values(BANKS)) {
      const bank = indexBank(facts);
      expect([...bank.keys()].sort()).toEqual([...SUBJECTS].sort());
      for (const subject of SUBJECTS) expect(bank.get(subject)!.length, subject).toBeGreaterThanOrEqual(12);
    }
    // a subject is never mistaken for a generator
    for (const subject of SUBJECTS) expect(MAKERS[subject]).toBeUndefined();
  });

  it('gives every unit of facts at least 40 to draw on', () => {
    const bank = indexBank(RO);
    const units = PLANS.map((p) => ({ unit: p.unit, subjects: [...new Set(p.ideas.flatMap((i) => i.sources).filter((s) => !(s in MAKERS)))] })).filter((u) => u.subjects.length > 0);
    expect(units.map((u) => u.unit)).toEqual([2, 4, 6, 8, 9, 10, 12]);
    for (const u of units) {
      const n = u.subjects.reduce((sum, s) => sum + bank.get(s)!.length, 0);
      // unit 9 mixes one subject of facts with three kinds of generated questions; the others live on facts alone
      if (u.unit !== 9) expect(n, `unit ${u.unit}`).toBeGreaterThanOrEqual(40);
      else expect(n).toBeGreaterThanOrEqual(20);
    }
  });

  it('is fetched by language, one file each', async () => {
    const ro = await loadBank('ro');
    const en = await loadBank('en');
    expect(ro.get('ani-young')![0]!.q).toBe('Cum se numește puiul vacii?');
    expect(en.get('ani-young')![0]!.q).toBe('What is a baby cow called?');
    expect(EMPTY_BANK.size).toBe(0);
  });
});

describe('for a person to read', () => {
  it('prints thirty questions of each language, picked at random', () => {
    // a new pick on every run: read them now and then; every one must be true, plain and kind
    let seed = (Date.now() ^ 0x9e3779b9) >>> 0;
    const rnd = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    for (const [L, facts] of Object.entries(BANKS)) {
      const pool = [...facts];
      const lines: string[] = [];
      for (let i = 0; i < 30 && pool.length; i++) {
        const [f] = pool.splice(Math.floor(rnd() * pool.length), 1) as [Fact];
        lines.push(`${f.id}  ${f.q}\n    ✓ ${f.right}   ✗ ${f.wrong.join(' · ')}\n    ${f.why}`);
      }
      expect(lines).toHaveLength(30);
      console.log(`\n—— ${L}: 30 of ${facts.length} questions ——\n${lines.join('\n')}`);
    }
  });
});
