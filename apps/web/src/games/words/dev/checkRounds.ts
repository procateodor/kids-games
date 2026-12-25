/** What every language's rounds must keep: called by a test file a language, so that neither takes long. */
import { describe, expect, it } from 'vitest';
import type { Locale } from '../../kit/types';
import { extent, faults, layBoard } from '../engine/board';
import { botMove, newMind } from '../engine/bot';
import { LEVELS } from '../engine/levels';
import { wordsUsable } from '../engine/lexicon';
import { outcomeOf } from '../engine/scoring';
import { fetchPictures, hasPicture } from '../render/pictures';
import { BOOK, level, run } from './testing';

export function checkRounds(loc: Locale): void {
  const { lex, rounds, clues, animals } = BOOK[loc];
  const all = LEVELS.flatMap((l) => rounds.get(l.id)!.map((r) => ({ l, r, words: layBoard(r).slots.map((s) => s.word) })));

  describe(`the rounds in ${loc}`, () => {
    beforeAll(async () => { for (let u = 1; u <= 8; u++) await fetchPictures(loc, u); });
    it('are there for every level, and only one reading of each is right', () => {
      expect([...rounds.keys()]).toEqual(LEVELS.map((l) => l.id));
      for (const { l, r } of all) expect(faults(r), `${l.id} ${r.kind}`).toEqual([]);
    });
    it('stay small enough for a phone, and their letters few enough for a finger', () => {
      for (const { l, r } of all) {
        if (r.kind === 'crate' || r.kind === 'free') continue;
        const { cells, slots } = layBoard(r); const e = extent(cells, slots);
        if (r.kind === 'cross') expect(Math.max(e.w, e.h), l.id).toBeLessThanOrEqual(8);
        expect(r.letters.length, l.id).toBeLessThanOrEqual(8);
      }
    });
    it('hold only words the game knows; each has a picture where it needs one, and something to say about it', () => {
      for (const { l, r, words } of all) for (const w of words) {
        expect(lex.has(w), `${l.id} ${w}`).toBe(true);
        if (!r.family && r.kind !== 'say' && r.kind !== 'mirror') expect(clues[w], `${l.id} ${w}`).toBeTruthy();
        if (r.kind === 'gap' || (r.kind === 'cross' && !r.family)) expect(hasPicture(w), `${l.id} ${w}`).toBe(true);
      }
    });
    it('never tell the word in what is said about it, and a friend’s sentence has its gap', () => {
      for (const { l, r, words } of all) {
        for (const w of words) if (clues[w]) expect(clues[w]!.toLowerCase().split(/[^\p{L}]+/u), `${l.id} ${w}`).not.toContain(w);
        if (r.kind === 'say') expect(r.text, l.id).toContain('____');
      }
    });
    it('ask for no more than there is: words for the jar and words of any kind, twice over', () => {
      for (const l of LEVELS) {
        const own = rounds.get(l.id)!;
        const extra = own.reduce((n, r) => (r.kind === 'crate' || r.kind === 'gap' ? n : n + (r.kind === 'free' ? 0 : wordsUsable(lex, r.letters).filter((w) => !r.put.some(([v]) => v.replaceAll('-', '').toLowerCase() === w)).length)), 0);
        if (l.more) expect(extra, l.id).toBeGreaterThanOrEqual(l.more * 2);
        for (const r of own) if (r.kind === 'free') expect(wordsUsable(lex, r.letters).length, l.id).toBeGreaterThanOrEqual(r.need * 2);
      }
      expect(animals.size).toBeGreaterThan(20);
      for (const a of animals) expect(lex.has(a), a).toBe(true);
    });
  });

  describe.each([1, 2, 3, 4, 5, 6, 7, 8])(`the autopilot in ${loc}, unit %i`, (u) => {
    it('wins every level', () => {
      for (const l of LEVELS.filter((q) => q.unit === u)) {
        const s = level(l.id, loc); const mind = newMind(6);
        for (let i = 0; i < 60 * 240 && s.status === 'playing'; i++) { botMove(s, mind); run(s, 1); }
        expect(s.status, l.id).toBe('won');
        expect(outcomeOf(s)).toMatchObject({ won: true });
      }
    });
  });
}
