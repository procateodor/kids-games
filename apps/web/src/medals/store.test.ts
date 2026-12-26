import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { emptyData, parseData, type GamificationData } from '@/platform/gamification';
import { deleteProgress } from '@/ui/deleteProgress';
import { cleanMedals, meetMedals, noMedals, noteWon, tellWon, useMedalStore, wear } from './store';
import { allMedals } from './steps';

const levels = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`u${Math.floor(i / 8) + 1}-${(i % 8) + 1}`, { stars: 1 as const, bestScore: 1, completed: true, plays: 1 }]));
const at = (n: number, more: Partial<GamificationData> = {}): GamificationData => ({ ...emptyData(), games: n ? { sarpele: { levels: levels(n), endlessBest: {} } } : {}, ...more });
const kept = () => useMedalStore.getState();
const fresh = () => useMedalStore.setState(cleanMedals(null));
beforeEach(fresh);
afterEach(fresh);

describe('the medals’ memory', () => {
  it('meets a child who has played: all is theirs, told of in one card, and no moment for each', () => {
    meetMedals(at(16, { achievements: { levels: 3 } }));
    expect(kept()).toMatchObject({ met: true, before: true, days: {}, floor: { levels: 'gold' }, told: { sarpele: 3, levels: 4 } });
    const then = kept();
    meetMedals(at(24));
    expect(kept()).toBe(then);
  });

  it('a new child has no such card', () => {
    meetMedals(emptyData());
    expect(kept()).toEqual(noMedals());
  });

  it('gives each step the day it was won, the ones before it none, and tells it once', () => {
    meetMedals(at(8));
    noteWon(at(15), at(16), '2027-01-12');
    expect(kept().days.sarpele).toEqual(['', '', '2027-01-12']);
    noteWon(at(23), at(24), '2027-02-01');
    expect(kept().days.sarpele).toEqual(['', '', '2027-01-12', '2027-02-01']);
    expect(kept().told.sarpele).toBe(2);
    tellWon(allMedals(at(24)).filter((m) => m.id === 'sarpele'));
    expect(kept().told.sarpele).toBe(4);
    expect(noteWon(at(24), at(24), '2027-02-02')).toEqual([]);
  });

  it('the first run of all, before any page has looked: its steps are new, not from before', () => {
    expect(noteWon(emptyData(), at(1), '2027-01-02').map((m) => m.id)).toEqual(expect.arrayContaining(['sarpele', 'levels']));
    expect(kept()).toMatchObject({ met: true, before: false, told: {} });
  });

  it('wears up to three; a fourth takes the place of the first', () => {
    for (const id of ['a', 'b', 'c', 'd']) wear(id);
    expect(kept().worn).toEqual(['b', 'c', 'd']);
    wear('c');
    expect(kept().worn).toEqual(['b', 'd']);
  });

  it('is not a part of the record, so a version from before the medals takes nothing of it, and nothing of it troubles that version', () => {
    const d = at(16, { achievements: { levels: 2, combo: 5 } });
    expect(parseData(JSON.parse(JSON.stringify(d)))).toMatchObject({ achievements: { levels: 2, combo: 5 } });
    expect(Object.keys(parseData(d)!)).not.toContain('medals');
  });

  it('broken pieces of what was kept are left out', () => {
    expect(cleanMedals({ met: 1, days: { a: ['2027-01-01', ''], b: ['yesterday'], c: 3 }, told: { a: 2, b: -1, c: 'x' }, worn: ['a', 'a', 4, 'b', 'c', 'd'], floor: { a: 'gold', b: 'tin' }, before: true }))
      .toEqual({ met: false, days: { a: ['2027-01-01', ''] }, told: { a: 2 }, worn: ['a', 'b', 'c'], floor: { a: 'gold' }, before: true });
    for (const v of [null, 3, 'x', []]) expect(cleanMedals(v).worn).toEqual([]);
  });

  it('goes with the rest when a grown-up deletes what was played', () => {
    meetMedals(at(16)); wear('sarpele');
    deleteProgress();
    expect(kept()).toEqual(noMedals());
  });
});
