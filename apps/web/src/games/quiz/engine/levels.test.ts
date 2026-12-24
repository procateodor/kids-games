import { describe, expect, it } from 'vitest';
import type { Locale } from '../../kit/types';
import { QUIZ_LEVEL_COUNT } from '../count';
import { QUIZ_LAYOUT, QUIZ_LEVELS, quizModule } from '../index';
import { EMPTY_BANK, indexBank, type Bank } from '../questions/bank';
import { FACTS as EN } from '../questions/bank.en';
import { FACTS as RO } from '../questions/bank.ro';
import { BACK, drawRound, keysOf, readSave } from '../questions/draw';
import { MAKERS } from '../questions/gen';
import { botMove } from './bot';
import { configFromLevel } from './config';
import { NEXT_AFTER, answer, canUse, createGame, current, lifeline, next, tick } from './game';
import { BIG_ROUND, LEVELS, PLANS, ROUND, SUBJECTS, UNITS, grown, levelById } from './levels';
import { adventureStars, perfectScore } from './scoring';
import type { GameState, LevelDef, Question } from './types';

const BANKS: Record<Locale, Bank> = { ro: indexBank(RO), en: indexBank(EN) };
const LOCALES: readonly Locale[] = ['ro', 'en'];
const deal = (level: LevelDef, locale: Locale, seed: number, avoid?: ReadonlySet<string>): Question[] => drawRound(level, { locale, seed, bank: BANKS[locale], avoid });

/** The bot at the table, for at most twenty minutes of the round's own time. */
function botPlays(level: LevelDef, locale: Locale, seed: number): GameState {
  const s = createGame(configFromLevel(level, deal(level, locale, seed), seed));
  for (let i = 0; i < 72_000 && s.status === 'playing'; i++) { botMove(s); tick(s); }
  return s;
}

/**
 * A child who does not know everything, for the tests: answers wrongly about one time in three, sometimes takes a
 * help first (and then follows the friend, right or not), and presses „next” a little early now and then. It plays
 * through the same functions a finger writes.
 */
