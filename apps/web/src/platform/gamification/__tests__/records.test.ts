import { describe, expect, it } from 'vitest';
import { applyOutcome } from '../engine';
import { levelStatus, nextLevel } from '../records';
import { selectCanPlayLevel, selectEndlessBest, selectLevelRecord, selectLevelStatus } from '../selectors';
import { emptyData } from '../state';
import type { GameRecord, GamificationData, UnitLayout } from '../types';
import { at, loss, run, inBucharestTime, win } from './helpers';

inBucharestTime();
const UNITS: UnitLayout[] = [
  { id: 'u1', levels: ['u1-l1', 'u1-l2', 'u1-boss'] },
  { id: 'u2', levels: ['u2-l1', 'u2-l2', 'u2-boss'] },
];
const rec = (...done: string[]): GameRecord => ({
  levels: Object.fromEntries(done.map((id) => [id, { stars: 1, bestScore: 1, completed: true, plays: 1 }])),
  endlessBest: {},
});

describe('game records and unlocks', () => {
  it('only the first level is open at the start', () => {
    expect(levelStatus(rec(), UNITS, 'u1-l1')).toBe('unlocked');
    expect(levelStatus(rec(), UNITS, 'u1-l2')).toBe('locked');
    expect(levelStatus(rec(), UNITS, 'u2-l1')).toBe('locked');
    expect(levelStatus(rec(), UNITS, 'nope')).toBe('locked');
    expect(nextLevel(rec(), UNITS)).toBe('u1-l1');
  });

  it('n+1 opens when n is completed; a unit opens after the previous boss', () => {
    expect(levelStatus(rec('u1-l1'), UNITS, 'u1-l2')).toBe('unlocked');
    expect(levelStatus(rec('u1-l1', 'u1-l2'), UNITS, 'u2-l1')).toBe('locked');
    expect(levelStatus(rec('u1-l1', 'u1-l2', 'u1-boss'), UNITS, 'u2-l1')).toBe('unlocked');
    expect(levelStatus(rec('u1-l1'), UNITS, 'u1-l1')).toBe('completed');
    expect(nextLevel(rec(...UNITS.flatMap((u) => u.levels)), UNITS)).toBeNull();
  });

  it('a win records stars, score and completion; a loss keeps the best', () => {
    const now = at('2026-12-18T10:00');
    let d: GamificationData = applyOutcome(emptyData(), win({ stars: 2, score: 300 }), now).data;
    d = applyOutcome(d, win({ stars: 1, score: 500 }), now).data;
    d = applyOutcome(d, loss({ score: 900 }), now).data;
    expect(selectLevelRecord(d, 'sarpele', 'u1-l1')).toEqual({ stars: 2, bestScore: 900, completed: true, plays: 3, lost: true, help: 1, tries: 1 });
    expect(selectLevelStatus(d, 'sarpele', UNITS, 'u1-l2')).toBe('unlocked');
    expect(selectLevelRecord(d, 'sarpele', 'u1-l2')).toBeNull();
  });

  it('a loss does not complete a level', () => {
    const d = applyOutcome(emptyData(), loss(), at('2026-12-18T10:00')).data;
    expect(selectLevelRecord(d, 'sarpele', 'u1-l1')).toMatchObject({ completed: false, stars: 0, plays: 1 });
    expect(selectLevelStatus(d, 'sarpele', UNITS, 'u1-l2')).toBe('locked');
  });

  it('endless bests per difficulty', () => {
    const now = at('2026-12-18T10:00');
    let d = applyOutcome(emptyData(), run({ score: 120, difficulty: 'hard' }), now).data;
    d = applyOutcome(d, run({ score: 80, difficulty: 'hard' }), now).data;
    const r = applyOutcome(d, run({ score: 40, difficulty: undefined }), now);
    expect(selectEndlessBest(r.data, 'sarpele', 'hard')).toBe(120);
    expect(selectEndlessBest(r.data, 'sarpele')).toBe(40);
    expect(r.summary.endless).toEqual({ difficulty: 'normal', previousBest: 0, best: 40, newBest: true });
    expect(selectEndlessBest(r.data, 'other')).toBe(0);
  });

  it('can play: open and with a heart', () => {
    const now = at('2026-12-18T10:00');
    expect(selectCanPlayLevel(emptyData(), 'sarpele', UNITS, 'u1-l1', now)).toBe(true);
    expect(selectCanPlayLevel({ ...emptyData(), hearts: { count: 0, regenFrom: now } }, 'sarpele', UNITS, 'u1-l1', now)).toBe(false);
    expect(selectCanPlayLevel(emptyData(), 'sarpele', UNITS, 'u1-l2', now)).toBe(false);
  });
});