function childPlays(level: LevelDef, locale: Locale, seed: number): GameState {
  let r = seed >>> 0;
  const rnd = () => { r = (r + 0x6d2b79f5) >>> 0; let t = r; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const s = createGame(configFromLevel(level, deal(level, locale, seed), seed));
  let wait = 20;
  let asked = false;
  for (let i = 0; i < 72_000 && s.status === 'playing'; i++) {
    if (wait > 0) wait--;
    else if (s.phase === 'ask') {
      if (!asked && canUse(s, 'half') && rnd() < 0.15) { lifeline(s, 'half'); wait = 10; }
      else if (!asked && canUse(s, 'friend') && rnd() < 0.15) { lifeline(s, 'friend'); asked = true; wait = 70; }
      else {
        const q = current(s);
        const open = q.options.map((_, k) => k).filter((k) => !s.hidden[k]);
        const wrong = open.filter((k) => k !== q.right);
        const pick = asked && s.hint >= 0 ? s.hint : rnd() < 1 / 3 && wrong.length ? wrong[Math.floor(rnd() * wrong.length)]! : q.right;
        answer(s, pick);
        asked = false;
        wait = rnd() < 0.2 ? 3 : NEXT_AFTER + 6;
      }
    } else { next(s); wait = 12; }
    tick(s);
  }
  return s;
}

describe('the path', () => {
  it('has 96 rounds: 12 units of 8, built by one function from each unit\'s plan', () => {
    expect(LEVELS).toHaveLength(QUIZ_LEVEL_COUNT);
    expect(QUIZ_LEVEL_COUNT).toBe(96);
    expect(UNITS).toHaveLength(12);
    expect(PLANS).toHaveLength(12);
    expect(LEVELS.map((l) => l.id)).toEqual(PLANS.flatMap((p) => [1, 2, 3, 4, 5, 6, 7, 8].map((i) => `u${p.unit}-${i}`)));
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(96);
    for (const p of PLANS) for (let i = 1; i <= 8; i++) expect(grown(p, i)).toEqual(levelById(`u${p.unit}-${i}`));
    expect(levelById('nope')).toBeUndefined();
  });

  it('a round asks 7 questions and is won with 5; a unit\'s eighth is its big round: 10, won with 7', () => {
    expect(ROUND).toEqual({ questions: 7, need: 5 });
    expect(BIG_ROUND).toEqual({ questions: 10, need: 7 });
    for (const l of LEVELS) {
      const big = l.index === 8;
      expect(!!l.boss, l.id).toBe(big);
      expect([l.questions, l.need], l.id).toEqual(big ? [10, 7] : [7, 5]);
      expect(l.title.ro.length, l.id).toBeGreaterThan(2);
      expect(l.title.en.length, l.id).toBeGreaterThan(2);
      expect(l.title.ro.length, l.id).toBeLessThanOrEqual(34);
      expect(l.title.en.length, l.id).toBeLessThanOrEqual(34);
      if (l.tip) { expect(l.tip.ro.length).toBeGreaterThan(10); expect(l.tip.en.length).toBeGreaterThan(10); }
    }
  });

  it('grows inside a unit: one idea a round, then two, then four; the questions never get easier', () => {
    for (const p of PLANS) {
      const rounds = LEVELS.filter((l) => l.unit === p.unit);
      expect(rounds.map((l) => l.ideas.length)).toEqual([1, 1, 1, 1, 2, 2, 4, 4]);
      for (let i = 1; i < rounds.length; i++) expect(rounds[i]!.grade).toBeGreaterThanOrEqual(rounds[i - 1]!.grade);
      for (const l of rounds) { expect(l.grade).toBeGreaterThanOrEqual(1); expect(l.grade).toBeLessThanOrEqual(8); }
      expect(p.title.ro && p.title.en && p.about.ro && p.about.en).toBeTruthy();
    }
  });

  it('draws only on what exists: a generator by name, or a subject of the bank', () => {
    for (const l of LEVELS) for (const sources of l.ideas) {
      expect(sources.length).toBeGreaterThan(0);
      for (const s of sources) expect(s in MAKERS || SUBJECTS.includes(s), `${l.id}: ${s}`).toBe(true);
    }
    // every generator and every subject is used somewhere on the path
    const used = new Set(LEVELS.flatMap((l) => l.ideas.flat()));
    for (const name of [...Object.keys(MAKERS), ...SUBJECTS]) expect(used.has(name), name).toBe(true);
  });

  it('gives no round the feel of the two before it: each but the big one brings a subject they did not have, or climbs', () => {
    LEVELS.forEach((l, i) => {
      if (l.boss || i === 0) return;
      const known = new Set([...LEVELS[i - 1]!.ideas.flat(), ...(LEVELS[i - 2]?.ideas.flat() ?? [])]);
      expect(l.climb || l.ideas.flat().some((x) => !known.has(x)), `${l.id} ${l.title.ro}`).toBe(true);
    });
    for (const loc of LOCALES) expect(new Set(LEVELS.map((l) => l.title[loc])).size).toBe(LEVELS.length);
    // the seventh of a unit asks nothing a child has not met: its guests come from the units before
    const met = new Set<string>();
    for (const p of PLANS) {
      for (const x of p.ideas.flatMap((i) => i.sources)) met.add(x);
      const seventh = levelById(`u${p.unit}-7`)!;
      for (const x of seventh.ideas.flat()) expect(met.has(x), `${seventh.id}: ${x}`).toBe(true);
      expect(seventh.tip, seventh.id).toBeDefined();
    }
  });

  it('climbs like stairs where a round says so: small numbers first, and never past the round\'s own grade', () => {
    const l = levelById('u1-7')!;
    expect(LEVELS.filter((x) => x.climb)).toEqual([l]);
    const top = (q: Question): number => Math.max(...[...q.text.matchAll(/\d+/g), ...q.options.join(' ').matchAll(/\d+/g)].map(Number), 0);
    let first = 0;
    let last = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const qs = deal(l, 'ro', seed);
      // the first question's own answer is a number to ten (or its neighbour)
      expect(Number(qs[0]!.options[qs[0]!.right]) || 0, `seed ${seed}`).toBeLessThanOrEqual(11);
      first += top(qs[0]!);
      last += top(qs[6]!);
    }
    expect(last).toBeGreaterThan(first * 1.5);
  });

  it('teaches the helps one at a time: none in the first two rounds, „half” in the third, both from the fourth on', () => {
    expect(levelById('u1-1')!.lifelines).toEqual([]);
    expect(levelById('u1-2')!.lifelines).toEqual([]);
    expect(levelById('u1-3')!.lifelines).toEqual(['half']);
    for (const l of LEVELS.slice(3)) expect(l.lifelines, l.id).toEqual(['half', 'friend']);
  });

  it('is what the registry is told: levels only, not gentle, each round opening the next', () => {
    expect(quizModule.endless).toBeUndefined();
    expect(quizModule.gentle).toBeUndefined();
    expect(quizModule.levels).toBe(QUIZ_LEVELS);
    expect(QUIZ_LEVELS).toHaveLength(96);
    expect(QUIZ_LAYOUT).toHaveLength(12);
    expect(QUIZ_LAYOUT.flatMap((u) => u.levels)).toEqual(LEVELS.map((l) => l.id));
    expect(quizModule.units).toHaveLength(12);
    expect(quizModule.units[0]!.friends[0].who).toBe('ilinca');
    expect(QUIZ_LEVELS[0]!.goal).toEqual({ ro: 'Răspunde corect la cel puțin 5 din 7 întrebări.', en: 'Answer at least 5 of 7 questions right.' });
    expect(QUIZ_LEVELS[7]!.goal.ro).toBe('Răspunde corect la cel puțin 7 din 10 întrebări.');
    expect(QUIZ_LEVELS[7]!.boss).toBe(true);
  });
});

describe('a round\'s questions', () => {
  it('are as many as the round asks, all different, each with four answers and one right, shared evenly among its ideas', { timeout: 60_000 }, () => {
    for (const L of LOCALES) for (const l of LEVELS) for (const seed of [1, 2, 3]) {
      const qs = deal(l, L, seed);
      const where = `${L} ${l.id} seed ${seed}`;
      expect(qs, where).toHaveLength(l.questions);
      expect(keysOf(qs).size, where).toBe(l.questions);
      const per = l.ideas.map((sources) => qs.filter((q) => sources.includes(q.idea)).length);
      expect(per.reduce((a, b) => a + b, 0), where).toBe(l.questions);
      expect(Math.max(...per) - Math.min(...per), where).toBeLessThanOrEqual(1);
      for (const q of qs) {
        expect(new Set(q.options).size, `${where} ${q.key}`).toBe(4);
        expect(q.options[q.right], `${where} ${q.key}`).toBeTruthy();
        expect(q.why.length).toBeGreaterThan(5);
      }
    }
  });

  it('are the same from the same seed, and others from another', () => {
    for (const L of LOCALES) for (const l of LEVELS) {
      expect(deal(l, L, 11)).toEqual(deal(l, L, 11));
      const rounds = [1, 2, 3, 4, 5].map((seed) => [...keysOf(deal(l, L, seed))].sort().join('|'));
      expect(new Set(rounds).size, `${L} ${l.id}`).toBeGreaterThan(1);
    }
  });

  it('never repeat the round before: on a replay, and from one round to the next', { timeout: 60_000 }, () => {
    for (const L of LOCALES) {
      let before = new Set<string>();
      for (const l of LEVELS) for (const seed of [5, 6, 7]) {
        const qs = deal(l, L, seed, before);
        const again = qs.filter((q) => before.has(q.key)).map((q) => q.key);
        expect(again, `${L} ${l.id} seed ${seed}`).toEqual([]);
        expect(keysOf(qs).size).toBe(l.questions);
        before = keysOf(qs);
      }
    }
  });

  it('bring back three of the questions missed in a round just lost, their answers dealt anew, and no other of that round', { timeout: 60_000 }, () => {
    for (const L of LOCALES) {
      let moved = 0;
      for (const l of LEVELS) for (const seed of [5, 6]) {
        const before = deal(l, L, seed);
        const missed = before.slice(0, l.questions - l.need + 1);
        const qs = drawRound(l, { locale: L, seed: seed + 50, bank: BANKS[L], avoid: keysOf(before), again: missed });
        const back = qs.filter((q) => keysOf(before).has(q.key));
        const where = `${L} ${l.id} seed ${seed}`;
        expect(qs, where).toHaveLength(l.questions);
        expect(keysOf(qs).size, where).toBe(l.questions);
        expect(back, where).toHaveLength(BACK);
        for (const q of back) {
          const was = missed.find((m) => m.key === q.key)!;
          expect(was, where).toBeDefined();
          expect([...q.options].sort(), where).toEqual([...was.options].sort());
          expect(q.options[q.right], where).toBe(was.options[was.right]);
          if (q.options.join() !== was.options.join()) moved++;
        }
      }
      expect(moved).toBeGreaterThan(0);
    }
  });

  it('ask for a rhyme of the same word once a round', () => {
    for (const L of LOCALES) for (let seed = 1; seed <= 150; seed++) {
      const words = deal(levelById('u7-4')!, L, seed).map((q) => q.text);
      expect(new Set(words).size, `${L} seed ${seed}: ${words.join(' ')}`).toBe(words.length);
    }
  });

  it('reads whatever was kept of the last round, and never more than a round of it', () => {
    expect(readSave({ asked: ['a', 'b'] })).toEqual({ asked: ['a', 'b'] });
    for (const odd of [undefined, null, 3, 'x', [], { asked: 'a' }]) expect(readSave(odd)).toEqual({ asked: [] });
    expect(readSave({ asked: [1, 'a', null] })).toEqual({ asked: ['a'] });
    expect(readSave({ asked: Array.from({ length: 90 }, (_, i) => `k${i}`) }).asked).toHaveLength(20);
  });

  it('put a fact\'s answers in a dealt order, the right one tracked', () => {
    const l = levelById('u2-1')!;
    const places = new Set<number>();
    for (let seed = 1; seed <= 30; seed++) for (const q of deal(l, 'en', seed)) {
      const fact = EN.find((f) => f.id === q.key)!;
      expect(q.options[q.right]).toBe(fact.right);
      expect([...q.options].sort()).toEqual([fact.right, ...fact.wrong].sort());
      expect(q.text).toBe(fact.q);
      expect(q.why).toBe(fact.why);
      expect(q.picture).toBeUndefined();
      places.add(q.right);
    }
    expect(places.size).toBe(4);
  });

  it('can still be played when the bank of facts did not arrive: generated questions fill in', () => {
    for (const L of LOCALES) for (const id of ['u2-1', 'u6-8', 'u10-3', 'u12-7']) {
      const l = levelById(id)!;
      const qs = drawRound(l, { locale: L, seed: 3, bank: EMPTY_BANK });
      expect(qs).toHaveLength(l.questions);
      expect(keysOf(qs).size).toBe(l.questions);
      expect(qs.every((q) => q.idea in MAKERS)).toBe(true);
    }
  });
});

describe('playing the path', () => {
  it('the bot wins every round with three stars and a full score, in both languages', { timeout: 120_000 }, () => {
    for (const L of LOCALES) for (const l of LEVELS) {
      const s = botPlays(l, L, 1);
      expect([l.id, s.status, adventureStars(s)], `${L} ${l.id}`).toEqual([l.id, 'won', 3]);
      expect(s.score).toBe(perfectScore(l.questions));
    }
  });

  it('the bot does so on other seeds too', { timeout: 60_000 }, () => {
    for (const id of ['u1-1', 'u3-4', 'u5-8', 'u7-7', 'u9-2', 'u11-5', 'u12-8']) for (const seed of [7, 99, 2026]) {
      const s = botPlays(levelById(id)!, 'ro', seed);
      expect([id, seed, s.status, adventureStars(s)]).toEqual([id, seed, 'won', 3]);
    }
  });

  it('a child who misses one answer in three finishes every round: won with at least one star, or kindly not won', { timeout: 120_000 }, () => {
    let won = 0;
    let lost = 0;
    for (const l of LEVELS) for (const seed of [1, 2, 3]) {
      const s = childPlays(l, seed % 2 ? 'ro' : 'en', seed * 131 + l.unit);
      const where = `${l.id} seed ${seed}`;
      // the round ends: nothing can leave a child stuck
      expect(s.status, where).not.toBe('playing');
      expect(s.picks, where).toHaveLength(l.questions);
      expect(s.right, where).toBe(s.picks.filter((p, i) => p === s.cfg.questions[i]!.right).length);
      const stars = adventureStars(s);
      if (s.status === 'won') { won++; expect(s.right, where).toBeGreaterThanOrEqual(l.need); expect(stars, where).toBeGreaterThanOrEqual(1); }
      else { lost++; expect(s.right, where).toBeLessThan(l.need); expect(stars, where).toBe(0); }
      expect(s.used, where).toBeLessThanOrEqual(l.lifelines.length);
      expect(s.score, where).toBeLessThanOrEqual(perfectScore(l.questions));
    }
    // this is not a gentle game: such a child wins some rounds and has to try others again
    expect(won).toBeGreaterThan(60);
    expect(lost).toBeGreaterThan(20);
  });
});
